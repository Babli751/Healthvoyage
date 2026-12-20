import { redirect } from "next/navigation";
import { isAuthed } from "@/lib/auth";
import { getInquiries, getNotesForInquiries, getCrmSummary } from "@/lib/queries";
import {
  setInquiryStatusAction,
  deleteInquiryAction,
  updateInquiryCrmAction,
  addInquiryNoteAction,
  deleteInquiryNoteAction,
} from "../actions";
import { Pagination, paginate, pageNum } from "@/components/admin/Pagination";

export const dynamic = "force-dynamic";

const PER_PAGE = 15;

const STATUS_NEXT: Record<string, { label: string; to: string }> = {
  new: { label: "Mark contacted", to: "contacted" },
  contacted: { label: "Mark closed", to: "closed" },
  closed: { label: "Reopen", to: "new" },
};

type Filter = "all" | "individual" | "b2b" | "new";

export default async function AdminInquiries({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; page?: string }>;
}) {
  if (!(await isAuthed())) redirect("/admin/login");

  const { f, page: pageRaw } = await searchParams;
  const filter = (["all", "individual", "b2b", "new"].includes(f ?? "") ? f : "all") as Filter;

  const [all, summary] = await Promise.all([getInquiries(), getCrmSummary()]);
  const newCount = all.filter((i) => i.status === "new").length;
  const b2bCount = all.filter((i) => i.inquiry_type === "b2b").length;

  const filtered = all.filter((q) => {
    if (filter === "new") return q.status === "new";
    if (filter === "b2b") return q.inquiry_type === "b2b";
    if (filter === "individual") return q.inquiry_type !== "b2b";
    return true;
  });
  const total = filtered.length;
  const page = pageNum(pageRaw, total, PER_PAGE);
  const inquiries = paginate(filtered, page, PER_PAGE);
  // Only fetch contact-history notes for the leads shown on this page.
  const notesMap = await getNotesForInquiries(inquiries.map((i) => i.id));

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: all.length },
    { key: "new", label: "New", count: newCount },
    { key: "individual", label: "Individual", count: all.length - b2bCount },
    { key: "b2b", label: "B2B", count: b2bCount },
  ];

  return (
    <div className="apage">
      <header className="apage-head">
        <div>
          <h1>Leads / CRM</h1>
          <p>{all.length} total · {newCount} new · {b2bCount} B2B</p>
        </div>
      </header>

      {/* Sales / outcome summary */}
      <div className="crm-summary">
        <div className="crm-stat">
          <span className="crm-stat-n">{summary.total}</span>
          <span className="crm-stat-l">Total leads</span>
        </div>
        <div className="crm-stat crm-stat-won">
          <span className="crm-stat-n">{summary.won}</span>
          <span className="crm-stat-l">Won</span>
        </div>
        <div className="crm-stat crm-stat-lost">
          <span className="crm-stat-n">{summary.lost}</span>
          <span className="crm-stat-l">Lost</span>
        </div>
        <div className="crm-stat">
          <span className="crm-stat-n">{summary.pending}</span>
          <span className="crm-stat-l">Pending</span>
        </div>
        <div className="crm-stat crm-stat-rate">
          <span className="crm-stat-n">{summary.conversion}%</span>
          <span className="crm-stat-l">Conversion (won / decided)</span>
        </div>
      </div>

      {summary.byManager.length > 0 && (
        <div className="crm-managers">
          <h2>By manager</h2>
          <table className="crm-mgr-table">
            <thead>
              <tr><th>Manager</th><th>Leads</th><th>Won</th><th>Lost</th></tr>
            </thead>
            <tbody>
              {summary.byManager.map((m) => (
                <tr key={m.manager}>
                  <td>{m.manager}</td>
                  <td>{m.total}</td>
                  <td className="crm-td-won">{m.won}</td>
                  <td className="crm-td-lost">{m.lost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="crm-tabs">
        {tabs.map((t) => (
          <a
            key={t.key}
            href={`/admin/inquiries?f=${t.key}`}
            className={`crm-tab ${filter === t.key ? "active" : ""}`}
          >
            {t.label} <span className="crm-tab-n">{t.count}</span>
          </a>
        ))}
      </div>

      {inquiries.length === 0 ? (
        <div className="empty">No leads in this view.</div>
      ) : (
        <div className="inquiry-cards">
          {inquiries.map((q) => (
            <div className={`inquiry-admin-card status-${q.status}`} key={q.id}>
              <div className="inquiry-admin-head">
                <div>
                  {q.inquiry_type === "b2b" && <span className="badge badge-b2b">B2B</span>}
                  <strong>{q.inquiry_type === "b2b" && q.org_name ? q.org_name : q.name}</strong>
                  <span className={`badge badge-${q.status}`}>{q.status}</span>
                  {q.outcome && <span className={`badge badge-outcome-${q.outcome}`}>{q.outcome}</span>}
                </div>
                <span className="muted">{new Date(q.created_at).toLocaleString()}</span>
              </div>

              <div className="inquiry-admin-contact">
                {q.inquiry_type === "b2b" && q.org_name && <span>Contact: <strong>{q.name}</strong> · </span>}
                <a href={`mailto:${q.email}`}>{q.email}</a>
                {q.phone && <span> · {q.phone}</span>}
                {q.country && <span> · {q.country}</span>}
              </div>

              {q.inquiry_type === "b2b" && (q.org_type || q.interest) && (
                <div className="inquiry-admin-ref">
                  {q.org_type && <>Type: <strong>{q.org_type}</strong></>}
                  {q.org_type && q.interest && <> · </>}
                  {q.interest && <>Interest: <strong>{q.interest}</strong></>}
                </div>
              )}
              {q.sanatorium_name && (
                <div className="inquiry-admin-ref">Re: <strong>{q.sanatorium_name}</strong></div>
              )}

              <p className="inquiry-admin-msg">{q.message}</p>

              {/* CRM editable block */}
              <form action={updateInquiryCrmAction.bind(null, q.id)} className="crm-form">
                <div className="crm-row">
                  <label className="crm-field">
                    <span>Assigned to</span>
                    <input name="assigned_to" defaultValue={q.assigned_to ?? ""} placeholder="Manager name" />
                  </label>
                  <label className="crm-field">
                    <span>Outcome</span>
                    <select name="outcome" defaultValue={q.outcome ?? ""}>
                      <option value="">—</option>
                      <option value="pending">Pending</option>
                      <option value="won">Won</option>
                      <option value="lost">Lost</option>
                    </select>
                  </label>
                  {q.inquiry_type !== "b2b" && (
                    <label className="crm-field">
                      <span>Interest</span>
                      <input name="interest" defaultValue={q.interest ?? ""} placeholder="Destination / direction" />
                    </label>
                  )}
                  {q.inquiry_type === "b2b" && <input type="hidden" name="interest" defaultValue={q.interest ?? ""} />}
                </div>
                <button type="submit" className="btn-sm">Save CRM</button>
              </form>

              {/* Contact history — timestamped, accumulating log */}
              <div className="crm-history">
                <span className="crm-history-title">Contact history</span>
                {(notesMap.get(q.id) ?? []).length === 0 ? (
                  <p className="crm-history-empty">No contact logged yet.</p>
                ) : (
                  <ul className="crm-history-list">
                    {(notesMap.get(q.id) ?? []).map((n) => (
                      <li key={n.id} className="crm-history-item">
                        <div className="crm-history-meta">
                          <time>{new Date(n.created_at).toLocaleString()}</time>
                          {n.author && <span className="crm-history-author">· {n.author}</span>}
                          <form action={deleteInquiryNoteAction.bind(null, n.id)} className="crm-history-del">
                            <button type="submit" className="link-btn danger" aria-label="Delete note">✕</button>
                          </form>
                        </div>
                        <p>{n.body}</p>
                      </li>
                    ))}
                  </ul>
                )}
                <form action={addInquiryNoteAction.bind(null, q.id)} className="crm-history-add">
                  <input name="author" placeholder="Manager" className="crm-history-author-in" />
                  <input name="body" required placeholder="Called, sent pricing, patient will decide…" className="crm-history-body-in" />
                  <button type="submit" className="btn-sm">Add</button>
                </form>
              </div>

              <div className="row-actions" style={{ justifyContent: "flex-start" }}>
                <form action={setInquiryStatusAction.bind(null, q.id, STATUS_NEXT[q.status]?.to ?? "new")}>
                  <button type="submit" className="link-btn">{STATUS_NEXT[q.status]?.label ?? "Update"}</button>
                </form>
                <form action={deleteInquiryAction.bind(null, q.id)}>
                  <button type="submit" className="link-btn danger">Delete</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination basePath="/admin/inquiries" params={{ f }} page={page} total={total} perPage={PER_PAGE} />
    </div>
  );
}
