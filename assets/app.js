(() => {
  const { semesters, draft } = window.NOTES;
  // Sections of a subject page, in order. Empty ones are left out.
  const TYPES = ["Class notes", "Hand notes", "Slides and sheets", "Lab sheets", "Lab reports",
    "Code and simulations", "Quiz and viva", "Class tests and assignments", "Term final questions", "Extras"];
  const $ = id => document.getElementById(id);
  const state = { sem: "1-1", course: null, type: "All", query: "" };
  const SITE = "WattNotes";

  // Builds elements with text nodes only, so file names can never inject markup.
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
    node.append(...children);
    return node;
  }

  const semName = id => {
    const [level, sem] = id.split("-");
    return `Level ${level}, Term ${sem}`;
  };
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const slug = course => (course.code || course.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  function buildPanel() {
    for (let level = 1; level <= 4; level++) {
      const row = el("div", { class: "level" }, el("span", { class: "level-name" }, `Level ${level}`));
      for (let sem = 1; sem <= 2; sem++) {
        const id = `${level}-${sem}`;
        row.append(el("a", { class: "breaker", href: `#${id}`, "data-sem": id, "aria-label": semName(id) },
          `Term ${sem}`,
          el("span", { class: "slot", "aria-hidden": "true" }, el("span", { class: "lever" }))));
      }
      $("panel").append(row);
    }
  }

  function arrow() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 28 28");
    svg.setAttribute("class", "arrow");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M4 14H23M15 6L23 14L15 22");
    svg.append(path);
    return svg;
  }

  function courseCard(sem, course, detail) {
    return el("li", {}, el("a", { class: "course", href: `#${sem}/${slug(course)}` },
      el("span", { class: "course-name" },
        ...(course.code && course.code !== course.name ? [el("span", { class: "code" }, course.code), " "] : []), course.name),
      el("span", { class: "count" }, detail),
      arrow()));
  }

  function fileRow([, name, size, url]) {
    const link = (label, extra) => el("a", { href: url, "aria-label": `${label} ${name}`, ...extra }, label);
    return el("li", { class: "file" },
      el("span", { class: "file-name" }, name),
      el("span", { class: "size" }, size),
      url
        ? el("span", { class: "actions" },
          link("Download", {}))
        : el("span", { class: "soon" }, "Coming soon"));
  }

  function renderCourse({ code, name, files }) {
    const present = TYPES.filter(t => files.some(f => f[0] === t));
    $("back").textContent = semName(state.sem);
    $("back").href = `#${state.sem}`;
    $("course-title").textContent = name;
    $("course-summary").textContent = [code !== name && code, files.length ? plural(files.length, "file") : "no files yet"].filter(Boolean).join(", ");

    const options = present.length > 1 ? ["All", ...present] : [];
    $("filters").replaceChildren(...options.map(type => {
      const button = el("button", { type: "button", "aria-pressed": String(type === state.type) }, type);
      button.addEventListener("click", () => {
        state.type = type;
        render();
        [...$("filters").children].find(b => b.textContent === type)?.focus();
      });
      return button;
    }));

    $("list").replaceChildren(...present
      .filter(t => state.type === "All" || t === state.type)
      .map(t => el("section", { class: "group" },
        el("h2", {}, t),
        el("ul", { class: "files" }, ...files.filter(f => f[0] === t).map(fileRow)))));
    if (!files.length) $("list").replaceChildren(el("p", { class: "empty" }, "The files for this subject are coming soon."));
  }

  function renderSemester() {
    const courses = semesters[state.sem];
    $("title").textContent = semName(state.sem);
    $("summary").textContent = courses.length ? `${plural(courses.length, "subject")}. Open one to see its materials.` : "";
    $("list").replaceChildren(courses.length
      ? el("ul", { class: "courses" }, ...courses.map(c => courseCard(state.sem, c, c.files.length ? plural(c.files.length, "file") : "Coming soon")))
      : el("p", { class: "empty" }, "No subjects for this term yet."));
  }

  function renderSearch() {
    const q = state.query.toLowerCase();
    // Lets "eece101" and "eece 101" both find EECE 101.
    const squash = text => text.toLowerCase().replace(/\s+/g, "");
    const cards = [];
    for (const [sem, courses] of Object.entries(semesters)) {
      for (const course of courses) {
        const hits = course.files.filter(f => `${f[0]} ${f[1]}`.toLowerCase().includes(q));
        if (!course.name.toLowerCase().includes(q) && !squash(course.code).includes(squash(q)) && !hits.length) continue;
        const names = hits.slice(0, 2).map(f => f[1]).join(", ");
        const more = hits.length > 2 ? ` and ${hits.length - 2} more` : "";
        cards.push(courseCard(sem, course, semName(sem) + (names ? `: ${names}${more}` : "")));
      }
    }
    $("title").textContent = `Results for “${state.query}”`;
    $("summary").textContent = plural(cards.length, "subject");
    $("list").replaceChildren(cards.length
      ? el("ul", { class: "courses" }, ...cards)
      : el("p", { class: "empty" }, "No match. Try a shorter word, or browse by term."));
  }

  function render() {
    const course = state.query ? null : state.course;
    $("home-hero").hidden = Boolean(course);
    $("course-hero").hidden = !course;
    $("list-head").hidden = Boolean(course);
    $("filters").replaceChildren();
    document.querySelectorAll(".breaker").forEach(b => {
      if (!state.query && b.dataset.sem === state.sem) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
    if (state.query) renderSearch();
    else if (course) renderCourse(course);
    else renderSemester();
    document.title = `${course ? course.name : state.query ? "Search" : semName(state.sem)} | ${SITE}`;
  }

  // Addresses look like #1-1 for a semester and #1-1/electrical-circuits-i for a course.
  function readHash() {
    const [sem, courseSlug] = location.hash.slice(1).split("/");
    if (!Object.hasOwn(semesters, sem)) return false;
    const course = courseSlug ? semesters[sem].find(c => slug(c) === courseSlug) || null : null;
    Object.assign(state, { sem, course, type: "All", query: "" });
    $("search").value = "";
    try { localStorage.setItem("semester", sem); } catch {}
    return true;
  }

  function scrollToList() {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    $("content").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }

  function navigate() {
    const wasCourse = Boolean(state.course);
    if (!readHash()) return;
    render();
    if (state.course) {
      scrollTo(0, 0);
      $("course-title").focus({ preventScroll: true });
    } else if (wasCourse) {
      $("content").scrollIntoView();
    }
  }

  buildPanel();
  $("draft-bar").hidden = !draft;
  if (!readHash()) {
    try {
      const saved = localStorage.getItem("semester");
      if (saved && Object.hasOwn(semesters, saved)) state.sem = saved;
    } catch {}
  }
  render();

  addEventListener("hashchange", navigate);
  $("panel").addEventListener("click", e => {
    const breaker = e.target.closest(".breaker");
    if (!breaker) return;
    // Clicking the semester already in the address bar fires no hashchange.
    if (location.hash === breaker.hash) navigate();
    setTimeout(scrollToList, 200);
  });
  $("list").addEventListener("click", e => {
    const card = e.target.closest(".course");
    // Same reason: a search result can point at the course already in the address bar.
    if (card && card.hash === location.hash) navigate();
  });
  $("search").addEventListener("input", e => { state.query = e.target.value.trim(); render(); });
  $("search-form").addEventListener("submit", e => { e.preventDefault(); scrollToList(); });
})();
