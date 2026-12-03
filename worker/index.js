// Cloudflare Workers entry (wrangler deploy). Static files come from ./public.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
