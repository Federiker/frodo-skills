use std::fmt;

/// Why a greeting could not be made.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum GreetingError {
    /// The name was empty or only whitespace.
    EmptyName,
}

impl fmt::Display for GreetingError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::EmptyName => formatter.write_str("a name is needed"),
        }
    }
}

impl std::error::Error for GreetingError {}

/// The greeting for a name: the scaffold's sample, to be replaced by the project's first real code.
///
/// # Errors
///
/// [`GreetingError::EmptyName`] when the name is empty or only whitespace.
pub fn greeting(name: &str) -> Result<String, GreetingError> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err(GreetingError::EmptyName);
    }
    Ok(format!("Hello, {trimmed}!"))
}
