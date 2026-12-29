"""Uploads one term to its GitHub release, checks every file, then deletes the local copies.

    python tools/publish.py "Level 1 Term 1"           show what would happen
    python tools/publish.py "Level 1 Term 1" --go      do it
"""
from concurrent.futures import ThreadPoolExecutor
import hashlib, json, re, shutil, subprocess, sys, tempfile, unicodedata
from pathlib import Path
from build_data import ROOT, SKIP, entries, is_held, load, main as build

REPO = "WattNotes/wattnotes.github.io"
term, go = sys.argv[1], "--go" in sys.argv
tag = "level-{}-term-{}".format(*re.findall(r"\d", term))
held, redacted = load("held-back.json"), load("redacted.json")


def gh(*args):
    return subprocess.run(["gh", *args], check=True, capture_output=True, text=True, encoding="utf-8").stdout


def asset_name(code, title, ext, used):
    text = unicodedata.normalize("NFKD", f"{code} {title}").encode("ascii", "ignore").decode().lower()
    base = re.sub(r"[^a-z0-9]+", "-", text).strip("-")[:90].strip("-")
    name, n = f"{base}.{ext.lower()}", 2
    while name in used:
        name, n = f"{base}-{n}.{ext.lower()}", n + 1
    used.add(name)
    return name


plan, held_keys, missing, seen = {}, [], [], {}
# Names already taken by files that are online and not being replaced now.
used = {url.rpartition("/")[2] for key, url in load("published.json").items() if f"/{tag}/" in url and not (ROOT / "downloads" / key).is_file()}
used |= {f[4].rpartition("/")[2] for f in load("finals.json") if f"/{tag}/" in f[4]}
for t, code, section, title, ext, length, key in entries():
    if t != term or section in SKIP:
        continue
    path = ROOT / "downloads" / key
    if is_held(key, held):
        held_keys.append(key)
    elif not path.is_file() and key in load("published.json"):
        continue  # Already online.
    elif not path.is_file() or path.stat().st_size != redacted.get(key, length):
        missing.append(key)
    else:
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if (code, digest) in seen:
            continue  # The same file twice in one subject.
        seen[code, digest] = key
        plan[key] = (path, asset_name("whole term" if code == "Term General" else code, title, ext, used), digest)
print(f"{term}: {len(plan)} to upload, {len(held_keys)} held back, {len(missing)} not downloaded")
for key in missing:
    print("  not downloaded:", key)
if not go:
    sys.exit()

if subprocess.run(["gh", "release", "view", tag, "-R", REPO], capture_output=True).returncode:
    gh("release", "create", tag, "-R", REPO, "--title", term, "--notes", f"Files for {term}. Browse them on the WattNotes site.")


def online():
    pages = json.loads(gh("api", "--paginate", "--slurp", f"repos/{REPO}/releases/tags/{tag}"))
    rid = pages[0]["id"]
    pages = json.loads(gh("api", "--paginate", "--slurp", f"repos/{REPO}/releases/{rid}/assets?per_page=100"))
    return {a["name"]: a for page in pages for a in page}


have = online()
with tempfile.TemporaryDirectory(dir=ROOT / "downloads") as tmp:
    todo = []
    for path, name, digest in plan.values():
        if have.get(name, {}).get("digest") != "sha256:" + digest:
            shutil.copyfile(path, Path(tmp) / name)
            todo.append(str(Path(tmp) / name))
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda part: gh("release", "upload", tag, "-R", REPO, "--clobber", *part),
                      [todo[i::8] for i in range(8) if todo[i::8]]))

have, published, bad = online(), load("published.json"), []
for key, (path, name, digest) in plan.items():
    asset = have.get(name)
    if asset and asset["state"] == "uploaded" and asset["digest"] == "sha256:" + digest:
        published[key] = asset["browser_download_url"]
    else:
        bad.append(key)
(ROOT / "source/published.json").write_text(json.dumps(published, indent=1, ensure_ascii=False), encoding="utf-8")
print(f"verified {len(plan) - len(bad)} of {len(plan)} by checksum")
if bad:
    sys.exit("Kept the local copies. Not verified: " + ", ".join(bad))
folder = (ROOT / "downloads" / term).resolve()
assert folder.parent == (ROOT / "downloads").resolve()
if folder.exists():
    shutil.rmtree(folder)
print("deleted local copies of", term)
build()
