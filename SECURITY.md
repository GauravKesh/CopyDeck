# Security & Privacy Policy

## Local-Only Data Model

**CopyDeck** is designed as an offline-first personal data vault:

- **Permissions**: Requests only `storage`, `contextMenus`, `activeTab`, and `scripting` in `manifest.json`. Zero `<all_urls>` or background host permissions—page insertion/autofill runs **only** when you explicitly click **Fill** or pick a field from the right-click context menu.
- **No Network Calls**: The extension makes zero outbound HTTP requests and includes zero analytics, tracking, or telemetry.
- **No Code Injection**: All UI rendering uses safe DOM APIs (`textContent` / `createElement`) with zero `innerHTML` or `eval`.
- **Optional Encrypted Backups**: Supports AES-256-GCM encryption (PBKDF2 SHA-256, 250,000 iterations) via Web Crypto before exporting JSON backups.
- **User-Controlled Backups**: JSON and CSV exports/imports stay strictly on your local machine.

## Reporting a Vulnerability

If you discover a security issue (such as unsafe JSON/CSV import handling, XSS vector, or unintended data exposure), please open a private security advisory on GitHub or report it responsibly before public disclosure.
