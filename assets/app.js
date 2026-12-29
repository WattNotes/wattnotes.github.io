(() => {
  const { el, tower, campus } = window.Watt;
  const terms = window.NOTES.semesters;
  // Sections of a subject page, in order. Empty ones are left out.
  const TYPES = ["Class notes", "Hand notes", "Slides and sheets", "Lab sheets", "Lab reports",
    "Code and simulations", "Quiz and viva", "Class tests and assignments", "Term final questions", "Videos", "Extras"];
  const FINALS = "Term final questions";
  // Paste a Google Form link here to collect notes there instead of on GitHub.
  const SHARE_FORM = "";
  const ISSUES = "https://github.com/WattNotes/wattnotes.github.io/issues/new";
  const $ = id => document.getElementById(id);
  const state = { page: null, term: null, course: null, type: "All", query: "", share: null };

  // Course codes used to start with EECE. Old links and searches with it still work.
  const current = text => (text || "").toLowerCase().replace(/eece/g, "eee");
  const termName = id => `Level ${id[0]}, Term ${id[2]}`;
  const slug = c => (c.code || c.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const label = c => (c.code && c.code !== c.name ? `${c.code}: ${c.name}` : c.name);
  const kindsOf = c => TYPES.filter(t => c.files.some(f => f[0] === t));
  const isReady = id => terms[id].some(c => c.files.length);

  // Courses first, then labs, then files that cover the whole term.
  const GROUPS = ["Courses", "Labs", "For the whole term"];
  const groupOf = c => (!c.code ? GROUPS[2] : /\blab\b/i.test(c.name) ? GROUPS[1] : GROUPS[0]);
  for (const list of Object.values(terms)) list.sort((a, b) => GROUPS.indexOf(groupOf(a)) - GROUPS.indexOf(groupOf(b)));
  const grouped = list => GROUPS.map(g => [g, list.filter(c => groupOf(c) === g)]).filter(([, items]) => items.length);

  // Videos sit on their subject's page like any other material.
  for (const [address, title, info, id, channel] of window.VIDEOS || []) {
    const [term, name] = address.split("/");
    const list = info === "Playlist";
    terms[term].find(c => slug(c) === name)?.files.push(["Videos", title, info, `https://www.youtube.com/${list ? "playlist?list=" : "watch?v="}${id}`, `${channel} (YouTube)`]);
  }

  // GitHub only offers files as downloads, so viewing goes through Google's viewer
  // (PDF, RTF) or Microsoft's (Office). Both refuse files over their size limits.
  function viewUrl(info, url) {
    if (info === "Playlist") return `https://www.youtube-nocookie.com/embed/videoseries?list=${url.split("list=")[1]}`;
    if (info === "Video") return `https://www.youtube-nocookie.com/embed/${url.split("v=")[1]}`;
    const [ext, size] = info.split(", ");
    const mb = parseFloat(size) / (size.endsWith("KB") ? 1024 : 1);
    const src = encodeURIComponent(url);
    if (/^(PDF|RTF)$/.test(ext) && mb < 20) return `https://docs.google.com/viewer?embedded=true&url=${src}`;
    if (/^(DOCX?|PPTX?|XLSX?)$/.test(ext) && mb < 10) return `https://view.officeapps.live.com/op/embed.aspx?src=${src}`;
    return null;
  }

  function remember(term, course) {
    try { localStorage.last = `${term}/${slug(course)}`; } catch { /* private window */ }
  }
  function lastSubject() {
    try {
      const [term, name] = current(localStorage.last).split("/");
      const course = Object.hasOwn(terms, term) && terms[term].find(c => slug(c) === name);
      return course ? [term, course] : null;
    } catch { return null; }
  }

  // Trees beside each tower on the home page: x, y, size.
  const TREES = [[[30, 296, 11], [50, 306, 8]], [[212, 294, 12]], [[36, 298, 8], [196, 302, 10], [214, 290, 7]], [[26, 292, 9], [44, 304, 12]]];

  /* Menu */
  function buildMenu() {
    $("terms-menu").append(...["1", "2", "3", "4"].map(level => el("div", {},
      el("p", {}, `Level ${level}`),
      ...["1", "2"].map(t => el("a", { href: `#${level}-${t}`, "aria-label": `Level ${level}, Term ${t}` }, `Term ${t}`)))));
  }
  function toggleTerms(open) {
    $("terms-menu").hidden = !open;
    $("terms-button").setAttribute("aria-expanded", String(open));
  }
  function closeAll() {
    toggleTerms(false);
    $("nav").classList.remove("open");
    $("menu-button").setAttribute("aria-expanded", "false");
  }

  function setHead(title, summary, crumbs = [], level = null) {
    $("title").textContent = title;
    $("summary").textContent = summary;
    $("crumbs").replaceChildren(...(crumbs.length
      ? [el("ol", {}, ...crumbs.map(([text, href]) => el("li", {}, el("a", { href }, text))))] : []));
    $("head-art").replaceChildren(...(level ? [tower(level === "4")] : []));
  }

  /* Home */
  const SECTIONS = ["towers", "courses", "news"];
  function renderHome() {
    setHead("Notes of the Department of EECE, MIST", "");
    $("summary").append("Department of Electrical, Electronic and Communication Engineering", el("br"), "Program: Electrical and Electronic Engineering (EEE)", el("br"), "Military Institute of Science and Technology");
    $("head-art").replaceChildren(campus());
    const last = lastSubject();
    // The four MIST towers are the four levels.
    $("content").replaceChildren(
      el("div", { class: "top" }, el("section", { id: "towers" }, el("h2", {}, "Pick your tower"), el("p", { class: "lead" }, "Four towers, four levels. Choose your term."),
        el("ul", { class: "campus" }, ...["1", "2", "3", "4"].map(level => el("li", { class: "level" },
          tower(level === "4", TREES[level - 1]),
          el("h3", {}, `Level ${level}`),
          el("div", { class: "doors" }, ...["1", "2"].map(t => el("a", { href: `#${level}-${t}`, "aria-label": `Level ${level}, Term ${t}${isReady(`${level}-${t}`) ? "" : ", coming soon"}` },
            `Term ${t}`, ...(isReady(`${level}-${t}`) ? [] : [el("span", {}, "Soon")]))))))),
        ...(last ? [el("p", { class: "resume" }, "Continue where you left off: ", el("a", { href: `#${last[0]}/${slug(last[1])}` }, label(last[1])))] : [])), news()),
      courseMap(),
      thanks());
    drawLinks();
  }

  /* Course map: one area at a time, a column for each term, with lines to the courses that build on each. */
  const found = {}, lab = {};
  for (const id in terms) for (const c of terms[id]) if (c.code) found[c.code] = { id, name: window.MAP.short[c.code] || c.name, isLab: groupOf(c) === "Labs", href: `#${id}/${slug(c)}` };
  const links = window.MAP.links.trim().split("\n").flatMap(line => {
    const codes = line.split(">").map(c => c.trim());
    return codes.slice(1).map((c, i) => [codes[i], c]);
  }).filter(pair => pair.every(c => found[c]));
  // A lab in the same term sits inside its course's box, so it needs no box or line of its own.
  for (const [a, b] of links) if (found[b].isLab && !found[a].isLab && found[a].id === found[b].id) lab[a] = b;
  const owner = code => Object.keys(lab).find(c => lab[c] === code) || code;
  const pairs = links.map(pair => pair.map(owner)).filter(([a, b]) => a !== b);
  // Every course before (side 0) or after (side 1) this one.
  function chain(code, side, seen = new Set()) {
    for (const pair of pairs) if (pair[1 - side] === code && !seen.has(pair[side])) chain(pair[side], side, seen.add(pair[side]));
    return seen;
  }

  let area = Object.keys(window.MAP.areas)[0];
  function courseMap() {
    const holder = el("div", { class: "map", id: "map" });
    const chips = el("div", { class: "filters", role: "group", "aria-label": "Choose an area" }, ...Object.keys(window.MAP.areas).map(name => {
      const button = el("button", { type: "button", "aria-pressed": String(name === area) }, name);
      button.addEventListener("click", () => {
        area = name;
        for (const b of chips.children) b.setAttribute("aria-pressed", String(b === button));
        fillMap(holder);
        drawLinks();
      });
      return button;
    }));
    fillMap(holder);
    return el("section", { id: "courses" }, el("h2", {}, "Course map"), el("p", { class: "lead" }, "Pick an area to see its courses term by term. Click a course to open its notes."), chips, holder);
  }
  function fillMap(holder) {
    const codes = window.MAP.areas[area].filter(c => found[c] && owner(c) === c);
    const ids = Object.keys(terms).filter(id => codes.some(c => found[c].id === id));
    const column = c => ids.indexOf(found[c].id);
    // A course takes the row of the course before it when the places between them are free, so its
    // line crosses no box. When that would make the map taller, it takes any free row in its term.
    const height = Math.max(...ids.map(id => codes.filter(c => found[c].id === id).length));
    const taken = new Set(), row = {};
    for (const code of [...codes].sort((a, b) => column(a) - column(b))) {
      const before = pairs.filter(p => p[1] === code && p[0] in row).map(p => p[0]);
      const col = column(code), rows = [...before.map(c => row[c]), ...Array(height).keys()];
      const pick = start => {
        const cells = y => Array.from({ length: col - start + 1 }, (_, i) => `${start + i} ${y}`);
        const y = rows.find(y => cells(y).every(k => !taken.has(k)));
        if (y !== undefined) cells(y).forEach(k => taken.add(k));
        return y;
      };
      row[code] = (before.length ? pick(Math.min(...before.map(column)) + 1) : undefined) ?? pick(col) ?? height;
    }
    holder.style.setProperty("--terms", ids.length);
    holder.replaceChildren(...ids.map((id, i) => el("section", {},
      el("h3", { style: `grid-column: ${i + 1}` }, el("a", { href: `#${id}` }, `Level ${id[0]}, Term ${id[2]}`)),
      ...codes.filter(c => found[c].id === id).sort((a, b) => row[a] - row[b]).map(c => el("div", { class: "node", "data-code": c, "data-row": row[c], style: `grid-area: ${row[c] + 2} / ${i + 1}` },
        el("a", { href: found[c].href }, el("b", {}, c), ...(found[c].name === c ? [] : [found[c].name])),
        ...(lab[c] ? [el("a", { class: "lab", href: found[lab[c]].href, "aria-label": `${lab[c]}: ${found[lab[c]].name}` }, "Lab")] : []))))));
    // Pointing at a course lights up everything it builds on and leads to.
    const light = code => {
      const lit = code ? new Set([code, ...chain(code, 0), ...chain(code, 1)]) : new Set();
      for (const node of holder.querySelectorAll(".node")) node.classList.toggle("lit", lit.has(node.dataset.code));
      for (const line of holder.querySelectorAll("path")) line.classList.toggle("lit", lit.has(line.dataset.from) && lit.has(line.dataset.to));
    };
    for (const node of holder.querySelectorAll(".node")) {
      for (const on of ["pointerenter", "focusin"]) node.addEventListener(on, () => light(node.dataset.code));
      for (const off of ["pointerleave", "focusout"]) node.addEventListener(off, () => light());
    }
  }
  // Lines are measured from the page, so they are drawn after it and again when its size changes.
  function drawLinks() {
    const grid = $("map");
    if (!grid) return;
    grid.querySelector("svg")?.remove();
    const box = grid.getBoundingClientRect(), half = parseFloat(getComputedStyle(grid).columnGap) / 2 || 0;
    const at = Object.fromEntries([...grid.querySelectorAll(".node")].map(n => [n.dataset.code, n.getBoundingClientRect()]));
    const nodes = [...grid.querySelectorAll(".node")], rowOf = c => nodes.find(n => n.dataset.code === c).dataset.row;
    // Leave out a line that would run through another box. Pointing at the course still lights both ends.
    const blocked = (a, b) => nodes.some(n => n.dataset.row === rowOf(b) && at[n.dataset.code].left > at[a].right && at[n.dataset.code].right < at[b].left);
    const paths = pairs.filter(([a, b]) => at[a] && at[b] && at[b].left > at[a].right && !blocked(a, b)).map(([a, b]) => {
      const x = at[a].right - box.left, y1 = at[a].top + at[a].height / 2 - box.top, y2 = at[b].top + at[b].height / 2 - box.top;
      return `<path data-from="${a}" data-to="${b}" d="M${x} ${y1}C${x + half} ${y1} ${x + half} ${y2} ${x + half * 2} ${y2}H${at[b].left - box.left}"/>`;
    });
    grid.insertAdjacentHTML("afterbegin", `<svg aria-hidden="true">${paths.join("")}</svg>`);
  }

  /* News, and thanks to everyone whose notes are here */
  function when(date) {
    const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(`${date}T00:00`)) / 864e5);
    return days <= 0 ? "Today" : days === 1 ? "Yesterday" : days < 8 ? `${days} days ago` : new Date(`${date}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  }
  function findCourse(address) {
    const [id, name] = current(address).split("/");
    return Object.hasOwn(terms, id) ? terms[id].find(c => slug(c) === name) : null;
  }
  function news() {
    const items = window.NEWS.map(n => {
      const course = n.shared && findCourse(n.shared);
      const fresh = Date.now() - new Date(`${n.date}T00:00`) < 8 * 864e5;
      return el("li", {}, el("p", {}, ...(n.by
        ? [el("strong", {}, n.by), n.batch ? ` (${n.batch})` : "", fresh ? " just shared notes for " : " shared notes for ", course ? el("a", { href: `#${n.shared}` }, label(course)) : n.shared, "."]
        : [n.link ? el("a", { href: n.link }, n.text) : n.text])), el("time", { datetime: n.date }, when(n.date)));
    });
    const more = el("button", { class: "btn", type: "button" }, "Show older news");
    items.slice(4).forEach(li => { li.hidden = true; });
    more.addEventListener("click", () => { items.forEach(li => { li.hidden = false; }); more.remove(); });
    return el("section", { id: "news", class: "box news" }, el("h2", {}, "News"), el("ul", {}, ...items), ...(items.length > 4 ? [more] : []));
  }
  function thanks() {
    const people = new Set([...window.THANKS, ...window.NEWS.filter(n => n.by).map(n => n.by + (n.batch ? ` (${n.batch})` : "")),
      ...Object.values(terms).flat().flatMap(c => c.files).flatMap(f => (f[4] ? f[4].split(", ") : []))]);
    const batches = {};
    const place = name => window.THANKS_LAST.includes(name) - window.THANKS_FIRST.includes(name);
    for (const person of [...people].sort()) {
      const [, name, batch = "Others"] = person.match(/^(.*?)(?: \((.*)\))?$/);
      (batches[batch] ||= []).push(name);
    }
    return el("section", { class: "thanks" }, el("h2", {}, "Thanks for sharing your notes"),
      el("dl", {}, ...window.THANKS_BATCHES.map(([b, text]) => el("div", {}, el("dt", {}, b), el("dd", {}, text))), ...Object.keys(batches).sort().map(b => el("div", {}, el("dt", {}, b), el("dd", {}, batches[b].sort((x, y) => place(x) - place(y)).join(", "))))),
      el("p", {}, el("a", { href: "#share" }, "Share yours"), " and your name goes here too."));
  }

  function card(id, course, detail) {
    return el("li", {}, el("a", { class: "card", href: `#${id}/${slug(course)}` },
      el("span", { class: "code" }, course.code || termName(id)),
      ...(course.code === course.name ? [] : [el("span", { class: "card-name" }, course.name)]),
      el("span", { class: "kinds" }, detail)));
  }

  function renderTerm() {
    const list = terms[state.term];
    setHead(termName(state.term), "", [["Home", "#home"]], state.term[0]);
    $("content").replaceChildren(...(list.length ? grouped(list).map(([name, items]) =>
      el("section", { class: `shelf${name === "Labs" ? " labs" : ""}` }, el("h2", {}, name),
        el("ul", { class: "cards" }, ...items.map(c => card(state.term, c, kindsOf(c).join(", ") || "Coming soon")))))
      : [el("p", { class: "empty" }, "No subjects for this term yet.")]));
  }

  function fileRow([, name, info, url, by], course) {
    const view = viewUrl(info, url), video = url.startsWith("https://www.youtube.com/");
    const open = view && el("a", { class: "view", href: video ? url : view, target: "_blank", rel: "noopener", "aria-label": `${video ? "Watch" : "View"} ${name}` }, video ? "Watch" : "View");
    open?.addEventListener("click", e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || !$("viewer").showModal) return;
      e.preventDefault();
      openViewer(`${course.code} ${name}`.trim(), view, url);
    });
    return el("li", { class: "file" },
      el("span", { class: "file-name" }, name, ...(by ? [el("span", { class: "by" }, `${video ? "By" : "Shared by"} ${by}`)] : [])),
      el("span", { class: "size" }, info),
      el("span", { class: "actions" }, ...(open ? [open] : []), video ? el("a", { href: url, target: "_blank", rel: "noopener", "aria-label": `Open ${name} on YouTube` }, "YouTube") : el("a", { href: url, "aria-label": `Download ${name}` }, "Download")));
  }

  // Past papers, newest year first.
  function byYear(course) {
    const years = {};
    for (const f of course.files.filter(f => f[0] === FINALS)) (years[f[1].match(/20\d\d/)?.[0] || "Others"] ||= []).push(f);
    return Object.keys(years).sort((a, b) => (parseInt(b) || 0) - (parseInt(a) || 0)).map(y => el("div", { class: "year" },
      el("h3", {}, y), el("ul", { class: "files" }, ...years[y].map(f => fileRow(f, course)))));
  }

  function renderCourse() {
    const { term, course, type } = state;
    const { files } = course;
    const list = terms[term];
    const present = kindsOf(course);
    setHead(course.name, course.code !== course.name ? course.code : "", [["Home", "#home"], [termName(term), `#${term}`]], term[0]);
    remember(term, course);

    const body = el("div", {});
    if (course.code) body.append(el("p", { class: "syllabus" }, el("strong", {}, "Syllabus: "), ...(course.syllabus ? [el("a", { href: course.syllabus }, "Open")] : ["coming soon"])));
    if (present.length > 1) {
      body.append(el("div", { class: "filters", role: "group", "aria-label": "Filter by type" }, ...["All", ...present].map(t => {
        const button = el("button", { type: "button", "aria-pressed": String(t === type) }, t);
        button.addEventListener("click", () => {
          state.type = t;
          render();
          [...document.querySelectorAll(".filters button")].find(b => b.textContent === t)?.focus();
        });
        return button;
      })));
    }
    body.append(...present.filter(t => type === "All" || t === type).map(t => el("section", { class: "group" },
      el("h2", {}, t),
      ...(t === FINALS ? byYear(course) : [el("ul", { class: "files" }, ...files.filter(f => f[0] === t).map(f => fileRow(f, course)))]))));
    if (!files.length) body.append(el("p", { class: "empty" }, "The files for this subject are coming soon."));
    body.append(el("p", { class: "give" }, "Have something that should be here? ", el("a", { href: `#share/${term}/${slug(course)}` }, "Share it"), "."));

    const at = list.indexOf(course);
    const step = (c, text, cls) => (c ? [el("a", { class: cls, href: `#${term}/${slug(c)}` }, el("span", {}, text), label(c))] : []);
    body.append(el("nav", { class: "pager", "aria-label": "Other subjects" },
      ...step(list[at - 1], "Previous", "prev"), ...step(list[at + 1], "Next", "next")));

    $("content").replaceChildren(el("div", { class: "with-aside" }, body,
      el("nav", { class: "side", "aria-label": `Subjects in ${termName(term)}` }, ...grouped(list).flatMap(([name, items]) => [
        el("h2", {}, name),
        el("ul", {}, ...items.map(c => el("li", {}, el("a", { href: `#${term}/${slug(c)}`, ...(c === course ? { "aria-current": "page" } : {}) }, label(c)))))]))));
  }

  function renderSearch() {
    const q = current(state.query);
    // Lets "eee101" and "eee 101" both find EEE 101.
    const squash = text => current(text).replace(/\s+/g, "");
    const cards = [];
    for (const [id, list] of Object.entries(terms)) {
      for (const course of list) {
        const hits = course.files.filter(f => current(`${f[0]} ${f[1]}`).includes(q));
        if (!course.name.toLowerCase().includes(q) && !squash(course.code).includes(squash(q)) && !hits.length) continue;
        const names = hits.slice(0, 2).map(f => f[1]).join(", ");
        cards.push(card(id, course, termName(id) + (names ? `: ${names}${hits.length > 2 ? " and more" : ""}` : "")));
      }
    }
    setHead(`Results for “${state.query}”`, cards.length ? "" : "Nothing found", [["Home", "#home"]]);
    $("content").replaceChildren(cards.length
      ? el("ul", { class: "cards" }, ...cards)
      : el("p", { class: "empty" }, "No match. Try a shorter word, or choose a term from the menu."));
  }

  function renderShare() {
    setHead("Share your notes", "Send what helped you. We check it, add it for everyone and credit you by name.", [["Home", "#home"]]);
    const subject = el("select", { id: "share-subject" }, el("option", { value: "" }, "Choose a subject"),
      ...Object.entries(terms).filter(([, list]) => list.length).map(([id, list]) => el("optgroup", { label: termName(id) },
        ...list.map(c => el("option", { value: `${id}/${slug(c)}` }, label(c))))), el("option", { value: "other" }, "Another subject"));
    subject.value = state.share || "";
    if (subject.selectedIndex < 0) subject.value = "";
    const kind = el("select", { id: "share-kind" }, ...TYPES.map(t => el("option", {}, t)));
    const who = [["Name", "name", "name"], ["Student ID (optional)", "id", "off"], ["Batch", "batch", "off"]].map(([text, key, fill]) => {
      const input = el("input", { id: `share-${key}`, type: "text", autocomplete: fill, maxlength: "60" });
      input.required = key !== "id";
      return { key, input, field: el("div", { class: "field" }, el("label", { for: input.id }, text), input) };
    });
    const form = el("form", { class: "share-form" },
      // A Google Form asks for these itself and keeps them private.
      ...(SHARE_FORM ? [] : [...who.map(w => w.field),
        el("p", { class: "hint" }, "Your name, ID and batch will show on a public GitHub page. Leave the ID empty if you don't want it seen.")]),
      el("div", { class: "field" }, el("label", { for: "share-subject" }, "Subject"), subject),
      el("div", { class: "field" }, el("label", { for: "share-kind" }, "What is it?"), kind),
      el("button", { class: "btn main", type: "submit" }, SHARE_FORM ? "Open the upload form" : "Continue on GitHub"),
      ...(SHARE_FORM ? [] : [el("p", { class: "hint" }, "Opens a GitHub page where you attach files up to 25 MB, or paste a Google Drive link. You need a free GitHub account, and what you post there is public.")]));
    subject.required = true;
    form.addEventListener("submit", e => {
      e.preventDefault();
      const [id] = subject.value.split("/");
      const name = subject.selectedOptions[0].textContent;
      const title = `Notes: ${name}${Object.hasOwn(terms, id) ? ` (${termName(id)})` : ""}, ${kind.value}`;
      const [by, sid, batch] = who.map(w => w.input.value.trim());
      const text = `Name: ${by}\n${sid ? `ID: ${sid}\n` : ""}Batch: ${batch}\n\nAttach your files here, or paste a Google Drive link.\n\nFiles:\n\nTeacher (optional):\n`;
      open(SHARE_FORM || `${ISSUES}?${new URLSearchParams({ title, body: text })}`, "_blank", "noopener");
    });
    $("content").replaceChildren(el("div", { class: "share" }, form,
      el("section", { class: "box" }, el("h2", {}, "Before you send"),
        el("ul", {}, ...["Cover names, roll numbers and phone numbers inside your files.", "Send your own notes, or ask the person who wrote them.",
          "Skip textbooks and solution manuals. We can't publish them.", "Clear scans help. PDF works best."].map(t => el("li", {}, t))))));
  }

  const PAGES = { share: renderShare };
  function render() {
    if (state.query) renderSearch();
    else if (state.page) PAGES[state.page]();
    else if (state.course) renderCourse();
    else if (state.term) renderTerm();
    else renderHome();
    document.body.classList.toggle("home", !state.query && !state.page && !state.term);
    const here = state.query ? "" : state.page ? `#${state.page}` : state.term ? `#${state.term}` : "";
    document.querySelectorAll(".nav a").forEach(a => (a.getAttribute("href") === here ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    document.title = here ? `${$("title").textContent} | WattNotes` : "WattNotes: MIST EECE notes";
  }

  // Addresses: #home (or #towers, #courses, #news for a part of it), #share, #1-1 for a term, #1-1/eee-101 for a subject, #1-1/eee-101/finals for its past papers.
  function readHash() {
    const [id, second, third] = current(location.hash.slice(1)).split("/");
    const next = { page: null, term: null, course: null, type: "All", query: "", share: null };
    if (Object.hasOwn(PAGES, id)) Object.assign(next, { page: id, share: second && third ? `${second}/${third}` : null });
    else if (Object.hasOwn(terms, id)) {
      next.term = id;
      next.course = terms[id].find(c => slug(c) === second) || null;
      if (third === "finals" && next.course && kindsOf(next.course).includes(FINALS)) next.type = FINALS;
    } else if (id && id !== "home" && !SECTIONS.includes(id)) return false;
    Object.assign(state, next);
    $("search").value = "";
    return true;
  }

  function navigate() {
    if (!readHash()) return;
    closeAll();
    render();
    scrollTo(0, 0);
    $("title").focus({ preventScroll: true });
    toSection();
  }
  function toSection() {
    const id = location.hash.slice(1);
    if (SECTIONS.includes(id)) $(id)?.scrollIntoView();
  }

  /* Viewer: files open on top of the page, and the phone's Back button closes them. */
  let retry, opened;
  // A new frame each time, not a changed address, keeps it out of the Back history.
  function loadFrame(src, tries) {
    clearTimeout(retry);
    const frame = $("viewer-frame").cloneNode();
    frame.removeAttribute("src");
    if (src) {
      frame.src = src;
      frame.addEventListener("load", () => clearTimeout(retry));
      // Google's viewer sometimes answers with an empty page. Asking again fixes it.
      if (tries > 1) retry = setTimeout(() => loadFrame(src, tries - 1), 4000);
    }
    $("viewer-frame").replaceWith(frame);
  }
  function openViewer(name, view, url) {
    $("viewer-title").textContent = name;
    // Videos open on YouTube itself, and there is nothing to download.
    const video = url.startsWith("https://www.youtube.com/");
    $("viewer-tab").href = video ? url : view;
    $("viewer-tab").textContent = video ? "YouTube" : "New tab";
    $("viewer-download").hidden = video;
    $("viewer-download").href = url;
    $("viewer-note").textContent = video ? "Opening the video. If it stays blank, use YouTube." : "Opening the file. Slides and Word files can take up to half a minute. If it stays blank, use Download.";
    loadFrame(view, view.includes("docs.google.com") ? 5 : 1);
    $("viewer").showModal();
    history.pushState({ viewer: true }, "");
    opened = history.length;
  }
  $("viewer").addEventListener("close", () => {
    loadFrame(null);
    // Microsoft's viewer adds its own steps to the history. Skip back over them too.
    if (history.state?.viewer) history.go(opened - history.length - 1);
  });
  $("viewer-close").addEventListener("click", () => $("viewer").close());
  addEventListener("popstate", () => { if ($("viewer").open && !history.state?.viewer) $("viewer").close(); });

  function nameTheme() {
    $("theme").setAttribute("aria-label", document.documentElement.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
  $("theme").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.theme = next; } catch { /* private window */ }
    nameTheme();
  });

  nameTheme();
  buildMenu();
  readHash();
  render();
  toSection();
  // Text takes its final size once the font arrives.
  document.fonts?.ready.then(() => { drawLinks(); toSection(); });
  addEventListener("resize", drawLinks);

  addEventListener("hashchange", navigate);
  document.addEventListener("click", e => {
    if (!e.target.closest(".nav")) toggleTerms(false);
    // A link to the address already open fires no hashchange, for example from search results.
    const link = e.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash && link.hash !== "#content") navigate();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("terms-menu").hidden) { toggleTerms(false); $("terms-button").focus(); }
    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.target.closest("input, select, textarea, dialog")) { e.preventDefault(); $("search").focus(); }
  });
  $("terms-button").addEventListener("click", () => toggleTerms($("terms-menu").hidden));
  $("menu-button").addEventListener("click", () => {
    const open = $("nav").classList.toggle("open");
    $("menu-button").setAttribute("aria-expanded", String(open));
  });
  $("search").addEventListener("input", e => { state.query = e.target.value.trim(); render(); });
  $("search-form").addEventListener("submit", e => { e.preventDefault(); $("content").focus(); });
})();
