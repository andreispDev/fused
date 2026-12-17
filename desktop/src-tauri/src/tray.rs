//! The tray icon: closing the window hides it here, so reminders keep coming on time.

use tauri::menu::{CheckMenuItem, Menu, MenuEvent, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIcon, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, Window, WindowEvent, Wry};
use tauri_plugin_autostart::ManagerExt;

const OPEN: &str = "open";
const AUTOSTART: &str = "autostart";
const QUIT: &str = "quit";
/// Passed when Windows starts the app at sign-in: it starts in the tray, without a window.
pub const STARTED_BY_WINDOWS: &str = "--in-tray";

/// Bring the window back from the tray.
pub fn show_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

/// Closing the window only hides it; Quit in the tray menu ends the app.
pub fn hide_on_close(window: &Window, event: &WindowEvent) {
    if let WindowEvent::CloseRequested { api, .. } = event {
        api.prevent_close();
        let _ = window.hide();
    }
}

fn on_menu(app: &AppHandle, event: MenuEvent, autostart: &CheckMenuItem<Wry>) {
    match event.id().as_ref() {
        OPEN => show_window(app),
        AUTOSTART => {
            let launcher = app.autolaunch();
            let turn_on = !launcher.is_enabled().unwrap_or(false);
            let done = if turn_on {
                launcher.enable()
            } else {
                launcher.disable()
            };
            let is_on = if done.is_ok() { turn_on } else { !turn_on };
            let _ = autostart.set_checked(is_on);
        }
        QUIT => app.exit(0),
        _ => {}
    }
}

/// The tray icon and its menu: Open, Start with Windows, Quit.
pub fn create(app: &AppHandle) -> tauri::Result<TrayIcon> {
    let is_on = app.autolaunch().is_enabled().unwrap_or(false);
    let open = MenuItem::with_id(app, OPEN, "Open Train of Thoughts", true, None::<&str>)?;
    let autostart = CheckMenuItem::with_id(
        app,
        AUTOSTART,
        "Start with Windows",
        true,
        is_on,
        None::<&str>,
    )?;
    let quit = MenuItem::with_id(app, QUIT, "Quit", true, None::<&str>)?;
    let line = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&open, &autostart, &line, &quit])?;
    let mut tray = TrayIconBuilder::with_id("main")
        .tooltip("Train of Thoughts")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(move |app, event| on_menu(app, event, &autostart))
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_window(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)
}
