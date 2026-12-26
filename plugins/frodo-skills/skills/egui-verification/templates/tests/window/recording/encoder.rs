// Media Foundation's H.264 encoder through its sink writer: BGRA frames in, an MP4 out. The sink writer puts the
// colour converter before the encoder itself, so frames go in as the capture gives them.
use std::{os::windows::ffi::OsStrExt, path::Path, time::Duration};

use windows::{
    Win32::Media::MediaFoundation::{
        IMFMediaType, IMFSinkWriter, MF_MT_AVG_BITRATE, MF_MT_DEFAULT_STRIDE, MF_MT_FRAME_RATE, MF_MT_FRAME_SIZE,
        MF_MT_INTERLACE_MODE, MF_MT_MAJOR_TYPE, MF_MT_PIXEL_ASPECT_RATIO, MF_MT_SUBTYPE, MF_VERSION, MFCreateMediaType,
        MFCreateMemoryBuffer, MFCreateSample, MFCreateSinkWriterFromURL, MFMediaType_Video, MFSTARTUP_FULL, MFShutdown,
        MFStartup, MFVideoFormat_H264, MFVideoFormat_RGB32, MFVideoInterlace_Progressive,
    },
    core::PCWSTR,
};

use crate::outcome::Outcome;

/// Frames in a second.
pub const FRAME_RATE: u32 = 30;

/// The video's bits in a second: a window's flat colours and text need far less than a film's.
const BIT_RATE: u32 = 6_000_000;

/// Media Foundation started, and shut down again when dropped.
pub struct Media;

impl Media {
    pub fn start() -> Outcome<Self> {
        // SAFETY: MFStartup may be called by any thread, and is paired with the MFShutdown of the drop.
        unsafe { MFStartup(MF_VERSION, MFSTARTUP_FULL)? };
        Ok(Self)
    }
}

impl Drop for Media {
    fn drop(&mut self) {
        // SAFETY: pairs the start.
        if let Err(error) = unsafe { MFShutdown() } {
            eprintln!("Media Foundation did not shut down: {error}");
        }
    }
}

/// The MP4 being written.
pub struct Encoder {
    writer: IMFSinkWriter,
    width: u32,
    height: u32,
    finished: bool,
    /// Last: Media Foundation stays started while the user is alive.
    _media: Media,
}

impl Encoder {
    /// Starts an MP4 at `path` of `width` by `height` pixels (even), at `FRAME_RATE`.
    pub fn create(path: &Path, width: u32, height: u32) -> Outcome<Self> {
        let media = Media::start()?;
        let wide: Vec<u16> = path.as_os_str().encode_wide().chain([0]).collect();
        // SAFETY: `wide` is a null-terminated string that lives through the call; the types are made here and valid.
        let writer = unsafe {
            let writer = MFCreateSinkWriterFromURL(PCWSTR(wide.as_ptr()), None, None)?;
            let out = video_type(width, height)?;
            out.SetGUID(&MF_MT_SUBTYPE, &MFVideoFormat_H264)?;
            out.SetUINT32(&MF_MT_AVG_BITRATE, BIT_RATE)?;
            let stream = writer.AddStream(&out)?;
            let input = video_type(width, height)?;
            input.SetGUID(&MF_MT_SUBTYPE, &MFVideoFormat_RGB32)?;
            // Positive: the rows run from the top, as the capture's do.
            input.SetUINT32(&MF_MT_DEFAULT_STRIDE, width * 4)?;
            writer.SetInputMediaType(stream, &input, None)?;
            writer.BeginWriting()?;
            writer
        };
        Ok(Self {
            writer,
            width,
            height,
            finished: false,
            _media: media,
        })
    }

    /// Adds a frame (`width * height * 4` bytes of BGRA, the rows from the top) shown at `at` from the start, for one
    /// frame's time.
    pub fn write(&self, bgra: &[u8], at: Duration) -> Outcome {
        let length = u32::try_from(bgra.len())?;
        if u64::from(length) != u64::from(self.width) * u64::from(self.height) * 4 {
            return Err(format!(
                "a frame of {length} bytes is not {} by {} pixels",
                self.width, self.height
            )
            .into());
        }
        // SAFETY: the buffer is locked while it is written, with room for `length` bytes, then unlocked.
        unsafe {
            let buffer = MFCreateMemoryBuffer(length)?;
            let mut data = std::ptr::null_mut();
            buffer.Lock(&raw mut data, None, None)?;
            std::ptr::copy_nonoverlapping(bgra.as_ptr(), data, bgra.len());
            buffer.Unlock()?;
            buffer.SetCurrentLength(length)?;
            let sample = MFCreateSample()?;
            sample.AddBuffer(&buffer)?;
            sample.SetSampleTime(hundred_nanoseconds(at))?;
            sample.SetSampleDuration(10_000_000 / i64::from(FRAME_RATE))?;
            self.writer.WriteSample(0, &sample)?;
        }
        Ok(())
    }

    /// Ends the file, which plays only after this.
    pub fn finish(mut self) -> Outcome {
        self.finished = true;
        // SAFETY: the user is valid and has begun writing.
        unsafe { self.writer.Finalize()? };
        Ok(())
    }
}

impl Drop for Encoder {
    fn drop(&mut self) {
        if !self.finished {
            // SAFETY: as in `finish`; a file left unfinished does not play.
            if let Err(error) = unsafe { self.writer.Finalize() } {
                eprintln!("The video could not be finished: {error}");
            }
        }
    }
}

/// A video type of the size and rate, its subtype left to the caller.
fn video_type(width: u32, height: u32) -> Outcome<IMFMediaType> {
    // SAFETY: plain Media Foundation attribute calls on a type made here.
    unsafe {
        let kind = MFCreateMediaType()?;
        kind.SetGUID(&MF_MT_MAJOR_TYPE, &MFMediaType_Video)?;
        kind.SetUINT32(&MF_MT_INTERLACE_MODE, MFVideoInterlace_Progressive.0 as u32)?;
        kind.SetUINT64(&MF_MT_FRAME_SIZE, pair(width, height))?;
        kind.SetUINT64(&MF_MT_FRAME_RATE, pair(FRAME_RATE, 1))?;
        kind.SetUINT64(&MF_MT_PIXEL_ASPECT_RATIO, pair(1, 1))?;
        Ok(kind)
    }
}

/// Two numbers in one attribute, as Media Foundation packs a size or a rate.
fn pair(high: u32, low: u32) -> u64 {
    u64::from(high) << 32 | u64::from(low)
}

/// A time in the hundreds of nanoseconds Media Foundation counts in.
fn hundred_nanoseconds(time: Duration) -> i64 {
    i64::try_from(time.as_nanos() / 100).unwrap_or(i64::MAX)
}
