import { query, queryOne } from "./db";

// --- i18n helpers ----------------------------------------------------------
// Live site serves EN/RU/AZ. DB holds EN in the base column and translations
// in <col>_ru / <col>_az. For a given locale we COALESCE the translated column
// back to EN so a missing translation never shows blank.
export type Locale = "en" | "ru" | "az";

// Build `COALESCE(<prefix>.<col>_<loc>, <prefix>.<col>) AS <alias>` (or just the
// base column for EN). `alias` defaults to the base column name.
function tcol(col: string, locale: Locale, prefix = "", alias?: string): string {
  const p = prefix ? `${prefix}.` : "";
  const out = alias ?? col;
  if (locale === "en") return `${p}${col} AS ${out}`;
  return `COALESCE(${p}${col}_${locale}, ${p}${col}) AS ${out}`;
}

export interface Country {
  id: number;
  name: string;
  slug: string;
  flag: string | null;
  blurb: string | null;
  cover: string | null;
}

export function getAllCountriesForStatic() {
  return query<{ slug: string }>(`SELECT slug FROM countries`);
}

// --- sitemap slug helpers ---
export function getAllSanatoriumSlugs() {
  return query<{ slug: string }>(`SELECT slug FROM sanatoriums ORDER BY slug`);
}
export function getAllTreatmentSlugs() {
  return query<{ slug: string }>(`SELECT slug FROM treatments ORDER BY slug`);
}
export function getAllBlogSlugs() {
  return query<{ slug: string }>(`SELECT slug FROM blog_posts WHERE published = true ORDER BY slug`);
}

export interface Treatment {
  id: number;
  name: string;
  slug: string;
}

export interface Sanatorium {
  id: number;
  name: string;
  slug: string;
  city: string;
  stars: number | null;
  summary: string;
  description: string;
  image: string | null;
  gallery: string[];
  meta_title: string | null;
  meta_description: string | null;
  keywords: string | null;
  country_id: number;
}

// Sanatorium joined with its country + treatment tags, ready for cards.
export interface SanatoriumFull extends Sanatorium {
  country_name: string;
  country_slug: string;
  country_flag: string | null;
  treatments: { name: string; slug: string }[];
}

// Aggregate treatments[] via a correlated json subquery so each row is complete.
// Locale-aware: name/summary/description + country name + treatment names fall
// back to EN when a translation is missing.
function sanatoriumSelect(locale: Locale): string {
  const tName = locale === "en" ? "t.name" : `COALESCE(t.name_${locale}, t.name)`;
  const cName = locale === "en" ? "c.name" : `COALESCE(c.name_${locale}, c.name)`;
  return `
  SELECT s.id, ${tcol("name", locale, "s")}, s.slug, s.city, s.stars,
         ${tcol("summary", locale, "s")}, ${tcol("description", locale, "s")}, s.image,
         COALESCE(s.gallery, '[]') AS gallery, s.meta_title, s.meta_description, s.keywords, s.country_id,
         ${cName} AS country_name, c.slug AS country_slug, c.flag AS country_flag,
         COALESCE(
           (SELECT json_agg(json_build_object('name', ${tName}, 'slug', t.slug) ORDER BY t.name)
            FROM sanatorium_treatments st
            JOIN treatments t ON t.id = st.treatment_id
            WHERE st.sanatorium_id = s.id),
           '[]'
         ) AS treatments
  FROM sanatoriums s
  JOIN countries c ON c.id = s.country_id
`;
}

export function getCountriesWithCounts(locale: Locale = "en") {
  return query<Country & { count: number }>(`
    SELECT c.id, ${tcol("name", locale, "c")}, c.slug, c.flag, ${tcol("blurb", locale, "c")}, c.cover,
           COUNT(s.id)::int AS count
    FROM countries c
    LEFT JOIN sanatoriums s ON s.country_id = c.id
    GROUP BY c.id
    ORDER BY c.name ASC
  `);
}

export function getTreatmentsWithCounts(locale: Locale = "en") {
  return query<Treatment & { count: number; image: string | null }>(`
    SELECT t.id, ${tcol("name", locale, "t")}, t.slug, COUNT(st.sanatorium_id)::int AS count,
      (SELECT s.image
         FROM sanatorium_treatments st2
         JOIN sanatoriums s ON s.id = st2.sanatorium_id
        WHERE st2.treatment_id = t.id AND s.image IS NOT NULL
        -- vary the picked resort per treatment so cards don't repeat the same photo
        ORDER BY (s.id + t.id) % 7, s.stars DESC NULLS LAST, s.id DESC
        LIMIT 1) AS image
    FROM treatments t
    LEFT JOIN sanatorium_treatments st ON st.treatment_id = t.id
    GROUP BY t.id
    ORDER BY t.name ASC
  `);
}

export async function countSanatoriums(): Promise<number> {
  const r = await queryOne<{ count: number }>(`SELECT COUNT(*)::int AS count FROM sanatoriums`);
  return r?.count ?? 0;
}

export async function countTreatments(): Promise<number> {
  const r = await queryOne<{ count: number }>(`SELECT COUNT(*)::int AS count FROM treatments`);
  return r?.count ?? 0;
}

export function getFeaturedSanatoriums(limit = 6, locale: Locale = "en") {
  return query<SanatoriumFull>(`${sanatoriumSelect(locale)} ORDER BY s.id ASC LIMIT $1`, [limit]);
}

// "Top Choice" — highest-rated resorts across destinations.
export function getTopChoiceSanatoriums(limit = 4, locale: Locale = "en") {
  return query<SanatoriumFull>(
    `${sanatoriumSelect(locale)} WHERE s.stars = 5 ORDER BY RANDOM() LIMIT $1`,
    [limit]
  );
}

// Resorts for a given treatment slug (themed showcase).
export function getSanatoriumsByTreatment(slug: string, limit = 4, locale: Locale = "en") {
  return query<SanatoriumFull>(
    `${sanatoriumSelect(locale)}
     WHERE EXISTS (SELECT 1 FROM sanatorium_treatments st
                   JOIN treatments t ON t.id = st.treatment_id
                   WHERE st.sanatorium_id = s.id AND t.slug = $1)
     ORDER BY s.stars DESC NULLS LAST, RANDOM() LIMIT $2`,
    [slug, limit]
  );
}

export function getCountryBySlug(slug: string, locale: Locale = "en") {
  return queryOne<Country>(
    `SELECT id, ${tcol("name", locale)}, slug, flag, ${tcol("blurb", locale)}, cover
     FROM countries WHERE slug = $1`,
    [slug]
  );
}

export function getTreatmentBySlug(slug: string, locale: Locale = "en") {
  return queryOne<Treatment>(
    `SELECT id, ${tcol("name", locale)}, slug FROM treatments WHERE slug = $1`,
    [slug]
  );
}

export function getSanatoriumBySlug(slug: string, locale: Locale = "en") {
  return queryOne<SanatoriumFull>(`${sanatoriumSelect(locale)} WHERE s.slug = $1`, [slug]);
}

export function getRelatedSanatoriums(countryId: number, excludeId: number, limit = 4, locale: Locale = "en") {
  return query<SanatoriumFull>(
    `${sanatoriumSelect(locale)} WHERE s.country_id = $1 AND s.id <> $2 ORDER BY s.id ASC LIMIT $3`,
    [countryId, excludeId, limit]
  );
}

// Filtered browse: country slug, treatment slug, free-text search — any combo.
export function searchSanatoriums(opts: {
  country?: string;
  treatment?: string;
  q?: string;
  locale?: Locale;
}) {
  const locale = opts.locale ?? "en";
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (opts.country) {
    params.push(opts.country);
    conditions.push(`c.slug = $${params.length}`);
  }
  if (opts.treatment) {
    params.push(opts.treatment);
    conditions.push(
      `EXISTS (SELECT 1 FROM sanatorium_treatments st2
               JOIN treatments t2 ON t2.id = st2.treatment_id
               WHERE st2.sanatorium_id = s.id AND t2.slug = $${params.length})`
    );
  }
  if (opts.q && opts.q.trim()) {
    params.push(`%${opts.q.trim()}%`);
    const p = `$${params.length}`;
    conditions.push(
      `(s.name ILIKE ${p} OR s.city ILIKE ${p} OR s.summary ILIKE ${p}
        OR c.name ILIKE ${p}
        OR EXISTS (SELECT 1 FROM sanatorium_treatments st3
                   JOIN treatments t3 ON t3.id = st3.treatment_id
                   WHERE st3.sanatorium_id = s.id AND t3.name ILIKE ${p}))`
    );
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  return query<SanatoriumFull>(
    `${sanatoriumSelect(locale)} ${where} ORDER BY c.name ASC, s.stars DESC NULLS LAST, s.name ASC`,
    params
  );
}

export function getCountries(locale: Locale = "en") {
  return query<Country>(
    `SELECT id, ${tcol("name", locale)}, slug, flag, ${tcol("blurb", locale)}, cover
     FROM countries ORDER BY name ASC`
  );
}

export function getTreatments(locale: Locale = "en") {
  return query<Treatment>(
    `SELECT id, ${tcol("name", locale)}, slug FROM treatments ORDER BY name ASC`
  );
}

// --- Admin writes ----------------------------------------------------------

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export interface SanatoriumInput {
  name: string;
  city: string;
  stars: number | null;
  summary: string;
  description: string;
  image: string | null;
  gallery: string[];
  metaTitle: string | null;
  metaDescription: string | null;
  keywords: string | null;
  countryId: number;
  treatmentIds: number[];
}

async function setTreatments(sanatoriumId: number, treatmentIds: number[]) {
  await query(`DELETE FROM sanatorium_treatments WHERE sanatorium_id = $1`, [sanatoriumId]);
  for (const tid of treatmentIds) {
    await query(
      `INSERT INTO sanatorium_treatments (sanatorium_id, treatment_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [sanatoriumId, tid]
    );
  }
}

export async function createSanatorium(input: SanatoriumInput): Promise<number> {
  const base = slugify(`${input.name}-${input.city}`);
  // Ensure unique slug.
  let slug = base;
  let n = 2;
  while (await queryOne(`SELECT 1 FROM sanatoriums WHERE slug = $1`, [slug])) {
    slug = `${base}-${n++}`;
  }
  const row = await queryOne<{ id: number }>(
    `INSERT INTO sanatoriums (name, slug, city, stars, summary, description, image, gallery, meta_title, meta_description, keywords, country_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [input.name, slug, input.city, input.stars, input.summary, input.description, input.image,
     JSON.stringify(input.gallery ?? []), input.metaTitle, input.metaDescription, input.keywords, input.countryId]
  );
  const id = row!.id;
  await setTreatments(id, input.treatmentIds);
  return id;
}

export async function updateSanatorium(id: number, input: SanatoriumInput): Promise<void> {
  await query(
    `UPDATE sanatoriums
     SET name=$1, city=$2, stars=$3, summary=$4, description=$5, image=$6, gallery=$7,
         meta_title=$8, meta_description=$9, keywords=$10, country_id=$11
     WHERE id=$12`,
    [input.name, input.city, input.stars, input.summary, input.description, input.image,
     JSON.stringify(input.gallery ?? []), input.metaTitle, input.metaDescription, input.keywords, input.countryId, id]
  );
  await setTreatments(id, input.treatmentIds);
}

export async function deleteSanatorium(id: number): Promise<void> {
  await query(`DELETE FROM sanatoriums WHERE id = $1`, [id]);
}

export async function getSanatoriumById(id: number) {
  const row = await queryOne<SanatoriumFull>(`${sanatoriumSelect("en")} WHERE s.id = $1`, [id]);
  if (!row) return null;
  const ids = await query<{ treatment_id: number }>(
    `SELECT treatment_id FROM sanatorium_treatments WHERE sanatorium_id = $1`,
    [id]
  );
  return { ...row, treatment_ids: ids.map((r) => r.treatment_id) };
}

// Full admin list (all sanatoriums, lightweight).
export function getAllSanatoriumsAdmin() {
  return query<SanatoriumFull>(`${sanatoriumSelect("en")} ORDER BY c.name ASC, s.name ASC`);
}

// --- Inquiries -------------------------------------------------------------

export interface Inquiry {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  country: string | null;
  message: string;
  sanatorium_id: number | null;
  sanatorium_name: string | null;
  status: string;
  created_at: string;
  // CRM / B2B
  inquiry_type: string;          // individual | b2b
  org_name: string | null;       // B2B company/agency/clinic
  org_type: string | null;       // travel-agency | tour-operator | medical | other
  interest: string | null;       // destination / direction of interest
  assigned_to: string | null;    // CRM manager
  notes: string | null;          // CRM contact history
  outcome: string | null;        // pending | won | lost
}

export interface InquiryInput {
  name: string;
  email: string;
  phone?: string | null;
  country?: string | null;
  message: string;
  sanatoriumId?: number | null;
  sanatoriumName?: string | null;
  inquiryType?: string | null;   // individual (default) | b2b
  orgName?: string | null;
  orgType?: string | null;
  interest?: string | null;
}

export async function createInquiry(input: InquiryInput): Promise<number> {
  const row = await queryOne<{ id: number }>(
    `INSERT INTO inquiries
       (name, email, phone, country, message, sanatorium_id, sanatorium_name,
        inquiry_type, org_name, org_type, interest)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
    [
      input.name,
      input.email,
      input.phone ?? null,
      input.country ?? null,
      input.message,
      input.sanatoriumId ?? null,
      input.sanatoriumName ?? null,
      input.inquiryType ?? "individual",
      input.orgName ?? null,
      input.orgType ?? null,
      input.interest ?? null,
    ]
  );
  return row!.id;
}

export function getInquiries() {
  return query<Inquiry>(`SELECT * FROM inquiries ORDER BY created_at DESC`);
}

export async function countNewInquiries(): Promise<number> {
  const r = await queryOne<{ count: number }>(
    `SELECT COUNT(*)::int AS count FROM inquiries WHERE status = 'new'`
  );
  return r?.count ?? 0;
}

export async function setInquiryStatus(id: number, status: string): Promise<void> {
  await query(`UPDATE inquiries SET status = $1 WHERE id = $2`, [status, id]);
}

// CRM: overwrite the manager-editable fields of a lead (empty string clears a field).
export async function updateInquiryCrm(
  id: number,
  fields: { assigned_to?: string | null; outcome?: string | null; interest?: string | null }
): Promise<void> {
  const norm = (v: string | null | undefined) => {
    const s = (v ?? "").trim();
    return s === "" ? null : s;
  };
  await query(
    `UPDATE inquiries SET
       assigned_to = $2,
       outcome     = $3,
       interest    = $4
     WHERE id = $1`,
    [id, norm(fields.assigned_to), norm(fields.outcome), norm(fields.interest)]
  );
}

// --- CRM: timestamped contact history (inquiry_notes) ---
export interface InquiryNote {
  id: number;
  inquiry_id: number;
  author: string | null;
  body: string;
  created_at: string;
}

export function getInquiryNotes(inquiryId: number) {
  return query<InquiryNote>(
    `SELECT * FROM inquiry_notes WHERE inquiry_id = $1 ORDER BY created_at DESC`,
    [inquiryId]
  );
}

// Fetch notes for many leads at once (admin list). Returns a map id -> notes[].
export async function getNotesForInquiries(ids: number[]): Promise<Map<number, InquiryNote[]>> {
  const map = new Map<number, InquiryNote[]>();
  if (ids.length === 0) return map;
  const rows = await query<InquiryNote>(
    `SELECT * FROM inquiry_notes WHERE inquiry_id = ANY($1) ORDER BY created_at DESC`,
    [ids]
  );
  for (const n of rows) {
    const arr = map.get(n.inquiry_id) ?? [];
    arr.push(n);
    map.set(n.inquiry_id, arr);
  }
  return map;
}

export async function addInquiryNote(inquiryId: number, body: string, author?: string | null): Promise<void> {
  const text = body.trim();
  if (!text) return;
  await query(
    `INSERT INTO inquiry_notes (inquiry_id, author, body) VALUES ($1,$2,$3)`,
    [inquiryId, (author ?? "").trim() || null, text]
  );
}

export async function deleteInquiryNote(noteId: number): Promise<void> {
  await query(`DELETE FROM inquiry_notes WHERE id = $1`, [noteId]);
}

// --- CRM: sales / lead outcome summary ---
export interface CrmSummary {
  total: number;
  newCount: number;
  won: number;
  lost: number;
  pending: number;
  b2b: number;
  conversion: number; // won / (won + lost), as a percentage 0..100
  byManager: { manager: string; total: number; won: number; lost: number }[];
}

export async function getCrmSummary(): Promise<CrmSummary> {
  const rows = await query<{
    status: string; outcome: string | null; inquiry_type: string; assigned_to: string | null;
  }>(`SELECT status, outcome, inquiry_type, assigned_to FROM inquiries`);

  let won = 0, lost = 0, pending = 0, newCount = 0, b2b = 0;
  const mgr = new Map<string, { total: number; won: number; lost: number }>();
  for (const r of rows) {
    if (r.outcome === "won") won++;
    else if (r.outcome === "lost") lost++;
    else pending++;
    if (r.status === "new") newCount++;
    if (r.inquiry_type === "b2b") b2b++;
    const name = (r.assigned_to ?? "").trim();
    if (name) {
      const m = mgr.get(name) ?? { total: 0, won: 0, lost: 0 };
      m.total++;
      if (r.outcome === "won") m.won++;
      else if (r.outcome === "lost") m.lost++;
      mgr.set(name, m);
    }
  }
  const decided = won + lost;
  return {
    total: rows.length,
    newCount,
    won, lost, pending, b2b,
    conversion: decided ? Math.round((won / decided) * 100) : 0,
    byManager: [...mgr.entries()]
      .map(([manager, m]) => ({ manager, ...m }))
      .sort((a, b) => b.won - a.won || b.total - a.total),
  };
}

export async function deleteInquiry(id: number): Promise<void> {
  await query(`DELETE FROM inquiries WHERE id = $1`, [id]);
}

// --- Testimonials ----------------------------------------------------------
export interface Testimonial {
  id: number; name: string; country: string | null; resort: string | null;
  quote: string; rating: number; published: boolean; sort_order: number;
}
export function getTestimonials(onlyPublished = false, locale: Locale = "en") {
  return query<Testimonial>(
    `SELECT id, name, country, resort, ${tcol("quote", locale)}, rating, published, sort_order
     FROM testimonials ${onlyPublished ? "WHERE published = true" : ""} ORDER BY sort_order ASC, id ASC`
  );
}
export function getTestimonialById(id: number) {
  return queryOne<Testimonial>(`SELECT * FROM testimonials WHERE id = $1`, [id]);
}
export async function createTestimonial(d: Omit<Testimonial, "id">) {
  await query(
    `INSERT INTO testimonials (name, country, resort, quote, rating, published, sort_order)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [d.name, d.country, d.resort, d.quote, d.rating, d.published, d.sort_order]
  );
}
export async function updateTestimonial(id: number, d: Omit<Testimonial, "id">) {
  await query(
    `UPDATE testimonials SET name=$1, country=$2, resort=$3, quote=$4, rating=$5, published=$6, sort_order=$7 WHERE id=$8`,
    [d.name, d.country, d.resort, d.quote, d.rating, d.published, d.sort_order, id]
  );
}
export async function deleteTestimonial(id: number) {
  await query(`DELETE FROM testimonials WHERE id = $1`, [id]);
}

// --- FAQ -------------------------------------------------------------------
export interface Faq {
  id: number; question: string; answer: string; published: boolean; sort_order: number;
}
export function getFaqs(onlyPublished = false, locale: Locale = "en") {
  return query<Faq>(
    `SELECT id, ${tcol("question", locale)}, ${tcol("answer", locale)}, published, sort_order
     FROM faqs ${onlyPublished ? "WHERE published = true" : ""} ORDER BY sort_order ASC, id ASC`
  );
}
export function getFaqById(id: number) {
  return queryOne<Faq>(`SELECT * FROM faqs WHERE id = $1`, [id]);
}
export async function createFaq(d: Omit<Faq, "id">) {
  await query(`INSERT INTO faqs (question, answer, published, sort_order) VALUES ($1,$2,$3,$4)`,
    [d.question, d.answer, d.published, d.sort_order]);
}
export async function updateFaq(id: number, d: Omit<Faq, "id">) {
  await query(`UPDATE faqs SET question=$1, answer=$2, published=$3, sort_order=$4 WHERE id=$5`,
    [d.question, d.answer, d.published, d.sort_order, id]);
}
export async function deleteFaq(id: number) {
  await query(`DELETE FROM faqs WHERE id = $1`, [id]);
}

// --- Blog ------------------------------------------------------------------
export interface BlogCategory { id: number; name: string; slug: string }
export interface BlogPost {
  id: number; title: string; slug: string; excerpt: string | null; body: string;
  cover: string | null; category_id: number | null; meta_title: string | null;
  meta_description: string | null; keywords: string | null; published: boolean; created_at: string;
}
export interface BlogPostFull extends BlogPost { category_name: string | null; category_slug: string | null }

export function getBlogCategories(locale: Locale = "en") {
  return query<BlogCategory>(
    `SELECT id, ${tcol("name", locale)}, slug FROM blog_categories ORDER BY name ASC`
  );
}
function blogSelect(locale: Locale): string {
  const cName = locale === "en" ? "c.name" : `COALESCE(c.name_${locale}, c.name)`;
  return `
  SELECT p.id, ${tcol("title", locale, "p")}, p.slug, ${tcol("excerpt", locale, "p")},
         ${tcol("body", locale, "p")}, p.cover, p.category_id, p.meta_title, p.meta_description,
         p.keywords, p.published, p.created_at,
         ${cName} AS category_name, c.slug AS category_slug
  FROM blog_posts p LEFT JOIN blog_categories c ON c.id = p.category_id`;
}
export function getBlogPosts(onlyPublished = false, locale: Locale = "en") {
  return query<BlogPostFull>(`${blogSelect(locale)} ${onlyPublished ? "WHERE p.published = true" : ""} ORDER BY p.created_at DESC`);
}
export function getBlogPostBySlug(slug: string, locale: Locale = "en") {
  return queryOne<BlogPostFull>(`${blogSelect(locale)} WHERE p.slug = $1`, [slug]);
}
export function getBlogPostById(id: number) {
  return queryOne<BlogPostFull>(`${blogSelect("en")} WHERE p.id = $1`, [id]);
}
export interface BlogInput {
  title: string; excerpt: string | null; body: string; cover: string | null;
  categoryId: number | null; metaTitle: string | null; metaDescription: string | null;
  keywords: string | null; published: boolean;
}
export async function createBlogPost(d: BlogInput): Promise<number> {
  const base = slugify(d.title);
  let slug = base, n = 2;
  while (await queryOne(`SELECT 1 FROM blog_posts WHERE slug=$1`, [slug])) slug = `${base}-${n++}`;
  const row = await queryOne<{ id: number }>(
    `INSERT INTO blog_posts (title, slug, excerpt, body, cover, category_id, meta_title, meta_description, keywords, published)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [d.title, slug, d.excerpt, d.body, d.cover, d.categoryId, d.metaTitle, d.metaDescription, d.keywords, d.published]
  );
  return row!.id;
}
export async function updateBlogPost(id: number, d: BlogInput) {
  await query(
    `UPDATE blog_posts SET title=$1, excerpt=$2, body=$3, cover=$4, category_id=$5,
       meta_title=$6, meta_description=$7, keywords=$8, published=$9 WHERE id=$10`,
    [d.title, d.excerpt, d.body, d.cover, d.categoryId, d.metaTitle, d.metaDescription, d.keywords, d.published, id]
  );
}
export async function deleteBlogPost(id: number) {
  await query(`DELETE FROM blog_posts WHERE id = $1`, [id]);
}
export async function createBlogCategory(name: string) {
  await query(`INSERT INTO blog_categories (name, slug) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [name, slugify(name)]);
}
