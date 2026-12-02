// Cloudflare Workers entry (wrangler deploy). Static files come from ./public; only /api/* runs here.
import { handleOrder, json } from "./order.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/order") return handleOrder(request, env);
    if (url.pathname.startsWith("/api/")) return json({ ok: false, error: "Not found" }, 404);
    return env.ASSETS.fetch(request);
  },
};
