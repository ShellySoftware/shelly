use reqwest::Url;

const DEFAULT_PORT: u16 = 3100;

pub fn normalize(input: &str) -> Option<Url> {
    let input = input.trim().trim_end_matches('/');
    if input.is_empty() || input.contains(char::is_whitespace) {
        return None;
    }
    let has_scheme = input.contains("://");
    let mut url = Url::parse(&if has_scheme { input.to_string() } else { format!("http://{input}") }).ok()?;
    let is_plain = matches!(url.scheme(), "http" | "https") && url.host_str().is_some();
    if !is_plain || !url.username().is_empty() || url.password().is_some() || url.query().is_some() || url.fragment().is_some() {
        return None;
    }
    if !matches!(url.path(), "" | "/") {
        return None;
    }
    if !has_scheme && url.port().is_none() {
        url.set_port(Some(DEFAULT_PORT)).ok()?;
    }
    url.set_path("");
    Some(url)
}

pub fn origin(url: &Url) -> String {
    url.as_str().trim_end_matches('/').to_string()
}

pub fn socket_url(url: &Url) -> String {
    let scheme = if url.scheme() == "https" { "wss" } else { "ws" };
    format!("{scheme}{}/api/ws", &origin(url)[url.scheme().len()..])
}

#[cfg(test)]
mod tests {
    use super::*;

    fn normalized(input: &str) -> Option<String> {
        normalize(input).map(|url| origin(&url))
    }

    #[test]
    fn accepts_addresses_people_type() {
        assert_eq!(normalized("192.168.1.10").as_deref(), Some("http://192.168.1.10:3100"));
        assert_eq!(normalized("192.168.1.10:3200").as_deref(), Some("http://192.168.1.10:3200"));
        assert_eq!(normalized("shelly.tail1234.ts.net").as_deref(), Some("http://shelly.tail1234.ts.net:3100"));
        assert_eq!(normalized("https://home.example.com/").as_deref(), Some("https://home.example.com"));
        assert_eq!(normalized(" http://localhost:3100 ").as_deref(), Some("http://localhost:3100"));
    }

    #[test]
    fn refuses_anything_else() {
        assert_eq!(normalized(""), None);
        assert_eq!(normalized("ftp://host"), None);
        assert_eq!(normalized("http://user:pass@host"), None);
        assert_eq!(normalized("http://host/api"), None);
        assert_eq!(normalized("http://host?x=1"), None);
        assert_eq!(normalized("two words"), None);
    }

    #[test]
    fn builds_the_socket_address() {
        assert_eq!(socket_url(&normalize("192.168.1.10").unwrap()), "ws://192.168.1.10:3100/api/ws");
        assert_eq!(socket_url(&normalize("https://home.example.com").unwrap()), "wss://home.example.com/api/ws");
    }
}