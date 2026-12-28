# Contributing to CopyDeck

Thank you for helping improve **CopyDeck**! This project is intentionally lightweight, privacy-first, and dependency-free.

> **Branch Policy:** Always branch from **`dev`** and open all Pull Requests against **`dev`** (never directly into `main`).

## Architecture

- `manifest.json` — Chrome Extension Manifest V3 configuration (`storage`, `contextMenus`, `activeTab`, `scripting`).
- `src/schema.js` — Profile schema, normalization/migration, template rendering, Universal Index builder, and synonym search (`MyDataCore`).
- `src/crypto.js` — Web Crypto `AES-256-GCM` & `PBKDF2-SHA256` encrypted backup module (`CopyDeckCrypto`).
- `src/storage.js` — Local multi-profile persistence (`chrome.storage.local` with `localStorage` fallback), JSON/CSV serialization, and custom-key organizer (`MyDataStorage`).
- `src/autofill.js` — Form field matcher and webpage / Google Forms autofill injector (`CopyDeckAutofill`).
- `src/ai_helpers.js` — Offline AI Context Pack builder and job description keyword matcher (`CopyDeckAiHelpers`).
- `src/background.js` — Context menu registration (`CopyDeck — Paste Field`) and active-field insertion handler.
- `src/popup.html` / `src/popup.css` / `src/popup.js` — Universal Index popup (`500px`), full-tab editor, expanded grid view, light/dark themes, and clipboard copy UI.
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

1. Fork the repo and sync the `dev` branch (`git checkout dev && git pull origin dev`).
2. Create a focused feature/fix branch from `dev` (`git checkout -b feat/my-change`).
3. Run `npm test`, `npm run check`, and `npm run package` and confirm all checks pass.
4. Reload the unpacked extension in Chrome and verify the popup (`500px`), full-tab (`?full=1`), and expanded grid views in both Light and Dark themes.
5. Push your branch to your fork and open a Pull Request targeting the **`dev`** branch (**do not open PRs directly into `main`**).
