export async function onRequestGet(context) {
  const { request } = context;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return jsonResponse({ error: "Missing id parameter" }, 400);
  }

  try {
    const res = await fetch(`https://untitled.stream/library/project/${encodeURIComponent(id)}?_data`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36",
        Accept: "application/json",
      },
    });
    const data = await res.json();
    if (!res.ok) {
      return jsonResponse({
        error: res.status === 401 || res.status === 403
          ? "Untitled.stream kræver login eller adgang til projektet."
          : `Untitled.stream svarede med HTTP ${res.status}.`,
      }, res.status);
    }
    // Keep the { project: ... } wrapper expected by parseProject().
    return new Response(JSON.stringify(data), {
      status: res.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch {
    return jsonResponse({ error: "Kunne ikke hente projektdata fra Untitled.stream." }, 502);
  }
}

function jsonResponse(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
