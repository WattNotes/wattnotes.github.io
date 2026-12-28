# WattNotes design

A public notes library for the department: 4 levels, 8 terms, hosted free on GitHub Pages.

Status: **second version, terms being added one at a time**. "WattNotes" is taken from the project folder name and can change.

## 1. Theme and atmosphere

A clean university department site, modelled on the structure of the BUET EEE website: white header with menus, a pale title band with line art, thin-bordered cards, a side menu and a full footer. It keeps WattNotes' own white and orange, name, icon and circuit drawing. No BUET or MIST logo or artwork is used, and the footer says the site is not official.

## 2. Colour

| Token | Value | Use |
|---|---|---|
| `--paper` | `#FFFFFF` | Page background |
| `--orange` | `#FF6A13` | Icon, View buttons, footer rule |
| `--rust` | `#B83D00` | Links, course codes, line art, selected filter |
| `--tint` | `#FFF4EC` | Title band, footer, notice box, hover |
| `--tint-2` | `#FFE3D0` | Current item in a menu |
| `--ink` | `#24140B` | Text |
| `--ash` | `#6E584B` | Secondary text |
| `--line` / `--edge` | `#ECDFD6` / `#94796A` | Dividers / control borders |

Text on orange is always ink, never white: white on this orange is too hard to read.

## 3. Typography

Familjen Grotesk throughout, 400 to 700. Body 17px, page title up to 44px. Sentence case everywhere.

## 4. Components

- **Header**: icon and name, a menu per level with its two terms, and search. Stays in view on desktop. On phones the menus sit behind a Menu button.
- **Title band**: breadcrumb, page title, one line of detail, circuit drawing (hidden on phones).
- **Term tiles**: eight on the home page, with a file count or "Coming soon".
- **Subject card**: code, name and file count. The whole card is a link.
- **Side menu**: all terms on a term page, or all subjects of the term on a subject page.
- **File row**: name, type and size, View and Download. Only ever shown inside a subject page.
- **Filters**: All, plus one per section the subject has.
- **Footer**: what the site is, links to every term, and the credits (website: Sadman Rahman; resources: Munawar and Mehedi Hasan).
- **Previous and next**: steps through the subjects of a term.

## 5. Pages

- **Home**: term tiles, subjects that have term final questions, and which terms are ready.
- **Term**: subject cards only. No files here.
- **Subject**: materials in sections: Class notes, Hand notes, Slides and sheets, Lab sheets, Lab reports, Code and simulations, Quiz and viva, Class tests and assignments, Term final questions, Extras. A section appears only if it has files.
- **Labs** are subjects of their own, never a section of the theory subject.
- **Whole term** comes last, for files that cover several subjects.

## 6. Do and don't

- Do keep any file within three clicks, and give every term and subject its own link.
- Do show file size: many students are on mobile data.
- Don't add gradients, glows, emoji icons or a second accent colour.
- Don't list files on the home or term page.

## 7. Responsive and accessible

- Side menus drop below the content under 1000px.
- Buttons are at least 44px high. Everything works by keyboard with a visible focus ring.

## 8. How it is built

- Plain HTML, CSS and JavaScript. No build step, so future batches can maintain it.
- `assets/data.js` lists every course and file. `tools/build_data.py` generates it from the file lists in `source/`, which stays off GitHub because file names include people's names.
- **Viewing**: GitHub only serves release files as downloads, so View opens them in Google's viewer (PDF and RTF under 25 MB) or Microsoft's (Word, PowerPoint, Excel under 10 MB). Larger files and zips have Download only.
- The files live in GitHub Releases, one release per term, because together they pass the 1 GB limit for a Pages site. A file can be removed there completely if someone asks.
- `tools/receive.py` saves a term from OneDrive and `tools/publish.py` uploads it, checks it and deletes the local copies.
- Held back: textbooks, scanned book chapters, and anything showing a student's name with a roll number or a private phone number.
- Adding notes later means adding files and running that script again.

## Still to come

The department syllabus will be supplied later. Course codes and placement come from the notes folders. Course names were worked out from the files, so the syllabus needs to confirm them, and may add its own section to each course page.

## Sources

Layout reference: https://eee.buet.ac.bd (structure only, no code, logo or images copied). The section format follows `VoltAgent/awesome-claude-design`.
