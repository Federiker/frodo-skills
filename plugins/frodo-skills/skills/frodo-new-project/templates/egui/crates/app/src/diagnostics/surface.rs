use std::{
    sync::{Arc, Mutex, PoisonError},
    time::Instant,
};

use eframe::{
    egui_wgpu::{SurfaceErrorAction, WgpuConfiguration},
    wgpu::CurrentSurfaceTexture,
};

use crate::diagnostics::{CrashLog, FramesNotShown};

/// What eframe asks of a frame the window's surface could not give.
pub type SurfaceStatusHandler = Arc<dyn Fn(&CurrentSurfaceTexture) -> SurfaceErrorAction + Send + Sync>;

/// eframe's own handling of a frame the window's surface could not give (skipped, the surface configured again, or
/// made again), each kind also written in the log (see [`FramesNotShown`]).
#[must_use]
pub fn surface_status_handler(log: CrashLog) -> SurfaceStatusHandler {
    let standard = WgpuConfiguration::default().on_surface_status;
    let frames = Mutex::new(FramesNotShown::default());
    Arc::new(move |status| {
        let action = standard(status);
        let entry = frames.lock().unwrap_or_else(PoisonError::into_inner).note(
            status_words(status),
            action_words(action),
            Instant::now(),
        );
        if let Some(entry) = entry {
            log.note(&entry);
        }
        action
    })
}

/// A status in words.
#[must_use]
pub fn status_words(status: &CurrentSurfaceTexture) -> &'static str {
    match status {
        CurrentSurfaceTexture::Success(_) | CurrentSurfaceTexture::Suboptimal(_) => "it was given",
        CurrentSurfaceTexture::Timeout => "the surface timed out",
        CurrentSurfaceTexture::Occluded => "the window is hidden",
        CurrentSurfaceTexture::Outdated => "the surface is out of date",
        CurrentSurfaceTexture::Lost => "the surface was lost",
        CurrentSurfaceTexture::Validation => "the surface reported a validation error",
    }
}

/// What was done about it, in words.
#[must_use]
pub fn action_words(action: SurfaceErrorAction) -> &'static str {
    match action {
        SurfaceErrorAction::SkipFrame => "the frame was skipped",
        SurfaceErrorAction::Reconfigure => "the surface was configured again",
        SurfaceErrorAction::RecreateSurface => "the surface was made again",
    }
}
