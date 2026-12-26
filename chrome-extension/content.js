(() => {
  if (window.__untitledDownloaderInstalled) return;
  window.__untitledDownloaderInstalled = true;

  const ROUTE = "routes/library.project.$projectSlug";

  function embeddedProject() {
    // Untitled currently embeds the Remix loader data in its HTML scripts.
    for (const script of document.scripts) {
      const text = script.textContent || "";
      const marker = "window.__remixContext = ";
      const start = text.indexOf(marker);
      if (start < 0) continue;
      const jsonStart = start + marker.length;
      const tail = text.slice(jsonStart);
      const match = tail.match(/^(\{.*\}),"errors":null\}\s*;?$/s);
      if (!match) continue;
      try {
        const data = JSON.parse(match[1] + "}");
        const project = data?.state?.loaderData?.[ROUTE]?.project;
        if (project?.tracks) return project;
      } catch {}
    }
    return null;
  }

  function scan() {
    const project = embeddedProject();
    if (project?.tracks?.length) {
      return project.tracks.map((track,index)=>({
        title: track.title || `Track ${index+1}`,
        audioPath: track.audio_fallback_url || "",
        trackId: track.id || String(index)
      })).filter(track=>track.audioPath);
    }
    // Fallback: show resources that the browser has already loaded.
    const found = new Map();
    for (const entry of performance.getEntriesByType("resource")) {
      try {
        const u=new URL(entry.name);
        if (u.protocol==="https:" && (u.hostname==="untitled.stream" || u.hostname.endsWith(".supabase.co")) &&
            /audio|track|stream|download|media|private-transcoded-audio/i.test(u.pathname) && !found.has(u.href)) {
          found.set(u.href,{title:`Indlæst lydfil ${found.size+1}`,audioPath:u.href});
        }
      } catch {}
    }
    return [...found.values()];
  }

  chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{
    if (message?.type === "UNTITLED_SCAN") {
      const tracks=scan();
      sendResponse({tracks,source:tracks.length && tracks[0].trackId ? "project" : "loaded-resources"});
      return true;
    }
  });
})();