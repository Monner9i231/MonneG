import { onRequestGet as project } from "../functions/api/project.js";
import { onRequestGet as signedUrl } from "../functions/api/signedUrl.js";
import { onRequestGet as audio } from "../functions/api/audio.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const context = { request, env, ctx, params: {} };

    if (url.pathname === "/api/project" && request.method === "GET") {
      return project(context);
    }
    if (url.pathname === "/api/signedUrl" && request.method === "GET") {
      return signedUrl(context);
    }
    if (url.pathname === "/api/audio" && request.method === "GET") {
      return audio(context);
    }

    return env.ASSETS.fetch(request);
  },
};
