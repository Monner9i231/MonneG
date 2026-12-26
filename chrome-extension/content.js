(() => {
  if (window.__untitledDownloaderInstalled) return;
  window.__untitledDownloaderInstalled = true;

  const isAllowedAudioCandidate = value => {
    try {
      const u = new URL(value, location.href);
      if (u.protocol !== "https:") return false;
      const hostOK = u.hostname === "untitled.stream" || u.hostname.endsWith(".supabase.co");
      if (!hostOK) return false;
      const path = u.pathname.toLowerCase();
      const hasAudioExtension = /\.(mp3|wav|m4a|aac|ogg|flac|mp4|webm)$/i.test(path);
      const isStorageObject = u.hostname.endsWith(".supabase.co") &&
        /\/storage\/v1\/object\/(sign|public|authenticated)\//i.test(path);
      const looksLikeAudioRoute = /audio|track|stream|download|media/i.test(path);
      return hasAudioExtension || isStorageObject || looksLikeAudioRoute;
    } catch { return false; }
  };

  function labelFor(el, index) {
    const row = el.closest('[data-testid], [role="listitem"], li, article, tr') || el.parentElement;
    const text = (row?.innerText || el.getAttribute("aria-label") || el.getAttribute("title") || "").trim();
    return text.split("\n").map(s=>s.trim()).filter(s=>s.length>1 && s.length<140)[0] || `Track ${index+1}`;
  }

  function scan() {
    const found = new Map();
    const add = (url,name,source) => {
      if (!isAllowedAudioCandidate(url)) return;
      const clean = new URL(url,location.href).href;
      if (!found.has(clean)) found.set(clean,{url:clean,name:name || `Lydfil ${found.size+1}`,source});
    };

    document.querySelectorAll("audio, audio source, video, video source").forEach((el,i)=>{
      const url=el.currentSrc || el.src || el.getAttribute("src");
      add(url,labelFor(el,i),"media-element");
    });
    document.querySelectorAll('a[href], [data-src], [data-audio-url]').forEach((el,i)=>{
      const url=el.href || el.getAttribute("data-src") || el.getAttribute("data-audio-url");
      add(url,labelFor(el,i),"dom-link");
    });
    performance.getEntriesByType("resource").forEach((entry,i)=>{
      add(entry.name,`Netværksfil ${i+1}`,entry.initiatorType || "resource");
    });
    return [...found.values()];
  }

  chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{
    if (message?.type === "UNTITLED_SCAN") {
      const tracks=scan();
      sendResponse({tracks,diagnostics:{
        mediaElements:document.querySelectorAll("audio, audio source, video, video source").length,
        resourceCount:performance.getEntriesByType("resource").length,
        resourceHosts:[...new Set(performance.getEntriesByType("resource").map(e=>{try{return new URL(e.name).hostname}catch{return ""}}).filter(Boolean))].slice(0,12),
        candidateCount:tracks.length
      }});
      return true;
    }
  });
})();