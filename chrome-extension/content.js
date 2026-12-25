(() => {
  if (window.__untitledDownloaderInstalled) return;
  window.__untitledDownloaderInstalled = true;

  const allowed = value => {
    try {
      const u = new URL(value, location.href);
      return u.protocol === "https:" &&
        (u.hostname === "untitled.stream" || u.hostname.endsWith(".supabase.co")) &&
        /\.(mp3|wav|m4a|aac|ogg|flac|mp4)(?:$|[?#])/i.test(u.href);
    } catch { return false; }
  };

  function labelFor(el, index) {
    const row = el.closest('[data-testid], [role="listitem"], li, article, tr') || el.parentElement;
    const text = (row?.innerText || el.getAttribute("aria-label") || el.getAttribute("title") || "").trim();
    return (text.split("\n").map(s=>s.trim()).filter(Boolean).find(s=>s.length>1 && s.length<140) || `Track ${index+1}`);
  }

  function scan() {
    const found = new Map();
    const add = (url,name) => {
      if (!allowed(url)) return;
      const clean = new URL(url,location.href).href;
      if (!found.has(clean)) found.set(clean,{url:clean,name:name || `Track ${found.size+1}`});
    };
    document.querySelectorAll("audio, audio source, video, video source").forEach((el,i)=>{
      const url=el.currentSrc || el.src || el.getAttribute("src");
      add(url,labelFor(el,i));
    });
    document.querySelectorAll('a[href], [data-src], [data-audio-url]').forEach((el,i)=>{
      const url=el.href || el.getAttribute("data-src") || el.getAttribute("data-audio-url");
      add(url,labelFor(el,i));
    });
    performance.getEntriesByType("resource").forEach((entry,i)=>{
      if (allowed(entry.name)) add(entry.name,`Lydfil ${i+1}`);
    });
    return [...found.values()];
  }

  chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{
    if (message?.type === "UNTITLED_SCAN") {
      sendResponse({tracks:scan()});
      return true;
    }
  });
})();