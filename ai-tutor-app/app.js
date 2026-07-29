// AI Tutor dashboard — reads static JSON from data/ and renders the 3 panels.
// All content is data-driven: update data/*.json to change what's shown, no code changes needed.

const escapeHtml = (str) =>
  String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
  return res.json();
}

/* ---------- Panel 1: Frontier Models ---------- */

function renderVersionTimeline(versions) {
  return versions.map((v, i) => `
    <li class="version-entry${i === 0 ? " version-entry-latest" : ""}">
      <div class="version-entry-top">
        <span class="version-name">${escapeHtml(v.name)}</span>
        <span class="version-date">${escapeHtml(v.date)}</span>
      </div>
      ${v.status ? `<span class="version-status">${escapeHtml(v.status)}</span>` : ""}
      ${v.notes ? `<p class="version-notes">${escapeHtml(v.notes)}</p>` : ""}
    </li>
  `).join("");
}

function renderModels(data) {
  const list = document.getElementById("models-list");
  const updated = document.getElementById("models-updated");
  updated.textContent = `Last verified ${data.lastUpdated}`;

  list.innerHTML = data.models.map((m) => `
    <article class="model-card" style="--card-accent:${escapeHtml(m.accent || "#D97757")}">
      <div class="model-card-top">
        <span class="model-product">${escapeHtml(m.product)}</span>
        <span class="model-provider">${escapeHtml(m.provider)}</span>
      </div>
      <p class="model-summary">${escapeHtml(m.summary)}</p>
      <ul class="model-features">
        ${m.keyFeatures.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}
      </ul>
      <ul class="version-timeline">
        ${renderVersionTimeline(m.versions)}
      </ul>
      <div class="model-meta">
        <span>Verified ${escapeHtml(m.lastVerified)}</span>
        <a href="${escapeHtml(m.sourceUrl)}" target="_blank" rel="noopener">Check live &rarr;</a>
      </div>
    </article>
  `).join("");
}

/* ---------- Panel 2: Courses by Topic ---------- */

let coursesData = null;

function renderCourses() {
  const select = document.getElementById("courses-topic-select");
  const search = document.getElementById("courses-search").value.trim().toLowerCase();
  const topic = select.value;
  const list = document.getElementById("courses-list");

  const filtered = coursesData.courses.filter((c) => {
    const matchesTopic = topic === "all" || c.topic === topic;
    if (!search) return matchesTopic;
    const haystack = `${c.title} ${c.description} ${c.topic} ${c.provider}`.toLowerCase();
    return matchesTopic && haystack.includes(search);
  });

  if (filtered.length === 0) {
    list.innerHTML = `<p class="empty">No courses match "${escapeHtml(search)}"${topic !== "all" ? ` in ${escapeHtml(topic)}` : ""}. Try a different topic or search term.</p>`;
    return;
  }

  list.innerHTML = filtered.map((c) => `
    <article class="course-card">
      <a class="course-title" href="${escapeHtml(c.url)}" target="_blank" rel="noopener">${escapeHtml(c.title)}</a>
      <p class="course-desc">${escapeHtml(c.description)}</p>
      <div class="course-tags">
        <span class="tag level">${escapeHtml(c.level)}</span>
        <span class="tag">${escapeHtml(c.topic)}</span>
        <span class="tag">${escapeHtml(c.provider)}</span>
      </div>
    </article>
  `).join("");
}

function initCourses(data) {
  coursesData = data;
  const select = document.getElementById("courses-topic-select");
  data.topics.forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t;
    opt.textContent = t;
    select.appendChild(opt);
  });
  select.addEventListener("change", renderCourses);
  document.getElementById("courses-search").addEventListener("input", renderCourses);
  renderCourses();
}

/* ---------- Panel 3: Training Videos ---------- */

let videosData = null;

function renderVideos() {
  const select = document.getElementById("videos-topic-select");
  const list = document.getElementById("videos-list");
  const topic = select.value;

  const filtered = videosData.videos.filter((v) => v.topic === topic);

  list.innerHTML = filtered.map((v) => {
    const thumb = v.isPlaylist
      ? `<div class="video-thumb playlist-icon" aria-hidden="true">&#9654;</div>`
      : `<img class="video-thumb" src="https://img.youtube.com/vi/${encodeURIComponent(v.videoId)}/hqdefault.jpg" alt="" loading="lazy">`;
    return `
      <a class="video-card" href="${escapeHtml(v.url)}" target="_blank" rel="noopener">
        ${thumb}
        <div class="video-info">
          <div class="video-title">${escapeHtml(v.title)}</div>
          <div class="video-channel">${escapeHtml(v.channel)}${v.note ? ` &middot; ${escapeHtml(v.note)}` : ""}</div>
        </div>
      </a>
    `;
  }).join("");
}

function initVideos(data) {
  videosData = data;
  const select = document.getElementById("videos-topic-select");
  data.topics.forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t;
    opt.textContent = t;
    select.appendChild(opt);
  });
  select.addEventListener("change", renderVideos);
  renderVideos();
}

/* ---------- Boot ---------- */

async function init() {
  try {
    // A standalone build (see build_standalone.py) injects data directly via
    // window.__AI_TUTOR_DATA__ instead of fetching it, so it works from a single
    // file with no server. Fall back to fetch() for the normal served app.
    const [models, courses, videos] = window.__AI_TUTOR_DATA__
      ? [window.__AI_TUTOR_DATA__.models, window.__AI_TUTOR_DATA__.courses, window.__AI_TUTOR_DATA__.videos]
      : await Promise.all([
          loadJSON("data/models.json"),
          loadJSON("data/courses.json"),
          loadJSON("data/videos.json"),
        ]);
    renderModels(models);
    initCourses(courses);
    initVideos(videos);
  } catch (err) {
    document.querySelectorAll(".panel-body").forEach((el) => {
      el.innerHTML = `<p class="empty">Couldn't load data: ${escapeHtml(err.message)}. If you opened this file directly (file://), serve it instead: <code>python3 -m http.server</code> from the ai-tutor-app folder.</p>`;
    });
  }
}

init();
