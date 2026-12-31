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

- **Universal Search & One-Click Copy** — Search by field, synonym, or keyword (like `LinkedIn`, `10th`, `CGPA`, `cell`, or `skills`) and copy any single line or an entire section card (`Copy All`) in one click — or press **`Cmd/Ctrl + K`** anywhere to open the **Command Palette**.
- **1-Click Form Autofill & Right-Click Paste** — Click **Fill** to populate form fields (including Google Forms and custom portal question aliases), or right-click any text box and choose your customizable **CopyDeck — Paste Field** menu.
- **100% Local & Privacy-Locked** — Optional **App Lock (AES-256-GCM at-rest encryption)**, **55-field selectable Privacy Blur** protected by a Privacy Key, duplicate-application detection, and zero external requests or telemetry.
- **Flexible Views** — Works as a compact `500px` toolbar popup, a full browser tab (`↗`), or a full-page **Expand** multi-column grid with sticky search & category filters, sidebar Settings, and light/dark themes.

---

## Screenshots

### Full-Page Expanded Grid View (Universal Index & Privacy Blur)
![CopyDeck Full-Page Expanded Grid View](docs/screenshots/full-grid-index.jpg)

### Compact Chrome Popup (One-Click Copy)
![CopyDeck Compact Toolbar Popup](docs/screenshots/popup-index.jpg)

### Full-Tab Profile Editor
![CopyDeck Profile Editor](docs/screenshots/edit-profile.jpg)

### Applied Jobs Tracker & Analytics
![CopyDeck Applied Jobs Tracker](docs/screenshots/applied-tracker.jpg)

### Command Palette (`Cmd/Ctrl + K`)
![CopyDeck Command Palette](docs/screenshots/command-palette.jpg)

### Settings — Light & Dark Themes
![CopyDeck Settings Light Mode](docs/screenshots/settings-light.jpg)
![CopyDeck Settings Dark Mode](docs/screenshots/settings-dark.jpg)

### App Lock (At-Rest Encryption)
![CopyDeck App Lock Screen](docs/screenshots/app-lock.png)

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

### 1. Universal Index, Command Palette & Category Navigation
- Each section (`Personal Details`, `Links`, `10th`, `12th`, `College`, `Experiences`, `Skills`, `Projects`, `Open Source`, `Certifications`, `Prompts`, `Custom Fields`, plus custom user-created sections) appears as a clean card where every field can be copied individually or all together via **Copy All**.
- Filter quickly using the sticky category bar, pin favorite cards with **★**, toggle **Prompt Answer Variants** (`Default`, `Startup`, `Enterprise`), check live word/character counts, and export prompts as **`.txt`**.
- Open the **Command Palette (`Cmd/Ctrl + K` or topbar icon)** to search and copy any item, switch profiles, toggle Privacy Blur, clear your clipboard, detect job info, or trigger Autofill via keyboard.

### 2. Full-Tab, Chrome Side Panel & Responsive Grid Views
- Click **Open in Side Panel** in the topbar to dock CopyDeck persistently alongside multi-page ATS forms—fluidly adapting from compact sidebars to multi-column grids as you resize the panel.
- Click the **Open in full browser tab (`↗`)** icon to edit or browse comfortably in a dedicated tab, with a header **Search Bar** across both **Index** and **Edit** views.
- Click the **Expand** icon in full-tab mode to switch into a wide multi-column grid layout with a sticky frosted search header & category bar — clamping ultra-long descriptions (`Show full text`) to keep columns balanced.

### 3. Smart Autofill, On-Page Suggestions & Right-Click Menu
- **Autofill (`Wand` icon)**: Scans the active webpage tab and fills matching `<input>`, `<textarea>`, `<select>`, radio button groups, and checkboxes (highlighted briefly on fill). Also auto-matches your **Custom Fields** & **Custom Sections** by label, and surfaces **Unmatched Field** chips after filling for 1-click **+ Save Mapping**.
- **Raw Phone Digits Copy**: Copy phone numbers without country codes/punctuation in one click via the **Digits** pill alongside **Copy**.
- **On-Page "Fill with CopyDeck" Suggestions (User-Controlled)**: Optionally detect job/application forms automatically on web pages and display a floating bottom-right **"Fill with CopyDeck"** bar (with profile switcher, **Ignore site**, and dismiss) plus an inline focus chip next to matching inputs. Choose between **Off**, **Selected Sites & ATS Portals Only** (1-click presets like Google Forms, Greenhouse, Lever, Workday, Ashby, SmartRecruiters, LinkedIn, Indeed, Wellfound, or custom domains), or **All Websites** — backed by Chrome `optional_host_permissions` so zero broad website access is requested unless you opt in.
- **Custom Field Mappings & Website Profile Rules**: Configure portal-specific keyword mappings (e.g. `"work authorization"` → `"Authorized to work"`) and domain-based profile auto-switching (e.g. `greenhouse.io` → `Backend`) inside **Settings → Autofill Behavior**.
- **Customizable Right-Click Paste**: Right-click any editable box → **CopyDeck — Paste Field** → pick standard fields or up to 8 active Custom Fields. Choose which fields appear in the menu under **Settings → Privacy & Security**.

### 4. Multiple Profiles / Personas
- Maintain separate profiles (e.g., `Default`, `Backend`, `Full-Stack`, `ML`) and switch anytime from the custom profile dropdown or automatically by ATS domain.
- Create (`+ New`), **Duplicate**, or **Rename** profiles using CopyDeck's themed in-app dialogs. The `Default` profile is protected against accidental deletion.

### 5. Offline AI, Job Detection & Target Helpers
- **AI Tools (`Sparkles` icon)**:
  - **Copy AI Context Pack**: Copies a structured summary of your active profile to paste into ChatGPT, Claude, or Gemini when drafting tailored answers.
  - **Job Description Match (100% Offline)**: Paste a job description or click **Scan Page JD** to check matched vs. missing technical keywords locally.
- **Target Bar (`Target` icon)**:
  - Click **Detect Page** to extract Company, Role, and URL offline from the current job posting tab into `{company}` / `{role}`.
  - Live-substitute `{company}`, `{role}`, `{today}`, `{fullName}`, `{university}`, `{cgpa}`, and `{topSkills}` across Prompts, Custom Fields, and Custom Sections (including **+ Cover Letter** starter templates and named **Answer Variants**).
  - Automatic **Duplicate Application Warning** alerts you if the open tab URL or company + role is already logged in Applied Tracker.

### 6. Applied Jobs Tracker, Kanban & Due Badges
- View compact stats (`Total`, `Last 7 Days`, `Response Rate %`, and `Follow-ups Due`), filter by status or search query, switch between **List** and **Kanban Board** views, track stage history (`Applied → Interview → Offer`), attach application **Notes**, set **Follow-up Reminders** (also shown as a due badge count on CopyDeck's toolbar icon), and export as CSV.

### 7. Safety, Snapshots & Apple-Style Settings (`Privacy`, `Display`, `Copy & Shortcuts`, `Autofill`)
- **Undo Toast & Local Snapshots**: Get a 5-second **Undo** toast when deleting items or logged applications, plus up to 5 local **Restore Snapshots** auto-saved before imports/clears (encrypted inside the vault when App Lock is enabled).
- **Privacy & Security**: Toggle App Lock, configure auto-lock inactivity timeout, set a **Privacy Key**, expand collapsible field groups across **55 fields in 11 sections** to pick what Privacy Blur hides & edit-locks, block copying blurred fields, auto-blur on startup, choose **Copy Toast Notifications** (`Show Field Name`, `Generic`, or `Off`), clear clipboard immediately, and customize right-click paste fields.
- **Appearance & Display**: Theme (`System` / `Light` / `Dark`), Default Tab & Category, Date Format, Interface Text Scale, Compact Density, Number Badges, Category Bar visibility, Multiline Auto-Expand, and **Hidden Sections** (hide unused sections like `10th` / `12th` without deleting saved data).
- **Copy & Shortcuts**: Whitespace trimming, single-line flattening, number quick-copy toggles, and shortcut reference.
- **Autofill Behavior**: Prompt fill toggle, confirm-before-overwrite, auto-close popup after fill, auto-log applied after fill, exclude blurred fields, skip work/academic details, custom field mappings, and domain-to-profile rules.

---

## Keyboard Shortcuts

| Shortcut | Action | Where It Works |
| :--- | :--- | :--- |
| **`Command + Shift + M`** (Mac) / **`Alt + Shift + M`** (Win/Linux) | Open CopyDeck popup | Any browser tab |
| **`Command + K`** (Mac) / **`Ctrl + K`** (Win/Linux) | Open Command Palette | Anywhere inside CopyDeck |
| **`/`** | Focus search bar | Universal Index & Full/Side-Panel Edit |
| **`?`** | Open Shortcuts & What's New dialog | Anywhere inside CopyDeck |
| **`1` – `9`** | Copy item #1 through #9 | Universal Index (when not typing) |
| **`↑` / `↓`** then **`Enter`** | Highlight and copy an item | Universal Index & Command Palette |
| **`Escape`** | Close palette, menus, Settings, or dialogs (or clear focused search) | Everywhere |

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
| **Prompts** | *"Why I Want to Join"* & *"What I'm Good At"* (with `{company}`, `{role}`, `{today}`, `{fullName}`, `{university}`, `{cgpa}`, `{topSkills}`), named **Answer Variants**, **Cover Letter** snippets, plus custom Q&A prompts |
| **Custom Fields & Sections** | Dedicated **Custom** section, user-created **Custom Sections**, plus **`+ Custom Field`** buttons inside every individual section |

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

- **Local Storage Only**: All profile data lives locally in `chrome.storage.local` on your machine (`theme` and `wide-view` UI preferences stay local in storage).
- **App Lock (At-Rest Encryption) & Inactivity Timeout**: Enable **App Lock** to encrypt your stored profiles, applied log, and context with **AES-256-GCM** + **PBKDF2-SHA256**, unlockable only with your PIN/passphrase and optionally locked automatically after idle minutes.
- **Granular Privacy Blur & Public JSON Export**: Toggle **Privacy Blur** to visually blur and edit-lock any combination of **55 fields across 11 sections** (requiring your Privacy Key / App Lock PIN to unblur or reset), optionally block copying blurred fields, or click **Export Public JSON** to strip sensitive fields before sharing.
- **Encrypted Backups**: Click **Export Encrypted JSON** or **Copy Encrypted JSON** with a passphrase (4+ chars; 12+ chars recommended) to encrypt backups client-side using **AES-256-GCM** with **PBKDF2-SHA256 (250,000 iterations)** and a random salt + IV per export. Paste or upload that encrypted JSON anytime to decrypt and restore.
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

- **`main` (Default Branch)**: Stable production releases only (protected — PRs created or approved by `@GauravKesh` auto-merge via [.github/workflows/automerge.yml](.github/workflows/automerge.yml) once `CI` checks pass).
- **`dev` (Collaborating Branch)**: Active development branch — all contributor clones, feature branches, and Pull Requests target `dev`.

```bash
npm test      # Run all unit tests (node --test)
npm run check # Syntax-check all files in src/
npm run package # Create dist/copydeck-extension-v<version>.zip and dist/copydeck-extension.zip
```

Releases are tagged and published from **`main`**. Pushing a version tag matching `v*` (e.g., `git tag -a v1.2.0 -m "Release v1.2.0" && git push origin v1.2.0`) automatically runs tests, packages the `.zip` artifacts, and publishes a GitHub Release via [.github/workflows/release.yml](.github/workflows/release.yml).

---

## Contributing & License

- **Pull Requests target `dev`**: All contributions must be branched from and submitted as a Pull Request to the **`dev`** branch (not `main`).
- See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, coding guidelines, and PR steps.
- Licensed under the [MIT License](LICENSE).
