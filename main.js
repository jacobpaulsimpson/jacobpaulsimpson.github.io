const LINK_ICON = {
  "IEEE Xplore": "ai ai-ieee",
  arXiv: "ai ai-arxiv",
  PDF: "fa-solid fa-file-pdf",
  Slides: "fa-solid fa-person-chalkboard",
  Poster: "fa-solid fa-thumbtack",
  Code: "fa-brands fa-github",
  Paper: "fa-solid fa-file-lines",
};
const AUTO_REFRESH_HOURS = 12;
const TYPE_LABEL = { preprint: "Preprint", conference: "Conference", journal: "Journal" };
const LOCATION_SEPARATOR = ' <span class="pub-separator" aria-hidden="true">|</span> ';

function escapeHtml(s) {
  return s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function renderAuthors(authors) {
  return authors
    .map(a => (a.startsWith("*") ? `<span class="me">${escapeHtml(a.slice(1))}</span>` : escapeHtml(a)))
    .join(", ");
}

function citeLabel(n) {
  return `<i class="fa-solid fa-quote-right"></i> ${n} citation${n === 1 ? "" : "s"}`;
}

function renderVenueImage(item) {
  if (!item.image) return "";
  const tone = ["dark", "photo"].includes(item.imageTone) ? ` pub-image--${item.imageTone}` : "";
  const year = item.imageYear ? `<span class="pub-image-year">${escapeHtml(String(item.imageYear))}</span>` : "";
  const alt = escapeHtml(item.imageAlt || item.venue || item.event || "Venue logo");
  const artwork = `<img class="pub-logo" src="${escapeHtml(item.image)}" alt="${alt}" loading="lazy" decoding="async">`;
  return `<div class="pub-image${tone}">
    <div class="pub-logo-lockup${year ? " pub-logo-lockup--year" : ""}">${artwork}${year}</div>
  </div>`;
}

function renderPublications(list) {
  let lastYear = null;
  PUBLICATIONS.forEach((p, i) => {
    if (p.year !== lastYear) {
      const y = document.createElement("div");
      y.className = "year-label";
      y.dataset.year = p.year;
      y.textContent = p.year;
      list.appendChild(y);
      lastYear = p.year;
    }
    const links = Object.entries(p.links || {})
      .filter(([, url]) => url)
      .map(([name, url]) => `<a class="pub-link" href="${/^https?:/.test(url) ? url
          : `pdf.html?file=${encodeURIComponent(url)}&title=${encodeURIComponent(`${name} — ${p.title}`)}`}" target="_blank" rel="noopener">
          <i class="${LINK_ICON[name] || "fa-solid fa-link"}"></i> ${name}</a>`)
      .join("");
    const venue = p.venue ? `<em>${escapeHtml(p.venue)}</em>` : "";
    const locationDate = [p.location, p.year].filter(Boolean).map(v => escapeHtml(String(v))).join(LOCATION_SEPARATOR);
    const el = document.createElement("article");
    el.className = p.image ? "pub pub-with-image" : "pub";
    el.dataset.year = p.year;
    el.dataset.type = p.type || "";
    el.dataset.search = [p.title, p.venue, p.location, ...p.authors].join(" ").toLowerCase();
    el.innerHTML = `
      ${renderVenueImage(p)}
      <div class="pub-content">
      <div class="pub-top">
        <span class="badge ${escapeHtml(p.type)}">${escapeHtml(TYPE_LABEL[p.type] || p.type)}</span>
        ${p.openalex ? `<span class="cites" id="cites-${i}">${citeLabel(p.citations ?? 0)}</span>` : ""}
      </div>
      <h3 class="pub-title">${escapeHtml(p.title)}</h3>
      <p class="pub-authors">${renderAuthors(p.authors)}</p>
      <p class="pub-venue">${venue}<span class="pub-location-date">${locationDate}</span></p>
      <div class="pub-links">${links}</div>
      </div>`;
    list.appendChild(el);
  });
}

function initFilters(list, years) {
  const search = document.getElementById("pub-search");
  const year = document.getElementById("pub-year");
  const typeButtons = document.querySelectorAll(".type-filter button");
  if (!search) return;
  let type = "";

  [...new Set(years)].sort((a, b) => b - a)
    .forEach(y => year.insertAdjacentHTML("beforeend", `<option value="${y}">${y}</option>`));

  function apply() {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    list.querySelectorAll(".pub").forEach(el => {
      const ok = (!q || q.split(/\s+/).every(w => el.dataset.search.includes(w)))
        && (!year.value || el.dataset.year === year.value)
        && (!type || el.dataset.type === type);
      el.hidden = !ok;
      if (ok) shown++;
    });
    list.querySelectorAll(".year-label").forEach(label => {
      label.hidden = !list.querySelector(`.pub[data-year="${label.dataset.year}"]:not([hidden])`);
    });
    list.style.gridTemplateRows = Array.from(list.children)
      .filter(el => !el.hidden)
      .map(el => el.classList.contains("year-label") ? "auto" : "1fr")
      .join(" ");
    document.getElementById("pub-empty").hidden = shown > 0;
  }

  search.addEventListener("input", apply);
  year.addEventListener("change", () => {
    document.getElementById("pub-year-label").textContent = year.options[year.selectedIndex].text;
    apply();
  });
  typeButtons.forEach(b => b.addEventListener("click", () => {
    typeButtons.forEach(x => {
      x.classList.toggle("on", x === b);
      x.setAttribute("aria-pressed", String(x === b));
    });
    type = b.dataset.type;
    apply();
  }));
  typeButtons.forEach(b => b.setAttribute("aria-pressed", String(b.classList.contains("on"))));
  apply();
  return apply;
}

function validCitationCount(n) {
  return Number.isSafeInteger(n) && n >= 0;
}

function readCache(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    if (v && validCitationCount(v.n) && Number.isFinite(v.t)) return v;
  } catch (e) {}
  return null;
}
function writeCache(key, n) {
  try { localStorage.setItem(key, JSON.stringify({ n, t: Date.now() })); } catch (e) {}
}

async function updateCitations(onCounts) {
  const showStats = counts => {
    const total = counts.reduce((a, b) => a + b, 0);
    const sorted = [...counts].sort((a, b) => b - a);
    const h = sorted.filter((c, k) => c >= k + 1).length;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set("stat-citations", total);
    set("stat-h", h);
    set("stat-papers", PUBLICATIONS.length);
    onCounts(counts);
  };
  const pending = [];
  const counts = PUBLICATIONS.map((paper, index) => {
    const cached = paper.openalex && readCache(`openalex:${paper.openalex}`);
    // Saved counts are a fallback, never a reason to skip a fresh lookup.
    if (paper.openalex) {
      pending.push({ id: paper.openalex, index });
    }
    return cached?.n ?? paper.citations ?? 0;
  });

  function displayCount(index) {
    const badge = document.getElementById(`cites-${index}`);
    if (badge) badge.innerHTML = citeLabel(counts[index]);
  }
  counts.forEach((_, index) => displayCount(index));
  showStats(counts);

  // OpenAlex accepts several work IDs in one filter. Render saved counts first.
  for (let start = 0; start < pending.length; start += 50) {
    const batch = pending.slice(start, start + 50);
    const params = new URLSearchParams({
      filter: "openalex:" + batch.map(work => work.id).join("|"),
      select: "id,cited_by_count",
      per_page: String(batch.length),
    });
    try {
      const response = await fetch(`https://api.openalex.org/works?${params}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) continue;
      const { results } = await response.json();
      for (const { id, index } of batch) {
        const count = results.find(work => work.id === `https://openalex.org/${id}`)?.cited_by_count;
        if (!validCitationCount(count)) continue;
        counts[index] = count;
        writeCache(`openalex:${id}`, count);
        displayCount(index);
      }
      showStats(counts);
    } catch {
      // Offline or rate-limited: retain the last known counts.
    }
  }
}

document.querySelectorAll(".year-now").forEach(el => (el.textContent = new Date().getFullYear()));
function linkHtml(name, url, title) {
  const href = /^https?:/.test(url) || url.endsWith(".html") ? url
    : `pdf.html?file=${encodeURIComponent(url)}&title=${encodeURIComponent(`${name} — ${title}`)}`;
  const external = !url.endsWith(".html");
  return `<a class="pub-link" href="${href}"${external ? ' target="_blank" rel="noopener"' : ""}>
    <i class="${LINK_ICON[name] || "fa-solid fa-link"}"></i> ${name}</a>`;
}

function renderTalks(list) {
  let lastYear = null;
  TALKS.forEach(t => {
    if (t.year !== lastYear) {
      list.insertAdjacentHTML("beforeend", `<div class="year-label" data-year="${t.year}">${t.year}</div>`);
      lastYear = t.year;
    }
    const links = Object.entries(t.links || {}).filter(([, u]) => u)
      .map(([name, url]) => linkHtml(name, url, t.title)).join("");
    const type = t.kind.split(" ")[0].toLowerCase();   // "contributed", "invited", "poster", ...
    const search = [t.title, t.kind, t.event, t.location, t.date].join(" ").toLowerCase();
    list.insertAdjacentHTML("beforeend", `
      <article class="pub${t.image ? " pub-with-image" : ""}" data-year="${t.year}" data-type="${type}" data-search="${escapeHtml(search)}">
        ${renderVenueImage(t)}
        <div class="pub-content">
        <div class="pub-top">
          <span class="badge kind-${type}">${escapeHtml(t.kind)}</span>
          ${t.upcoming ? '<span class="badge under-review">Upcoming</span>' : ""}
        </div>
        <h3 class="pub-title">${escapeHtml(t.title)}</h3>
        <p class="pub-venue"><em>${escapeHtml(t.event)}</em><span class="pub-location-date">${escapeHtml(t.location)}${LOCATION_SEPARATOR}${escapeHtml(t.date)}</span></p>
        <div class="pub-links">${links}</div>
        </div>
      </article>`);
  });
}

const talkList = document.getElementById("talk-list");
if (talkList && typeof TALKS !== "undefined") {
  renderTalks(talkList);
  initFilters(talkList, TALKS.map(t => t.year));
}

const pubList = document.getElementById("pub-list");
if (pubList) {
  renderPublications(pubList);
  const applyFilters = initFilters(pubList, PUBLICATIONS.map(p => p.year));
  const sortButtons = document.querySelectorAll(".sort-buttons button");
  let order = "newest";
  const newestFirst = Array.from(pubList.children);
  const cards = Array.from(pubList.querySelectorAll("article"));
  let citationCounts = PUBLICATIONS.map(p => p.citations ?? 0);

  function applyOrder() {
    // The source list is newest first, including within each publication year.
    // Start from that order so citation ties also favour the newer paper.
    const ordered = order === "citations"
      ? cards.map((card, index) => ({ card, count: citationCounts[index] }))
          .sort((a, b) => b.count - a.count).map(entry => entry.card)
      : newestFirst;
    if (ordered.length !== pubList.children.length ||
        ordered.some((el, index) => el !== pubList.children[index])) {
      pubList.replaceChildren(...ordered);
    }
    applyFilters();
  }

  sortButtons.forEach(button => button.addEventListener("click", () => {
    order = button.value;
    sortButtons.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    applyOrder();
  }));
  async function refreshCitations() {
    await updateCitations(counts => {
      citationCounts = counts;
      if (order === "citations") applyOrder();
    });
    setTimeout(refreshCitations, AUTO_REFRESH_HOURS * 3600e3);
  }
  refreshCitations();
}

// Hide contact links that still have a placeholder URL (kept visible on localhost for previewing).
if (!["localhost", "127.0.0.1"].includes(location.hostname)) {
  document.querySelectorAll('.links a[href*="REPLACE-ME"]').forEach(a => a.remove());
}
