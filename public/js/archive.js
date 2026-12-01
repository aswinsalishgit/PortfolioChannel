/* ==========================================================================
   PortfolioChannel — Chronological Archive & Changelog Renderer
   Purpose: Combines published projects, articles, and public notes into one
   chronological index, and displays the website changelog.
   ========================================================================== */

/**
 * Fetches all public content in parallel, merges them into a unified timeline,
 * and renders both #archive-list and #changelog-list.
 */
async function renderArchivePage() {
  const archiveList = document.getElementById("archive-list");
  const changelogList = document.getElementById("changelog-list");
  if (!archiveList) return;

  try {
    const [projectsRes, writingRes, notesRes, changelogRes] = await Promise.all([
      fetch("/api/public?type=projects"),
      fetch("/api/public?type=writing"),
      fetch("/api/public?type=notes"),
      fetch("/api/public?type=changelog")
    ]);

    const projects = projectsRes.ok ? await projectsRes.json() : [];
    const articles = writingRes.ok ? await writingRes.json() : [];
    const notes = notesRes.ok ? await notesRes.json() : [];
    const changelog = changelogRes.ok ? await changelogRes.json() : [];

    // Normalize each content type into a common shape for chronological sorting.
    const entries = [];

    for (const project of projects) {
      if (project.publicationStatus !== "published") continue;
      entries.push({
        sortDate: `${project.year}-12-31`,
        displayDate: String(project.year),
        type: "Project",
        title: project.title,
        href: `/project?slug=${encodeURIComponent(project.slug)}`
      });
    }

    for (const article of articles) {
      if (article.publicationStatus !== "published") continue;
      entries.push({
        sortDate: article.date,
        displayDate: article.date,
        type: "Writing",
        title: article.title,
        href: `/article?slug=${encodeURIComponent(article.slug)}`
      });
    }

    for (const note of notes) {
      if (note.visibility !== "public") continue;
      entries.push({
        sortDate: note.date,
        displayDate: note.date,
        type: `Note (${note.topic})`,
        title: note.text,
        href: "/notes"
      });
    }

    entries.sort((a, b) => b.sortDate.localeCompare(a.sortDate));

    archiveList.textContent = "";
    for (const entry of entries) {
      const item = document.createElement("li");
      item.className = "entry-item";

      const row = document.createElement("div");
      row.className = "entry-row";

      const link = document.createElement("a");
      link.className = "entry-title";
      link.href = entry.href;
      link.textContent = entry.title;

      const meta = document.createElement("span");
      meta.className = "entry-meta";
      meta.textContent = `${entry.displayDate} · ${entry.type}`;

      row.appendChild(link);
      row.appendChild(meta);
      item.appendChild(row);
      archiveList.appendChild(item);
    }

    if (changelogList) {
      changelogList.textContent = "";
      for (const change of changelog) {
        const item = document.createElement("li");
        item.className = "entry-item";

        const row = document.createElement("div");
        row.className = "entry-row";

        const title = document.createElement("span");
        title.className = "entry-title";
        title.textContent = change.title;

        const date = document.createElement("span");
        date.className = "entry-meta";
        date.textContent = change.date;

        row.appendChild(title);
        row.appendChild(date);
        item.appendChild(row);

        if (change.description) {
          const desc = document.createElement("p");
          desc.className = "entry-summary";
          desc.textContent = change.description;
          item.appendChild(desc);
        }

        changelogList.appendChild(item);
      }
    }
  } catch (error) {
    archiveList.textContent = "Unable to load the archive right now.";
  }
}

document.addEventListener("DOMContentLoaded", renderArchivePage);
