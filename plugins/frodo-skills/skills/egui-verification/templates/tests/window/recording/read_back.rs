// A video's header and a picture of it read back through Media Foundation's source reader: its picture's size, its
// length and whether the picture shows something (no program beside the tests plays it).
use std::{collections::HashSet, os::windows::ffi::OsStrExt, path::Path, time::Duration};

use windows::{
    Win32::Media::MediaFoundation::{
        IMFAttributes, IMFSample, IMFSourceReader, MF_MT_FRAME_SIZE, MF_MT_MAJOR_TYPE, MF_MT_SUBTYPE, MF_PD_DURATION,
        MF_SOURCE_READER_ENABLE_VIDEO_PROCESSING, MF_SOURCE_READER_FIRST_VIDEO_STREAM, MF_SOURCE_READER_MEDIASOURCE,
        MFCreateAttributes, MFCreateMediaType, MFCreateSourceReaderFromURL, MFMediaType_Video, MFVideoFormat_RGB32,
    },
    core::PCWSTR,
};

use super::encoder::Media;
use crate::outcome::Outcome;

/// What a video says of itself.
#[derive(Debug)]
pub struct Video {
    pub width: u32,
    pub height: u32,
    pub length: Duration,
    /// How many different colours the picture a second in has among its pixels: a blank picture has one.
    pub colours: usize,
}

/// Opens the video at `path` and reads its picture's size and its length, and a picture from its middle.
pub fn read_back(path: &Path) -> Outcome<Video> {
    let _media = Media::start()?;
    let wide: Vec<u16> = path.as_os_str().encode_wide().chain([0]).collect();
    // SAFETY: `wide` is a null-terminated string that lives through the calls; every value is made here or by
    // Media Foundation; the sample's buffer is locked only while it is read; the stream indexes are Media
    // Foundation's own constants (negative as an i32, which the calls take as u32).
    unsafe {
        let mut attributes: Option<IMFAttributes> = None;
        MFCreateAttributes(&raw mut attributes, 1)?;
        let attributes = attributes.ok_or("Media Foundation gave no attributes")?;
        // The reader gives the pictures as plain pixels, not as the encoder keeps them.
        attributes.SetUINT32(&MF_SOURCE_READER_ENABLE_VIDEO_PROCESSING, 1)?;
        let reader: IMFSourceReader = MFCreateSourceReaderFromURL(PCWSTR(wide.as_ptr()), &attributes)?;
        let stream = MF_SOURCE_READER_FIRST_VIDEO_STREAM.0.cast_unsigned();
        let size = reader.GetCurrentMediaType(stream)?.GetUINT64(&MF_MT_FRAME_SIZE)?;
        let length =
            reader.GetPresentationAttribute(MF_SOURCE_READER_MEDIASOURCE.0.cast_unsigned(), &MF_PD_DURATION)?;

        let wanted = MFCreateMediaType()?;
        wanted.SetGUID(&MF_MT_MAJOR_TYPE, &MFMediaType_Video)?;
        wanted.SetGUID(&MF_MT_SUBTYPE, &MFVideoFormat_RGB32)?;
        reader.SetCurrentMediaType(stream, None, &wanted)?;
        // The 30th picture, a second in, or the last there is.
        let mut sample: Option<IMFSample> = None;
        for _ in 0..30 {
            let (mut actual, mut flags, mut at, mut next) = (0, 0, 0, None);
            reader.ReadSample(
                stream,
                0,
                Some(&raw mut actual),
                Some(&raw mut flags),
                Some(&raw mut at),
                Some(&raw mut next),
            )?;
            if next.is_none() {
                break;
            }
            sample = next;
        }
        let sample = sample.ok_or("the video has no picture")?;
        let buffer = sample.ConvertToContiguousBuffer()?;
        let (mut data, mut used) = (std::ptr::null_mut(), 0);
        buffer.Lock(&raw mut data, None, Some(&raw mut used))?;
        let pixels = std::slice::from_raw_parts(data, used as usize);
        let colours = pixels
            .as_chunks::<4>()
            .0
            .iter()
            .step_by(7)
            .map(|p| [p[0], p[1], p[2]])
            .collect::<HashSet<_>>()
            .len();
        buffer.Unlock()?;
        Ok(Video {
            width: (size >> 32) as u32,
            height: (size & 0xffff_ffff) as u32,
            // In hundreds of nanoseconds.
            length: Duration::from_nanos(u64::try_from(&length)? * 100),
            colours,
        })
    }
}
