// What the app costs the computer: its processor time and memory, as the system counts them.
use std::{process::Command, time::Duration};

use crate::{app::App, outcome::Outcome};

/// What a process has used and holds.
#[derive(Clone, Copy, Debug)]
pub struct Cost {
    /// Its processor time since it started.
    pub processor: Duration,
    /// The memory only it holds, in megabytes.
    pub memory: f64,
}

impl App {
    /// What the app's own process has cost so far, as Windows counts it.
    pub fn cost(&self) -> Outcome<Cost> {
        let ask = format!(
            "$p = Get-Process -Id {}; '{{0:F0}} {{1}}' -f $p.TotalProcessorTime.TotalMilliseconds, \
             $p.PrivateMemorySize64",
            self.id()
        );
        let said = Command::new("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", &ask])
            .output()?;
        let said = String::from_utf8_lossy(&said.stdout).trim().to_owned();
        let (processor, memory) = said
            .split_once(' ')
            .ok_or_else(|| format!("Windows did not say what the process costs: “{said}”"))?;
        Ok(Cost {
            processor: Duration::from_millis(processor.parse()?),
            memory: memory.parse::<f64>()? / (1024.0 * 1024.0),
        })
    }
}
