"""Cuts the term final compilations into one file per course and exam.

Each line of PAPERS reads: source file, first-last page, term, course, exam name.
Reads the PDFs from the folder given, uploads to the term's release, checks
every upload, then writes source/finals.json for build_data.py.
    python tools/split_finals.py <folder with the pdfs> [--go]
"""
import hashlib, json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import pymupdf

ROOT = Path(__file__).resolve().parent.parent
REPO = "WattNotes/wattnotes.github.io"
PAPERS = """
1-1__chem-101-spring-term-final-2022 all 1-1 CHEM 101 = Spring 2022
1-1__eece-101-spring-term-final-2022 all 1-1 EECE 101 = Spring 2022
1-1__gebs-101-spring-term-final-2022 all 1-1 GEBS 101 = Spring 2022
1-1__math-101-spring-term-final-2022 all 1-1 MATH 101 = Spring 2022
1-1__phy-101-spring-term-final-2022 all 1-1 PHY 101 = Spring 2022
2-1__eece-201-eece-201-tf-1 1-6 2-1 EECE 201 = Spring 2022
2-1__eece-201-eece-201-tf-1 7-12 2-1 EECE 201 = Spring 2021 (February)
2-1__eece-201-eece-201-tf-1 13-17 2-1 EECE 201 = Spring 2019
2-1__eece-201-eece-201-tf-1 18-22 2-1 EECE 201 = Spring 2018
2-1__eece-203-eece-203-tf-1 1-3 2-1 EECE 203 = Spring 2022
2-1__eece-203-eece-203-tf-1 4-7 2-1 EECE 203 = Spring 2021 (February)
2-1__eece-203-eece-203-tf-1 8-10 2-1 EECE 203 = Spring 2019
2-1__eece-203-eece-203-tf-1 11-13 2-1 EECE 203 = Spring 2018
2-1__gee-201-gee-201-1 all 2-1 GEE 201 = Spring 2022
2-1__math-205-math-205-tf-1 1-2 2-1 MATH 205 = Spring 2022
2-1__math-205-math-205-tf-1 3-4 2-1 MATH 205 = Spring 2021 (February)
2-1__math-205-math-205-tf-1 5-6 2-1 MATH 205 = Spring 2019
2-1__math-205-math-205-tf-1 7-8 2-1 MATH 205 = Spring 2018
2-1__me-283-me-283-tf-1 1-4 2-1 ME 283 = Spring 2022
2-1__me-283-me-283-tf-1 5-10 2-1 ME 283 = Spring 2021 (February)
2-1__me-283-me-283-tf-1 11-17 2-1 ME 283 = Spring 2019
2-1__me-283-me-283-tf-1 18-20 2-1 ME 283 = Spring 2018
2-2__whole-term-questions-2-1-2023 1-5 2-1 EECE 201 = Spring 2023
2-2__whole-term-questions-2-1-2023 6-7 2-1 GEE 201 = Spring 2023
2-2__whole-term-questions-2-1-2023 8-10 2-1 EECE 203 = Spring 2023
2-2__whole-term-questions-2-1-2023 11-12 2-1 MATH 205 = Spring 2023
2-2__whole-term-questions-2-1-2023 13-26 2-1 ME 283 = Spring 2023
2-2__whole-term-exam-question 5-7 2-1 EECE 203 = Spring 2021 (BMA)
2-2__whole-term-exam-question 8-11 2-1 EECE 203 = Spring 2021 (July)
2-2__eece-205-eece-205-2020-2023 1-4 2-2 EECE 205 = Fall 2020
2-2__eece-205-eece-205-2020-2023 5-7 2-2 EECE 205 = Fall 2021
2-2__eece-205-eece-205-2020-2023 8-10 2-2 EECE 205 = Fall 2022
2-2__eece-205-eece-205-2020-2023 11-14 2-2 EECE 205 = Fall 2023
2-2__eece-207-2022-2023 1-4 2-2 EECE 207 = Fall 2022
2-2__eece-207-2022-2023 5-8 2-2 EECE 207 = Fall 2023
2-2__eece-217-2020-2023 1-3 2-2 EECE 217 = Fall 2020
2-2__eece-217-2020-2023 4-7 2-2 EECE 217 = Fall 2021
2-2__eece-217-2020-2023 8-11 2-2 EECE 217 = Fall 2022
2-2__eece-217-2020-2023 12-14 2-2 EECE 217 = Fall 2023
2-2__gelm-275-2022-2023 1-2 2-2 GELM 275 = Fall 2022
2-2__gelm-275-2022-2023 3-4 2-2 GELM 275 = Fall 2023
2-2__math-213-2022-2023 1-7 2-2 MATH 213 = Fall 2022
2-2__math-213-2022-2023 8-13 2-2 MATH 213 = Fall 2022 (retake)
2-2__math-213-2022-2023 16-18 2-2 MATH 213 = Fall 2023
2-2__whole-term-all-questions 1-3 2-2 EECE 207 = Spring 2021 (BMA)
2-2__whole-term-all-questions 4-7 2-2 EECE 205 = Spring 2021 (BMA)
2-2__whole-term-all-questions 8-11 2-2 EECE 217 = Spring 2021 (BMA)
2-2__whole-term-all-questions 12-15 2-2 EECE 207 = Fall 2021 (BMA)
2-2__whole-term-all-questions 16-17 2-2 MATH 213 = Fall 2021 (BMA, Term I)
2-2__whole-term-all-questions 18-21 2-2 EECE 205 = Fall 2021 (BMA)
2-2__whole-term-all-questions 22-23 2-2 MATH 213 = Fall 2021 (BMA, Term II)
2-2__whole-term-all-questions 24-28 2-2 EECE 217 = Fall 2021 (BMA)
2-2__whole-term-all-questions 29-30 2-2 EECE 205 = Short term 2020
2-2__whole-term-all-questions 31-32 2-2 MATH 213 = Short term 2020
2-2__whole-term-all-questions 33-38 2-2 EECE 207 = Fall 2020 (paper 1)
2-2__whole-term-all-questions 39-43 2-2 EECE 207 = Fall 2020 (paper 2)
2-2__whole-term-all-questions 44-47 2-2 MATH 213 = Fall 2020
2-2__whole-term-all-questions 55-58 2-2 EECE 217 = Fall 2019
2-2__whole-term-all-questions 59-61 2-2 MATH 213 = Fall 2019
2-2__whole-term-all-questions 62-65 2-2 EECE 207 = Fall 2019
2-2__whole-term-all-questions 66-67 2-2 MATH 213 = Short term 2019
3-1__whole-term-3-1-final-questions-2022 1-3 3-1 EECE 315 = Spring 2022
3-1__whole-term-3-1-final-questions-2022 4-8 3-1 EECE 305 = Spring 2022
3-1__whole-term-3-1-final-questions-2022 9-13 3-1 EECE 301 = Spring 2022
3-1__whole-term-3-1-final-questions-2022 14-18 3-1 EECE 313 = Spring 2022
3-1__whole-term-3-1-final-questions-2022 19-21 3-1 EECE 303 = Spring 2022
3-1__whole-term-old-question 1-2 3-1 EECE 313 = Spring 2023
3-1__whole-term-old-question 3-5 3-1 EECE 315 = Spring 2023
3-1__whole-term-old-question 6-7 3-1 GESL 305 = Spring 2023
3-1__whole-term-old-question 8-10 3-1 EECE 303 = Spring 2023
3-1__whole-term-old-question 11-15 3-1 EECE 305 = Spring 2023
3-1__whole-term-old-question 16-19 3-1 EECE 315 = Spring 2021
3-1__whole-term-old-question 20-23 3-1 EECE 303 = Spring 2021
3-1__whole-term-old-question 24-28 3-1 EECE 313 = Spring 2021
3-1__whole-term-old-question 29-34 3-1 EECE 305 = Spring 2021
3-1__whole-term-old-question 35-37 3-1 EECE 313 = Spring 2019
3-1__whole-term-old-question 38-41 3-1 EECE 303 = Spring 2019
3-2__whole-term-3-2-old-questions-past-to-2025 1-4 3-2 EECE 309 = Fall 2024
3-2__whole-term-3-2-old-questions-past-to-2025 5-7 3-2 EECE 309 = Fall 2023
3-2__whole-term-3-2-old-questions-past-to-2025 8-12 3-2 EECE 309 = Fall 2020
3-2__whole-term-3-2-old-questions-past-to-2025 13-15 3-2 EECE 309 = Fall 2021
3-2__whole-term-3-2-old-questions-past-to-2025 16-18 3-2 EECE 309 = Fall 2022
3-2__whole-term-3-2-old-questions-past-to-2025 19-20 3-2 EECE 309 = Supplementary 2022
3-2__whole-term-3-2-old-questions-past-to-2025 21-23 3-2 EECE 309 = Short term 2019
3-2__whole-term-3-2-old-questions-past-to-2025 24-26 3-2 CSE 371 = Fall 2024
3-2__whole-term-3-2-old-questions-past-to-2025 27-29 3-2 CSE 371 = Special supplementary 2021
3-2__whole-term-3-2-old-questions-past-to-2025 30-34 3-2 CSE 371 = Fall 2019
3-2__whole-term-3-2-old-questions-past-to-2025 35-38 3-2 CSE 371 = Fall 2023
3-2__whole-term-3-2-old-questions-past-to-2025 39-42 3-2 CSE 371 = Fall 2022
3-2__whole-term-3-2-old-questions-past-to-2025 43-45 3-2 CSE 371 = Supplementary 2022
3-2__whole-term-3-2-old-questions-past-to-2025 46-49 3-2 EECE 311 = Fall 2024
3-2__whole-term-3-2-old-questions-past-to-2025 50-52 3-2 EECE 311 = Fall 2022
3-2__whole-term-3-2-old-questions-past-to-2025 53-56 3-2 EECE 311 = Fall 2023
3-2__whole-term-3-2-old-questions-past-to-2025 57-59 3-2 EECE 311 = Fall 2021
3-2__whole-term-3-2-old-questions-past-to-2025 60-62 3-2 EECE 311 = Short term 2020
3-2__whole-term-3-2-old-questions-past-to-2025 63-66 3-2 EECE 311 = Fall 2020
3-2__whole-term-3-2-old-questions-past-to-2025 67-69 3-2 EECE 311 = Fall 2019
3-2__whole-term-3-2-old-questions-past-to-2025 70-72 3-2 EECE 311 = Fall 2018
3-2__whole-term-3-2-old-questions-past-to-2025 73-77 3-2 EECE 317 = Fall 2024
3-2__whole-term-3-2-old-questions-past-to-2025 78-82 3-2 EECE 317 = Special supplementary 2021
3-2__whole-term-3-2-old-questions-past-to-2025 83-85 3-2 EECE 317 = Fall 2019
3-2__whole-term-3-2-old-questions-past-to-2025 86-88 3-2 EECE 317 = Supplementary 2022
3-2__whole-term-3-2-old-questions-past-to-2025 89-92 3-2 EECE 317 = Fall 2021
4-1__whole-term-term-final-2025-electronics 1-10 4-1 EECE 401 = Spring 2025
4-1__whole-term-term-final-2025-electronics 11-20 4-1 EECE 407 = Spring 2025
4-1__whole-term-term-final-2025-electronics 21-25 4-1 EECE 451 = Spring 2025
4-1__whole-term-term-final-2025-electronics 26-31 4-1 EECE 457 = Spring 2025
4-1__whole-term-term-final-2025-electronics 32-37 4-1 EECE 459 = Spring 2025
4-1__whole-term-previous-year-4-1-2023 1-4 4-1 EECE 401 = Spring 2023
4-1__whole-term-previous-year-4-1-2023 5-9 4-1 EECE 407 = Spring 2023
4-1__whole-term-previous-year-4-1-2023 10-12 4-1 EECE 445 = Spring 2023
4-1__whole-term-previous-year-4-1-2023 13-15 4-1 EECE 403 = Spring 2023
4-1__whole-term-previous-year-4-1-2023 16-18 4-1 EECE 433 = Spring 2023
4-1__whole-term-previous-year-ques 26-28 4-2 EECE 437 = Fall 2019
4-1__whole-term-previous-year-ques 29-34 4-2 EECE 443 = Fall 2019
4-2__eece-405-eece405-finals all 4-2 EECE 405 = Fall 2024
4-2__eece-405-ssd-short-term-jan-20 all 4-2 EECE 405 = Short term 2020
4-2__whole-term-ssd-question 1-3 4-2 EECE 405 = Year not shown (as EECE 319)
4-2__whole-term-ssd-question 4-6 4-2 EECE 405 = Year not shown (as EECE 397)
4-2__eece-435-eece-435-finals all 4-2 EECE 435 = Fall 2024
4-2__eece-437-eece437-finals all 4-2 EECE 437 = Fall 2024
4-2__eece-439-mobile-com-supply-2022 all 4-2 EECE 439 = Supplementary 2022
4-2__eece-441-random-signals-processes 7-11 4-2 EECE 441 = Supplementary 2022 (Biomedical)
4-2__eece-443-eece-443-finals all 4-2 EECE 443 = Fall 2024
4-2__eece-443-satellite-supply-2022 all 4-2 EECE 443 = Supplementary 2022
4-2__geem-435-geem435-finals all 4-2 GEEM 435 = Fall 2024
4-2__gepm-465-gepm465-finals all 4-2 GEPM 465 = Fall 2024
4-2__whole-term-final-term-2019 1-3 4-2 EECE 441 = Fall 2019
4-2__whole-term-final-term-2019 13-15 4-2 EECE 435 = Fall 2019
4-2__whole-term-final-term-2019 16-19 2-2 Term General = HUM 279 Financial and Managerial Accounting, Fall 2019
4-2__whole-term-final-term-2019 20-22 4-2 EECE 439 = Fall 2019
4-2__whole-term-final-term-2020 1-3 4-2 EECE 441 = Fall 2020
4-2__whole-term-final-term-2020 4-7 4-2 EECE 435 = Fall 2020
4-2__whole-term-final-term-2020 8-11 4-2 EECE 437 = Fall 2020
4-2__whole-term-final-term-2020 12-16 4-2 EECE 443 = Fall 2020
4-2__whole-term-final-term-2020 17-18 4-2 EECE 439 = Fall 2020 (Section B)
4-2__whole-term-final-term-2021 1-3 4-2 EECE 439 = Fall 2021
4-2__whole-term-final-term-2021 4-9 4-2 EECE 443 = Fall 2021
4-2__whole-term-final-term-2021 10-12 4-2 EECE 435 = Fall 2021
4-2__whole-term-final-term-2021 13-18 4-2 EECE 441 = Fall 2021
4-2__whole-term-final-term-2021 19-21 4-2 EECE 437 = Fall 2021
4-2__whole-term-final-term-2022 1-3 4-2 EECE 435 = Fall 2022
4-2__whole-term-final-term-2022 4-6 4-2 EECE 437 = Fall 2022
4-2__whole-term-final-term-2022 7-12 4-2 EECE 443 = Fall 2022
4-2__whole-term-final-term-2023 1-3 4-2 EECE 437 = Fall 2023
4-2__whole-term-final-term-2023 4-7 4-2 EECE 435 = Fall 2023
4-2__whole-term-final-term-2023 8-10 4-2 EECE 439 = Fall 2023
4-2__whole-term-short-term-final-2019 1-4 4-2 EECE 441 = Short term 2019
4-2__whole-term-short-term-final-2019 5-8 4-2 EECE 443 = Short term 2019
"""
# Page: middle of a handwritten signature, in units of 1/300 page width, y measured from the page bottom.
SIGNED = {"2-2__whole-term-questions-2-1-2023": {16: (74, 54), 17: (232, 68), 18: (229, 56), 19: (241, 47), 20: (246, 88),
          21: (237, 108), 22: (232, 113), 23: (230, 124), 24: (225, 94), 25: (244, 70), 26: (238, 79)}}


def parse():
    for line in PAPERS.strip().splitlines():
        left, title = line.split(" = ")
        src, pages, term, code = left.split(" ", 3)
        yield src, pages, term, code, title


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def tag(term):
    return f"level-{term[0]}-term-{term[2]}"


def main():
    folder, go = Path(sys.argv[1]), "--go" in sys.argv
    out = folder / "split"
    out.mkdir(exist_ok=True)
    result, uploads, used = [], {}, {}
    for src, pages, term, code, title in parse():
        path = folder / f"{src}.pdf"
        old_term, old_name = src.split("__")
        if pages == "all":
            result.append([term, code, title, path.stat().st_size, f"https://github.com/{REPO}/releases/download/{tag(old_term)}/{old_name}.pdf"])
            continue
        a, b = map(int, pages.split("-"))
        used.setdefault(src, []).extend(range(a, b + 1))
        name = f"final-{slug(code)}-{slug(title)}.pdf"
        with pymupdf.open(path) as whole, pymupdf.open() as part:
            part.insert_pdf(whole, from_page=a - 1, to_page=b - 1)
            assert len(part) == b - a + 1
            for n, (x, up) in SIGNED.get(src, {}).items():
                if a <= n <= b:
                    page = part[n - a]
                    u = page.rect.width / 300
                    y = page.rect.height - up * u
                    page.add_redact_annot(pymupdf.Rect((x - 24) * u, y - 15 * u, (x + 24) * u, y + 15 * u) * page.derotation_matrix, fill=(1, 1, 1))
                    page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_PIXELS)
                    # Blanking leaves a huge uncompressed picture, so save the page as a JPEG again.
                    zoom = 1500 / page.rect.width
                    size, jpg = page.rect, page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False).tobytes("jpeg", 80)
                    part.delete_page(n - a)
                    part.new_page(n - a, size.width, size.height).insert_image(pymupdf.Rect(0, 0, size.width, size.height), stream=jpg)
            part.set_metadata({})
            part.save(out / name, garbage=4, deflate=True)
        assert name not in uploads.setdefault(term, []), name
        uploads[term].append(name)
        result.append([term, code, title, (out / name).stat().st_size, f"https://github.com/{REPO}/releases/download/{tag(term)}/{name}"])
    for src, pages in used.items():
        assert len(pages) == len(set(pages)), src
        left = sorted(set(range(1, len(pymupdf.open(folder / f"{src}.pdf")) + 1)) - set(pages))
        if left:
            print("pages left out (repeats):", src, left)
    print(len(result), "papers,", sum(map(len, uploads.values())), "new files,",
          round(sum(f.stat().st_size for f in out.glob("*.pdf")) / 1e6), "MB")
    if not go:
        return
    def send(item):
        term, names = item
        subprocess.run(["gh", "release", "upload", tag(term), "-R", REPO, "--clobber", *[str(out / n) for n in names]], check=True, capture_output=True)
        assets = json.loads(subprocess.run(["gh", "api", "--paginate", "--slurp", f"repos/{REPO}/releases/tags/{tag(term)}"], check=True, capture_output=True, encoding="utf-8").stdout)[0]
        assets = json.loads(subprocess.run(["gh", "api", "--paginate", "--slurp", f"repos/{REPO}/releases/{assets['id']}/assets?per_page=100"], check=True, capture_output=True, encoding="utf-8").stdout)
        have = {a["name"]: a["digest"] for page in assets for a in page}
        for n in names:
            assert have.get(n) == "sha256:" + hashlib.sha256((out / n).read_bytes()).hexdigest(), n
        return f"{term}: {len(names)} uploaded and checked"
    with ThreadPoolExecutor(4) as pool:
        for line in pool.map(send, uploads.items()):
            print(line, flush=True)
    (ROOT / "source/finals.json").write_text(json.dumps(result, indent=0), encoding="utf-8")


if __name__ == "__main__":
    main()
