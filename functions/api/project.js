const HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; MonneG/1.0)",
  "Accept": "text/html,application/xhtml+xml",
};

export async function onRequestGet({ request }) {
  const id = new URL(request.url).searchParams.get("id");

  if (!id || !/^[A-Za-z0-9_-]+$/.test(id)) {
    return jsonResponse({ error: "Ugyldigt projektlink eller projekt-ID." }, 400);
  }

  try {
    const upstream = await fetch(
      `https://untitled.stream/library/project/${encodeURIComponent(id)}`,
      { headers: HEADERS, redirect: "follow" }
    );

    if (!upstream.ok) {
      return jsonResponse({
        error: upstream.status === 401 || upstream.status === 403
          ? "Untitled.stream kræver login eller adgang til dette projekt."
          : `Untitled.stream svarede med HTTP ${upstream.status}.`,
      }, upstream.status === 401 || upstream.status === 403 ? 403 : 502);
    }

    const html = await upstream.text();
    const marker = "window.__remixContext = ";
    const start = html.indexOf(marker);

    if (start === -1) {
      return jsonResponse({
        error: "Projektdata blev ikke fundet. Projektet kan kræve, at du er logget ind på Untitled.stream.",
      }, 403);
    }

    const jsonStart = start + marker.length;
    const end = html.indexOf(";</script>", jsonStart);
    if (end === -1) {
      return jsonResponse({ error: "Kunne ikke læse projektdata fra Untitled.stream." }, 502);
    }

    const remixContext = JSON.parse(html.slice(jsonStart, end));
    const routeData = remixContext?.state?.loaderData?.["routes/library.project.$projectSlug"];

    if (!routeData?.project) {
      return jsonResponse({
        error: "Projektet blev ikke fundet, eller din konto har ikke adgang til det.",
      }, 404);
    }

    return jsonResponse(remixContext, 200);
  } catch (error) {
    return jsonResponse({ error: "Kunne ikke hente projektet fra Untitled.stream." }, 502);
  }
}

function jsonResponse(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
