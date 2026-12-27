# Security & Privacy Policy

## Local-Only Data Model

**MyData** is designed as an offline-first personal data vault:

- **Permissions**: Requests only `storage` (`chrome.storage.local`) in `manifest.json`. No `<all_urls>`, `tabs` read, `cookies`, or remote host permissions.
- **No Network Calls**: The extension makes zero outbound HTTP requests and includes zero analytics, tracking, or telemetry.
- **No Code Injection**: All UI rendering uses safe DOM APIs (`textContent` / `createElement`) with zero `innerHTML` or `eval`.
- **User-Controlled Backups**: JSON exports and imports stay strictly on your local machine.

## Reporting a Vulnerability

If you discover a security issue (such as unsafe JSON import handling, XSS vector, or unintended data exposure), please open a private security advisory on GitHub or report it responsibly before public disclosure.
