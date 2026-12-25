export async function onRequestGet({ request }) {
  const source = new URL(request.url).searchParams.get("src");
  if (!source) return new Response("Missing src", { status: 400 });
  let target;
  try { target = new URL(source); } catch { return new Response("Invalid src", { status: 400 }); }
  const allowed = target.hostname === "untitled.stream" || target.hostname.endsWith(".supabase.co");
  if (target.protocol !== "https:" || !allowed) return new Response("Host not allowed", { status: 403 });
  const headers = {};
  const range = request.headers.get("Range");
  if (range) headers.Range = range;
  try {
    const upstream = await fetch(target.toString(), { headers });
    const out = new Headers({ "Content-Type": upstream.headers.get("Content-Type") || "application/octet-stream", "Accept-Ranges": "bytes", "Cache-Control": "no-store" });
    for (const key of ["Content-Length", "Content-Range"]) { const v=upstream.headers.get(key); if(v)out.set(key,v); }
    return new Response(upstream.body, { status: upstream.status, headers: out });
  } catch { return new Response("Audio source unavailable", { status: 502 }); }
}