const statusEl = document.getElementById("status");
const tracksEl = document.getElementById("tracks");
function status(message){ statusEl.textContent = message; }
function safeName(value){
  return (value || "untitled-track").replace(/[\\/:*?"<>|]+/g,"_").replace(/\s+/g," ").trim().slice(0,120) || "untitled-track";
}
chrome.tabs.query({active:true,currentWindow:true}, ([tab]) => {
  if (!tab?.id || !tab.url?.startsWith("https://untitled.stream/library/project/")) {
    status("Den aktive fane er ikke et Untitled-projekt. Åbn projektet direkte på untitled.stream.");
    return;
  }
  chrome.tabs.sendMessage(tab.id,{type:"UNTITLED_SCAN"}, response => {
    const error = chrome.runtime.lastError;
    if (error || !response) {
      status("Chrome kunne ikke kontakte udvidelsens kode på siden. Genindlæs udvidelsen på chrome://extensions, og genindlæs derefter projektfanen. Teknisk fejl: " + (error?.message || "Intet svar fra siden."));
      return;
    }
    const tracks = response.tracks || [];
    if (!tracks.length) {
      const d = response.diagnostics || {};
      const hosts = (d.resourceHosts || []).join(", ") || "ingen";
      status("Forbindelsen virker, men ingen lydlinks blev genkendt. Media-elementer: " + (d.mediaElements ?? "?") + ". Netværksressourcer: " + (d.resourceCount ?? "?") + ". Fundne domæner: " + hosts + ". Send et billede af denne besked.");
      return;
    }
    status(`Forbindelsen virker. Fandt ${tracks.length} mulig(e) lydfil(er).`);
    tracks.forEach((track,index) => {
      const row=document.createElement("div"); row.className="track";
      const name=document.createElement("div"); name.className="track-name"; name.textContent=track.name || `Track ${index+1}`;
      const button=document.createElement("button"); button.textContent="Download";
      button.addEventListener("click",()=>{
        button.disabled=true; button.textContent="Henter…";
        chrome.runtime.sendMessage({type:"UNTITLED_DOWNLOAD",url:track.url,name:safeName(track.name)},result=>{
          if(chrome.runtime.lastError || !result?.ok){button.disabled=false;button.textContent="Prøv igen";status(result?.error || "Download kunne ikke startes.");return;}
          button.textContent="Startet";
        });
      });
      row.append(name,button); tracksEl.append(row);
    });
  });
});