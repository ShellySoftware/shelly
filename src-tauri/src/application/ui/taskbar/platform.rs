use serde::Serialize;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Platform {
    Windows,
    Macos,
    Kde,
    X11,
    Gnome,
    Other
}

impl Platform {
    pub fn current() -> Self {
        if cfg!(windows) {
            return Self::Windows;
        }
        if cfg!(target_os = "macos") {
            return Self::Macos;
        }
        let desktop = std::env::var("XDG_CURRENT_DESKTOP").unwrap_or_default();
        let session = std::env::var("XDG_SESSION_TYPE").unwrap_or_default();
        Self::of_linux(&desktop, &session)
    }

    pub fn of_linux(desktop: &str, session: &str) -> Self {
        let desktops: Vec<String> = desktop.split(':').map(|name| name.trim().to_ascii_uppercase()).collect();
        if desktops.iter().any(|name| name == "GNOME") {
            return Self::Gnome;
        }
        if desktops.iter().any(|name| name == "KDE") {
            return Self::Kde;
        }
        if session.eq_ignore_ascii_case("x11") {
            return Self::X11;
        }
        Self::Other
    }

    pub fn is_ready(self) -> bool {
        self == Self::Windows
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tells_linux_desktops_apart() {
        assert_eq!(Platform::of_linux("ubuntu:GNOME", "wayland"), Platform::Gnome);
        assert_eq!(Platform::of_linux("GNOME", "x11"), Platform::Gnome);
        assert_eq!(Platform::of_linux("KDE", "wayland"), Platform::Kde);
        assert_eq!(Platform::of_linux("XFCE", "x11"), Platform::X11);
        assert_eq!(Platform::of_linux("sway", "wayland"), Platform::Other);
        assert_eq!(Platform::of_linux("", ""), Platform::Other);
    }
}