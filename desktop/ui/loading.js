// Called from the app (Rust) when the server could not start.
window.showError = (message) => {
  const status = document.getElementById("status");
  status.textContent = message;
  status.className = "error";
};
