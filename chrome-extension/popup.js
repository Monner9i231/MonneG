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
      const dl = document.createElement("button"); dl.textContent = "MP3";
      dl.disabled = !track.audioPath;
      dl.addEventListener("click", () => chrome.runtime.sendMessage({type:"UNTITLED_DOWNLOAD",url:track.audioPath,name:track.originalFileName || track.title}, result => status(result?.ok ? "Download startet" : (result?.error || "Downloadfejl"))));
      row.append(num, name, dl); tracksEl.append(row);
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
document.getElementById("localZip").textContent = "Download alle som ZIP";
document.getElementById("localZip").addEventListener("click", async () => {
  const button = document.getElementById("localZip");
  if (!currentTracks.length) return;
  button.disabled = true;
  try {
    const files = [];
    for (let i=0;i<currentTracks.length;i++) {
      const t=currentTracks[i]; status("Henter lyd " + (i+1) + " / " + currentTracks.length);
      const source=new URL(t.audioPath);
      const marker="/private-transcoded-audio/";
      const at=source.pathname.indexOf(marker);
      if (at<0) throw new Error("Mangler lydsti for "+t.title);
      const object=decodeURIComponent(source.pathname.slice(at+marker.length));
      const endpoint="https://untitled.stream/api/storage/buckets/private-transcoded-audio/objects/"+encodeURIComponent(object)+"/signedUrl";
      const signedRes=await fetch(endpoint,{method:"POST",credentials:"include",headers:{"content-type":"application/json","accept":"application/json"},body:JSON.stringify({durationInSeconds:10800})});
      if(!signedRes.ok) throw new Error("Kunne ikke oprette link til "+t.title+" (HTTP "+signedRes.status+")");
      const signed=await signedRes.json();
      const audioRes=await fetch(signed.url,{credentials:"include"});
      if(!audioRes.ok) throw new Error("Kunne ikke hente "+t.title+" (HTTP "+audioRes.status+")");
      const blob=await audioRes.blob();
      files.push({file:blob,name:/\\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(t.originalFileName||t.title)?(t.originalFileName||t.title):(t.originalFileName||t.title)+".mp3"});
    }
    status("Pakker ZIP…");
    const zip=await buildZip(files);
    const url=URL.createObjectURL(zip); const a=document.createElement("a");
    a.href=url; a.download="Untitled-project.zip"; a.click(); setTimeout(()=>URL.revokeObjectURL(url),60000);
    status("ZIP download startet.");
  } catch(e) { status(e.message||"ZIP-fejl"); }
  finally { button.disabled=false; }
});
