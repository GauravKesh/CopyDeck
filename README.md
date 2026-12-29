# CopyDeck

**Stop typing the same details on every job form.**

CopyDeck is an offline-first Chrome extension (Manifest V3) that stores your personal, education, work experience, skills, links, and application answers locally in a searchable **Universal Index** — ready to copy in one click, autofill into forms, or paste from the right-click menu.

[![Download Latest Release](https://img.shields.io/badge/Download-Releases_Page-007aff?style=for-the-badge&logo=googlechrome&logoColor=white)](https://github.com/GauravKesh/CopyDeck/releases)
[![Latest Release](https://img.shields.io/github/v/release/GauravKesh/CopyDeck?style=for-the-badge&color=34c759&label=Latest)](https://github.com/GauravKesh/CopyDeck/releases/latest)

---

## Table of Contents

- [Why Use CopyDeck?](#why-use-copydeck)
- [Screenshots](#screenshots)
- [Quick Install (30 Seconds)](#quick-install-30-seconds)
- [Core Features](#core-features)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Data Sections & Custom Fields](#data-sections--custom-fields)
- [JSON & Excel/CSV Import, Copy-Paste & Editing](#json--excelcsv-import-copy-paste--editing)
- [Security & Privacy](#security--privacy)
- [Project Structure](#project-structure)
- [Development & Releasing](#development--releasing)
- [Contributing & License](#contributing--license)

---

## Why Use CopyDeck?

- **Universal Search & One-Click Copy** — Search by field, synonym, or keyword (like `LinkedIn`, `10th`, `CGPA`, `cell`, or `skills`) and copy any single line or an entire section card (`Copy All`) in one click.
- **1-Click Form Autofill & Right-Click Paste** — Click the **Fill** wand icon to populate empty form fields (including Google Forms), or right-click any text box and choose **CopyDeck — Paste Field**.
- **100% Local & Zero Accounts** — No backend, no analytics, no internet connection required, and zero third-party runtime dependencies.
- **Flexible Views** — Works as a compact toolbar popup, a full browser tab (`↗`), or a full-page **Expand** multi-column grid view with header search and light/dark themes.

---

## Screenshots

### Full-Page Expanded Grid View (Universal Index)
![CopyDeck Full-Page Expanded Grid View](docs/screenshots/full-grid-index.jpg)

### Compact Chrome Popup (One-Click Copy)
![CopyDeck Compact Toolbar Popup](docs/screenshots/popup-index.jpg)

### Full-Tab Profile Editor
![CopyDeck Profile Editor](docs/screenshots/edit-profile.jpg)

### Applied Jobs Tracker
![CopyDeck Applied Jobs Tracker](docs/screenshots/applied-tracker.png)

---

## Quick Install (30 Seconds)

### For Users (Recommended)
1. Download **`copydeck-extension.zip`** from the [Releases](../../releases) page (built from stable **`main`** releases) and unzip it.
   - Or clone the stable branch directly: `git clone -b main https://github.com/GauravKesh/CopyDeck.git`
2. Open **`chrome://extensions`** in Chrome, Brave, Arc, or Edge.
3. Turn on **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the unzipped folder containing `manifest.json`.

### For Developers
- Clone the active development branch (**`dev`**): `git clone -b dev https://github.com/GauravKesh/CopyDeck.git`
- Load the cloned folder as unpacked via `chrome://extensions` and click **Reload (`↻`)** after local edits.

> **Updating from an older version:** Replace the folder files (or download the latest `.zip` from [Releases](../../releases)) and click the **Reload (`↻`)** icon on the CopyDeck card in `chrome://extensions`.

---

## Core Features

### 1. Universal Index & Category Navigation
- Each section (`Personal Details`, `Links`, `10th`, `12th`, `College`, `Experiences`, `Skills`, `Projects`, `Open Source`, `Certifications`, `Prompts`, `Custom Fields`) appears as a clean card where every field can be copied individually or all together via **Copy All**.
- Filter quickly using icon category chips, pin favorite cards with the **★** button so they always appear first, and navigate smoothly with horizontal mouse-wheel scrolling.

### 2. Full-Tab & Expanded Multi-Column View
- Click the **Open in full browser tab (`↗`)** icon to edit or browse comfortably in a dedicated tab.
- Click the **Expand** icon in full-tab mode to switch into a wide multi-column grid layout with the search bar moved right into the top header — letting you see all sections on one screen without vertical scrolling.

### 3. 1-Click Autofill & Right-Click Context Menu
- **Autofill (`Wand` icon)**: Scans the active webpage tab and fills matching empty inputs (name, email, phone, DOB, address, LinkedIn, GitHub, portfolio, college/degree/branch/CGPA, current company/role, skills, and `"Why I Want to Join"`). Supports standard `<label>`, `placeholder`, `name`/`id`, plus `aria-labelledby` / `[role="listitem"]` headings on Google Forms. Always skips hidden and password inputs.
- **Right-Click Paste**: Right-click inside any editable field on a webpage → **CopyDeck — Paste Field** → pick any field to insert at your cursor.

### 4. Multiple Profiles / Personas
- Maintain separate profiles (e.g., `Default`, `Backend`, `Full-Stack`, `ML`) and switch anytime from the custom profile dropdown in the top bar.
- Create (`+ New`), **Duplicate**, or **Rename** profiles using CopyDeck's themed in-app dialogs. The `Default` profile is protected against accidental deletion.

### 5. Offline AI & Target Helpers
- **AI Tools (`Sparkles` icon)**:
  - **Copy AI Context Pack**: Copies a structured summary of your active profile to paste into ChatGPT, Claude, or Gemini when drafting tailored answers.
  - **Job Description Match (100% Offline)**: Paste a job description or click **Scan Page JD** to check matched vs. missing technical keywords locally.
- **Target Bar (`Target` icon)**:
  - Set a target **Company** and **Role** to dynamically fill `{company}` and `{role}` placeholders in your `"Why I Want to Join"` prompt.
  - Switch date formatting across cards (`YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`, or full text like `01 Aug 2019`).
  - Click **+ Log Applied** to record the current job URL, company, role, and active profile into the **Applied** tracker tab.

### 6. Applied Jobs Tracker
- Track applications across `Applied`, `Interview`, `Offer`, and `Rejected` statuses directly in the **Applied** tab and export your log anytime as CSV.

---

## Keyboard Shortcuts

| Shortcut | Action | Where It Works |
| :--- | :--- | :--- |
| **`Command + Shift + M`** (Mac) / **`Alt + Shift + M`** (Win/Linux) | Open CopyDeck popup | Any browser tab |
| **`/`** | Focus search bar | Universal Index |
| **`1` – `9`** | Copy item #1 through #9 | Universal Index (when not typing) |
| **`↑` / `↓`** then **`Enter`** | Highlight and copy an item | Universal Index |
| **`Escape`** | Close open menus, drawers, or dialogs (or clear focused search) | Everywhere |

---

## Data Sections & Custom Fields

| Section | Included Fields |
| :--- | :--- |
| **Personal** | Title, First Name, Middle Name, Last Name, Suffix, Auto Full Name, Email, Mobile, Date of Birth, Full Address, City, State, Postal/ZIP, Country |
| **Links** | LinkedIn, GitHub, Portfolio/Website, X/Twitter, plus unlimited extra links |
| **Education** | **10th**, **12th**, **College/University**, plus unlimited additional degrees — Institution, Location, Degree/Board, Branch/Stream, Joining Date, Passing Date, CGPA/Percentage, Subject Marks |
| **Work Experience** | Company, Role/Title, Start Date, End Date, Location, Description |
| **Technical Skills** | Programming Languages, Frontend, Backend, Frameworks & Libraries, Tools/Databases/Cloud, Core CS, Other Skills (deduplicated automatically) |
| **Projects** | Project Name, Tech Stack, Live URL, Repo URL, Description |
| **Open Source** | Project, Role, PR/Repo URL, Summary |
| **Certifications** | Name, Issuer, Issue Date, Credential ID, Verification URL |
| **Prompts** | *"Why I Want to Join"* (`{company}`, `{role}`), *"What I'm Good At"*, plus custom Q&A prompts |
| **Custom Fields** | Dedicated **Custom** section plus **`+ Custom Field`** buttons inside every individual section |

---

## JSON & Excel/CSV Import, Copy-Paste & Editing

CopyDeck makes it easy to inspect, bulk-edit, or share schemas using JSON or spreadsheets:

- **Paste & Import JSON directly**: Click **Paste JSON** on the empty Index screen, under **Edit → More ▾ → Paste JSON to Import**, or in **Backup, Templates & Security** to paste JSON straight from your clipboard without saving a file first.
- **Edit as JSON**: Open **Edit → More ▾ → Edit as JSON** (or **Backup → Edit as JSON**) to edit your whole profile in a monospace JSON editor with **Copy JSON**, **Copy Empty JSON**, **Load Current**, **Paste**, **Format**, live syntax validation, and **Apply & Save JSON**.
- **Copy JSON / Empty Templates**: Copy your live profile JSON or an empty JSON template directly to clipboard, or download **Empty JSON Template** / **Empty Excel / CSV Template** files to fill in Excel or Google Sheets and import back.
- **Automatic Organization of Custom Keys**: Extra keys or sections added manually to JSON or CSV imports are automatically preserved and organized into custom fields/sections rather than dropped.
- **File Limits**: Plain or encrypted JSON/CSV imports accept files up to **2 MB**.

---

## Security & Privacy

- **Local Storage Only**: All profile data lives in `chrome.storage.local` on your machine (`theme` and `wide-view` UI preferences stay local in storage).
- **Encrypted Backups**: Click **Export Encrypted JSON** with a passphrase (4+ chars; 12+ chars recommended) to encrypt backups client-side using **AES-256-GCM** with **PBKDF2-SHA256 (250,000 iterations)** and a random salt + IV per export. Paste or upload that encrypted JSON anytime to decrypt and restore.
- **XSS & Injection Safe**: UI rendering strictly uses `textContent` and `createElement` / `createElementNS` (no `innerHTML`, `eval`, or remote script loading).
- **Zero External Dependencies**: Pure vanilla HTML, CSS, and JavaScript under strict Manifest V3 CSP.

See [SECURITY.md](SECURITY.md) for more details.

---

## Project Structure

```text
├── manifest.json           # Chrome Manifest V3 configuration & permissions
├── package.json            # Scripts for tests, syntax checks, and zip packaging
├── icons/                  # Extension toolbar & store icons
├── scripts/
│   └── package.sh          # Builds dist/copydeck-extension-v<version>.zip & latest zip
├── src/
│   ├── schema.js           # Profile schema, index builder, synonym search, date formatting
│   ├── crypto.js           # Web Crypto AES-256-GCM & PBKDF2-SHA256 encryption/decryption
│   ├── storage.js          # Multi-profile storage, JSON/CSV serialization, custom-key organizer
│   ├── autofill.js         # Field rule matcher & webpage/Google Forms autofill script
│   ├── ai_helpers.js       # AI context pack builder & offline job description keyword matcher
│   ├── background.js       # Extension context menu registration & active-field paste handler
│   ├── popup.html          # Popup & full-tab UI markup
│   ├── popup.css           # Light/dark themes, curved layout, expanded grid, modal dialog styles
│   └── popup.js            # UI state, Universal Index, editors, JSON editor, shortcuts
└── tests/
    └── schema.test.js      # Node built-in unit test suite
```

---

## Development & Releasing

Requires **Node.js 20+**. Zero `npm install` packages needed.

- **`main` branch**: Stable production releases only (protected — merges happen via PR from `dev`).
- **`dev` branch**: Active development branch — all developer clones, feature branches, and Pull Requests belong here.

```bash
npm test      # Run all unit tests (node --test)
npm run check # Syntax-check all files in src/
npm run package # Create dist/copydeck-extension-v<version>.zip and dist/copydeck-extension.zip
```

Releases are tagged and published from **`main`**. Pushing a version tag matching `v*` (e.g., `git tag -a v1.1.0 -m "Release v1.1.0" && git push origin v1.1.0`) automatically runs tests, packages the `.zip` artifacts, and publishes a GitHub Release via [.github/workflows/release.yml](.github/workflows/release.yml).

---

## Contributing & License

- **Pull Requests target `dev`**: All contributions must be branched from and submitted as a Pull Request to the **`dev`** branch (not `main`).
- See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, coding guidelines, and PR steps.
- Licensed under the [MIT License](LICENSE).
