export function showToast(message, type = "success") {
  const containerId = "toast-container";
  let container = document.getElementById(containerId);

  if (!container) {
    container = document.createElement("div");
    container.id = containerId;
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;

  const icon = document.createElement("span");
  icon.className = "material-icons";
  icon.textContent =
    type === "success" ? "check_circle" :
    type === "error" ? "error" :
    type === "warning" ? "warning" : "info";

  const text = document.createElement("span");
  text.textContent = message;

  // const closeBtn = document.createElement("button");
  // closeBtn.className = "close-btn";
  // closeBtn.innerHTML = "&times;";
  // closeBtn.onclick = () => container.removeChild(toast);

  toast.appendChild(icon);
  toast.appendChild(text);
  // toast.appendChild(closeBtn);
  container.appendChild(toast);

  // Auto remove after 5s
  setTimeout(() => {
    if (container.contains(toast)) {
      toast.style.animation = "fadeOut 0.3s forwards";
      setTimeout(() => toast.remove(), 300);
    }
  }, 5000);
}
