"""Builds assets/data.js from the file lists in source/.

Only uploaded files are listed. Subjects from terms still to come appear without
file names, because those names often include people's names.

Each entry is [folder, file name, bytes], with folders shaped like
"Level 1 Term 1/EECE 101/Class Notes". Run from the project folder:
    python tools/build_data.py
"""
import json, re
from fnmatch import fnmatchcase
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Titles are worked out from the files. The department syllabus should confirm them.
TITLES = {
    "CHEM 101": "Fundamentals of Chemistry", "CHEM 102": "Chemistry Lab",
    "EECE 101": "Electrical Circuits I", "EECE 102": "Electrical Circuit and Simulation Lab I",
    "GEBS 101": "Bangladesh Studies", "MATH 101": "Differential and Integral Calculus",
    "PHY 101": "Waves and Oscillations, Optics and Modern Physics", "PHY 102": "Physics Lab",
    "CSE 109": "Computer Programming", "CSE 110": "Computer Programming Lab",
    "EECE 105": "Electrical Circuits II", "EECE 106": "Electrical Circuits II Lab",
    "GES 101": "General Studies", "LANG 102": "English",
    "MATH 105": "Mathematics: Vectors and Geometry", "PHY 103": "Modern Physics",
    "EECE 201": "Electronics I", "EECE 202": "Electronics I Lab",
    "EECE 203": "Electrical Machines I", "EECE 212": "Numerical Methods Lab",
    "GEE 201": "Economics", "LANG 202": "English Communication",
    "MATH 205": "Differential Equations and Transforms",
    "ME 283": "Mechanical Engineering", "ME 284": "Mechanical Engineering Lab",
    "EECE 205": "Electrical Machines II", "EECE 206": "Electrical Machines Lab",
    "EECE 207": "Electronics II", "EECE 208": "Electronics II Lab",
    "EECE 217": "Electromagnetics", "EECE 222": "Electrical Services Design Lab",
    "GELM 275": "Leadership and Management", "MATH 213": "Statistics",
    "EECE 301": "Signals and Linear Systems", "EECE 303": "Digital Electronics",
    "EECE 304": "Digital Electronics Lab", "EECE 305": "Power Systems",
    "EECE 306": "Power Systems Lab", "EECE 313": "Measurement and Instrumentation",
    "EECE 314": "Measurement and Instrumentation Lab", "EECE 315": "Electronic Materials",
    "GESL 305": "Environment and Sustainability",
    "CSE 371": "Microprocessors", "EECE 309": "Communication Systems",
    "EECE 310": "Communication Systems Lab", "EECE 311": "Digital Signal Processing",
    "EECE 312": "Digital Signal Processing Lab", "EECE 317": "VLSI",
    "EECE 318": "VLSI Lab", "GERM 352": "Research Methodology",
    "EECE 401": "Control Systems", "EECE 407": "Artificial Intelligence and Machine Learning",
    "EECE 451": "Semiconductor Processing", "EECE 457": "VLSI II", "EECE 459": "Optoelectronics",
    "EECE 473": "Power Electronics", "EECE 405": "Solid State Devices",
    "EECE 435": "Optical Fiber Communication", "EECE 437": "Digital Communication",
    "EECE 439": "Mobile Cellular Communication", "EECE 441": "Random Signals and Processes",
    "EECE 443": "Satellite Communication", "EECE 403": "Telecommunication Engineering",
    "EECE 433": "Microwave Engineering", "EECE 445": "Communication Networks", "GEEM 435": "Engineering Ethics and Moral Philosophy",
    "GEPM 465": "Project Management and Finance",
}
SECTIONS = {
    "Class Notes": "Class notes", "Hand notes": "Hand notes",
    "Slides and Sheets": "Slides and sheets", "Lab Sheets": "Lab sheets",
    "Lab Reports": "Lab reports", "Codes and Simulations": "Code and simulations",
    "Quiz and Viva": "Quiz and viva", "CT and Assignments": "Class tests and assignments",
    "CT and Mid Questions": "Class tests and assignments",
    "Term Final Questions": "Term final questions", "Extras": "Extras",
}
SKIP = {"Books"}  # Copyrighted textbooks and solution manuals.


def load(name):
    return json.loads((ROOT / "source" / name).read_text(encoding="utf-8"))


def is_held(key, held):
    return any(key == k or (k.endswith("*") and fnmatchcase(key, k)) for k in held)


def natural(text):
    return [int(p) if p.isdigit() else p.lower() for p in re.split(r"(\d+)", text)]


def clean(name, code):
    stem, _, ext = name.rpartition(".")
    if stem.startswith(code + " - "):
        stem = stem[len(code) + 3:]
    stem = re.sub(r"\.(pptx?|docx?|pdf)$", "", stem, flags=re.I)
    stem = re.sub(r"\s+", " ", stem.replace("_", " "))
    stem = re.sub(rf"[-,\s]*(\bby\s*)?(?<![a-z])({'|'.join(load('student-names.json'))})(?![a-z])", " ", stem, flags=re.I)
    stem = re.sub(r"\(\s*\)", "", re.sub(r"\s+", " ", stem)).strip(" ,.-")
    return stem or name, ext.upper()


def size(n):
    if n < 1024 * 1024:
        return f"{max(1, round(n / 1024))} KB"
    mb = n / 1048576
    return f"{mb:.1f} MB" if mb < 10 else f"{round(mb)} MB"


def entries():
    """Yields (term, code, section, title, extension, bytes, key) for every file."""
    renames = load("renames.json")
    for source in ("mahi-files.json", "bsc-files.json", "unzipped-files.json", "fahmid-files.json", "kabbo-files.json"):
        for folder, name, length in load(source):
            term, code, section = folder.split("/")
            key = f"{folder}/{name}"
            title, ext = clean(name, code)
            yield term, code, section, renames.get(key, title), ext, length, key


def credit(name):
    """Who shared the file, when its original name says so."""
    names = load("credits.json")
    return ", ".join(dict.fromkeys(names[m.lower()] for m in re.findall(rf"(?<![a-z])({'|'.join(names)})(?![a-z])", name, flags=re.I)))


def program(text):
    """The department is EECE, but the program is EEE, so course codes start with EEE."""
    return re.sub(r"EECE(?=[ -]*\d{3}(?!\d))", "EEE", text)


def main():
    published = load("published.json")
    terms = {f"{l}-{t}": {} for l in range(1, 5) for t in (1, 2)}
    for term, code, section, title, ext, length, key in entries():
        files = terms["-".join(re.findall(r"\d", term))].setdefault(code, [])
        # Past papers come from split_finals.py instead, one file per exam.
        if key in published and section != "Term Final Questions":
            by = credit(key.rpartition("/")[2])
            files.append([SECTIONS[section], title, f"{ext}, {size(length)}", published[key]] + ([by] if by else []))
    for term, code, title, length, url in load("finals.json"):
        terms[term].setdefault(code, []).append(["Term final questions", title, f"PDF, {size(length)}", url])
    for subjects in terms.values():
        if not subjects.get("Term General", True):
            del subjects["Term General"]
    out = {}
    for term, subjects in terms.items():
        out[term] = []
        for code in sorted(subjects, key=lambda c: (c == "Term General", natural(c))):
            shared = code == "Term General"
            out[term].append({"code": "" if shared else program(code),
                              "name": "Whole term" if shared else TITLES.get(code, program(code)),
                              # "Year not shown (as EECE 319)" quotes the paper, so it stays.
                              "files": sorted(([f[0], f[1] if "(as " in f[1] else program(f[1]), *f[2:]] for f in subjects[code]), key=lambda f: natural(f[1]))})
    js = ("// Built by tools/build_data.py. Do not edit by hand.\n"
          "// File format: [section, name, type and size, url, who shared it if known]\nwindow.NOTES = ")
    draft = any(not any(c["files"] for c in s) for s in out.values())
    (ROOT / "assets/data.js").write_text(
        js + json.dumps({"draft": draft, "semesters": out}, ensure_ascii=False, indent=1) + ";\n",
        encoding="utf-8", newline="\n")
    for term, s in out.items():
        print(term, len(s), "subjects,", sum(len(c["files"]) for c in s), "files")


if __name__ == "__main__":
    main()
