# WattNotes design

A public notes library for the Department of EECE, MIST: 4 levels, 8 terms, hosted free on GitHub Pages at wattnotes.github.io.

The department is EECE, but the program is EEE, so course codes start with EEE. `source/` and uploaded file names keep the older EECE. Old links and searches with EECE still work.

## 1. The idea

The MIST campus has four towers, and the course has four levels. Each tower is the way into a level. In dark mode the campus is at night and the windows are lit.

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

WattNotes has no icon, only its name. The browser tab shows the department logo. Type is Familjen Grotesk, 400 to 700, body 17px, sentence case.

The MIST crest (`assets/mist.svg`) and the department logo (`assets/eece.webp`) are never recoloured or redrawn. The footer says the site is not official.

## 4. Pages

- **Home**, in order: the department logo and name beside a line drawing of the campus; Pick your tower, with news to its right; the course map; thanks, by batch.
- **Course map**: one area at a time, with a column for each term and labs inside their course. Pointing at a course lights up what it builds on and where it leads, and clicking opens it. Areas and links are in `assets/map.js`, worked out from the course contents until the syllabus confirms them. Narrow screens get one row for each term, without lines.
- **News**: written by hand in `assets/news.js`, which explains how to add a line. Anyone named there also joins the thanks list. `THANKS` in the same file adds people whose name is on no file.
- **Term**: subject cards in groups: Courses, Labs, For the whole term. No files here.
- **Subject**: files in sections, with filters. Term final questions are grouped by year, one file for each exam. A file shows who shared it when that is known. Files open on top of the page, and Back closes them. YouTube lessons sit in a Videos section and play the same way; they are listed in `assets/videos.js`.
- **Share your notes**: asks for name, student ID (optional) and batch, picks the subject and type, then opens a filled-in GitHub post, which is public. To use a Google Form instead, paste its link into `SHARE_FORM` in `assets/app.js`.

## 5. Do and don't

- Do give every term and subject its own link, and show file size: many students are on mobile data.
- Do put each thing in one place. The header has the menu, so pages don't repeat it.
- Don't show how many files there are.
- Don't add gradients, glows, emoji icons or a second accent colour.
- Buttons are at least 44px high. Everything works by keyboard. No sideways scrolling on phones.

## 6. How it is built

- Plain HTML, CSS and JavaScript, no build step: `tower.js` (drawing), `map.js`, `news.js` and `videos.js` (content to edit by hand) and `app.js` (everything else).
- `assets/data.js` lists every course and file. `tools/build_data.py` generates it from `source/`, which stays off GitHub because file names include people's names.
- Files live in GitHub Releases, one per term, because together they pass the 1 GB limit for a Pages site.
- GitHub only serves them as downloads, so View uses Google's viewer (PDF and RTF under 20 MB) or Microsoft's (Office files under 10 MB). Larger files and zips have Download only. Google's address must be `viewer?embedded=true`: its other addresses refuse to open inside a page.
- `visits.js` shows total visits and people online in the footer. The counts are kept by Abacus, a free outside service.
- `tools/split_finals.py` cuts past paper compilations into one file for each course and exam.
- `tools/receive.py` saves a term from OneDrive, `tools/redact.py` blanks private details, and `tools/publish.py` uploads, checks and deletes the local copies.
- Held back: textbooks, scanned book chapters, and anything showing a student's name with a roll number or a private phone number.

## 7. Still to come

The syllabus for each course. Every subject page has a place for it, which becomes a link once the course has a `syllabus` address in `data.js`. It will also confirm course names and the course map. The CT room (class test timer and seat plan) was taken off for now; it is saved in git under the tag `ct-room`.

## Ideas taken from

BUET EEE (campus drawing in one colour, notices on the right), BRACU Vault (light and dark, theory and lab split) and NSUmate (simple navigation). Ideas only: no code, text or images were copied. The campus drawing is traced from a photo of MIST.
