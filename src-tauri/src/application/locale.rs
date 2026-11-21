#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Language {
    English,
    Russian
}

impl Language {
    pub fn parse(code: &str) -> Option<Self> {
        match code {
            "en" => Some(Self::English),
            "ru" => Some(Self::Russian),
            _ => None
        }
    }

    pub const fn code(self) -> &'static str {
        match self {
            Self::English => "en",
            Self::Russian => "ru"
        }
    }

    pub fn system() -> Self {
        let tag = sys_locale::get_locale().unwrap_or_default().to_lowercase();
        match tag.split(['-', '_']).next() {
            Some("ru" | "uk" | "be") => Self::Russian,
            _ => Self::English
        }
    }

    pub fn stored(stored: Option<&str>) -> Self {
        stored.and_then(Self::parse).unwrap_or_else(Self::system)
    }
}