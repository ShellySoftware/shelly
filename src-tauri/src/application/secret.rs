use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};


#[cfg(not(target_os = "linux"))]
mod system {
    use std::sync::mpsc;
    use std::thread;
    use std::time::Duration;

    const SERVICE: &str = "app.shelly.desktop";
    const KEYRING_WAIT: Duration = Duration::from_secs(3);

    fn with_keyring<T: Send + 'static>(
        account: &'static str,
        action: impl FnOnce(keyring::Entry) -> T + Send + 'static,
        on_late: impl FnOnce(T) + Send + 'static
    ) -> Option<T> {
        let entry = keyring::Entry::new(SERVICE, account).ok()?;
        let (sender, receiver) = mpsc::channel();
        thread::spawn(move || {
            if let Err(mpsc::SendError(late)) = sender.send(action(entry)) {
                on_late(late);
            }
        });
        receiver.recv_timeout(KEYRING_WAIT).ok()
    }

    fn read(entry: keyring::Entry) -> Result<Option<String>, ()> {
        match entry.get_password() {
            Ok(secret) => Ok(Some(secret)),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(_) => Err(())
        }
    }

    pub fn get(account: &'static str, on_late: impl FnOnce(Option<String>) + Send + 'static) -> Result<Option<String>, ()> {
        with_keyring(account, read, |late| {
            if let Ok(secret) = late {
                on_late(secret);
            }
        })
        .unwrap_or(Err(()))
    }

    pub fn set(account: &'static str, secret: &str) -> bool {
        let secret = secret.to_string();
        with_keyring(account, move |entry| entry.set_password(&secret).is_ok(), |_| {}) == Some(true)
    }

    pub fn delete(account: &'static str) {
        with_keyring(
            account,
            |entry| {
                let _ = entry.delete_credential();
            },
            |_| {}
        );
    }
}

pub struct DeviceSecret {
    file_name: &'static str,
    #[cfg_attr(target_os = "linux", allow(dead_code))]
    account: &'static str,
    cached: Mutex<Option<Option<String>>>
}

impl DeviceSecret {
    pub const fn new(file_name: &'static str, account: &'static str) -> Self {
        Self { file_name, account, cached: Mutex::new(None) }
    }

    fn file_path(&self, data_dir: &Path) -> PathBuf {
        data_dir.join(self.file_name)
    }

    fn remember(&self, secret: Option<String>) -> Option<String> {
        *self.cached.lock().unwrap_or_else(PoisonError::into_inner) = Some(secret.clone());
        secret
    }

    #[cfg(not(target_os = "linux"))]
    fn remember_late(&self, secret: Option<String>) {
        let mut cached = self.cached.lock().unwrap_or_else(PoisonError::into_inner);
        if cached.is_none() {
            *cached = Some(secret);
        }
    }

    fn read_file(&self, data_dir: &Path) -> Option<String> {
        #[cfg(unix)]
        let _ = make_private(&self.file_path(data_dir));
        fs::read_to_string(self.file_path(data_dir)).ok().map(|secret| secret.trim().to_string()).filter(|secret| !secret.is_empty())
    }

    pub fn load(&'static self, data_dir: &Path) -> Option<String> {
        if let Some(cached) = self.cached.lock().unwrap_or_else(PoisonError::into_inner).clone() {
            return cached;
        }
        let secret = self.read_file(data_dir);
        #[cfg(not(target_os = "linux"))]
        if secret.is_none() {
            return system::get(self.account, |late| self.remember_late(late)).ok().and_then(|secret| self.remember(secret));
        }
        self.remember(secret)
    }

    pub fn store(&self, data_dir: &Path, secret: &str) -> Result<(), String> {
        #[cfg(not(target_os = "linux"))]
        if system::set(self.account, secret) {
            let _ = fs::remove_file(self.file_path(data_dir));
            self.remember(Some(secret.to_string()));
            return Ok(());
        }
        write_private(&self.file_path(data_dir), secret)?;
        self.remember(Some(secret.to_string()));
        Ok(())
    }

    pub fn delete(&self, data_dir: &Path) {
        #[cfg(not(target_os = "linux"))]
        system::delete(self.account);
        let _ = fs::remove_file(self.file_path(data_dir));
        self.remember(None);
    }
}

#[cfg(unix)]
fn make_private(path: &Path) -> std::io::Result<()> {
    use std::os::unix::fs::PermissionsExt;
    if fs::metadata(path)?.permissions().mode() & 0o077 != 0 {
        fs::set_permissions(path, fs::Permissions::from_mode(0o600))?;
    }
    Ok(())
}

fn write_private(path: &Path, secret: &str) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    #[cfg(unix)]
    {
        use std::io::Write;
        use std::os::unix::fs::OpenOptionsExt;
        let mut file = fs::OpenOptions::new()
            .write(true)
            .create(true)
            .truncate(true)
            .mode(0o600)
            .open(path)
            .map_err(|error| error.to_string())?;
        make_private(path).map_err(|error| error.to_string())?;
        file.write_all(secret.as_bytes()).map_err(|error| error.to_string())
    }
    #[cfg(not(unix))]
    {
        fs::write(path, secret).map_err(|error| error.to_string())
    }
}

#[cfg(all(test, unix))]
mod tests {
    use super::*;
    use std::os::unix::fs::PermissionsExt;

    #[test]
    fn rewriting_an_open_file_makes_it_private() {
        let dir = std::env::temp_dir().join(format!("shelly-secret-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let path = dir.join("secret");
        fs::write(&path, "old").unwrap();
        fs::set_permissions(&path, fs::Permissions::from_mode(0o644)).unwrap();
        write_private(&path, "new").unwrap();
        assert_eq!(fs::metadata(&path).unwrap().permissions().mode() & 0o777, 0o600);
        assert_eq!(fs::read_to_string(&path).unwrap(), "new");
        fs::set_permissions(&path, fs::Permissions::from_mode(0o666)).unwrap();
        make_private(&path).unwrap();
        assert_eq!(fs::metadata(&path).unwrap().permissions().mode() & 0o777, 0o600);
        let _ = fs::remove_dir_all(&dir);
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn a_secret_is_read_from_disk_once_and_kept_in_memory() {
        static SECRET: DeviceSecret = DeviceSecret::new("test-secret", "test");
        let dir = std::env::temp_dir().join(format!("shelly-secret-cache-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        SECRET.store(&dir, "first").unwrap();
        let path = dir.join("test-secret");
        assert_eq!(fs::read_to_string(&path).unwrap(), "first");
        assert_eq!(fs::metadata(&path).unwrap().permissions().mode() & 0o777, 0o600);
        fs::write(&path, "changed on disk").unwrap();
        assert_eq!(SECRET.load(&dir).as_deref(), Some("first"));
        SECRET.delete(&dir);
        assert!(!path.exists());
        assert_eq!(SECRET.load(&dir), None);
        let _ = fs::remove_dir_all(&dir);
    }
}