//! Asks the local server for due reminders and shows them as Windows notifications.
//!
//! The server decides what is due (it keeps reminders in its database), so a reminder whose time
//! passed while the app was quit comes at the next start, marked missed.

use std::io::{Read, Write};
use std::net::{SocketAddr, TcpStream};
use std::thread;
use std::time::Duration;

use serde_json::Value;
use tauri::AppHandle;
use tauri_plugin_notification::NotificationExt;

const ASK_EVERY: Duration = Duration::from_secs(20);
const TIMEOUT: Duration = Duration::from_secs(5);

/// One plain HTTP request to the local server; returns the body of a 2xx reply.
fn request(address: SocketAddr, method: &str, path: &str) -> Option<String> {
    let mut stream = TcpStream::connect_timeout(&address, TIMEOUT).ok()?;
    stream.set_read_timeout(Some(TIMEOUT)).ok()?;
    let head = format!(
        "{method} {path} HTTP/1.1\r\nHost: {address}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
    );
    stream.write_all(head.as_bytes()).ok()?;
    let mut reply = String::new();
    stream.read_to_string(&mut reply).ok()?;
    let (status, body) = reply.split_once("\r\n\r\n")?;
    let is_ok = status
        .split(' ')
        .nth(1)
        .is_some_and(|code| code.starts_with('2'));
    is_ok.then(|| body.to_string())
}

fn show(app: &AppHandle, reminder: &Value) {
    let title = reminder["title"].as_str().unwrap_or("A task is due");
    let heading = if reminder["missed"].as_bool() == Some(true) {
        "Missed reminder"
    } else {
        "Reminder"
    };
    let _ = app
        .notification()
        .builder()
        .title(heading)
        .body(title)
        .show();
}

fn show_due(app: &AppHandle, address: SocketAddr) {
    let Some(body) = request(address, "GET", "/api/reminders/due") else {
        return;
    };
    let Ok(Value::Array(due)) = serde_json::from_str::<Value>(&body) else {
        return;
    };
    for reminder in &due {
        let Some(id) = reminder["task_id"].as_str() else {
            continue;
        };
        show(app, reminder);
        request(address, "POST", &format!("/api/reminders/{id}/shown"));
    }
}

/// Check for due reminders now and every few seconds, for as long as the app runs.
pub fn watch(app: AppHandle, address: SocketAddr) {
    thread::spawn(move || loop {
        show_due(&app, address);
        thread::sleep(ASK_EVERY);
    });
}
