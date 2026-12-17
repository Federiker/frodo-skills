use std::{fmt, io};

/// Why one %%title%% at a time could not be kept.
#[derive(Debug)]
pub enum Error {
    /// The socket's name cannot be made.
    Name(io::Error),
    /// Another %%title%% is there, and the file could not be handed to it.
    Hand(io::Error),
    /// The file's path is not text, which a message carries.
    NotUnicode,
    /// The socket could not be made to listen on, and no %%title%% answers on it.
    Listen(io::Error),
}

impl fmt::Display for Error {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Name(error) => write!(formatter, "the socket's name cannot be made: {error}"),
            Self::Hand(error) => write!(formatter, "the file could not be handed to the running %%title%%: {error}"),
            Self::NotUnicode => formatter.write_str("the file's path is not text, so it cannot be handed over"),
            Self::Listen(error) => write!(formatter, "%%title%% cannot listen for a second start: {error}"),
        }
    }
}

impl std::error::Error for Error {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Name(error) | Self::Hand(error) | Self::Listen(error) => Some(error),
            Self::NotUnicode => None,
        }
    }
}
