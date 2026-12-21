// Builds the chatbot's knowledge text from the live Supabase tables (+ private knowledge_documents).
// Server-side only: uses the service-role key, which is needed to read knowledge_documents.
import { createClient } from "@supabase/supabase-js";

const CACHE_MS = 5 * 60 * 1000;
let cache = { at: 0, text: null };

// Columns never shown to the model (ids, ordering, internal flags).
const SKIP = new Set([
  "id", "owner_id", "sort_order", "level", "role_id", "project_id", "position_id", "company_id",
  "reviewer_company_id", "hidden", "icon", "logo_url", "course_url", "certificate_url", "created_at",
  "updated_at", "include_in_chat", "_t",
]);

// Placeholder text still in the database (e.g. "[placeholder project context]") must never reach the model.
const isPlaceholder = (v) => typeof v === "string" && /^\s*\[placeholder[^\]]*\]\s*$/i.test(v);

const month = (d) => (d ? String(d).slice(0, 7) : null);

function period(r) {
  if (!r.start_date && !r.end_date) return null;
  return `${month(r.start_date) || "?"} to ${r.end_date ? month(r.end_date) : "present"}`;
}

// Render every populated, non-skipped column as "label: value" so newly added columns are picked up automatically.
function fields(row, skip = []) {
  const out = [];
  for (const [k, v] of Object.entries(row)) {
    if (SKIP.has(k) || skip.includes(k) || v == null || v === "" || isPlaceholder(v) || (Array.isArray(v) && !v.length)) continue;
    if (k === "start_date" || k === "end_date") continue; // rendered via period()
    out.push(`${k.replace(/_/g, " ")}: ${Array.isArray(v) ? v.join(", ") : v}`);
  }
  return out;
}

function block(title, row, skip = []) {
  const p = period(row);
  const lines = fields(row, skip);
  return [title, ...(p ? [`period: ${p}`] : []), ...lines].map((l, i) => (i ? `  ${l}` : l)).join("\n");
}

async function load(sb) {
  const names = [
    "profiles", "companies", "roles", "positions", "projects", "achievements", "awards", "reviews",
    "education", "certifications", "target_roles", "reasons_to_hire", "about_items", "expertise_areas",
    "domain_expertise", "toolkit_items", "knowledge_documents",
  ];
  const res = await Promise.all(names.map((n) => sb.from(n).select("*")));
  const data = {};
  res.forEach((r, i) => {
    if (r.error) throw new Error(`${names[i]}: ${r.error.message}`);
    data[names[i]] = r.data || [];
  });
  return data;
}

const bySort = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0);

function render(d) {
  const companyById = new Map(d.companies.map((c) => [c.id, c]));
  const out = [];

  const prof = d.profiles[0];
  if (prof) out.push(`# PROFILE\n${["full_name", "tagline", "summary"].filter((k) => prof[k]).map((k) => `${k.replace(/_/g, " ")}: ${prof[k]}`).join("\n")}`);

  const list = (title, rows, fn) => rows.length && out.push(`# ${title}\n${[...rows].sort(bySort).map(fn).join("\n")}`);
  list("ROLES NED IS LOOKING FOR", d.target_roles, (r) => `- ${r.label}`);
  list("REASONS TO HIRE NED", d.reasons_to_hire, (r) => `- ${r.title}${r.description ? `: ${r.description}` : ""}`);
  list("PERSONALITY", d.about_items.filter((r) => r.kind === "personality"), (r) => `- ${r.text}`);
  list("WORK STYLE AND MOTIVATORS", d.about_items.filter((r) => r.kind === "work_style"), (r) => `- ${r.text}`);
  list("FUNCTIONAL EXPERTISE", d.expertise_areas, (r) => `- ${r.category}: ${(r.skills || []).join(", ")}`);
  list("FINANCE DOMAIN EXPERTISE", d.domain_expertise, (r) => `- ${r.category}: ${(r.items || []).join(", ")}`);
  list("TECHNICAL TOOLKIT", d.toolkit_items, (r) => `- ${r.name}`);

  // ---- Career ----
  const posByRole = new Map();
  for (const p of d.positions) (posByRole.get(p.role_id) || posByRole.set(p.role_id, []).get(p.role_id)).push(p);
  const roleByPos = new Map(d.positions.map((p) => [p.id, p.role_id]));
  const projectsByRole = new Map();
  for (const p of d.projects) {
    const rid = roleByPos.get(p.position_id);
    (projectsByRole.get(rid) || projectsByRole.set(rid, []).get(rid)).push(p);
  }

  const evidence = [
    ...d.achievements.map((r) => ({ ...r, _t: "ACHIEVEMENT" })),
    ...d.awards.map((r) => ({ ...r, _t: "AWARD" })),
    ...d.reviews.filter((r) => !r.hidden).map((r) => ({ ...r, _t: "REVIEW" })),
  ];
  const evByProject = new Map();
  const evByRole = new Map();
  for (const e of evidence) {
    const m = e.project_id ? evByProject : evByRole;
    const k = e.project_id || e.role_id;
    (m.get(k) || m.set(k, []).get(k)).push(e);
  }

  const renderEv = (e, indent) => {
    const extra = [];
    if (e._t === "REVIEW") {
      const co = companyById.get(e.reviewer_company_id)?.name || e.reviewer_client_name;
      extra.push(`reviewer: ${[e.reviewer_name, e.reviewer_title, e.reviewer_team, co].filter(Boolean).join(" | ")}`);
    }
    const lines = fields(e, ["reviewer_name", "reviewer_title", "reviewer_team", "reviewer_client_name", "title"]);
    return [`${indent}- [${e._t}${e.highlighted ? ", key highlight" : ""}] ${e.title}`, ...[...lines, ...extra].map((l) => `${indent}    ${l}`)].join("\n");
  };

  const career = ["# CAREER (companies are employers; clients like Goldman Sachs/Morgan Stanley appear as client names)"];
  for (const c of [...d.companies].sort(bySort)) {
    career.push(`\n## COMPANY: ${c.name}${c.blurb ? `\n  ${c.blurb}` : ""}`);
    const roles = d.roles.filter((r) => r.company_id === c.id).sort((a, b) => String(b.start_date).localeCompare(String(a.start_date)));
    for (const r of roles) {
      career.push(block(`\n### ROLE: ${r.job_title}`, r, ["job_title"]));
      const pos = (posByRole.get(r.id) || []).sort(bySort);
      if (pos.length) career.push(`  granular positions: ${pos.map((p) => `${p.job_title} (${period(p)})`).join("; ")}`);
      for (const e of evByRole.get(r.id) || []) career.push(renderEv(e, "  "));
      for (const p of (projectsByRole.get(r.id) || []).sort(bySort)) {
        career.push(block(`  #### PROJECT: ${p.name}`, p, ["name"]).replace(/\n {2}/g, "\n      "));
        for (const e of evByProject.get(p.id) || []) career.push(renderEv(e, "      "));
      }
    }
  }
  out.push(career.join("\n"));

  list("EDUCATION", d.education, (r) => block(`- ${r.title}${r.institution ? `, ${r.institution}` : ""}`, r, ["title", "institution"]));
  list("CERTIFICATIONS", d.certifications.filter((r) => !r.hidden), (r) => block(`- ${r.display_name || r.name}`, r, ["display_name"]));

  const docs = d.knowledge_documents.filter((x) => x.include_in_chat).sort(bySort);
  for (const doc of docs) out.push(`# DOCUMENT (${doc.kind}): ${doc.title}\n${doc.content}`);

  return out.join("\n\n");
}

export async function getKnowledge() {
  if (cache.text && Date.now() - cache.at < CACHE_MS) return cache.text;
  const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const text = render(await load(sb));
  cache = { at: Date.now(), text };
  return text;
}

export function rateLimitClient() {
  return createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
}

// Exposed for scripts/tests.
export { render };
