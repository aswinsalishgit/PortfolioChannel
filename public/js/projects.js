/* ==========================================================================
   PortfolioChannel — Projects List & Detail Renderer
   Purpose: Reads project data from JSON and renders either the project list
   (/projects) or a single project detail page (/project?slug=...).
   ========================================================================== */

/**
 * Fetches all projects from the JSON file and returns only published ones.
 * What it does: Requests /data/projects.json and filters out drafts.
 * Why it exists: Keeps draft projects hidden from the public website.
 * How it works: Uses fetch() with async/await and Array.prototype.filter().
 */
async function fetchPublishedProjects() {
  const response = await fetch("/data/projects.json");
  if (!response.ok) throw new Error("Could not load projects data.");
  const allProjects = await response.json();
  return allProjects.filter(
    (project) => project.publicationStatus === "published"
  );
}

/**
 * Creates a single list item (<li>) for the projects archive.
 * What it does: Builds the title link, year/status metadata, and short summary.
 * Why it exists: Reused for both the main Projects list and the Unfinished list.
 * How it works: Uses document.createElement and textContent to prevent XSS.
 */
function createProjectListItem(project) {
  const listItem = document.createElement("li");
  listItem.className = "entry-item";

  const row = document.createElement("div");
  row.className = "entry-row";

  const titleLink = document.createElement("a");
  titleLink.className = "entry-title";
  titleLink.href = `/project?slug=${encodeURIComponent(project.slug)}`;
  titleLink.textContent = project.title;

  const meta = document.createElement("span");
  meta.className = "entry-meta";
  meta.textContent = `${project.year} · ${project.status}`;

  row.appendChild(titleLink);
  row.appendChild(meta);
  listItem.appendChild(row);

  if (project.shortDescription) {
    const summary = document.createElement("p");
    summary.className = "entry-summary";
    summary.textContent = project.shortDescription;
    listItem.appendChild(summary);
  }

  return listItem;
}

/**
 * Renders the Projects archive page (#projects-list and #unfinished-list).
 * What it does: Separates active/completed projects from unfinished experiments.
 * Why it exists: Keeps the HTML file free of hardcoded project entries.
 * How it works: Loops over published projects and appends list items to the DOM.
 */
async function renderProjectList() {
  const mainList = document.getElementById("projects-list");
  const unfinishedSection = document.getElementById("unfinished-section");
  const unfinishedList = document.getElementById("unfinished-list");
  if (!mainList) return;

  try {
    const projects = await fetchPublishedProjects();
    const regularProjects = projects.filter(
      (project) => project.status.toLowerCase() !== "unfinished"
    );
    const unfinishedProjects = projects.filter(
      (project) => project.status.toLowerCase() === "unfinished"
    );

    mainList.textContent = "";
    for (const project of regularProjects) {
      mainList.appendChild(createProjectListItem(project));
    }

    if (unfinishedProjects.length > 0 && unfinishedSection && unfinishedList) {
      unfinishedSection.hidden = false;
      unfinishedList.textContent = "";
      for (const project of unfinishedProjects) {
        unfinishedList.appendChild(createProjectListItem(project));
      }
    }
  } catch (error) {
    mainList.textContent = "Unable to load projects right now.";
  }
}

/**
 * Appends a titled text section to the project detail container.
 * What it does: Creates a <section> with an <h2> and <p> if text is non-empty.
 * Why it exists: Avoids repeating identical DOM code for each reflection field.
 * How it works: Skips empty fields so unfinished notes don't show blank headings.
 */
function appendDetailSection(container, headingText, bodyText) {
  if (!bodyText) return;

  const section = document.createElement("section");
  section.className = "detail-section";

  const heading = document.createElement("h2");
  heading.textContent = headingText;

  const paragraph = document.createElement("p");
  paragraph.textContent = bodyText;

  section.appendChild(heading);
  section.appendChild(paragraph);
  container.appendChild(section);
}

/**
 * Renders a single project on the reusable project detail page.
 * What it does: Reads ?slug=... from the URL, finds the project, and builds the page.
 * Why it exists: One template HTML file can display any number of projects.
 * How it works: Uses URLSearchParams to read the slug and Array.prototype.find() to match it.
 */
async function renderProjectDetail() {
  const container = document.getElementById("project-detail");
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const slug = params.get("slug");

  if (!slug) {
    container.textContent = "No project specified.";
    return;
  }

  try {
    const projects = await fetchPublishedProjects();
    const project = projects.find((item) => item.slug === slug);

    if (!project) {
      document.title = "Project Not Found — Aswin Salish";
      container.textContent = "Project not found.";
      return;
    }

    document.title = `${project.title} — Aswin Salish`;
    container.textContent = "";

    // Header: title, short description, metadata, and external links
    const header = document.createElement("header");
    header.className = "detail-header";

    const title = document.createElement("h1");
    title.textContent = project.title;
    header.appendChild(title);

    if (project.shortDescription) {
      const description = document.createElement("p");
      description.className = "muted";
      description.textContent = project.shortDescription;
      header.appendChild(description);
    }

    const meta = document.createElement("p");
    meta.className = "detail-meta";
    const techText = Array.isArray(project.technologies) && project.technologies.length > 0
      ? ` · ${project.technologies.join(", ")}`
      : "";
    meta.textContent = `${project.year} · ${project.status}${techText}`;
    header.appendChild(meta);

    if (project.githubUrl || project.liveUrl) {
      const links = document.createElement("div");
      links.className = "detail-links";

      if (project.githubUrl) {
        const githubLink = document.createElement("a");
        githubLink.href = project.githubUrl;
        githubLink.target = "_blank";
        githubLink.rel = "noopener noreferrer";
        githubLink.textContent = "GitHub repository";
        links.appendChild(githubLink);
      }

      if (project.liveUrl) {
        const liveLink = document.createElement("a");
        liveLink.href = project.liveUrl;
        liveLink.target = "_blank";
        liveLink.rel = "noopener noreferrer";
        liveLink.textContent = "Live demo";
        links.appendChild(liveLink);
      }

      header.appendChild(links);
    }

    container.appendChild(header);

    // Structured reflection sections (driven by data)
    const sections = [
      ["Project Story", project.story],
      ["Problem", project.problem],
      ["Approach", project.approach],
      ["Important Decisions", project.decisions],
      ["Challenges", project.challenges],
      ["Lessons Learned", project.lessonsLearned],
      ["What I Would Do Differently", project.whatIdDoDifferently]
    ];

    for (const [heading, text] of sections) {
      appendDetailSection(container, heading, text);
    }

    // Optional images
    if (Array.isArray(project.images) && project.images.length > 0) {
      const mediaSection = document.createElement("section");
      mediaSection.className = "detail-section";

      const mediaHeading = document.createElement("h2");
      mediaHeading.textContent = "Images";
      mediaSection.appendChild(mediaHeading);

      for (const image of project.images) {
        const figure = document.createElement("figure");
        figure.className = "project-figure";

        const img = document.createElement("img");
        img.src = image.src;
        img.alt = image.alt || project.title;
        img.loading = "lazy";
        figure.appendChild(img);

        if (image.caption) {
          const caption = document.createElement("figcaption");
          caption.textContent = image.caption;
          figure.appendChild(caption);
        }

        mediaSection.appendChild(figure);
      }

      container.appendChild(mediaSection);
    }
  } catch (error) {
    container.textContent = "Unable to load this project right now.";
  }
}

function initProjectsPage() {
  renderProjectList();
  renderProjectDetail();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initProjectsPage);
} else {
  initProjectsPage();
}
