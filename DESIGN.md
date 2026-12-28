# WattNotes design

A public notes library for the department: 4 levels, 8 terms, hosted free on GitHub Pages.

Status: **first version, terms being added one at a time**. "WattNotes" is taken from the project folder name and can change.

## 1. Theme and atmosphere

White and orange, chunky, a bit funky, and electrical. The main idea is a **breaker panel**: eight switches, one per term. Flip a switch and that term's courses appear. Open a course and all its materials are inside. The panel is both the decoration and the navigation, so the fun part is also the useful part.

Everything around the panel stays calm, because students come here to find a file quickly, often on a phone the night before an exam.

## 2. Colour

| Token | Hex | Used for |
|---|---|---|
| `--paper` | `#FFFFFF` | Page background, breaker panel |
| `--orange` | `#FF6A13` | Hero, switched-on breakers, main buttons |
| `--rust` | `#B83D00` | Orange text and links on white (readable contrast) |
| `--peach` | `#FFEBDD` | Hover on controls, empty states |
| `--ink` | `#24140B` | Text, borders, switch levers |
| `--ash` | `#6E584B` | Secondary text |

- Orange and white only. No second accent colour.
- Text on orange is always ink, never white: white on this orange is too hard to read.

## 3. Typography

| Role | Font | Notes |
|---|---|---|
| Display | Dela Gothic One | Headline, term title, course title, logo. Never below 20px. |
| Everything else | Familjen Grotesk | 400, 600 and 700. Body text is 17px. |

Sentence case everywhere. File sizes and counts use tabular figures so they line up.

## 4. Components

- **Breaker switch**: a link with a lever. Off is white with the lever left. On is orange with the lever right. One is on at a time.
- **Course card**: course code, name and file count only. The whole card is a link into the course. Turns orange on hover.
- **Course page**: orange band with a link back to the term and the course name, then the materials in sections: Class notes, Hand notes, Slides and sheets, Lab sheets, Lab reports, Code and simulations, Quiz and viva, Class tests and assignments, Term final questions. A section appears only if the subject has files for it, since some subjects have no term final questions.
- **Labs**: every lab is a subject of its own, with its own card and page (Electrical Circuits I and Electrical Circuits I Lab sit side by side). A lab is never a section inside the theory subject.
- **Whole term card**: comes last, for question sets and notes that cover several subjects.
- **File row**: file name, type and size, then a Download button. Only ever shown inside a course page.
- **Filter buttons**: All, plus one per section the subject has. Found inside a course page only.
- **Search**: always in the header. Searches course and file names across all eight terms, and leads to the course page.
- **Empty state**: says the term has no files yet.

## 5. Layout

**Home and term page:** header (logo and search), orange hero with headline and breaker panel, sine wave edge, term title, course cards in two columns, footer. No files here.

**Course page:** header, orange band with the back link and course name, sine wave edge, filters, materials grouped by type, footer. The breaker panel is hidden so the materials come first.

Maximum content width is 1120px. Spacing steps are 4, 8, 12, 16, 24, 32, 48 and 72px.

## 6. Borders and depth

- 3px ink borders on the panel, switches, search and course cards. 2px rules around file lists.
- One hard offset shadow, on the breaker panel only. No blur anywhere.
- Corners are 14px on the panel and course cards, and 8px on controls.

## 7. Motion

The lever slides when flipped (180ms). Nothing else moves by itself. Motion is off for people who have asked their device to reduce it.

## 8. Do and don't

- Do keep any file within three clicks: switch, course, file.
- Do give every term and every course its own link, so it can be shared in a group chat.
- Don't add gradients, glows, emoji icons or a second accent colour.
- Don't list files on the term page. They belong inside the course.
- Don't hide file size: many students are on mobile data.

## 9. Responsive and accessible

- Under 860px the panel moves below the headline. It stays two switches wide, down to 320px.
- Touch targets are at least 44px.
- Works by keyboard with a visible focus ring. Text contrast meets WCAG AA.

## 10. How it is built

- Plain HTML, CSS and JavaScript. No build step, so future batches can maintain it.
- `assets/data.js` lists every course and file. `tools/build_data.py` generates it from the file lists in `source/`, which stays off GitHub because file names include people's names.
- The files live in GitHub Releases, one release per term, because together they pass the 1 GB limit for a Pages site. A file can be removed there completely if someone asks.
- `tools/receive.py` saves a term from OneDrive and `tools/publish.py` uploads it, checks it and deletes the local copies.
- Held back: textbooks, scanned book chapters, and anything showing a student's name with a roll number or a private phone number.
- Adding notes later means adding files and running that script again.

## Still to come

The department syllabus will be supplied later. Course codes and placement come from the notes folders. Course names were worked out from the files, so the syllabus needs to confirm them, and may add its own section to each course page.

## Sources

The bold borders and flat orange-on-white approach draw on the Neobrutalism skill in `bergside/awesome-design-skills` and The Verge example in `rohitg00/awesome-claude-design` (both MIT). The section format follows `VoltAgent/awesome-claude-design`. The breaker panel is original to this project.
