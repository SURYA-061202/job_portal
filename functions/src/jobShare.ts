import { onRequest } from "firebase-functions/v2/https";
import { escapeHtml as esc, firestore, safeBaseUrl } from "./security";

/**
 * Link previews for shared job posts (LinkedIn / Naukri style).
 *
 * Hosting rewrites `/share/job/**` here (firebase.json). Link-preview crawlers
 * (LinkedIn, WhatsApp, Facebook, X, Slack, Telegram...) do not run JavaScript, so
 * the SPA's index.html would give every job the same blank card. This answers
 * with Open Graph / Twitter tags built from the post — title, company, location,
 * experience and the "Indian Infra Jobs" site name — and sends people on to the
 * job page with a script, keeping `?ref=` so referrals still count. Crawlers
 * ignore the script and read the tags.
 *
 * URL: /share/job/{postId}/{readable-slug}?ref={uid}. The slug is only for people
 * reading the link; the post is looked up by id.
 */

const SITE_NAME = "Indian Infra Jobs";
const SITE_TAGLINE = "Jobs in India's infrastructure, construction and engineering sector";
/** Statuses a post can be shared with full details. Drafts stay private. */
const PUBLIC_STATUSES = new Set(["active", "paused", "expired", "closed", undefined]);

const clean = (v: unknown, max = 200): string => {
  const s = typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

const experienceLabel = (raw: unknown): string => {
  const v = clean(raw, 40);
  if (!v) return "";
  return /year|yr/i.test(v) ? v : `${v} Years`;
};

interface Preview {
  title: string;
  description: string;
  jobPath: string;
  closed: boolean;
}

async function loadPreview(postId: string): Promise<Preview | null> {
  if (!/^[A-Za-z0-9_-]{4,128}$/.test(postId)) return null;
  const snap = await firestore().collection("recruits").doc(postId).get();
  if (!snap.exists) return null;
  const p = snap.data() as Record<string, unknown>;
  if (!PUBLIC_STATUSES.has(p.status as string | undefined)) return null;

  const title = clean(p.jobTitle, 120) || "Job opening";
  const company = clean(p.companyName, 100);
  const headline = company ? `${title} at ${company}` : title;
  const closed = p.status === "expired" || p.status === "closed";

  // Kept short, like the share message: location and experience only.
  const facts = [clean(p.location, 80), experienceLabel(p.yearsExperience)].filter(Boolean);
  const description = [
    closed ? "This position is no longer accepting applications." : "",
    facts.join(" · "),
    closed ? `Find similar jobs on ${SITE_NAME}.` : `Apply on ${SITE_NAME}.`,
  ].filter(Boolean).join(" ");

  return {
    title: `${closed ? "[Closed] " : ""}${headline} | ${SITE_NAME}`,
    description: clean(description, 300),
    jobPath: `/job/${encodeURIComponent(postId)}`,
    closed,
  };
}

function page(opts: { origin: string; canonical: string; target: string; preview: Preview | null }): string {
  const { origin, canonical, target, preview } = opts;
  const title = preview?.title || `${SITE_NAME} — ${SITE_TAGLINE}`;
  const description = preview?.description || `${SITE_TAGLINE}. Browse openings and apply on ${SITE_NAME}.`;
  const image = `${origin}/images/jobslogo.png`;
  const t = esc(title);
  const d = esc(description);
  const targetJs = JSON.stringify(target).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t}</title>
<meta name="description" content="${d}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="icon" type="image/png" href="${esc(origin)}/images/indianinfra.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="909">
<meta property="og:image:height" content="910">
<meta property="og:image:alt" content="${SITE_NAME}">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta name="twitter:image" content="${esc(image)}">
<meta name="robots" content="noindex, follow">
<style>body{font-family:Inter,system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;color:#1f2937}a{color:#ea580c}</style>
</head>
<body>
<p>Opening <a href="${esc(target)}">${t}</a>…</p>
<script>location.replace(${targetJs});</script>
</body>
</html>`;
}

export const jobSharePreview = onRequest({ memory: "256MiB" }, async (req, res) => {
  // Hosting forwards the visitor's host; only this project's sites are trusted.
  const forwardedHost = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  const origin = safeBaseUrl(forwardedHost ? `https://${forwardedHost}` : "");

  const parts = req.path.split("/").filter(Boolean); // ["share", "job", id, slug?]
  const postId = parts[0] === "share" && parts[1] === "job" ? decodeURIComponent(parts[2] || "") : "";
  const slug = (parts[3] || "").replace(/[^a-z0-9-]/gi, "").slice(0, 120);

  const ref = typeof req.query.ref === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(req.query.ref) ? req.query.ref : "";
  const query = ref ? `?ref=${encodeURIComponent(ref)}` : "";

  let preview: Preview | null = null;
  try {
    preview = postId ? await loadPreview(postId) : null;
  } catch (err) {
    console.error("jobSharePreview: could not load post", postId, err);
  }

  const canonical = `${origin}/share/job/${encodeURIComponent(postId)}${slug ? `/${slug}` : ""}${query}`;
  const target = preview ? `${origin}${preview.jobPath}${query}` : `${origin}/jobs`;

  res.set("Cache-Control", "public, max-age=300, s-maxage=600");
  res.set("Content-Type", "text/html; charset=utf-8");
  res.status(preview ? 200 : 404).send(page({ origin, canonical, target, preview }));
});
