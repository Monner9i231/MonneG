const statusEl=document.getElementById("status");
const tracksEl=document.getElementById("tracks");
const status=message=>statusEl.textContent=message;
const safeName=value=>(value||"untitled-track").replace(/[\\/:*?"<>|]+/g,"_").replace(/\s+/g," ").trim().slice(0,120)||"untitled-track";

chrome.tabs.query({active:true,currentWindow:true},([tab])=>{
  if(!tab?.id||!tab.url?.startsWith("https://untitled.stream/library/project/")){
    status("Åbn et projekt på Untitled.stream først.");return;
  }
  chrome.tabs.sendMessage(tab.id,{type:"UNTITLED_SCAN"},response=>{
    if(chrome.runtime.lastError||!response){status("Genindlæs projektfanen og prøv igen.");return;}
    const tracks=response.tracks||[];
    if(!tracks.length){status("Kunne ikke læse projektets trackliste. Kontrollér at projektet er åbent og genindlæs siden.");return;}
    status(`Fandt ${tracks.length} tracks i projektet.`);
    tracks.forEach((track,index)=>{
      const row=document.createElement("div");row.className="track";
      const name=document.createElement("div");name.className="track-name";name.textContent=track.title||`Track ${index+1}`;
      const button=document.createElement("button");button.textContent="Download";
      button.addEventListener("click",()=>{
        button.disabled=true;button.textContent="Henter…";
        chrome.runtime.sendMessage({type:"UNTITLED_DOWNLOAD",url:track.audioPath,name:safeName(track.title)},result=>{
          if(chrome.runtime.lastError||!result?.ok){button.disabled=false;button.textContent="Prøv igen";status(result?.error||"Download mislykkedes.");return;}
          button.textContent="Startet";
        });
      });
      row.append(name,button);tracksEl.append(row);
    });
  });
});