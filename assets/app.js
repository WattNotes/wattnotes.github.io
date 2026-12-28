(() => {
  const { semesters: terms } = window.NOTES;
  // Sections of a subject page, in order. Empty ones are left out.
  const TYPES = ["Class notes", "Hand notes", "Slides and sheets", "Lab sheets", "Lab reports",
    "Code and simulations", "Quiz and viva", "Class tests and assignments", "Term final questions", "Extras"];
  const FINALS = "Term final questions";
  const $ = id => document.getElementById(id);
  const state = { term: null, course: null, type: "All", query: "" };

  // Builds elements with text nodes only, so file names can never inject markup.
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
    node.append(...children);
    return node;
  }

  const termName = id => `Level ${id[0]}, Term ${id[2]}`;
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const slug = c => (c.code || c.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const label = c => (c.code && c.code !== c.name ? `${c.code}: ${c.name}` : c.name);
  const fileCount = id => terms[id].reduce((n, c) => n + c.files.length, 0);

  // GitHub only offers files as downloads, so viewing goes through Google's viewer
  // (PDF, RTF) or Microsoft's (Office). Both refuse files over their size limits.
  function viewUrl(info, url) {
    const [ext, size] = info.split(", ");
    const mb = parseFloat(size) / (size.endsWith("KB") ? 1024 : 1);
    const src = encodeURIComponent(url);
    if (/^(PDF|RTF)$/.test(ext) && mb < 25) return `https://docs.google.com/gview?embedded=1&url=${src}`;
    if (/^(DOCX?|PPTX?|XLSX?)$/.test(ext) && mb < 10) return `https://view.officeapps.live.com/op/view.aspx?src=${src}`;
    return null;
  }

  function buildMenus() {
    for (const level of "1234") {
      const ids = [`${level}-1`, `${level}-2`];
      const top = el("button", { class: "nav-top", type: "button", "aria-expanded": "false", "data-level": level }, `Level ${level}`);
      const sub = el("ul", { class: "sub", hidden: "" },
        ...ids.map(id => el("li", {}, el("a", { href: `#${id}`, "data-term": id }, termName(id)))));
      top.addEventListener("click", () => {
        const open = top.getAttribute("aria-expanded") === "true";
        closeMenus();
        top.setAttribute("aria-expanded", String(!open));
        sub.hidden = open;
      });
      $("nav-list").append(el("li", {}, top, sub));
      $("foot-terms").append(el("div", {}, el("h2", {}, `Level ${level}`),
        ...ids.map(id => el("a", { href: `#${id}` }, `Term ${id[2]}`))));
    }
  }

  function closeMenus() {
    document.querySelectorAll(".nav-top").forEach(b => {
      b.setAttribute("aria-expanded", "false");
      b.nextElementSibling.hidden = true;
    });
  }

  function closeAll() {
    closeMenus();
    $("nav").classList.remove("open");
    $("menu-button").setAttribute("aria-expanded", "false");
  }

  function setHead(title, summary, crumbs = []) {
    $("title").textContent = title;
    $("summary").textContent = summary;
    $("crumbs").replaceChildren(...(crumbs.length
      ? [el("ol", {}, ...crumbs.map(([text, href]) => el("li", {}, el("a", { href }, text))))] : []));
  }

  function card(id, course, detail) {
    return el("li", {}, el("a", { class: "card", href: `#${id}/${slug(course)}` },
      ...(course.code && course.code !== course.name ? [el("span", { class: "code" }, course.code)] : []),
      el("span", { class: "card-name" }, course.name),
      el("span", { class: "count" }, detail)));
  }

  function sideMenu(title, links) {
    return el("nav", { class: "side", "aria-label": title }, el("h2", {}, title),
      el("ul", {}, ...links.map(([text, href, here]) =>
        el("li", {}, el("a", { href, ...(here ? { "aria-current": "page" } : {}) }, text)))));
  }

  function renderHome() {
    setHead("Notes for every term", "Notes, slides, lab sheets and term final questions for EECE, Level 1 to Level 4. Free, no login.");
    const ids = Object.keys(terms);
    const ready = ids.filter(fileCount);
    const finals = ready.flatMap(id => terms[id].map(c => [id, c, c.files.filter(f => f[0] === FINALS).length])).filter(x => x[2]);
    $("content").replaceChildren(
      el("h2", { class: "sr" }, "Choose a term"),
      el("ul", { class: "terms" }, ...ids.map(id => el("li", {}, el("a", { href: `#${id}` }, termName(id),
        el("span", {}, fileCount(id) ? plural(fileCount(id), "file") : "Coming soon"))))),
      el("div", { class: "with-aside" },
        el("section", {}, el("h2", {}, FINALS),
          el("p", { class: "lead" }, "Subjects with past papers ready to read."),
          el("ul", { class: "cards" }, ...finals.map(([id, c, n]) => card(id, c, `${termName(id)}: ${plural(n, "question file")}`)))),
        el("section", { class: "box" }, el("h2", {}, "Ready now"),
          el("ul", {}, ...ready.map(id => el("li", {}, el("a", { href: `#${id}` }, termName(id))))),
          ...(ready.length < ids.length ? [el("p", {}, "The other terms are being added one at a time.")] : []))));
  }

  function renderTerm() {
    const courses = terms[state.term];
    setHead(termName(state.term), courses.length ? `${plural(courses.length, "subject")}. Open one to see its materials.` : "", [["Home", "#home"]]);
    $("content").replaceChildren(el("div", { class: "with-aside" },
      el("section", {}, el("h2", { class: "sr" }, "Subjects"), courses.length
        ? el("ul", { class: "cards" }, ...courses.map(c => card(state.term, c, c.files.length ? plural(c.files.length, "file") : "Coming soon")))
        : el("p", { class: "empty" }, "No subjects for this term yet.")),
      sideMenu("All terms", Object.keys(terms).map(id => [termName(id), `#${id}`, id === state.term]))));
  }

  function fileRow([, name, info, url]) {
    const view = viewUrl(info, url);
    return el("li", { class: "file" },
      el("span", { class: "file-name" }, name),
      el("span", { class: "size" }, info),
      el("span", { class: "actions" },
        ...(view ? [el("a", { class: "view", href: view, target: "_blank", rel: "noopener", "aria-label": `View ${name} (opens a new tab)` }, "View")] : []),
        el("a", { href: url, "aria-label": `Download ${name}` }, "Download")));
  }

  function renderCourse() {
    const { term, course, type } = state;
    const { files } = course;
    const courses = terms[term];
    const present = TYPES.filter(t => files.some(f => f[0] === t));
    setHead(course.name,
      [course.code !== course.name && course.code, files.length ? plural(files.length, "file") : "No files yet"].filter(Boolean).join(", "),
      [["Home", "#home"], [termName(term), `#${term}`]]);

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
      el("h2", {}, t), el("ul", { class: "files" }, ...files.filter(f => f[0] === t).map(fileRow)))));
    if (!files.length) body.append(el("p", { class: "empty" }, "The files for this subject are coming soon."));

    const at = courses.indexOf(course);
    const step = (c, text, cls) => (c ? [el("a", { class: cls, href: `#${term}/${slug(c)}` }, el("span", {}, text), label(c))] : []);
    body.append(el("nav", { class: "pager", "aria-label": "Other subjects" },
      ...step(courses[at - 1], "Previous", "prev"), ...step(courses[at + 1], "Next", "next")));

    $("content").replaceChildren(el("div", { class: "with-aside" }, body,
      sideMenu(`Subjects in ${termName(term)}`, courses.map(c => [label(c), `#${term}/${slug(c)}`, c === course]))));
  }

  function renderSearch() {
    const q = state.query.toLowerCase();
    // Lets "eece101" and "eece 101" both find EECE 101.
    const squash = text => text.toLowerCase().replace(/\s+/g, "");
    const cards = [];
    for (const [id, courses] of Object.entries(terms)) {
      for (const course of courses) {
        const hits = course.files.filter(f => `${f[0]} ${f[1]}`.toLowerCase().includes(q));
        if (!course.name.toLowerCase().includes(q) && !squash(course.code).includes(squash(q)) && !hits.length) continue;
        const names = hits.slice(0, 2).map(f => f[1]).join(", ");
        const more = hits.length > 2 ? ` and ${hits.length - 2} more` : "";
        cards.push(card(id, course, termName(id) + (names ? `: ${names}${more}` : "")));
      }
    }
    setHead(`Results for “${state.query}”`, plural(cards.length, "subject"), [["Home", "#home"]]);
    $("content").replaceChildren(cards.length
      ? el("ul", { class: "cards" }, ...cards)
      : el("p", { class: "empty" }, "No match. Try a shorter word, or choose a term from the menu."));
  }

  function render() {
    if (state.query) renderSearch();
    else if (state.course) renderCourse();
    else if (state.term) renderTerm();
    else renderHome();
    const here = state.query ? null : state.term;
    document.querySelectorAll(".nav-top").forEach(b => b.classList.toggle("here", b.dataset.level === here?.[0]));
    document.querySelectorAll(".sub a").forEach(a => {
      if (a.dataset.term === here) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title = here ? `${state.course ? state.course.name : termName(here)} | WattNotes` : "WattNotes: notes for every term";
  }

  // Addresses: #home, #1-1 for a term, #1-1/eece-101 for a subject.
  function readHash() {
    const [id, courseSlug] = location.hash.slice(1).split("/");
    const home = !id || id === "home";
    if (!home && !Object.hasOwn(terms, id)) return false;
    const course = courseSlug && !home ? terms[id].find(c => slug(c) === courseSlug) || null : null;
    Object.assign(state, { term: home ? null : id, course, type: "All", query: "" });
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

  buildMenus();
  readHash();
  render();

  addEventListener("hashchange", navigate);
  document.addEventListener("click", e => {
    if (!e.target.closest(".nav")) closeMenus();
    // A link to the address already open fires no hashchange, for example from search results.
    const link = e.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash && link.hash !== "#content") navigate();
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const open = document.querySelector('.nav-top[aria-expanded="true"]');
    closeMenus();
    open?.focus();
  });
  $("menu-button").addEventListener("click", () => {
    const open = $("nav").classList.toggle("open");
    $("menu-button").setAttribute("aria-expanded", String(open));
  });
  $("search").addEventListener("input", e => { state.query = e.target.value.trim(); render(); });
  $("search-form").addEventListener("submit", e => { e.preventDefault(); $("content").focus(); });
})();
