const statusEl = document.getElementById("status");
const tracksEl = document.getElementById("tracks");
const diagnosticsEl = document.getElementById("diagnostics");
const copy = document.getElementById("copy");
const refresh = document.getElementById("refresh");
const version = document.getElementById("version");
version.textContent = "Version " + chrome.runtime.getManifest().version;
let currentTracks = [];
function status(text) { statusEl.textContent = text; }
async function scan() {
  currentTracks = [];
  copy.disabled = true;
  tracksEl.replaceChildren();
  diagnosticsEl.textContent = "";
  status("Undersøger projektet…");
  try {
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
    if (!tab?.id || !tab.url?.startsWith("https://untitled.stream/library/project/")) {
      status("Åbn et projekt på Untitled.stream først."); return;
    }
    const result = await chrome.tabs.sendMessage(tab.id, {type:"UNTITLED_SCAN"});
    if (!result) throw new Error("Intet svar");
    const d = result.diagnostics || {};
    diagnosticsEl.textContent = "Scripts: " + (d.scripts ?? "?") + " · Remix: " + (d.contextMarkers ?? "?") +
      " · JSON: " + (d.parsedObjects ?? "?") + " · Projekt: " + (d.projectFound ? "Ja" : "Nej") +
      " · Synlige downloadlinks: " + (d.officialDownloadLinks ?? "?");
    currentTracks = Array.isArray(result.tracks) ? result.tracks : [];
    if (!d.projectFound) {
      status("Kunne ikke læse tracklisten. Genindlæs projektfanen med Ctrl+R og scan igen."); return;
    }
    status((result.projectName ? result.projectName + " · " : "") + currentTracks.length + " tracks");
    for (const [i, track] of currentTracks.entries()) {
      const row = document.createElement("div"); row.className = "track";
      const num = document.createElement("span"); num.className = "small"; num.textContent = String(i + 1).padStart(2, "0");
      const name = document.createElement("div"); name.className = "track-name";
      name.textContent = track.title;
      if (track.originalFileName && track.originalFileName !== track.title) {
        const original = document.createElement("div"); original.className = "small"; original.textContent = track.originalFileName; name.append(original);
      }
      row.append(num, name); tracksEl.append(row);
    }
    copy.disabled = !currentTracks.length;
  } catch {
    status("Ingen forbindelse. Kontrollér udvidelsens adgang til Untitled og genindlæs projektfanen.");
    diagnosticsEl.textContent = "Forbindelsesfejl · " + chrome.runtime.getManifest().version;
  }
}
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(currentTracks.map(t => t.title + (t.originalFileName ? "\t" + t.originalFileName : "")).join("\n"));
    copy.textContent = "Kopieret";
  } catch { copy.textContent = "Kunne ikke kopiere"; }
});
refresh.addEventListener("click", scan);
scan();
document.getElementById("localZip").addEventListener("click",()=>chrome.tabs.create({url:chrome.runtime.getURL("zip.html")}));
