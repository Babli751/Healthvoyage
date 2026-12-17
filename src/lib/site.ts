// No domain yet → use the live IP as the metadata base. When a domain is set up,
// set SITE_URL in the environment (e.g. SITE_URL=https://your-domain) — the app,
// sitemap and robots all read it from here.
export const SITE_URL = process.env.SITE_URL ?? "http://159.65.192.239";
