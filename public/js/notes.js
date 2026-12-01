/* ==========================================================================
   PortfolioChannel — Notes Archive Renderer
   Purpose: Reads /data/notes.json, hides private notes, and renders
   pinned notes first followed by chronological order.
   ========================================================================== */

/**
 * Fetches public notes and sorts pinned items first, then newest date first.
 */
async function renderNotesList() {
  const listElement = document.getElementById("notes-list");
  if (!listElement) return;

  try {
    const response = await fetch("/api/public?type=notes");
    if (!response.ok) {
      throw new Error("Could not load notes data.");
    }

    const allNotes = await response.json();
    const publicNotes = allNotes
      .filter((note) => note.visibility === "public")
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.date.localeCompare(a.date);
      });

    listElement.textContent = "";

    if (publicNotes.length === 0) {
      listElement.textContent = "No public notes yet.";
      return;
    }

    for (const note of publicNotes) {
      const item = document.createElement("li");
      item.className = "entry-item";

      const row = document.createElement("div");
      row.className = "entry-row";

      const topic = document.createElement("span");
      topic.className = "entry-title";
      topic.textContent = note.pinned ? `${note.topic} · Pinned` : note.topic;

      const date = document.createElement("time");
      date.className = "entry-meta";
      date.dateTime = note.date;
      date.textContent = note.date;

      row.appendChild(topic);
      row.appendChild(date);
      item.appendChild(row);

      const text = document.createElement("p");
      text.className = "entry-summary";
      text.textContent = note.text;
      item.appendChild(text);

      listElement.appendChild(item);
    }
  } catch (error) {
    listElement.textContent = "Unable to load notes right now.";
  }
}

document.addEventListener("DOMContentLoaded", renderNotesList);
