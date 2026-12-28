"""Blanks private details in one term's downloaded files before publishing.

source/redact.json maps a file key (or "folder/*") to the exact strings to blank.
source/redact-areas.json maps a PDF key to {page: "drop"} or {page: [[x0, y0, x1, y1], ...]},
with all four numbers measured as a fraction of the page width.
    python tools/redact.py "Level 2 Term 1"
"""
import html, json, os, re, sys, zipfile
from pathlib import Path
import pymupdf
from build_data import ROOT, is_held, load

rules, areas, done = load("redact.json"), load("redact-areas.json"), load("redacted.json")


def text_of(path):
    if path.suffix.lower() == ".pdf":
        with pymupdf.open(path) as doc:
            return "".join(page.get_text() for page in doc)
    if not zipfile.is_zipfile(path):
        return ""  # Images and old Office files are checked by eye.
    with zipfile.ZipFile(path) as z:
        return "".join(html.unescape(re.sub("<[^>]+>", "", z.read(n).decode("utf-8", "replace")))
                       for n in z.namelist() if n.endswith((".xml", ".rels")))


def pdf(path, words, out):
    with pymupdf.open(path) as doc:
        for page in doc:
            hits = [r for w in words for r in page.search_for(w)]
            for rect in hits:
                page.add_redact_annot(rect)
            if hits:
                page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
        doc.save(out, garbage=3, deflate=True)


def office(path, words, out):
    """A number can be split over several text runs, so match on the joined paragraph."""
    run = re.compile(r"(<(?:a|w):t(?: [^>]*)?>)([^<]*)(</(?:a|w):t>)")

    def paragraph(m):
        runs = list(run.finditer(m[0]))
        joined = "".join(html.unescape(r[2]) for r in runs)
        clean = joined
        for w in words:
            clean = clean.replace(w, " " * len(w))
        if clean == joined:
            return m[0]
        result, at, last = [], 0, 0
        for r in runs:
            n = len(html.unescape(r[2]))
            result += [m[0][last:r.start()], r[1], html.escape(clean[at:at + n], quote=False), r[3]]
            at, last = at + n, r.end()
        return "".join(result) + m[0][last:]

    with zipfile.ZipFile(path) as z, zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as o:
        for item in z.infolist():
            data = z.read(item)
            if item.filename.endswith(".xml"):
                data = re.sub(r"<(a|w):p[ >].*?</\1:p>", paragraph, data.decode("utf-8"), flags=re.S).encode("utf-8")
            elif item.filename.endswith(".rels"):
                for w in words:
                    data = data.replace(w.encode(), b"removed")
            o.writestr(item, data)


for key, pages in areas.items():
    path = ROOT / "downloads" / key
    if not key.startswith(sys.argv[1] + "/") or not path.is_file() or key in done:
        continue
    out = path.with_name("cleaning.pdf")
    with pymupdf.open(path) as doc:
        for number, boxes in pages.items():
            if boxes == "drop":
                continue
            page = doc[int(number) - 1]
            w = page.rect.width
            for box in boxes:
                page.add_redact_annot(pymupdf.Rect(*(v * w for v in box)) * page.derotation_matrix, fill=(1, 1, 1))
            page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_PIXELS)
        dropped = [int(n) - 1 for n, b in pages.items() if b == "drop"]
        if dropped:
            doc.delete_pages(dropped)
        doc.save(out, garbage=3, deflate=True)
    os.replace(out, path)
    done[key] = path.stat().st_size
    print("cleaned", key)

for path in sorted((ROOT / "downloads" / sys.argv[1]).rglob("*")):
    key = path.relative_to(ROOT / "downloads").as_posix()
    words = [w for rule, ws in rules.items() if is_held(key, {rule: ""}) for w in ws]
    if not path.is_file() or not words or not any(w in text_of(path) for w in words):
        continue
    out = path.with_name("cleaning" + path.suffix)
    (pdf if path.suffix.lower() == ".pdf" else office)(path, words, out)
    left = [w for w in words if w in text_of(out)]
    if left:
        out.unlink()
        print("FAILED, hold this one back:", key)
        continue
    os.replace(out, path)
    done[key] = path.stat().st_size
    print("cleaned", key)
(ROOT / "source/redacted.json").write_text(json.dumps(done, indent=1, ensure_ascii=False), encoding="utf-8")
