chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{
  if (message?.type !== "UNTITLED_DOWNLOAD") return;

  (async()=>{
    let url;
    try { url = new URL(message.url); } catch { throw new Error("Ugyldigt lydlink."); }

    const allowedHost = host => host === "untitled.stream" || host.endsWith(".untitled.stream") || host.endsWith(".supabase.co");
    if (url.protocol !== "https:" || !allowedHost(url.hostname)) {
      throw new Error("Linket kommer ikke fra en tilladt Untitled-/Supabase-adresse.");
    }

    let downloadUrl = url.href;
    let filename = (message.name || "untitled-track")
      .replace(/[\\/:*?"<>|]+/g,"_").replace(/\s+/g," ").trim().slice(0,120) || "untitled-track";

    // Some Untitled resources return JSON containing the actual, short-lived MP3 URL.
    const response = await fetch(downloadUrl, { credentials: "include", redirect: "follow" });
    if (!response.ok) throw new Error("Untitled svarede med HTTP " + response.status + ".");
    const contentType = (response.headers.get("content-type") || "").toLowerCase();

    if (contentType.includes("json")) {
      const data = await response.json();
      const signed = typeof data?.url === "string" ? new URL(data.url) : null;
      if (!signed || signed.protocol !== "https:" || !allowedHost(signed.hostname) ||
          !/\.(mp3|wav|m4a|aac|ogg|flac)(?:$|[?#])/i.test(signed.pathname)) {
        throw new Error("JSON-svaret indeholdt ikke en genkendelig, direkte lydadresse.");
      }
      downloadUrl = signed.href;
      filename += ".mp3";
    } else {
      const ext = url.pathname.match(/\.(mp3|wav|m4a|aac|ogg|flac)$/i)?.[0] || ".mp3";
      filename += ext;
    }

    await new Promise((resolve,reject)=>{
      chrome.downloads.download({
        url: downloadUrl,
        filename: "Untitled Downloader/" + filename,
        conflictAction: "uniquify",
        saveAs: false
      }, id=>{
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else if (!id) reject(new Error("Chrome kunne ikke starte download."));
        else resolve(id);
      });
    });
    sendResponse({ok:true});
  })().catch(error=>sendResponse({ok:false,error:error.message || "Download mislykkedes."}));

  return true;
});