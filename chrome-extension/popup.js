const statusEl = document.getElementById("status");
const tracksEl = document.getElementById("tracks");

function status(message){ statusEl.textContent = message; }

function safeName(value){
  return (value || "untitled-track").replace(/[\\/:*?"<>|]+/g,"_").replace(/\s+/g," ").trim().slice(0,120) || "untitled-track";
}

chrome.tabs.query({active:true,currentWindow:true}, ([tab]) => {
  if (!tab?.id || !tab.url?.startsWith("https://untitled.stream/library/project/")) {
    status("Åbn et projekt på untitled.stream, og klik derefter på udvidelsen.");
    return;
  }
  chrome.tabs.sendMessage(tab.id,{type:"UNTITLED_SCAN"}, response => {
    if (chrome.runtime.lastError || !response) {
      status("Siden kunne ikke undersøges. Genindlæs Untitled-projektet, og prøv igen.");
      return;
    }
    const tracks = response.tracks || [];
    if (!tracks.length) {
      status("Jeg fandt ingen lydfiler endnu. Afspil eventuelt et track, og scan igen.");
      return;
    }
    status(`Fandt ${tracks.length} mulig(e) lydfil(er).`);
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