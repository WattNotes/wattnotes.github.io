(() => {
  const { el, tower } = window.Watt;
  const terms = window.NOTES.semesters;
  // Sections of a subject page, in order. Empty ones are left out.
  const TYPES = ["Class notes", "Hand notes", "Slides and sheets", "Lab sheets", "Lab reports",
    "Code and simulations", "Quiz and viva", "Class tests and assignments", "Term final questions", "Extras"];
  const FINALS = "Term final questions";
  // Paste a Google Form link here to collect notes there instead of on GitHub.
  const SHARE_FORM = "";
  const ISSUES = "https://github.com/knfaisal/WattNotes/issues/new";
  const $ = id => document.getElementById(id);
  const state = { page: null, term: null, course: null, type: "All", query: "", share: null };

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

  // GitHub only offers files as downloads, so viewing goes through Google's viewer
  // (PDF, RTF) or Microsoft's (Office). Both refuse files over their size limits.
  function viewUrl(info, url) {
    const [ext, size] = info.split(", ");
    const mb = parseFloat(size) / (size.endsWith("KB") ? 1024 : 1);
    const src = encodeURIComponent(url);
    if (/^(PDF|RTF)$/.test(ext) && mb < 25) return `https://docs.google.com/viewer?embedded=true&url=${src}`;
    if (/^(DOCX?|PPTX?|XLSX?)$/.test(ext) && mb < 10) return `https://view.officeapps.live.com/op/embed.aspx?src=${src}`;
    return null;
  }

  function remember(term, course) {
    try { localStorage.last = `${term}/${slug(course)}`; } catch { /* private window */ }
  }
  function lastSubject() {
    try {
      const [term, name] = (localStorage.last || "").split("/");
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

  /* Home: the four MIST towers are the four levels. */
  function renderHome() {
    setHead("Pick your tower", "Four MIST towers, four levels. Open yours for notes, slides, lab sheets and term final questions.");
    $("head-art").replaceChildren(el("img", { src: "assets/mist.svg", alt: "", width: "92", height: "83" }),
      el("p", {}, el("strong", {}, "Department of EECE"), "Military Institute of Science", el("br"), "and Technology"));
    const campus = el("ul", { class: "campus" }, ...["1", "2", "3", "4"].map(level => el("li", { class: "level" },
      tower(level === "4", TREES[level - 1]),
      el("h2", {}, `Level ${level}`),
      el("div", { class: "doors" }, ...["1", "2"].map(t => el("a", { href: `#${level}-${t}`, "aria-label": `Level ${level}, Term ${t}${isReady(`${level}-${t}`) ? "" : ", coming soon"}` },
        `Term ${t}`, ...(isReady(`${level}-${t}`) ? [] : [el("span", {}, "Soon")])))))));
    const last = lastSubject();
    const finals = Object.keys(terms).map(id => [id, terms[id].filter(c => c.files.some(f => f[0] === FINALS))]).filter(([, list]) => list.length);
    $("content").replaceChildren(campus,
      ...(last ? [el("p", { class: "resume" }, "Continue where you left off: ", el("a", { href: `#${last[0]}/${slug(last[1])}` }, label(last[1])))] : []),
      el("section", { class: "finals" }, el("h2", {}, "Term final questions"),
        el("p", { class: "lead" }, "Jump straight to past papers."),
        el("dl", {}, ...finals.map(([id, list]) => el("div", {}, el("dt", {}, termName(id)),
          el("dd", {}, ...list.map(c => el("a", { href: `#${id}/${slug(c)}/finals`, title: label(c) }, c.code || c.name))))))));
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

  function fileRow([, name, info, url]) {
    const view = viewUrl(info, url);
    const open = view && el("a", { class: "view", href: view, target: "_blank", rel: "noopener", "aria-label": `View ${name}` }, "View");
    open?.addEventListener("click", e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || !$("viewer").showModal) return;
      e.preventDefault();
      openViewer(name, view, url);
    });
    return el("li", { class: "file" },
      el("span", { class: "file-name" }, name),
      el("span", { class: "size" }, info),
      el("span", { class: "actions" }, ...(open ? [open] : []), el("a", { href: url, "aria-label": `Download ${name}` }, "Download")));
  }

  function renderCourse() {
    const { term, course, type } = state;
    const { files } = course;
    const list = terms[term];
    const present = kindsOf(course);
    setHead(course.name, course.code !== course.name ? course.code : "", [["Home", "#home"], [termName(term), `#${term}`]], term[0]);
    remember(term, course);

    const body = el("div", {});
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
      el("ul", { class: "files" }, ...files.filter(f => f[0] === t).map(fileRow)))));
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
    const q = state.query.toLowerCase();
    // Lets "eece101" and "eece 101" both find EECE 101.
    const squash = text => text.toLowerCase().replace(/\s+/g, "");
    const cards = [];
    for (const [id, list] of Object.entries(terms)) {
      for (const course of list) {
        const hits = course.files.filter(f => `${f[0]} ${f[1]}`.toLowerCase().includes(q));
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
    setHead("Share your notes", "Send what helped you. We check it, then add it for everyone.", [["Home", "#home"]]);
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

  // Addresses: #home, #share, #1-1 for a term, #1-1/eece-101 for a subject, #1-1/eece-101/finals for its past papers.
  function readHash() {
    const [id, second, third] = location.hash.slice(1).split("/");
    const next = { page: null, term: null, course: null, type: "All", query: "", share: null };
    if (Object.hasOwn(PAGES, id)) Object.assign(next, { page: id, share: second && third ? `${second}/${third}` : null });
    else if (Object.hasOwn(terms, id)) {
      next.term = id;
      next.course = terms[id].find(c => slug(c) === second) || null;
      if (third === "finals" && next.course && kindsOf(next.course).includes(FINALS)) next.type = FINALS;
    } else if (id && id !== "home") return false;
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
    $("viewer-tab").href = view;
    $("viewer-download").href = url;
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
