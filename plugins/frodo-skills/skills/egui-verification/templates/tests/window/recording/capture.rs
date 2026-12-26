// Windows.Graphics.Capture of one window: its frames, with the pointer, as the system composes them, even while the
// window is covered. Frames are polled (no event, no thread of the system's), so the recorder's one thread takes them
// at its own rate.
use windows::{
    Graphics::{
        Capture::{Direct3D11CaptureFramePool, GraphicsCaptureItem, GraphicsCaptureSession},
        DirectX::{Direct3D11::IDirect3DDevice, DirectXPixelFormat},
        SizeInt32,
    },
    Win32::{
        Foundation::{HMODULE, HWND},
        Graphics::{
            Direct3D::D3D_DRIVER_TYPE_HARDWARE,
            Direct3D11::{
                D3D11_CPU_ACCESS_READ, D3D11_CREATE_DEVICE_BGRA_SUPPORT, D3D11_MAP_READ, D3D11_MAPPED_SUBRESOURCE,
                D3D11_SDK_VERSION, D3D11_TEXTURE2D_DESC, D3D11_USAGE_STAGING, D3D11CreateDevice, ID3D11Device,
                ID3D11DeviceContext, ID3D11Resource, ID3D11Texture2D,
            },
            Dxgi::IDXGIDevice,
        },
        System::WinRT::{
            Direct3D11::{CreateDirect3D11DeviceFromDXGIDevice, IDirect3DDxgiInterfaceAccess},
            Graphics::Capture::IGraphicsCaptureItemInterop,
            RO_INIT_MULTITHREADED, RoInitialize,
        },
    },
    core::{Interface, factory},
};

use crate::outcome::Outcome;

/// A frame as the capture gives it: BGRA, the rows from the top, without the padding between them.
pub struct Frame {
    pub width: u32,
    pub height: u32,
    pub bgra: Vec<u8>,
}

/// The capture of one window, until dropped.
pub struct Capture {
    device: ID3D11Device,
    context: ID3D11DeviceContext,
    winrt_device: IDirect3DDevice,
    pool: Direct3D11CaptureFramePool,
    session: GraphicsCaptureSession,
    pool_size: SizeInt32,
    staging: Option<(ID3D11Texture2D, u32, u32)>,
}

impl Capture {
    /// Starts capturing the window with the handle `window`, on the calling thread (which becomes a multithreaded
    /// apartment's, as the free-threaded frame pool needs).
    pub fn start(window: isize) -> Outcome<Self> {
        // Already initialised in another way is no harm: the pool is free-threaded.
        let _ = unsafe { RoInitialize(RO_INIT_MULTITHREADED) };
        // SAFETY: the calls are given values they made, and the handle of a window the test launched.
        unsafe {
            let mut device = None;
            let mut context = None;
            D3D11CreateDevice(
                None,
                D3D_DRIVER_TYPE_HARDWARE,
                HMODULE::default(),
                D3D11_CREATE_DEVICE_BGRA_SUPPORT,
                None,
                D3D11_SDK_VERSION,
                Some(&raw mut device),
                None,
                Some(&raw mut context),
            )?;
            let device = device.ok_or("Direct3D gave no device")?;
            let context = context.ok_or("Direct3D gave no context")?;
            let winrt_device: IDirect3DDevice =
                CreateDirect3D11DeviceFromDXGIDevice(&device.cast::<IDXGIDevice>()?)?.cast()?;

            let interop = factory::<GraphicsCaptureItem, IGraphicsCaptureItemInterop>()?;
            let item: GraphicsCaptureItem = interop.CreateForWindow(HWND(window as *mut _))?;
            let pool_size = item.Size()?;
            let pool = Direct3D11CaptureFramePool::CreateFreeThreaded(
                &winrt_device,
                DirectXPixelFormat::B8G8R8A8UIntNormalized,
                2,
                pool_size,
            )?;
            let session = pool.CreateCaptureSession(&item)?;
            session.SetIsCursorCaptureEnabled(true)?;
            // No yellow border round the window, where the system allows it (it does not always).
            let _ = session.SetIsBorderRequired(false);
            session.StartCapture()?;
            Ok(Self {
                device,
                context,
                winrt_device,
                pool,
                session,
                pool_size,
                staging: None,
            })
        }
    }

    /// The newest frame there is, if one came since the last call: the older ones are let go.
    pub fn newest(&mut self) -> Outcome<Option<Frame>> {
        let mut newest = None;
        // `TryGetNextFrame` gives an error when there is none.
        while let Ok(frame) = self.pool.TryGetNextFrame() {
            newest = Some(frame);
        }
        let Some(frame) = newest else { return Ok(None) };
        // SAFETY: the frame's surface is a Direct3D 11 texture of the device made in `start`; the staging texture is
        // mapped for reading only while its rows are copied out.
        unsafe {
            let content = frame.ContentSize()?;
            if content.Width != self.pool_size.Width || content.Height != self.pool_size.Height {
                // The window changed size: the next frames come in its new one.
                self.pool.Recreate(
                    &self.winrt_device,
                    DirectXPixelFormat::B8G8R8A8UIntNormalized,
                    2,
                    content,
                )?;
                self.pool_size = content;
            }
            let access: IDirect3DDxgiInterfaceAccess = frame.Surface()?.cast()?;
            let texture: ID3D11Texture2D = access.GetInterface()?;
            let mut desc = D3D11_TEXTURE2D_DESC::default();
            texture.GetDesc(&raw mut desc);
            let staging = self.staging_for(&desc)?;
            let (from, to): (ID3D11Resource, ID3D11Resource) = (texture.cast()?, staging.cast()?);
            self.context.CopyResource(&to, &from);
            let mut mapped = D3D11_MAPPED_SUBRESOURCE::default();
            self.context.Map(&to, 0, D3D11_MAP_READ, 0, Some(&raw mut mapped))?;
            let width = u32::try_from(content.Width.min(i32::try_from(desc.Width)?))?;
            let height = u32::try_from(content.Height.min(i32::try_from(desc.Height)?))?;
            let row = width as usize * 4;
            let mut bgra = Vec::with_capacity(row * height as usize);
            for y in 0..height as usize {
                let start = mapped.pData.cast::<u8>().add(y * mapped.RowPitch as usize);
                bgra.extend_from_slice(std::slice::from_raw_parts(start, row));
            }
            self.context.Unmap(&to, 0);
            Ok(Some(Frame { width, height, bgra }))
        }
    }

    /// The staging texture for frames of `desc`'s size, made when the size changes.
    fn staging_for(&mut self, desc: &D3D11_TEXTURE2D_DESC) -> Outcome<ID3D11Texture2D> {
        if let Some((texture, width, height)) = &self.staging
            && (*width, *height) == (desc.Width, desc.Height)
        {
            return Ok(texture.clone());
        }
        let mut wanted = *desc;
        wanted.Usage = D3D11_USAGE_STAGING;
        wanted.BindFlags = 0;
        wanted.CPUAccessFlags = D3D11_CPU_ACCESS_READ.0 as u32;
        wanted.MiscFlags = 0;
        let mut texture = None;
        // SAFETY: the description is the frame's own, changed for reading by the processor.
        unsafe {
            self.device
                .CreateTexture2D(&raw const wanted, None, Some(&raw mut texture))?;
        };
        let texture = texture.ok_or("Direct3D gave no texture")?;
        self.staging = Some((texture.clone(), desc.Width, desc.Height));
        Ok(texture)
    }

    /// The window's size when the capture started, in pixels.
    pub fn size(&self) -> (u32, u32) {
        (
            u32::try_from(self.pool_size.Width).unwrap_or(0),
            u32::try_from(self.pool_size.Height).unwrap_or(0),
        )
    }
}

impl Drop for Capture {
    fn drop(&mut self) {
        if let Err(error) = self.session.Close() {
            eprintln!("The capture session did not close: {error}");
        }
        if let Err(error) = self.pool.Close() {
            eprintln!("The capture's frame pool did not close: {error}");
        }
    }
}
