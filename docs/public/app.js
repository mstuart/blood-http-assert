const page = document.documentElement;
const theme = document.querySelector("#theme");
const menu = document.querySelector("#menu");
const nav = document.querySelector("#site-nav");
const dialog = document.querySelector("dialog");
const input = dialog.querySelector("input");
const results = dialog.querySelector("#results");
function toggleMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.addEventListener("click", (event) => {
  const opening = !nav.classList.contains("open");
  toggleMenu(opening);
  // Navigation precedes the menu button in tab order.
  if (opening && event.detail === 0) {
    nav.querySelector("a")?.focus();
  }
});
document.addEventListener("click", (event) => {
  if (!event.target.closest(".head")) {
    toggleMenu(false);
  }
});
window.matchMedia("(max-width: 845px)").addEventListener("change", () => {
  toggleMenu(false);
});
document.addEventListener("focusin", (event) => {
  if (!event.target.closest(".head")) {
    toggleMenu(false);
  }
});
theme.addEventListener("click", () => {
  const next = page.dataset.theme === "dark" ? "light" : "dark";
  page.dataset.theme = next;
  try {
    localStorage.setItem("blood-theme", next);
  } catch {
    // Storage can be disabled. The theme still applies to this page.
  }
});
for (const button of document.querySelectorAll("[data-panel]")) {
  button.addEventListener("click", () => {
    for (const option of document.querySelectorAll("[data-panel]")) {
      const selected = option === button;
      option.setAttribute("aria-pressed", String(selected));
      document.querySelector(`#${CSS.escape(option.dataset.panel)}`).hidden =
        !selected;
    }
  });
}
function selectCode(code) {
  const range = document.createRange();
  range.selectNodeContents(code);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}
for (const button of document.querySelectorAll(".copy")) {
  const feedback = button.querySelector("span");
  feedback.setAttribute("aria-live", "polite");
  let timer = 0;
  button.addEventListener("click", async () => {
    const code = button.closest(".snippet").querySelector("code");
    window.clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(code.textContent);
      feedback.textContent = "Copied";
    } catch {
      selectCode(code);
      feedback.textContent = "Selected";
    }
    timer = window.setTimeout(() => {
      feedback.textContent = "Copy";
    }, 1800);
  });
}
const matches = dialog.querySelector("#matches");
const indexEntries = window.docIndex.map((entry) => ({
  ...entry,
  name: entry.title.toLowerCase(),
  content: [entry.title, entry.area, entry.text].join(" ").toLowerCase(),
}));
const whitespace = /\s+/u;
function rank(name, query, terms) {
  if (name === query) {
    return 0;
  }
  if (name.startsWith(query)) {
    return 1;
  }
  if (name.includes(query)) {
    return 2;
  }
  return terms.includes(name) ? 3 : 4;
}
function search() {
  const terms = input.value.toLowerCase().trim().split(whitespace);
  const query = terms.join(" ");
  const entries = indexEntries.filter((entry) =>
    terms.every((term) => entry.content.includes(term))
  );
  entries.sort(
    (a, b) => rank(a.name, query, terms) - rank(b.name, query, terms)
  );
  results.replaceChildren();
  results.scrollTop = 0;
  matches.textContent =
    entries.length === 1 ? "1 result" : `${entries.length} results`;
  for (const entry of entries) {
    const link = document.createElement("a");
    link.href = entry.href;
    link.textContent = entry.title;
    const group = document.createElement("small");
    group.textContent = entry.area;
    link.append(group);
    link.addEventListener("click", () => dialog.close());
    results.append(link);
  }
  if (!entries.length) {
    const message = document.createElement("p");
    message.textContent = "No results. Try “limits” or “install”.";
    results.append(message);
  }
}
function openSearch() {
  toggleMenu(false);
  input.value = "";
  search();
  dialog.showModal();
  input.focus();
}
input.addEventListener("input", search);
document.querySelector("#find").addEventListener("click", openSearch);
dialog.querySelector("button").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) {
    dialog.close();
  }
});
function navigateResults(event) {
  const choices = [input, ...results.querySelectorAll("a")];
  const current = choices.indexOf(document.activeElement);
  if (
    current < 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey
  ) {
    return;
  }
  if (event.key === "Enter" && current === 0) {
    event.preventDefault();
    choices[1]?.click();
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const offset = event.key === "ArrowDown" ? 1 : -1;
    choices[(current + offset + choices.length) % choices.length].focus();
  }
}
document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || event.isComposing) {
    return;
  }
  if (dialog.open) {
    navigateResults(event);
    return;
  }
  if (event.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
  if (
    !(event.target instanceof Element) ||
    event.altKey ||
    event.target.isContentEditable ||
    event.target.closest("input, textarea, select")
  ) {
    return;
  }
  if (
    (event.key === "/" && !event.ctrlKey && !event.metaKey) ||
    ((event.metaKey || event.ctrlKey) && event.key === "k")
  ) {
    event.preventDefault();
    openSearch();
  }
});
const sections = [...document.querySelectorAll("article h2")];
const anchors = [...document.querySelectorAll("aside a")];
function highlightSection() {
  const active = sections.findLastIndex(
    (section) => section.getBoundingClientRect().top <= 150
  );
  for (const [index, anchor] of anchors.entries()) {
    anchor.classList.toggle("active", index === active);
    if (index === active) {
      anchor.setAttribute("aria-current", "location");
    } else {
      anchor.removeAttribute("aria-current");
    }
  }
}
if (anchors.length) {
  highlightSection();
  document.addEventListener("scroll", highlightSection, { passive: true });
}
