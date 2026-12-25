export async function onRequestGet(context) {
  const { request } = context;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonResponse({ error: "Missing id parameter" }, 400);

  const upstreamUrl = `https://untitled.stream/library/project/${encodeURIComponent(id)}?_data`;
  let res;
  try {
    res = await fetch(upstreamUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36",
        "Accept": "application/json",
      },
      redirect: "follow",
    });
  } catch (error) {
    return jsonResponse({
      error: "Worker kunne ikke forbinde til Untitled.stream.",
      stage: "upstream_fetch",
      detail: String(error?.message || error),
    }, 502);
  }

  const contentType = res.headers.get("content-type") || "";
  const body = await res.text();

  if (!res.ok) {
    return jsonResponse({
      error: "Untitled.stream returnerede en fejl.",
      stage: "upstream_response",
      upstreamStatus: res.status,
      contentType,
      responsePreview: body.slice(0, 500),
    }, 502);
  }

  let data;
  try {
    data = JSON.parse(body);
  } catch {
    return jsonResponse({
      error: "Untitled.stream svarede ikke med JSON fra projekt-endpointet.",
      stage: "upstream_json_parse",
      upstreamStatus: res.status,
      contentType,
      responsePreview: body.slice(0, 500),
    }, 502);
  }

  if (!data || typeof data !== "object" || !data.project) {
    return jsonResponse({
      error: "Untitled.stream-svaret indeholder ikke feltet project.",
      stage: "project_shape",
      topLevelKeys: data && typeof data === "object" ? Object.keys(data).slice(0, 30) : [],
    }, 502);
  }

  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function jsonResponse(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
