/* ==========================================================================
   PortfolioChannel — Admin Interface Logic (Connected to Serverless API)
   Purpose: Authenticates via /api/auth/*, loads & saves JSON content via
   /api/admin/content, and uploads images via /api/admin/upload.
   ========================================================================== */

const adminState = {
  csrfToken: "",
  projects: [],
  writing: [],
  notes: [],
  site: {
    name: "",
    tagline: "",
    intro: "",
    currently: [],
    about: {
      biography: "",
      story: "",
      interests: "",
      currentLearning: "",
      contactEmail: "",
      links: []
    }
  }
};

/** Shows a status message at the top of the admin workspace. */
function showStatus(message) {
  const banner = document.getElementById("status-banner");
  banner.textContent = message;
  banner.hidden = false;
}

function hidePreview() {
  document.getElementById("preview-panel").hidden = true;
  document.getElementById("preview-content").textContent = "";
}

function switchView(viewName) {
  hidePreview();
  for (const panel of document.querySelectorAll("[data-panel]")) {
    panel.hidden = panel.dataset.panel !== viewName;
  }
  for (const btn of document.querySelectorAll(".nav-button[data-view]")) {
    if (btn.dataset.view === viewName) {
      btn.setAttribute("aria-current", "page");
    } else {
      btn.removeAttribute("aria-current");
    }
  }
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Helper for authenticated API calls. Sends cookies automatically and
 * attaches X-CSRF-Token on state-changing requests.
 */
async function apiFetch(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (options.method && options.method !== "GET" && adminState.csrfToken) {
    headers["X-CSRF-Token"] = adminState.csrfToken;
  }

  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status})`);
  }
  return payload;
}

/** Persists a full content collection (projects, writing, notes, or site). */
async function persistContent(type, data, message) {
  return apiFetch(`/api/admin/content?type=${encodeURIComponent(type)}`, {
    method: "PUT",
    body: JSON.stringify({ data, message })
  });
}

/** Reads a File object as base64 and uploads it to /api/admin/upload. */
function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const commaIndex = result.indexOf(",");
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read selected file."));
    reader.readAsDataURL(file);
  });
}

async function uploadSelectedImage(file) {
  const dataBase64 = await readFileAsBase64(file);
  return apiFetch("/api/admin/upload", {
    method: "POST",
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type,
      dataBase64
    })
  });
}

function createAdminListItem(label, metaText, onClick) {
  const li = document.createElement("li");
  li.className = "admin-list-item";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "list-link-btn";
  button.textContent = label || "(Untitled)";
  button.addEventListener("click", onClick);

  const meta = document.createElement("span");
  meta.className = "mono muted";
  meta.textContent = metaText;

  li.appendChild(button);
  li.appendChild(meta);
  return li;
}

/* -------------------- Initial Data Loading -------------------- */
async function loadAllContent() {
  const [projects, writing, notes, site] = await Promise.all([
    apiFetch("/api/admin/content?type=projects"),
    apiFetch("/api/admin/content?type=writing"),
    apiFetch("/api/admin/content?type=notes"),
    apiFetch("/api/admin/content?type=site")
  ]);

  adminState.projects = projects;
  adminState.writing = writing;
  adminState.notes = notes;
  adminState.site = site;

  renderDashboard();
  renderProjectsList();
  renderWritingList();
  renderNotesList();
  loadSettingsForm();

  if (projects.length > 0) loadProjectIntoForm(projects[0].slug);
  else clearProjectForm();

  if (writing.length > 0) loadArticleIntoForm(writing[0].slug);
  else clearArticleForm();

  if (notes.length > 0) loadNoteIntoForm(notes[0].id);
  else clearNoteForm();
}

/* -------------------- Dashboard -------------------- */
function renderDashboard() {
  const draftsList = document.getElementById("dashboard-drafts");
  const publishedList = document.getElementById("dashboard-published");
  draftsList.textContent = "";
  publishedList.textContent = "";

  const allItems = [
    ...adminState.projects.map((p) => ({
      title: p.title,
      kind: "Project",
      isDraft: p.publicationStatus !== "published",
      meta: `${p.year} · ${p.publicationStatus}`,
      open: () => { switchView("projects"); loadProjectIntoForm(p.slug); }
    })),
    ...adminState.writing.map((a) => ({
      title: a.title,
      kind: "Article",
      isDraft: a.publicationStatus !== "published",
      meta: `${a.date} · ${a.publicationStatus}`,
      open: () => { switchView("writing"); loadArticleIntoForm(a.slug); }
    })),
    ...adminState.notes.map((n) => ({
      title: `${n.topic}: ${n.text.slice(0, 48)}`,
      kind: "Note",
      isDraft: n.visibility !== "public",
      meta: `${n.date} · ${n.visibility}`,
      open: () => { switchView("notes"); loadNoteIntoForm(n.id); }
    }))
  ];

  const drafts = allItems.filter((item) => item.isDraft);
  const published = allItems.filter((item) => !item.isDraft);

  if (drafts.length === 0) {
    draftsList.textContent = "No drafts right now.";
  } else {
    for (const item of drafts) {
      draftsList.appendChild(createAdminListItem(item.title, `${item.kind} · ${item.meta}`, item.open));
    }
  }

  for (const item of published) {
    publishedList.appendChild(createAdminListItem(item.title, `${item.kind} · ${item.meta}`, item.open));
  }
}

/* -------------------- Projects Editor -------------------- */
function renderProjectsList() {
  const list = document.getElementById("admin-projects-list");
  list.textContent = "";
  for (const project of adminState.projects) {
    list.appendChild(
      createAdminListItem(
        project.title,
        `${project.year} · ${project.status} · ${project.publicationStatus}`,
        () => loadProjectIntoForm(project.slug)
      )
    );
  }
}

function loadProjectIntoForm(projectSlug) {
  const project = adminState.projects.find((p) => p.slug === projectSlug);
  if (!project) return;

  document.getElementById("project-form-heading").textContent = "Edit Project";
  document.getElementById("project-id").value = project.slug;
  document.getElementById("project-title").value = project.title;
  document.getElementById("project-slug").value = project.slug;
  document.getElementById("project-short").value = project.shortDescription || "";
  document.getElementById("project-year").value = project.year || new Date().getFullYear();
  document.getElementById("project-status").value = project.status || "Active";
  document.getElementById("project-featured").checked = Boolean(project.featured);
  document.getElementById("project-tech").value = (project.technologies || []).join(", ");
  document.getElementById("project-github").value = project.githubUrl || "";
  document.getElementById("project-live").value = project.liveUrl || "";
  document.getElementById("project-image").value = "";
  document.getElementById("project-story").value = project.story || "";
  document.getElementById("project-problem").value = project.problem || "";
  document.getElementById("project-approach").value = project.approach || "";
  document.getElementById("project-decisions").value = project.decisions || "";
  document.getElementById("project-challenges").value = project.challenges || "";
  document.getElementById("project-lessons").value = project.lessonsLearned || "";
  document.getElementById("project-differently").value = project.whatIdDoDifferently || "";
}

function clearProjectForm() {
  document.getElementById("project-form").reset();
  document.getElementById("project-id").value = "";
  document.getElementById("project-year").value = new Date().getFullYear();
  document.getElementById("project-form-heading").textContent = "New Project";
}

async function saveProject(publicationStatus) {
  const title = document.getElementById("project-title").value.trim();
  if (!title) {
    showStatus("Project title is required.");
    return;
  }

  const originalSlug = document.getElementById("project-id").value;
  const slug = slugify(document.getElementById("project-slug").value || title);
  if (!slug) {
    showStatus("A valid project slug is required.");
    return;
  }

  try {
    showStatus("Saving project...");
    const existing = adminState.projects.find((p) => p.slug === originalSlug);
    const images = existing && Array.isArray(existing.images) ? [...existing.images] : [];

    const imageInput = document.getElementById("project-image");
    const selectedFile = imageInput.files && imageInput.files[0];
    if (selectedFile) {
      showStatus("Uploading image...");
      const uploadResult = await uploadSelectedImage(selectedFile);
      images.push({ src: uploadResult.url, alt: title, caption: "" });
      imageInput.value = "";
    }

    const data = {
      title,
      slug,
      shortDescription: document.getElementById("project-short").value.trim(),
      year: Number(document.getElementById("project-year").value) || new Date().getFullYear(),
      status: document.getElementById("project-status").value,
      featured: document.getElementById("project-featured").checked,
      publicationStatus,
      technologies: document.getElementById("project-tech").value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      githubUrl: document.getElementById("project-github").value.trim(),
      liveUrl: document.getElementById("project-live").value.trim(),
      images,
      story: document.getElementById("project-story").value.trim(),
      problem: document.getElementById("project-problem").value.trim(),
      approach: document.getElementById("project-approach").value.trim(),
      decisions: document.getElementById("project-decisions").value.trim(),
      challenges: document.getElementById("project-challenges").value.trim(),
      lessonsLearned: document.getElementById("project-lessons").value.trim(),
      whatIdDoDifferently: document.getElementById("project-differently").value.trim()
    };

    const nextProjects = [...adminState.projects];
    const index = nextProjects.findIndex((p) => p.slug === (originalSlug || slug));
    if (index >= 0) {
      nextProjects[index] = data;
    } else {
      nextProjects.unshift(data);
    }

    await persistContent("projects", nextProjects, `Save project ${slug} (${publicationStatus})`);
    adminState.projects = nextProjects;
    document.getElementById("project-id").value = slug;
    document.getElementById("project-slug").value = slug;
    renderProjectsList();
    renderDashboard();
    showStatus(`Project "${title}" saved as ${publicationStatus}.`);
  } catch (error) {
    showStatus(`Error: ${error.message}`);
  }
}

/* -------------------- Writing Editor -------------------- */
function renderWritingList() {
  const list = document.getElementById("admin-writing-list");
  list.textContent = "";
  for (const article of adminState.writing) {
    list.appendChild(
      createAdminListItem(
        article.title,
        `${article.date} · ${article.publicationStatus}`,
        () => loadArticleIntoForm(article.slug)
      )
    );
  }
}

function loadArticleIntoForm(articleSlug) {
  const article = adminState.writing.find((a) => a.slug === articleSlug);
  if (!article) return;

  document.getElementById("writing-form-heading").textContent = "Edit Article";
  document.getElementById("article-id").value = article.slug;
  document.getElementById("article-title").value = article.title;
  document.getElementById("article-slug").value = article.slug;
  document.getElementById("article-date").value = article.date;
  document.getElementById("article-category").value = article.category || "";
  document.getElementById("article-content").value = article.content || "";
}

function clearArticleForm() {
  document.getElementById("writing-form").reset();
  document.getElementById("article-id").value = "";
  document.getElementById("article-date").value = new Date().toISOString().slice(0, 10);
  document.getElementById("writing-form-heading").textContent = "New Article";
}

async function saveArticle(publicationStatus) {
  const title = document.getElementById("article-title").value.trim();
  if (!title) {
    showStatus("Article title is required.");
    return;
  }

  const originalSlug = document.getElementById("article-id").value;
  const slug = slugify(document.getElementById("article-slug").value || title);
  const data = {
    title,
    slug,
    date: document.getElementById("article-date").value || new Date().toISOString().slice(0, 10),
    category: document.getElementById("article-category").value.trim(),
    publicationStatus,
    content: document.getElementById("article-content").value
  };

  try {
    showStatus("Saving article...");
    const nextWriting = [...adminState.writing];
    const index = nextWriting.findIndex((a) => a.slug === (originalSlug || slug));
    if (index >= 0) nextWriting[index] = data;
    else nextWriting.unshift(data);

    await persistContent("writing", nextWriting, `Save article ${slug} (${publicationStatus})`);
    adminState.writing = nextWriting;
    document.getElementById("article-id").value = slug;
    document.getElementById("article-slug").value = slug;
    renderWritingList();
    renderDashboard();
    showStatus(`Article "${title}" saved as ${publicationStatus}.`);
  } catch (error) {
    showStatus(`Error: ${error.message}`);
  }
}

/* -------------------- Notes Editor -------------------- */
function renderNotesList() {
  const list = document.getElementById("admin-notes-list");
  list.textContent = "";
  for (const note of adminState.notes) {
    list.appendChild(
      createAdminListItem(
        `${note.topic}: ${note.text.slice(0, 50)}`,
        `${note.date} · ${note.visibility}`,
        () => loadNoteIntoForm(note.id)
      )
    );
  }
}

function loadNoteIntoForm(noteId) {
  const note = adminState.notes.find((n) => n.id === noteId);
  if (!note) return;

  document.getElementById("note-form-heading").textContent = "Edit Note";
  document.getElementById("note-id").value = note.id;
  document.getElementById("note-topic").value = note.topic;
  document.getElementById("note-date").value = note.date;
  document.getElementById("note-visibility").value = note.visibility;
  document.getElementById("note-pinned").checked = Boolean(note.pinned);
  document.getElementById("note-text").value = note.text;
}

function clearNoteForm() {
  document.getElementById("note-form").reset();
  document.getElementById("note-id").value = "";
  document.getElementById("note-date").value = new Date().toISOString().slice(0, 10);
  document.getElementById("note-form-heading").textContent = "New Note";
}

async function saveNote(visibilityOverride) {
  const topic = document.getElementById("note-topic").value.trim();
  const text = document.getElementById("note-text").value.trim();
  if (!topic || !text) {
    showStatus("Note topic and text are required.");
    return;
  }

  const existingId = document.getElementById("note-id").value;
  const visibility = visibilityOverride || document.getElementById("note-visibility").value;
  document.getElementById("note-visibility").value = visibility;

  const data = {
    id: existingId || `note-${Date.now()}`,
    date: document.getElementById("note-date").value || new Date().toISOString().slice(0, 10),
    topic,
    text,
    pinned: document.getElementById("note-pinned").checked,
    visibility
  };

  try {
    showStatus("Saving note...");
    const nextNotes = [...adminState.notes];
    const index = nextNotes.findIndex((n) => n.id === data.id);
    if (index >= 0) nextNotes[index] = data;
    else nextNotes.unshift(data);

    await persistContent("notes", nextNotes, `Save note ${data.id} (${visibility})`);
    adminState.notes = nextNotes;
    document.getElementById("note-id").value = data.id;
    renderNotesList();
    renderDashboard();
    showStatus(`Note "${topic}" saved as ${visibility}.`);
  } catch (error) {
    showStatus(`Error: ${error.message}`);
  }
}

/* -------------------- Settings -------------------- */
function loadSettingsForm() {
  const s = adminState.site || {};
  const about = s.about || {};
  document.getElementById("setting-name").value = s.name || "";
  document.getElementById("setting-tagline").value = s.tagline || "";
  document.getElementById("setting-intro").value = s.intro || "";
  document.getElementById("setting-bio").value = about.biography || "";
  document.getElementById("setting-story").value = about.story || "";
  document.getElementById("setting-interests").value = about.interests || "";
  document.getElementById("setting-learning").value = about.currentLearning || "";
  document.getElementById("setting-currently").value = (s.currently || []).join("\n");
  document.getElementById("setting-email").value = about.contactEmail || "";
  document.getElementById("setting-links").value = (about.links || [])
    .map((l) => `${l.label} | ${l.url}`)
    .join("\n");
}

/* -------------------- Preview Helper -------------------- */
function showPreview(title, metaText, bodyText, imageUrl) {
  const panel = document.getElementById("preview-panel");
  const content = document.getElementById("preview-content");
  content.textContent = "";

  const h2 = document.createElement("h2");
  h2.textContent = title || "(Untitled)";
  content.appendChild(h2);

  if (metaText) {
    const meta = document.createElement("p");
    meta.className = "mono muted";
    meta.textContent = metaText;
    content.appendChild(meta);
  }

  for (const block of String(bodyText || "").split(/\n\s*\n/)) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    const el = document.createElement(trimmed.startsWith("## ") ? "h3" : "p");
    el.textContent = trimmed.startsWith("## ") ? trimmed.slice(3).trim() : trimmed;
    content.appendChild(el);
  }

  if (imageUrl) {
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = title || "Preview image";
    content.appendChild(img);
  }

  panel.hidden = false;
  panel.scrollIntoView({ behavior: "auto" });
}

/* -------------------- Auth & Event Wiring -------------------- */
async function enterWorkspace(csrfToken) {
  adminState.csrfToken = csrfToken;
  document.getElementById("login-view").hidden = true;
  document.getElementById("admin-view").hidden = false;
  try {
    await loadAllContent();
  } catch (error) {
    showStatus(`Failed to load content: ${error.message}`);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  // Check if a valid session cookie already exists.
  try {
    const session = await apiFetch("/api/auth/session");
    if (session.authenticated) {
      await enterWorkspace(session.csrfToken);
    }
  } catch {
    // Stay on login view if session check fails.
  }

  document.getElementById("login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = document.getElementById("login-password").value;
    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ password })
      });
      document.getElementById("login-password").value = "";
      await enterWorkspace(res.csrfToken);
    } catch (error) {
      alert(error.message);
    }
  });

  document.getElementById("logout-btn").addEventListener("click", async () => {
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    adminState.csrfToken = "";
    document.getElementById("admin-view").hidden = true;
    document.getElementById("login-view").hidden = false;
  });

  for (const btn of document.querySelectorAll(".nav-button[data-view]")) {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  }

  document.getElementById("quick-new-project").addEventListener("click", () => {
    switchView("projects");
    clearProjectForm();
  });
  document.getElementById("quick-new-article").addEventListener("click", () => {
    switchView("writing");
    clearArticleForm();
  });
  document.getElementById("quick-new-note").addEventListener("click", () => {
    switchView("notes");
    clearNoteForm();
  });

  // Project actions
  document.getElementById("new-project-btn").addEventListener("click", clearProjectForm);
  document.getElementById("project-save-draft").addEventListener("click", () => saveProject("draft"));
  document.getElementById("project-publish").addEventListener("click", () => saveProject("published"));
  document.getElementById("project-preview").addEventListener("click", () => {
    const fileInput = document.getElementById("project-image");
    const file = fileInput.files && fileInput.files[0];
    const imageUrl = file ? URL.createObjectURL(file) : "";
    showPreview(
      document.getElementById("project-title").value,
      `${document.getElementById("project-year").value} · ${document.getElementById("project-status").value}`,
      [
        document.getElementById("project-short").value,
        document.getElementById("project-story").value,
        document.getElementById("project-problem").value,
        document.getElementById("project-approach").value
      ].filter(Boolean).join("\n\n"),
      imageUrl
    );
  });
  document.getElementById("project-delete").addEventListener("click", async () => {
    const slug = document.getElementById("project-id").value;
    if (!slug) return;
    try {
      const nextProjects = adminState.projects.filter((p) => p.slug !== slug);
      await persistContent("projects", nextProjects, `Delete project ${slug}`);
      adminState.projects = nextProjects;
      clearProjectForm();
      renderProjectsList();
      renderDashboard();
      hidePreview();
      showStatus("Project deleted.");
    } catch (error) {
      showStatus(`Error: ${error.message}`);
    }
  });

  // Writing actions
  document.getElementById("new-article-btn").addEventListener("click", clearArticleForm);
  document.getElementById("article-save-draft").addEventListener("click", () => saveArticle("draft"));
  document.getElementById("article-publish").addEventListener("click", () => saveArticle("published"));
  document.getElementById("article-preview").addEventListener("click", () => {
    showPreview(
      document.getElementById("article-title").value,
      `${document.getElementById("article-date").value} · ${document.getElementById("article-category").value}`,
      document.getElementById("article-content").value,
      ""
    );
  });
  document.getElementById("article-delete").addEventListener("click", async () => {
    const slug = document.getElementById("article-id").value;
    if (!slug) return;
    try {
      const nextWriting = adminState.writing.filter((a) => a.slug !== slug);
      await persistContent("writing", nextWriting, `Delete article ${slug}`);
      adminState.writing = nextWriting;
      clearArticleForm();
      renderWritingList();
      renderDashboard();
      hidePreview();
      showStatus("Article deleted.");
    } catch (error) {
      showStatus(`Error: ${error.message}`);
    }
  });

  // Notes actions
  document.getElementById("new-note-btn").addEventListener("click", clearNoteForm);
  document.getElementById("note-save-draft").addEventListener("click", () => saveNote("private"));
  document.getElementById("note-publish").addEventListener("click", () => saveNote("public"));
  document.getElementById("note-preview").addEventListener("click", () => {
    showPreview(
      document.getElementById("note-topic").value,
      document.getElementById("note-date").value,
      document.getElementById("note-text").value,
      ""
    );
  });
  document.getElementById("note-delete").addEventListener("click", async () => {
    const id = document.getElementById("note-id").value;
    if (!id) return;
    try {
      const nextNotes = adminState.notes.filter((n) => n.id !== id);
      await persistContent("notes", nextNotes, `Delete note ${id}`);
      adminState.notes = nextNotes;
      clearNoteForm();
      renderNotesList();
      renderDashboard();
      hidePreview();
      showStatus("Note deleted.");
    } catch (error) {
      showStatus(`Error: ${error.message}`);
    }
  });

  // Settings save
  document.getElementById("settings-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const nextSite = {
      name: document.getElementById("setting-name").value.trim(),
      tagline: document.getElementById("setting-tagline").value.trim(),
      intro: document.getElementById("setting-intro").value.trim(),
      currently: document.getElementById("setting-currently").value
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      about: {
        biography: document.getElementById("setting-bio").value.trim(),
        story: document.getElementById("setting-story").value.trim(),
        interests: document.getElementById("setting-interests").value.trim(),
        currentLearning: document.getElementById("setting-learning").value.trim(),
        contactEmail: document.getElementById("setting-email").value.trim(),
        links: document.getElementById("setting-links").value
          .split("\n")
          .map((line) => line.split("|").map((part) => part.trim()))
          .filter(([label, url]) => label && url)
          .map(([label, url]) => ({ label, url }))
      }
    };

    try {
      showStatus("Saving settings...");
      await persistContent("site", nextSite, "Update website settings");
      adminState.site = nextSite;
      showStatus("Website settings saved.");
    } catch (error) {
      showStatus(`Error: ${error.message}`);
    }
  });

  document.getElementById("close-preview-btn").addEventListener("click", hidePreview);
});
