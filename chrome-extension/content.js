(() => {
  if (globalThis.__monnegMetadata03) return;
  globalThis.__monnegMetadata03 = true;
  const ROUTE = "routes/library.project.$projectSlug";
  const clean = v => typeof v === "string" ? v.trim() : "";

  // Read only a complete JSON object, without executing embedded scripts.
  function readObject(text, offset) {
    let i = offset;
    while (/\s/.test(text[i] || "") && i < text.length) i++;
    if (text[i] !== "{") return null;
    const start = i;
    let depth = 0, quoted = false, escaped = false;
    for (; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (escaped) escaped = false;
        else if (c === "\\") escaped = true;
        else if (c === '"') quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) {
        try { return JSON.parse(text.slice(start, i + 1)); } catch { return null; }
      }
    }
    return null;
  }

  function projectEntry(data) {
    const loader = data?.state?.loaderData || data?.loaderData;
    const candidates = [data, loader?.[ROUTE], ...Object.values(loader || {})];
    for (const entry of candidates) {
      if (!entry?.project) continue;
      const tracks = Array.isArray(entry.tracks) ? entry.tracks : entry.project.tracks;
      if (Array.isArray(tracks)) return { project: entry.project, tracks };
    }
    return null;
  }

  function scan() {
    const diagnostics = { scripts: document.scripts.length, contextMarkers: 0,
      parsedObjects: 0, projectFound: false, officialDownloadLinks: document.querySelectorAll("a[download]").length };
    for (const script of document.scripts) {
      const text = script.textContent || "";
      const marker = /(?:window\.)?__remixContext\s*=\s*/.exec(text);
      let data;
      if (marker) {
        diagnostics.contextMarkers++;
        data = readObject(text, marker.index + marker[0].length);
      } else if (script.type === "application/json") {
        try { data = JSON.parse(text); } catch { continue; }
      }
      if (!data) continue;
      diagnostics.parsedObjects++;
      const entry = projectEntry(data);
      if (!entry) continue;
      diagnostics.projectFound = true;
      return {
        source: "embedded-project",
        projectName: clean(entry.project.title) || clean(entry.project.name),
        tracks: entry.tracks.map((t, i) => ({
          title: clean(t?.title) || clean(t?.name) || "Track " + (i + 1),
          originalFileName: clean(t?.original_filename) || clean(t?.original_file_name) || clean(t?.file_name) || clean(t?.filename),\n          audioPath: clean(t?.audio_fallback_url) || clean(t?.audio_url) || clean(t?.file_url)
        })),
        diagnostics
      };
    }
    return { source: "unavailable", tracks: [], diagnostics };
  }

  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message?.type !== "UNTITLED_SCAN") return;
    if (sender.id !== chrome.runtime.id) return;
    try { reply(scan()); }
    catch { reply({ source: "error", tracks: [], diagnostics: { scanError: true } }); }
  });
})();