// Stored ZIP (no audio conversion); supports UTF-8 filenames and ZIP32 limits.
const ZIP_MAX = 0xffffffff;
const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let j = 0; j < 8; j++) i = (i >>> 1) ^ ((i & 1) ? 0xedb88320 : 0);
  return i >>> 0;
});
async function crc32(file) {
  let crc = 0xffffffff;
  for await (const chunk of file.stream()) {
    for (const byte of chunk) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ byte) & 255];
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function header(size, signature) {
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, signature, true);
  return { bytes, view };
}
function safeFileName(name) {
  let n = name.replace(/[\\/:*?"<>|\x00-\x1f]/g, "_").replace(/[. ]+$/, "").trim();
  if (!n || n === "." || n === "..") n = "track";
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(n)) n = "_" + n;
  return n;
}
function uniqueName(name, used) {
  const base = safeFileName(name);
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot) : "";
  let result = base;
  for (let i = 2; used.has(result.toLowerCase()); i++) result = stem + " (" + i + ")" + ext;
  used.add(result.toLowerCase());
  return result;
}
async function buildZip(entries, onProgress = () => {}) {
  if (!entries.length || entries.length >= 65535) throw new Error("Vælg mellem 1 og 65.534 filer.");
  const encoder = new TextEncoder();
  const used = new Set();
  const prepared = entries.map(({file,name}) => ({file, name:encoder.encode(uniqueName(name || file.name, used))}));
  const estimated = prepared.reduce((sum,e)=>sum + e.file.size + 76 + 2 * e.name.length,22);
  if (estimated >= ZIP_MAX || prepared.some(e=>e.name.length>65535)) throw new Error("ZIP-filen er for stor. Vælg mindre grupper under 4 GB.");
  const parts = [], directory = [];
  let offset = 0, centralSize = 0;
  for (const [i, {file, name}] of prepared.entries()) {
    const crc = await crc32(file);
    const local = header(30, 0x04034b50);
    local.view.setUint16(4,20,true); local.view.setUint16(6,0x800,true);
    local.view.setUint16(12,33,true); local.view.setUint32(14,crc,true);
    local.view.setUint32(18,file.size,true); local.view.setUint32(22,file.size,true);
    local.view.setUint16(26,name.length,true);
    const central = header(46,0x02014b50);
    central.view.setUint16(4,20,true); central.view.setUint16(6,20,true);
    central.view.setUint16(8,0x800,true); central.view.setUint16(14,33,true);
    central.view.setUint32(16,crc,true); central.view.setUint32(20,file.size,true);
    central.view.setUint32(24,file.size,true); central.view.setUint16(28,name.length,true);
    central.view.setUint32(42,offset,true);
    parts.push(local.bytes,name,file); directory.push(central.bytes,name);
    offset += 30+name.length+file.size; centralSize += 46+name.length;
    onProgress(i+1,prepared.length);
  }
  const end = header(22,0x06054b50);
  end.view.setUint16(8,prepared.length,true); end.view.setUint16(10,prepared.length,true);
  end.view.setUint32(12,centralSize,true); end.view.setUint32(16,offset,true);
  return new Blob([...parts,...directory,end.bytes],{type:"application/zip"});
}
