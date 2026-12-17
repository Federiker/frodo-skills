// The local socket's name and its connections: a named pipe on Windows, an abstract or namespaced socket where there
// is one, else a file in the temporary folder.
use std::{io, path::PathBuf};

use interprocess::local_socket::{GenericFilePath, GenericNamespaced, Name, NameType, ToFsName, ToNsName};

/// The socket's name for the app `app_id` and the user `user`: each a name of its own for each user of the computer,
/// and of each session's account, with anything but letters and digits made an underscore.
#[must_use]
pub fn instance_name(app_id: &str, user: &str) -> String {
    let clean = |text: &str| -> String {
        text.chars()
            .map(|c| {
                if c.is_alphanumeric() || c == '.' || c == '-' {
                    c
                } else {
                    '_'
                }
            })
            .collect()
    };
    format!("{}.{}.instance", clean(app_id), clean(user))
}

/// The socket `name` as the system names it.
pub fn socket(name: &str) -> io::Result<Name<'static>> {
    if GenericNamespaced::is_supported() {
        name.to_owned().to_ns_name::<GenericNamespaced>()
    } else {
        let path: PathBuf = std::env::temp_dir().join(format!("{name}.sock"));
        path.into_os_string().to_fs_name::<GenericFilePath>()
    }
}
