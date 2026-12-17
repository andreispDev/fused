//! The desktop window: starts the bundled local server, shows the app when it is ready,
//! keeps running in the tray for reminders, and stops the server when the app quits.

// No console window next to the app in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs::{self, File};
use std::net::{Ipv4Addr, SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};

use tauri::{AppHandle, Manager, RunEvent, Url, WebviewWindow};
use tauri_plugin_autostart::MacosLauncher;

mod reminders;
mod tray;

/// Fixed, so the screens keep one web address and with it their saved choices (theme, layout).
const PORT: u16 = 47_723;
const STARTUP_TIMEOUT: Duration = Duration::from_secs(90);
const POLL_EVERY: Duration = Duration::from_millis(200);
const CONNECT_TIMEOUT: Duration = Duration::from_millis(200);
const BACKEND_EXE: &str = "backend/train-of-thoughts-backend.exe";
const LOG_FILE: &str = "backend.log";

/// The running server, so it can be stopped when the app exits.
struct Backend(Mutex<Option<Child>>);

fn server_address() -> SocketAddr {
    SocketAddr::from((Ipv4Addr::LOCALHOST, PORT))
}

fn server_is_listening() -> bool {
    TcpStream::connect_timeout(&server_address(), CONNECT_TIMEOUT).is_ok()
}

/// Start the server hidden, logging to a file in the data folder.
fn start_backend(exe: &Path, data_dir: &Path) -> std::io::Result<Child> {
    fs::create_dir_all(data_dir)?;
    let log = File::create(data_dir.join(LOG_FILE))?;
    let mut command = Command::new(exe);
    command
        .args(["--port", &PORT.to_string(), "--exit-with-parent"])
        .env("DATA_DIR", data_dir)
        // The tray shows reminders, so the page doesn't show them twice.
        .env("DESKTOP", "1")
        .current_dir(data_dir)
        // The server stops when this pipe closes, so it never outlives the app (even a crash).
        .stdin(Stdio::piped())
        .stdout(log.try_clone()?)
        .stderr(log);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    command.spawn()
}

/// Show a message on the loading page instead of "Starting…".
fn show_error(window: &WebviewWindow, message: &str) {
    let text = serde_json::to_string(message).unwrap_or_default();
    let _ = window.eval(format!("window.showError({text})"));
}

fn backend_exited(app: &AppHandle) -> bool {
    let state = app.state::<Backend>();
    let Ok(mut child) = state.0.lock() else {
        return true;
    };
    child
        .as_mut()
        .is_none_or(|c| !matches!(c.try_wait(), Ok(None)))
}

/// Wait until the server answers, then open the app; report a crash or a timeout.
fn open_when_ready(app: &AppHandle, window: &WebviewWindow, log: &Path) {
    let started = Instant::now();
    while !server_is_listening() {
        let exited = backend_exited(app);
        if exited || started.elapsed() > STARTUP_TIMEOUT {
            let reason = if exited {
                "stopped"
            } else {
                "took too long to start"
            };
            let details = format!("Details are in {}", log.display());
            show_error(
                window,
                &format!("The app's local server {reason}.\n{details}"),
            );
            return;
        }
        thread::sleep(POLL_EVERY);
    }
    let url = Url::parse(&format!("http://{}/", server_address())).expect("valid URL");
    let _ = window.navigate(url);
    reminders::watch(app.clone(), server_address());
}

/// Start the server and wait for it in the background.
fn start(app: &AppHandle, window: WebviewWindow) -> Result<(), Box<dyn std::error::Error>> {
    if server_is_listening() {
        return Err(format!(
            "Train of Thoughts is already open (look for its icon in the tray), or another \
             program uses port {PORT}.\nQuit it and start the app again."
        )
        .into());
    }
    let data_dir: PathBuf = app.path().app_local_data_dir()?;
    let exe = app.path().resource_dir()?.join(BACKEND_EXE);
    let child = start_backend(&exe, &data_dir)?;
    *app.state::<Backend>()
        .0
        .lock()
        .map_err(|_| "lock poisoned")? = Some(child);
    let app = app.clone();
    let log = data_dir.join(LOG_FILE);
    thread::spawn(move || open_when_ready(&app, &window, &log));
    Ok(())
}

fn setup(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let window = app.get_webview_window("main").ok_or("no main window")?;
    tray::create(app)?;
    if std::env::args().any(|arg| arg == tray::STARTED_BY_WINDOWS) {
        window.hide()?;
    }
    if let Err(error) = start(app, window.clone()) {
        show_error(
            &window,
            &format!("Train of Thoughts could not start.\n{error}"),
        );
    }
    Ok(())
}

fn stop_backend(app: &AppHandle) {
    if let Ok(mut child) = app.state::<Backend>().0.lock() {
        if let Some(mut child) = child.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init()) // the folder picker of a project's folder
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec![tray::STARTED_BY_WINDOWS]),
        ))
        .manage(Backend(Mutex::new(None)))
        .on_window_event(tray::hide_on_close)
        .setup(|app| setup(app.handle()))
        .build(tauri::generate_context!())
        .expect("error while building the app")
        .run(|app, event| {
            if let RunEvent::Exit = event {
                stop_backend(app);
            }
        });
}
