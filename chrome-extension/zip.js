const input = document.getElementById("files"), list = document.getElementById("list");
const save = document.getElementById("save"), status = document.getElementById("status");
const progress = document.getElementById("progress");
let entries = [];
input.addEventListener("change", () => {
  list.replaceChildren();
  entries = Array.from(input.files).map(file => {
    const item = document.createElement("div"); item.className = "track";
    const field = document.createElement("input"); field.value = file.name; field.setAttribute("aria-label", "Filnavn: " + file.name);
    const size = document.createElement("span"); size.textContent = (file.size/1048576).toFixed(1) + " MB";
    item.append(field,size); list.append(item);
    return {file,field};
  });
  save.disabled = !entries.length;
  status.textContent = entries.length + " filer valgt";
  progress.hidden = true;
});
save.addEventListener("click", async () => {
  save.disabled = true; input.disabled = true; progress.hidden = false;
  progress.max = entries.length; progress.value = 0;
  try {
    const zip = await buildZip(entries.map(({file,field})=>({file,name:field.value})), (done,total)=>{
      progress.value = done; status.textContent = "Pakker " + done + " / " + total;
    });
    const url = URL.createObjectURL(zip);
    const a = document.createElement("a"); a.href = url; a.download = "MonneG-tracks.zip";
    document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    status.textContent = "ZIP klar. Chrome håndterer nu gemningen.";
  } catch(e) { status.textContent = "Fejl: " + e.message; }
  finally { save.disabled = !entries.length; input.disabled = false; }
});