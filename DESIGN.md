# WattNotes design

A public notes library for MIST EECE: 4 levels, 8 terms, hosted free on GitHub Pages. Terms are being added one at a time.

## 1. The idea

The MIST campus has four towers, and the course has four levels. Each tower is the way into a level. In dark mode the campus is at night and the windows are lit. In the CT room the same tower is the clock: 60 windows go dark, floor by floor, as the time runs out.

## 2. Colour

White and orange by day, black and orange by night. The site follows the device setting until the visitor picks a mode. All colours are tokens at the top of `assets/styles.css`, with a dark set under `[data-theme="dark"]`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#FFFFFF` | `#0E0C0B` | Page |
| `--orange` | `#FF6A13` | same | Main buttons, ground line, lit windows |
| `--rust` | `#B83D00` | `#FF9A5C` | Links, course codes, selected filter |
| `--tint` / `--tint-2` | `#FFF4EC` / `#FFE3D0` | `#191412` / `#3A2314` | Title band, footer / hover and current item |
| `--ink` / `--ash` | `#1C100A` / `#6E584B` | `#FBF1EA` / `#C4B0A3` | Text / secondary text |

Text on orange is always dark, never white: white on this orange is too hard to read.

## 3. Logo and type

The logo is a page with a folded corner. The W on it is the zigzag of a resistor symbol, with its wires running off both edges. Type is Familjen Grotesk, 400 to 700, body 17px, sentence case.

The MIST crest (`assets/mist.svg`) is the official one, never recoloured or redrawn. The footer says the site is not official. The department logo is still to come.

## 4. Pages

- **Home**: four towers with a door for each term, where you left off, and direct links to past papers.
- **Term**: subject cards in groups: Courses, Labs, For the whole term. No files here.
- **Subject**: files in sections, with filters. Files open on top of the page, and Back closes them.
- **CT room**: timer (projector view, bells at 5 minutes, 1 minute and the end) and a printable seat plan (spread apart, shuffled or in order). Saved only in that browser.
- **Share your notes**: picks the subject and type, then opens a filled-in GitHub post. To use a Google Form instead, paste its link into `SHARE_FORM` in `assets/app.js`.

## 5. Do and don't

- Do give every term and subject its own link, and show file size: many students are on mobile data.
- Do put each thing in one place. The header has the menu, so pages don't repeat it.
- Don't show how many files there are.
- Don't add gradients, glows, emoji icons or a second accent colour.
- Buttons are at least 44px high. Everything works by keyboard. No sideways scrolling on phones.

## 6. How it is built

- Plain HTML, CSS and JavaScript, no build step: `tower.js` (drawing), `ct.js` (CT room), `app.js` (everything else).
- `assets/data.js` lists every course and file. `tools/build_data.py` generates it from `source/`, which stays off GitHub because file names include people's names.
- Files live in GitHub Releases, one per term, because together they pass the 1 GB limit for a Pages site.
- GitHub only serves them as downloads, so View uses Google's viewer (PDF and RTF under 25 MB) or Microsoft's (Office files under 10 MB). Larger files and zips have Download only. Google's address must be `viewer?embedded=true`: its other addresses refuse to open inside a page.
- `tools/receive.py` saves a term from OneDrive, `tools/redact.py` blanks private details, and `tools/publish.py` uploads, checks and deletes the local copies.
- Held back: textbooks, scanned book chapters, and anything showing a student's name with a roll number or a private phone number.

## 7. Still to come

The syllabus, which will confirm course names, and the remaining terms.

## Ideas taken from

BRACU Vault (light and dark, theory and lab split), NSUmate (student tools beside notes) and CT Admin by Dr. Sajid Muhaimin Choudhury (timer with seat plan). Ideas only: no code, text or images were copied. The towers are drawn from a photo on mist.ac.bd.
