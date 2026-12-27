# Contributing to MyData

Thank you for helping improve **MyData**! This project is intentionally lightweight, privacy-first, and dependency-free.

## Architecture

- `manifest.json` — Chrome Extension Manifest V3 configuration (`storage` permission only).
- `src/schema.js` — Pure profile schema, normalization/migration, template rendering, Universal Index builder, and search filtering (`MyDataCore`).
- `src/storage.js` — Local persistence (`chrome.storage.local` with `localStorage` fallback) and JSON backup import/export (`MyDataStorage`).
- `src/popup.html` / `src/popup.css` / `src/popup.js` — Universal Index popup, full-tab editor, light/dark themes, and clipboard copy UI.
- `tests/schema.test.js` — Node built-in test suite (`node:test`).

## Development Setup

1. Clone the repository.
2. Open `chrome://extensions` (Chrome, Brave, Arc, or Edge) and turn on **Developer mode**.
3. Click **Load unpacked** and select the repository root folder.
4. After editing files under `src/`, click the **Reload** icon on the extension card in `chrome://extensions`.

## Running Checks

```bash
npm test
npm run check
```

## Code & Security Guidelines

- **Zero runtime dependencies**: Keep the extension build-free and vanilla JS/CSS/HTML so anyone can audit and load it directly.
- **Strict CSP & XSS safety**: Never use `innerHTML`, `eval`, or inline `<script>` tags. Render user-provided text via `textContent` and DOM element builders.
- **Minimal permissions**: Do not add host permissions, network calls, or telemetry.
- **Backward compatibility**: Update `normalizeProfile` in `src/schema.js` whenever adding fields so existing exported JSON backups migrate cleanly.
- **Tests**: Add or update unit tests in `tests/schema.test.js` for any schema, indexing, search, or backup changes.

## Submitting a Pull Request

1. Fork the repo and create a focused branch.
2. Run `npm test` and `npm run check` and confirm all checks pass.
3. Reload the unpacked extension in Chrome and verify both the popup (`452px`) and full-tab (`?full=1`) views in Light and Dark themes.
4. Open a pull request describing what changed and why.
