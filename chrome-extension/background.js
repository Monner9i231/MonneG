chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{
  if (message?.type !== "UNTITLED_DOWNLOAD") return;
  let url;
  try { url = new URL(message.url); } catch { sendResponse({ok:false,error:"Ugyldigt lydlink."}); return; }
  const allowed = url.protocol === "https:" &&
    (url.hostname === "untitled.stream" || url.hostname.endsWith(".supabase.co"));
  if (!allowed) { sendResponse({ok:false,error:"Linket kommer ikke fra en tilladt Untitled-/Supabase-adresse."}); return; }
  const filename = (message.name || "untitled-track")
    .replace(/[\\/:*?"<>|]+/g,"_").replace(/\s+/g," ").trim().slice(0,120) || "untitled-track";
  chrome.downloads.download({
    url: url.href,
    filename: `Untitled Downloader/${filename}`,
    conflictAction: "uniquify",
    saveAs: false
  }, downloadId=>{
    if (chrome.runtime.lastError) sendResponse({ok:false,error:chrome.runtime.lastError.message});
    else sendResponse({ok:!!downloadId});
  });
  return true;
});