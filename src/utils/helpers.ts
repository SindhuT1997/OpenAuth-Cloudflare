export function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function sendBrevoEmail(apiKey: string, fromEmail: string, toEmail: string, subject: string, htmlContent: string, textContent?: string) {
  const API_URL = "https://api.brevo.com/v3/smtp/email";

  const body = {
    sender: { email: fromEmail },
    to: [{ email: toEmail }],
    subject: subject,
    htmlContent: htmlContent,
    textContent: textContent || "",
  };

  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Brevo API error ${res.status}: ${errorText}`);
  }

  return await res.json();
}

export function showMessage(message: string, type: 'success' | 'error' | 'info'): void {
    const existingMessage = document.querySelector('.main-message-container');
    if (existingMessage) existingMessage.remove();

    const container = document.createElement('div');
    container.className = `main-message-container ${type === 'error' ? 'error-message' : type === 'success' ? 'success-message' : 'info-message'}`;
    container.textContent = message;

    const main = document.querySelector('main');
    if (main) {
        main.prepend(container);
    }

    setTimeout(() => container.remove(), 5000);
}
