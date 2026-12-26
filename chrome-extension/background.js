chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{
  if (message?.type !== "UNTITLED_DOWNLOAD") return;

  (async()=>{
    let source;
    try { source = new URL(message.url); } catch { throw new Error("Ugyldigt lydlink."); }
    if (source.protocol !== "https:" || (source.hostname !== "untitled.stream" && !source.hostname.endsWith(".untitled.stream"))) {
      throw new Error("Projektets lydsti er ikke fra Untitled.");
    }

    let downloadUrl = source.href;
    let filename = (message.name || "untitled-track")
      .replace(/[\\/:*?"<>|]+/g,"_").replace(/\s+/g," ").trim().slice(0,120) || "untitled-track";

    // Untitled's project data contains audio_fallback_url paths. Exchange each
    // path for a short-lived signed URL using Untitled's documented site flow.
    if (/private-transcoded-audio\//i.test(source.pathname)) {
      const encodedObject = source.pathname.split("private-transcoded-audio/").slice(1).join("private-transcoded-audio/");
      const endpoint = "https://untitled.stream/api/storage/buckets/private-transcoded-audio/objects/" +
        encodeURIComponent(decodeURIComponent(encodedObject)) + "/signedUrl";
      const signedResponse = await fetch(endpoint,{
        method:"POST",
        credentials:"include",
        headers:{"content-type":"application/json","accept":"application/json"},
        body:JSON.stringify({durationInSeconds:10800})
      });
      if (!signedResponse.ok) throw new Error("Untitled kunne ikke oprette downloadlink (HTTP " + signedResponse.status + ").");
      const data=await signedResponse.json();
      const signed=typeof data?.url==="string" ? new URL(data.url) : null;
      if (!signed || signed.protocol!=="https:" || !(signed.hostname.endsWith(".supabase.co") || signed.hostname==="untitled.stream")) {
        throw new Error("Untitled returnerede ikke en gyldig downloadadresse.");
      }
      downloadUrl=signed.href;
      if (!/\\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(filename)) filename += ".mp3";
    } else {
      const ext=source.pathname.match(/\.(mp3|wav|m4a|aac|ogg|flac)$/i)?.[0] || ".mp3";
      filename += ext;
    }

    await new Promise((resolve,reject)=>{
      chrome.downloads.download({url:downloadUrl,filename:"Untitled Downloader/"+filename,conflictAction:"uniquify",saveAs:false},id=>{
        if(chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else if(!id) reject(new Error("Chrome kunne ikke starte download."));
        else resolve(id);
      });
    });
    sendResponse({ok:true});
  })().catch(error=>sendResponse({ok:false,error:error.message || "Download mislykkedes."}));
  return true;
});