use tauri::WebviewWindow;

#[cfg(all(windows, not(debug_assertions)))]
fn disable_browser_defaults(window: &WebviewWindow) {
    use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2Settings3;
    use windows_core::Interface;

    let _ = window.with_webview(|webview| unsafe {
        let Ok(core) = webview.controller().CoreWebView2() else { return };
        let Ok(settings) = core.Settings() else { return };
        let _ = settings.SetAreDefaultContextMenusEnabled(false);
        let Ok(settings) = settings.cast::<ICoreWebView2Settings3>() else { return };
        let _ = settings.SetAreBrowserAcceleratorKeysEnabled(false);
    });
}

pub fn lock(window: &WebviewWindow) {
    #[cfg(all(windows, not(debug_assertions)))]
    disable_browser_defaults(window);
    #[cfg(not(all(windows, not(debug_assertions))))]
    let _ = window;
}