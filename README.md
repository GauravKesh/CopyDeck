# CopyDeck

**Stop typing the same details on every job form.**

CopyDeck is a simple, offline Chrome extension that keeps your personal, education, work, and application details in one place so you can search, copy, or fill forms in seconds.

---

## Why Use CopyDeck?

- **One-click copy** — Search anything (like `LinkedIn`, `10th`, `CGPA`, or `skills`) and copy individual fields or a whole section at once.
- **Right-click & 1-click fill** — Right-click any text box to paste a field, or click **Fill** to populate common form fields automatically.
- **100% private & offline** — Everything stays locally in your browser. No accounts, no tracking, and no internet connection required.

---

## Install in 30 Seconds

1. Download **`copydeck-extension.zip`** from the [Releases](../../releases) page and unzip it (or clone this repo).
2. Open **`chrome://extensions`** in Chrome, Brave, Arc, or Edge.
3. Turn on **Developer mode** (top-right switch).
4. Click **Load unpacked** and select the unzipped folder.

> **Tip:** Pin CopyDeck to your toolbar or press **`Command + Shift + M`** (Mac) / **`Alt + Shift + M`** (Windows/Linux) to open it anywhere.

---

## How It Works

1. **Add your details once** — Upload your resume (`.pdf`, `.docx`, or `.txt`) to auto-fill your profile, or open the **Edit** tab (or click `↗` for full-screen editing). Your changes save automatically.
   - *Prefer Excel or Google Sheets?* Click **Empty Excel / CSV Template** (or **Empty JSON Template**) under **Backup, Templates & Security**, fill it out on your computer, and click **Import JSON / CSV**.
2. **Copy anytime** — Click the CopyDeck icon, type what you need, and click **Copy** (or press **`1`–`9`** on your keyboard).
3. **Fill faster**:
   - **Fill button**: Automatically fills common empty inputs on the current page.
   - **AI button**: Copy an **AI Context Pack** (for ChatGPT/Claude/Gemini), check your offline **Job Description Match %**, or paste raw resume text to auto-fill your profile.
   - **Right-click menu**: Right-click inside any form box → **CopyDeck — Paste Field**.
   - **Target bar**: Set a Company & Role to auto-fill `{company}` and `{role}` in your *"Why I Want to Join"* answer, switch date formats (`DD/MM/YYYY`, `MM/DD/YYYY`, `YYYY-MM-DD`), and click **+ Log Applied** to track where you applied.

---

## What You Can Save

| Section | What's Included |
| :--- | :--- |
| **Personal** | Title, First / Middle / Last Name, Suffix, Auto Full Name, Email, Mobile, DOB, Address |
| **Links** | LinkedIn, GitHub, Portfolio, X / Twitter, plus any custom links |
| **Education** | 10th, 12th, University/College (+ extra degrees) with dates, CGPA/%, and subject marks |
| **Work Experience** | Company, Role, Start & End Dates, Location, Description |
| **Technical Skills** | Languages, Frontend, Backend, Frameworks, Tools/Cloud, Core CS |
| **Projects & OSS** | Personal projects, tech stack, links, and open-source contributions |
| **Certifications** | Certificate name, issuer, date, ID, and verification link |
| **Prompts & Custom** | *"Why I Want to Join"*, *"What I'm Good At"*, custom Q&A, plus `+ Custom Field` in every section |
| **Applied Tracker** | Company, Role, URL, Status (`Applied`, `Interview`, `Offer`, `Rejected`), CSV export |
| **Backups** | Multiple profiles/personas, JSON/CSV import & export, optional AES-256 encrypted backups |

---

## Privacy

CopyDeck stores all data locally in `chrome.storage.local` and never sends your data anywhere. See [SECURITY.md](SECURITY.md) for details.

---

## For Developers

```bash
npm test      # Run unit tests
npm run check # Check JS syntax
npm run package # Build dist/copydeck-extension.zip
```

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
