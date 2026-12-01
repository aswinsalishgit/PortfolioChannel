/* ==========================================================================
   PortfolioChannel — About & Currently Renderer
   Purpose: Reads /data/site.json to populate the About page so personal info,
   currently exploring items, and links can be updated without editing HTML.
   ========================================================================== */

/**
 * Appends a labeled prose section to the About container if text exists.
 */
function appendAboutSection(container, headingText, bodyText) {
  if (!bodyText) return;

  const section = document.createElement("section");
  section.className = "section";

  const heading = document.createElement("h2");
  heading.textContent = headingText;

  const paragraph = document.createElement("p");
  paragraph.textContent = bodyText;

  section.appendChild(heading);
  section.appendChild(paragraph);
  container.appendChild(section);
}

/**
 * Renders the About page content from /data/site.json.
 */
async function renderAboutPage() {
  const container = document.getElementById("about-content");
  if (!container) return;

  try {
    const site = window.fetchPublicContent
      ? await window.fetchPublicContent("site")
      : await (await fetch("/api/public?type=site")).json();
    const about = site.about || {};
    container.textContent = "";

    appendAboutSection(container, "Biography", about.biography);
    appendAboutSection(container, "Personal Story", about.story);
    appendAboutSection(container, "Interests", about.interests);
    appendAboutSection(container, "Current Learning", about.currentLearning);

    // Currently section
    if (Array.isArray(site.currently) && site.currently.length > 0) {
      const currentlySection = document.createElement("section");
      currentlySection.className = "section";

      const heading = document.createElement("h2");
      heading.textContent = "Currently";
      currentlySection.appendChild(heading);

      const list = document.createElement("ul");
      list.className = "entry-list";

      for (const itemText of site.currently) {
        const item = document.createElement("li");
        item.className = "entry-item";
        const p = document.createElement("p");
        p.className = "entry-summary";
        p.textContent = itemText;
        item.appendChild(p);
        list.appendChild(item);
      }

      currentlySection.appendChild(list);
      container.appendChild(currentlySection);
    }
  } catch (error) {
    container.textContent = "Unable to load about information right now.";
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", renderAboutPage);
} else {
  renderAboutPage();
}
