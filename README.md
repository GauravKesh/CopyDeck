# MyData — Universal Job Form Index

A lightweight, **offline-first** Chrome Extension (Manifest V3) for keeping all your personal, academic, work, open-source, and application answers in one place with a searchable **Universal Index** for instant one-click copying into job forms.

## Highlights

- **100% Private & Local**: Uses only `chrome.storage.local` (`storage` permission). Zero network requests, zero tracking, zero external dependencies.
- **Consolidated Cards + Individual Field Copy**: Every section displays as a clean card with individual **Copy** buttons per field and a **Copy All** button for the full block.
- **Light & Dark Themes**: Follows your system theme automatically with a 1-click theme toggle (`Light` / `Dark`).
- **Comfortable Full-Tab Editor (`↗`)**: Open the editor in a full browser tab with a sticky sidebar, smooth scrolling, scrollspy navigation, and automatic debounced saving.
- **Dynamic Prompt Templates**: Use `{company}` and `{role}` inside *Why I Want to Join* or custom prompts and fill them live via the **Target** bar before copying.
- **Per-Section Custom Fields**: Every section has its own **+ Custom Field** button in addition to the standalone **Custom Fields** section.
- **JSON & Excel/CSV Templates & Backups**: Download an empty JSON or Excel/CSV template (`mydata-template.json` / `mydata-template.csv`) to fill externally, or export/import full backups.

## What You Can Store & Copy

- **Personal Details**: Title (`Mr.`, `Ms.`, `Dr.`, etc.), First / Middle / Last Name, Suffix, auto-derived **Full Name**, Email, Mobile Number, Date of Birth (with full-date formatting & calendar picker), Full Address (+ City, State, Postal/ZIP, Country), plus custom fields.
- **LinkedIn & Social Links**: LinkedIn, GitHub, Portfolio/Website, X/Twitter, plus unlimited custom platform links.
- **Education**: 10th Standard, 12th Standard, University / College, plus `+ Add Education` — each with School/University Name, Location, Degree, Branch/Stream, Date of Joining, Date of Passing (with calendar picker & full-date display), CGPA or Percentage, and Marks for Subjects.
- **Work Experience**: Multiple entries with Company, Role/Title, Start Date, End Date, Duration, Location, and Description.
- **Technical Skills**: Programming Languages, Frontend, Backend, Frameworks & Libraries, Tools/Databases/Cloud, Core CS, Other Technical Skills, plus custom skill groups and a deduplicated **All Technical Skills** copy option.
- **Open Source Contributions**: Project/Repository, Role/Type, PR/Repository URL, and Description.
- **Prompts & Strengths**: *Why I Want to Join* (`{company}` / `{role}` templates), *What I'm Good At*, and unlimited custom Q&A prompts.
- **Custom Fields**: Notice Period, Expected CTC, Work Authorization, or anything else forms ask.

## Install Locally (Chrome / Brave / Arc / Edge)

1. Clone or download this repository (or download `mydata-extension.zip` from Releases and unzip it).
2. Open `chrome://extensions` in your browser.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the project folder.
5. Pin **MyData** to your toolbar (or press `Command+Shift+M` on macOS / `Alt+Shift+M` on Windows/Linux).

## Using the Universal Index

- Click the extension icon to open the **Universal Index** with the search bar auto-focused.
- Type any keyword (e.g., `10th`, `cgpa`, `linkedin`, `docker`, `why join`, or a company name) to filter cards and matching fields.
- Click **Target** to set `{company}` and `{role}` for prompt templates.
- Click **Copy** on any individual row to copy just that field, or **Copy All** to copy the entire card.
- Click `★` on any card to pin it to the top of the index.
- Switch to **Edit** (or click `↗` to open the full-tab editor) to update your details — changes auto-save locally.

## Development & Packaging

```bash
# Run unit tests
npm test

# Check JS syntax
npm run check

# Build distributable zip (dist/mydata-extension.zip)
npm run package
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md) for contributor guidelines and privacy details.

## License

[MIT](LICENSE)
