// Professor Title — Cloudflare Worker
// Serves the static site from ./public (via the ASSETS binding) and handles
// POST /api/order, which emails title orders to ORDER_TO using Resend.
//
// Configure (see README):
//   npx wrangler secret put RESEND_API_KEY
//   vars in wrangler.jsonc: ORDER_TO, ORDER_FROM
// If RESEND_API_KEY is not set, the endpoint answers 503 { fallback: true }
// and the page offers a pre-filled email to orders@ProfessorTitle.com instead.

const FIELDS = {
  name: { label: "Contact name", required: true, max: 120 },
  company: { label: "Company / firm", max: 160 },
  email: { label: "Email", required: true, max: 200 },
  phone: { label: "Phone", required: true, max: 40 },
  role: { label: "Role", required: true, max: 80 },
  address: { label: "Property address", required: true, max: 300 },
  county: { label: "County", required: true, max: 80 },
  state: { label: "State", required: true, max: 2 },
  transactionType: { label: "Transaction type", required: true, max: 80 },
  closingDate: { label: "Target closing date", max: 10 },
  notes: { label: "Notes / special instructions", max: 4000 },
};

const SENSITIVE = /\b\d{3}-\d{2}-\d{4}\b|\b\d{9,17}\b/;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

async function handleOrder(request, env) {
  if (request.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);

  // Same-origin check: reject cross-site posts
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json({ ok: false, error: "Forbidden" }, 403);
  }

  let data;
  try {
    const type = request.headers.get("content-type") || "";
    data = type.includes("application/json") ? await request.json() : Object.fromEntries(await request.formData());
  } catch {
    return json({ ok: false, error: "Invalid request" }, 400);
  }
  if (!data || typeof data !== "object") return json({ ok: false, error: "Invalid request" }, 400);

  // Honeypot: bots fill hidden fields. Pretend success.
  if (data.website) return json({ ok: true });

  const clean = {};
  for (const [key, rule] of Object.entries(FIELDS)) {
    const value = typeof data[key] === "string" ? data[key].trim().slice(0, rule.max) : "";
    if (rule.required && !value) return json({ ok: false, error: `Missing ${rule.label}` }, 422);
    clean[key] = value;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean.email)) return json({ ok: false, error: "Invalid email" }, 422);
  if (!["NC", "SC"].includes(clean.state)) return json({ ok: false, error: "Invalid state" }, 422);
  if (clean.closingDate && !/^\d{4}-\d{2}-\d{2}$/.test(clean.closingDate)) clean.closingDate = "";
  if (SENSITIVE.test(clean.notes)) return json({ ok: false, error: "Please remove sensitive numbers from the notes." }, 422);

  if (!env.RESEND_API_KEY) return json({ ok: false, fallback: true }, 503);

  const to = env.ORDER_TO || "orders@ProfessorTitle.com";
  const from = env.ORDER_FROM || "Professor Title Website <website@professortitle.com>";
  const subject = `New Title Order: ${clean.address} (${clean.county} County, ${clean.state})`;

  const rows = Object.entries(FIELDS)
    .map(([k, r]) => `<tr><th align="left" style="padding:6px 12px 6px 0;color:#0e213d;vertical-align:top">${r.label}</th><td style="padding:6px 0">${escapeHtml(clean[k] || "—").replace(/\n/g, "<br>")}</td></tr>`)
    .join("");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#22262d">
    <h2 style="color:#0e213d;font-family:Georgia,serif">New title order request</h2>
    <table cellspacing="0" cellpadding="0">${rows}</table>
    <p style="color:#5a606b;font-size:13px;margin-top:24px">Submitted from ProfessorTitle.com. Reply to this email to respond to the requester.</p>
  </div>`;
  const text = "New title order request\n\n" + Object.entries(FIELDS).map(([k, r]) => `${r.label}: ${clean[k] || "-"}`).join("\n");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], reply_to: clean.email, subject, html, text }),
  });

  if (!res.ok) {
    console.error("Resend error", res.status, await res.text());
    return json({ ok: false, fallback: true }, 502);
  }
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/order") return handleOrder(request, env);
    if (url.pathname.startsWith("/api/")) return json({ ok: false, error: "Not found" }, 404);
    return env.ASSETS.fetch(request);
  },
};
