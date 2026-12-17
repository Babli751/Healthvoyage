import { redirect } from "next/navigation";
import { isAuthed } from "@/lib/auth";
import { getInquiries } from "@/lib/queries";
import { setInquiryStatusAction, deleteInquiryAction, updateInquiryCrmAction } from "../actions";

export const dynamic = "force-dynamic";

const STATUS_NEXT: Record<string, { label: string; to: string }> = {
  new: { label: "Mark contacted", to: "contacted" },
  contacted: { label: "Mark closed", to: "closed" },
  closed: { label: "Reopen", to: "new" },
};

type Filter = "all" | "individual" | "b2b" | "new";

export default async function AdminInquiries({
  searchParams,
}: {
  searchParams: Promise<{ f?: string }>;
}) {
  if (!(await isAuthed())) redirect("/admin/login");

  const { f } = await searchParams;
  const filter = (["all", "individual", "b2b", "new"].includes(f ?? "") ? f : "all") as Filter;

  const all = await getInquiries();
  const newCount = all.filter((i) => i.status === "new").length;
  const b2bCount = all.filter((i) => i.inquiry_type === "b2b").length;

  const inquiries = all.filter((q) => {
    if (filter === "new") return q.status === "new";
    if (filter === "b2b") return q.inquiry_type === "b2b";
    if (filter === "individual") return q.inquiry_type !== "b2b";
    return true;
  });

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
                <label className="crm-field">
                  <span>Notes / contact history</span>
                  <textarea name="notes" rows={2} defaultValue={q.notes ?? ""} placeholder="Called 12.04, sent pricing…" />
                </label>
                <button type="submit" className="btn-sm">Save CRM</button>
              </form>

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
    </div>
  );
}
