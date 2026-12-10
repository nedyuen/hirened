import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";

const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');`;
const INK = "#1C2230";
const ACCENT = "#1F5C56";
const ACCENTS = { "JP Morgan": "#1F5C56", "Goldman Sachs": "#A9803F", "Morgan Stanley": "#7A4B8C", "UBS": "#B0473C", "Accenture": "#3B5B7A" };

const CONTEXT = {
  Industries: ["Investment Banking", "Technology Consulting"],
  Companies: ["UBS", "Morgan Stanley", "Goldman Sachs", "JP Morgan", "Accenture"],
  Functions: ["Securities Operations", "Trade Execution", "Technical Program Delivery", "Product Management", "People Management"],
};

const SUMMARY = [
  "Ned is a Senior Strategy and Transformation Lead with 13 years of experience across investment banking and technology consulting. Over that time he has led and overseen 18 large-scale, cross-functional strategic initiatives, drawing on deep Capital Markets domain knowledge that spans front-to-back processes, products, and industry practices.",
  "His track record is built on data-driven advisory, process optimisation, and technical product delivery — combining interdisciplinary skills to produce high-quality outcomes wherever the work sits. He is PRINCE2 and Agile Scrum certified.",
];


const ICONS = {
  target: "M12 2a10 10 0 100 20 10 10 0 000-20zm0 4a6 6 0 110 12 6 6 0 010-12zm0 4a2 2 0 100 4 2 2 0 000-4z",
  spark: "M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2z",
  compass: "M12 2a10 10 0 100 20 10 10 0 000-20zM9 15l2-6 6-2-2 6-6 2z",
  gear: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1",
  cube: "M12 2l8 4.5v11L12 22l-8-4.5v-11L12 2zM4.5 6.5L12 11l7.5-4.5M12 11v11",
  chart: "M4 20V10M11 20V4M18 20v-7",
  code: "M8 6L2 12l6 6M16 6l6 6-6 6",
  refresh: "M4 12a8 8 0 0114-5.3M20 12a8 8 0 01-14 5.3M18 4v4h-4M6 20v-4h4",
  coin: "M12 2a10 10 0 100 20 10 10 0 000-20zM12 6v12M15 9.5c0-1.4-1.3-2.5-3-2.5s-3 1.1-3 2.5S10.3 12 12 12s3 1.1 3 2.5-1.3 2.5-3 2.5-3-1.1-3-2.5",
  people: "M8 11a3 3 0 100-6 3 3 0 000 6zM16 11a3 3 0 100-6 3 3 0 000 6zM2 20c0-3 2.7-5 6-5s6 2 6 5M12 20c0-2.5 2-4.5 5-4.5s5 2 5 4.5",
  path: "M4 20c4-8 8 8 12 0M4 4c4 8 8-8 12 0",
  cap: "M12 3L2 8l10 5 10-5-10-5zM6 10.5V17s2.5 3 6 3 6-3 6-3v-6.5",
  medal: "M12 8a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM8.5 13 7 21l5-2.5L17 21l-1.5-8",
  quote: "M7 8h3v4H7c0 2.2-1 3.5-2 4M15 8h3v4h-3c0 2.2-1 3.5-2 4",
  mail: "M4 6h16v12H4zM4 6l8 6 8-6",
  link: "M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3",
};
function Icon({ name, size = 18, color = INK, strokeWidth = 1.6 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONS[name]} />
    </svg>
  );
}

// SWAP-IN POINT: to add the real headshot, save the photo as public/headshot-placeholder.jpg (exact
// filename, project-root "public" folder — Vite serves it at the site root, hence src="/headshot-placeholder.jpg"
// below). That file does not exist yet, so the <img> intentionally 404s until Ned adds it; onError below
// falls back to a circular "NY" initials avatar so the hero layout doesn't visibly break in the meantime.
function Headshot({ size = 80 }) {
  const [imgFailed, setImgFailed] = useState(false);
  if (imgFailed) {
    return (
      <div className="rounded-full flex items-center justify-center shrink-0 font-display font-semibold text-white"
        style={{ width: size, height: size, background: ACCENT, fontSize: size * 0.34 }}>NY</div>
    );
  }
  return (
    <img src="/headshot-placeholder.jpg" alt="Ned Yuen" onError={() => setImgFailed(true)}
      className="rounded-full object-cover shrink-0 border border-black/10" style={{ width: size, height: size }} />
  );
}

const EXPLORER_URL = "/explorer";
const INTERVIEW_URL = "/interview";
const PROFILE_URL = "/";
function explorerLink(params) {
  const qs = new URLSearchParams(params).toString();
  return `${EXPLORER_URL}?${qs}`;
}

// Shared "one-liner on demand" behaviour for education, certifications and awards: on devices with a real
// hover, hovering (or keyboard-focusing) the item reveals its one-liner. On touch devices, tapping anywhere
// on the item toggles it instead — and the item's external link is suppressed there (only when there's a
// one-liner to show, so items without text keep their link).
function useReveal(hasText) {
  const [open, setOpen] = useState(false);
  const canHover = typeof window !== "undefined" && !!window.matchMedia?.("(hover: hover)").matches;
  let bind = {};
  if (canHover) bind = { onMouseEnter: () => setOpen(true), onMouseLeave: () => setOpen(false), onFocus: () => setOpen(true), onBlur: () => setOpen(false) };
  else if (hasText) bind = { onClick: (e) => { e.preventDefault(); setOpen((o) => !o); } };
  return { open, bind };
}

// Touch-only visual hint (i / +) that an item can be tapped open; the tap itself is handled by the item.
function RevealHint({ open, icon }) {
  return (
    <span aria-hidden="true"
      className="absolute top-2 right-2 hidden [@media(hover:none)]:flex w-5 h-5 items-center justify-center rounded-full border text-[11px] leading-none font-mono pointer-events-none"
      style={{ borderColor: `${ACCENT}60`, color: ACCENT }}>
      {icon === "plus" ? <span className={`transition-transform duration-200 ${open ? "rotate-45" : ""}`}>+</span> : "i"}
    </span>
  );
}

function RevealText({ open, className = "", children }) {
  return (
    <div className={`grid transition-all duration-200 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
      <div className="overflow-hidden"><div className={`pt-1.5 ${className}`}>{children}</div></div>
    </div>
  );
}

// Expertise card: icon, name and skills; hovering (desktop) / tapping (touch) reveals every project tagged
// with this expertise (names only, in projects.sort_order), each linking to the Explorer on that project.
// The card body (desktop) and the always-visible "See all … →" footer open the Explorer on this expertise;
// on touch the body tap toggles the projects, so the footer link (and the project chips) stop propagation
// to keep working there.
function ExpertiseCard({ f, projects }) {
  const { open, bind } = useReveal(projects.length > 0);
  const href = explorerLink({ cat: f.category });
  const stop = (e) => e.stopPropagation();
  return (
    <div {...bind} className="relative bg-white rounded-lg border border-black/10 p-5 flex flex-col hover:border-black/25 transition-colors">
      <a href={href} className={`flex gap-3 ${projects.length ? "pr-6" : ""}`}>
        <div className="w-9 h-9 rounded-md flex items-center justify-center shrink-0" style={{ background: `${ACCENT}12` }}>
          <Icon name={f.icon} size={16} color={ACCENT} />
        </div>
        <div>
          <div className="font-display font-semibold text-sm mb-1">{f.category}</div>
          <div className="text-xs text-black/60 leading-relaxed">{(f.skills || []).join(" · ")}</div>
        </div>
      </a>
      {projects.length > 0 && (
        <>
          <RevealHint open={open} icon="plus" />
          <RevealText open={open}>
            <div className="mt-2 pt-3">
              <div className="font-mono text-[9px] tracking-widest text-black/40 uppercase mb-2">Projects ({projects.length})</div>
              <div className="flex flex-wrap gap-1.5">
                {projects.map((name) => (
                  <a key={name} href={explorerLink({ project: name })} onClick={stop}
                    className="text-[11px] font-mono px-2 py-0.5 rounded-md transition-colors"
                    style={{ background: `${ACCENT}12`, color: ACCENT }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = ACCENT; e.currentTarget.style.color = "#fff"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = `${ACCENT}12`; e.currentTarget.style.color = ACCENT; }}>{name}</a>
                ))}
              </div>
            </div>
          </RevealText>
        </>
      )}
      <div className="mt-auto pt-3">
        <a href={href} onClick={stop} className="block pt-3 border-t border-black/10 text-[10px] font-mono hover:underline" style={{ color: ACCENT }}>
          See all {f.category} achievements →
        </a>
      </div>
    </div>
  );
}

function EducationItem({ e }) {
  const { open, bind } = useReveal(!!e.description);
  const Row = e.course_url ? "a" : "div";
  return (
    <li {...bind} className="relative">
      <Row {...(e.course_url ? { href: e.course_url, target: "_blank", rel: "noopener noreferrer" } : {})}
        className={`flex gap-3 items-start pr-6 ${e.course_url ? "group" : ""}`}>
        <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0 mt-0.5" style={{ background: `${ACCENT}12` }}>
          <Icon name={e.icon} size={15} color={ACCENT} />
        </div>
        <div>
          <div className={`text-sm font-medium ${e.course_url ? "group-hover:underline" : ""}`}>{e.title}</div>
          <div className="text-xs text-black/50">{e.institution}</div>
        </div>
      </Row>
      {e.description && (
        <>
          <RevealHint open={open} icon="i" />
          <div className="pl-11">
            <RevealText open={open} className="text-xs text-black/60 leading-relaxed">
              {e.description}
              {e.course_url && (
                <a href={e.course_url} target="_blank" rel="noopener noreferrer" onClick={(ev) => ev.stopPropagation()}
                  className="block mt-1 font-mono text-[10px] hover:underline" style={{ color: ACCENT }}>View course →</a>
              )}
            </RevealText>
          </div>
        </>
      )}
    </li>
  );
}

function CertCard({ q }) {
  const { open, bind } = useReveal(!!q.description);
  const Body = q.course_url ? "a" : "div";
  return (
    // Fixed-size card: the one-liner appears as an overlay inside it, so revealing never changes the size.
    <div {...bind} className={`relative h-36 overflow-hidden bg-white rounded-lg border border-black/10 ${q.course_url ? "hover:border-black/25 transition-colors" : ""}`}>
      <Body {...(q.course_url ? { href: q.course_url, target: "_blank", rel: "noopener noreferrer" } : {})}
        className="h-full p-4 flex flex-col items-center justify-center text-center gap-1.5">
        <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: `${ACCENT}15` }}>
          <Icon name="medal" size={20} color={ACCENT} />
        </div>
        <div className="font-mono text-[9px] tracking-widest text-black/40 uppercase">{q.area}</div>
        <div className="text-xs font-medium leading-tight line-clamp-2">{q.display_name || q.name}</div>
      </Body>
      {q.description && (
        <>
          {/* Overlay itself ignores pointer events (clicks fall through to the card link); only its "View course" link is clickable, and only while revealed. */}
          <div className={`absolute inset-0 bg-white px-4 py-3 flex flex-col items-center justify-center text-center gap-1 pointer-events-none transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}>
            <div className="font-mono text-[9px] tracking-widest uppercase" style={{ color: ACCENT }}>{q.area}</div>
            <p className="text-[11px] text-black/65 leading-snug line-clamp-4">{q.description}</p>
            {q.course_url && (
              <a href={q.course_url} target="_blank" rel="noopener noreferrer" onClick={(ev) => ev.stopPropagation()}
                className={`font-mono text-[10px] hover:underline ${open ? "pointer-events-auto" : "pointer-events-none"}`} style={{ color: ACCENT }}>View course →</a>
            )}
          </div>
          <RevealHint open={open} icon="i" />
        </>
      )}
    </div>
  );
}

function AwardCard({ a }) {
  const { open, bind } = useReveal(!!a.bullet);
  return (
    <div {...bind} className="group relative bg-white rounded-xl border border-black/10 px-4 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-black/20">
      <div className="flex items-center gap-3 pr-6">
        <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 ring-1"
          style={{ background: `linear-gradient(135deg, ${ACCENT}22, ${ACCENT}0A)`, "--tw-ring-color": `${ACCENT}35` }}>
          <Icon name="medal" size={18} color={ACCENT} />
        </div>
        <div className="font-display text-sm font-semibold leading-snug line-clamp-2">{a.title}</div>
      </div>
      {a.bullet && (
        <>
          <RevealHint open={open} icon="plus" />
          <div className="pl-[52px]"><RevealText open={open} className="text-xs text-black/65 leading-relaxed">{a.bullet}</RevealText></div>
        </>
      )}
    </div>
  );
}

function SectionHeader({ eyebrow, title, icon }) {
  return (
    <div className="mb-6 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${ACCENT}15` }}>
        <Icon name={icon} color={ACCENT} />
      </div>
      <div>
        <div className="font-mono text-xs tracking-widest text-black/40">{eyebrow}</div>
        <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">{title}</h2>
      </div>
    </div>
  );
}

export default function Profile() {
  const [aboutTab, setAboutTab] = useState("personality");

  // Project names grouped by expertise tag (projects.category_tags), in projects.sort_order.
  const [projectsByCat, setProjectsByCat] = useState({});
  // Rows with highlighted = true in the `reviews` / `awards` tables — toggle in Supabase to change what shows.
  const [testimonials, setTestimonials] = useState([]);
  const [awards, setAwards] = useState([]);
  // Footer totals: all achievements, all awards, and reviews that aren't hidden. null until loaded.
  const [counts, setCounts] = useState({ achievements: null, awards: null, reviews: null });
  const [timeline, setTimeline] = useState([]);
  // Static-ish profile content, editable in Supabase (see scripts/profile-content-tables.sql).
  const [content, setContent] = useState({ targetRoles: [], reasons: [], about: [], expertise: [], toolkit: [], domain: [], education: [], certs: [] });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ordered = (table) => supabase.from(table).select("*").order("sort_order");
      const [tr, rs, ab, ex, tk, dm, ed, ce] = await Promise.all([
        ordered("target_roles"), ordered("reasons_to_hire"), ordered("about_items"), ordered("expertise_areas"),
        ordered("toolkit_items"), ordered("domain_expertise"), ordered("education"), ordered("certifications"),
      ]);
      if (!cancelled) setContent({
        targetRoles: tr.data || [], reasons: rs.data || [], about: ab.data || [], expertise: ex.data || [],
        toolkit: tk.data || [], domain: dm.data || [], education: ed.data || [], certs: ce.data || [],
      });

      const [{ data: testimonialRows }, { data: awardRows }, { data: roleRows }, { data: projectTagRows }] = await Promise.all([
        supabase.from("reviews").select("id, quote, reviewer_name, reviewer_title, reviewer_team, reviewer_client_name, companies(name)").eq("highlighted", true).eq("hidden", false).order("sort_order"),
        supabase.from("awards").select("id, title, bullet").eq("highlighted", true).order("sort_order"),
        supabase.from("roles").select("job_title, team, start_date, end_date, companies(name)").order("start_date"),
        supabase.from("projects").select("name, category_tags").order("sort_order"),
      ]);
      if (cancelled) return;

      const byCat = {};
      projectTagRows?.forEach((p) => (p.category_tags || []).forEach((tag) => { (byCat[tag] ||= []).push(p.name); }));
      setProjectsByCat(byCat);

      setTestimonials((testimonialRows || []).map((r) => ({
        ...r, source: [r.reviewer_name, r.reviewer_title, r.reviewer_team, r.companies?.name || r.reviewer_client_name].filter(Boolean).join(" | "),
      })));
      setAwards(awardRows || []);

      const head = { count: "exact", head: true };
      const [ac, aw, rv] = await Promise.all([
        supabase.from("achievements").select("*", head),
        supabase.from("awards").select("*", head),
        supabase.from("reviews").select("*", head).eq("hidden", false),
      ]);
      if (cancelled) return;
      setCounts({ achievements: ac.count, awards: aw.count, reviews: rv.count });

      const items = [...(roleRows || [])].reverse().map((r) => ({
        org: r.companies.name,
        role: r.job_title,
        start: r.start_date,
        end: r.end_date || "9999-12-31", // treat the ongoing role as open-ended for containment comparisons only
        years: `${r.start_date.slice(0, 4)}–${r.end_date ? r.end_date.slice(0, 4) : "Present"}`,
        d: r.team,
      }));
      // Nest a role under another same-company role whose date range strictly contains it (e.g. a
      // client secondment's dates fall inside the general tenure's dates) — inferred from dates, not
      // job_title wording, since `roles` has no self-referencing parent column and title text is free
      // to be reworded (a prefix-matching version of this broke exactly that way once already).
      const topLevel = [];
      items.forEach((item) => {
        const containers = items.filter((p) =>
          p !== item && p.org === item.org && p.start <= item.start && p.end >= item.end && (p.start < item.start || p.end > item.end)
        );
        const parent = containers.sort((a, b) => (a.end < b.end ? -1 : a.end > b.end ? 1 : 0))[0];
        if (parent) {
          parent.children = parent.children || [];
          parent.children.push(item);
        } else {
          topLevel.push(item);
        }
      });
      setTimeline(topLevel);
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="min-h-screen bg-[#F2F3EF] text-ink font-body">
      <style>{`
        ${FONT_IMPORT}
        .text-ink { color:${INK}; }
        .font-display { font-family:'Space Grotesk', sans-serif; }
        .font-body { font-family:'Inter', sans-serif; }
        .font-mono { font-family:'IBM Plex Mono', monospace; }
      `}</style>

      {/* NAV */}
      <div className="sticky top-0 z-20 backdrop-blur bg-[#F2F3EF]/90 border-b border-black/10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href={PROFILE_URL} className="font-display font-semibold tracking-tight">Ned Yuen</a>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs px-3 py-1.5 rounded-full text-white" style={{ background: ACCENT }}>Career Profile</span>
            <a href={EXPLORER_URL} className="font-mono text-xs px-3 py-1.5 rounded-full border border-black/15 text-black/60 hover:border-black/30">Achievement Explorer</a>
            <a href={INTERVIEW_URL} className="font-mono text-xs px-3 py-1.5 rounded-full border border-black/15 text-black/60 hover:border-black/30">Interview Mode</a>
          </div>
        </div>
      </div>

      {/* HERO / CAREER PROFILE */}
      <header className="max-w-6xl mx-auto px-6 pt-14 pb-10">
        <div className="font-mono text-xs tracking-widest uppercase mb-3" style={{ color: ACCENT }}>Professional Summary</div>
        <h1 className="font-display text-4xl md:text-5xl font-semibold leading-[1.05] tracking-tight max-w-2xl">
          Senior Strategy and Transformation Lead — driving operational efficiency through AI, Product &amp; Program Delivery.
        </h1>
        <div className="mt-6 flex flex-col sm:flex-row gap-6 sm:gap-8 items-start">
          <Headshot size={160} />
          <div className="space-y-3 max-w-xl min-w-0 text-left sm:order-first">
            {SUMMARY.map((s) => (
              <p key={s} className="text-sm text-black/70 leading-relaxed text-left">{s}</p>
            ))}
          </div>
        </div>

        <div className="mt-8 grid sm:grid-cols-3 gap-4">
          {Object.entries(CONTEXT).map(([k, vals]) => (
            <div key={k}>
              <div className="font-mono text-[10px] tracking-widest text-black/40 uppercase mb-2">{k}</div>
              <div className="flex flex-wrap gap-1.5">
                {vals.map((v) => <span key={v} className="text-[11px] font-mono bg-black/5 px-2 py-1 rounded">{v}</span>)}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 bg-white rounded-lg border border-black/10 p-4">
          <div className="font-mono text-[10px] tracking-widest text-black/40 uppercase mb-2">Roles I'm looking for</div>
          <div className="flex flex-wrap gap-2">
            {content.targetRoles.map((tr) => tr.label).map((r) => (
              <a key={r} href={explorerLink({ preset: r })} className="font-mono text-xs px-3 py-1.5 rounded-full border transition-colors" style={{ borderColor: ACCENT, color: ACCENT }}
                onMouseEnter={(e) => { e.currentTarget.style.background = ACCENT; e.currentTarget.style.color = "#fff"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = ACCENT; }}>{r}</a>
            ))}
          </div>
        </div>
      </header>

      {/* REASONS TO HIRE */}
      <section className="max-w-6xl mx-auto px-6 py-14 border-t border-black/10">
        <SectionHeader eyebrow="01 — Why Hire Me" title="Why should you hire me?" icon="target" />
        <div className="grid md:grid-cols-2 gap-x-10 gap-y-6">
          {content.reasons.map((r) => (
            <div key={r.id} className="flex gap-3">
              <div className="w-8 h-8 rounded-md flex items-center justify-center shrink-0" style={{ background: `${ACCENT}12` }}>
                <Icon name={r.icon} size={15} color={ACCENT} />
              </div>
              <div>
                <div className="font-display font-semibold text-sm">{r.title}</div>
                <div className="text-black/60 text-sm mt-1 leading-relaxed">{r.description}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ABOUT ME */}
      <section className="max-w-6xl mx-auto px-6 py-14 border-t border-black/10">
        <SectionHeader eyebrow="02 — Personality & Motivators" title="What am I like to work with?" icon="spark" />
        <div className="flex gap-2 mb-6">
          <button onClick={() => setAboutTab("personality")}
            className={`px-4 py-2 rounded-md text-sm font-mono border ${aboutTab === "personality" ? "text-white border-transparent" : "border-black/15 text-black/50"}`}
            style={aboutTab === "personality" ? { background: ACCENT } : {}}>Personality</button>
          <button onClick={() => setAboutTab("work_style")}
            className={`px-4 py-2 rounded-md text-sm font-mono border ${aboutTab === "work_style" ? "text-white border-transparent" : "border-black/15 text-black/50"}`}
            style={aboutTab === "work_style" ? { background: ACCENT } : {}}>Work Style</button>
        </div>
        {aboutTab === "work_style" && (
          <p className="text-sm text-black/50 mb-5">Ned enjoys doing pieces of work that allow him to:</p>
        )}
        <ul className="grid md:grid-cols-2 gap-x-8 gap-y-3">
          {content.about.filter((a) => a.kind === aboutTab).map((a) => (
            <li key={a.id} className="flex gap-3">
              <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0" style={{ background: `${ACCENT}12` }}>
                <Icon name={a.icon} size={14} color={ACCENT} />
              </div>
              <div className="text-sm text-black/70 leading-relaxed pt-0.5">{a.text}</div>
            </li>
          ))}
        </ul>
      </section>

      {/* EXPERTISE */}
      <section className="max-w-6xl mx-auto px-6 py-14 border-t border-black/10">
        <SectionHeader eyebrow="03 — Functional & Technical Depth" title="What are my areas of expertise?" icon="cube" />
        <p className="text-sm text-black/50 mb-6 max-w-xl">
          On paper, a Transformation Lead. In practice, working at the intersection of Strategy, Operations, Product, Data, Programming, Change, Finance, Management, AI and Consulting.
        </p>
        <div className="grid md:grid-cols-2 gap-4 mb-8">
          {content.expertise.map((f) => (
            <ExpertiseCard key={f.id} f={f} projects={projectsByCat[f.category] || []} />
          ))}
        </div>

        {content.domain.length > 0 && (
          <div className="mb-10">
            <div className="font-mono text-[10px] tracking-widest text-black/40 uppercase mb-3">Finance domain — Capital Markets exposure</div>
            <div className="grid md:grid-cols-3 gap-4">
              {content.domain.map((d) => (
                <div key={d.id} className="bg-white rounded-lg border border-black/10 p-5">
                  <div className="font-display font-semibold text-sm mb-3">{d.category}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(d.items || []).map((item) => (
                      <span key={item} className="text-[11px] font-mono px-2 py-0.5 rounded-md" style={{ background: `${ACCENT}12`, color: ACCENT }}>{item}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="font-mono text-[10px] tracking-widest text-black/40 uppercase mb-3">Technical toolkit</div>
        <div className="flex flex-wrap gap-1.5">
          {content.toolkit.map((k) => k.name).map((t) => (
            <a key={t} href={explorerLink({ q: t })} className="text-xs font-mono px-2.5 py-1 rounded-md border transition-colors" style={{ borderColor: ACCENT, color: ACCENT }}
              onMouseEnter={(e) => { e.currentTarget.style.background = ACCENT; e.currentTarget.style.color = "#fff"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = ACCENT; }}>{t}</a>
          ))}
        </div>
        <p className="text-[11px] text-black/40 mt-2">Click a skill to see the achievements that used it →</p>
      </section>

      {/* CAREER JOURNEY */}
      <section className="max-w-6xl mx-auto px-6 py-14 border-t border-black/10">
        <SectionHeader eyebrow="04 — Work History" title="What is my professional journey?" icon="chart" />
        <p className="text-[11px] text-black/40 mb-2">Click a company or role below to explore its evidence →</p>

        <div>
          {timeline.length === 0 && <p className="text-sm text-black/40 font-mono">Loading timeline…</p>}
          {timeline.map((t, i) => (
            <div key={i} className="flex gap-6">
              <div className="font-mono text-xs text-black/40 w-24 shrink-0 pt-1 text-right">{t.years}</div>
              <div className="relative flex flex-col items-center w-4 shrink-0">
                <div className="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5" style={{ background: ACCENT }} />
                {i < timeline.length - 1 && <div className="w-px flex-1 mt-1" style={{ background: `${ACCENT}30` }} />}
              </div>
              <div className="flex-1 pb-6">
                <div className="font-display font-semibold text-sm">
                  <a href={explorerLink({ company: t.org, jobRole: t.role, groupBy: "role" })}
                    className="hover:underline underline-offset-2" style={{ color: INK }}>{t.role}</a>
                  {" · "}
                  <a href={explorerLink({ company: t.org, groupBy: "company" })}
                    className="hover:underline underline-offset-2" style={{ color: ACCENTS[t.org] }}>{t.org}</a>
                </div>
                {t.d && <div className="text-sm text-black/60 mt-1 leading-relaxed">{t.d}</div>}

                {t.children && t.children.length > 0 && (
                  <div className="mt-3 pl-4 space-y-3 border-l-2" style={{ borderColor: `${ACCENT}25` }}>
                    {t.children.map((c, ci) => (
                      <div key={ci}>
                        <div className="font-mono text-[11px] text-black/40">{c.years}</div>
                        <div className="font-display font-semibold text-xs">
                          <a href={explorerLink({ company: c.org, jobRole: c.role, groupBy: "role" })}
                            className="hover:underline underline-offset-2" style={{ color: INK }}>{c.role}</a>
                        </div>
                        {c.d && <div className="text-xs text-black/50 mt-0.5 leading-relaxed">{c.d}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* EDUCATION & QUALIFICATIONS */}
      <section className="max-w-6xl mx-auto px-6 py-14 border-t border-black/10">
        <SectionHeader eyebrow="05 — Education & Certifications" title="What are my qualifications?" icon="cap" />
        <div className="grid md:grid-cols-2 gap-10">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-black/40 uppercase mb-3 pb-2 border-b border-black/10">Education</div>
            <ul className="space-y-3">
              {content.education.map((e) => <EducationItem key={e.id} e={e} />)}
            </ul>
          </div>
          <div>
            <div className="font-mono text-[10px] tracking-widest text-black/40 uppercase mb-3 pb-2 border-b border-black/10">Certifications</div>
            <div className="grid grid-cols-2 gap-3">
              {content.certs.filter((q) => !q.hidden).map((q) => <CertCard key={q.id} q={q} />)}
            </div>
          </div>
        </div>
      </section>

      {/* AWARDS */}
      {awards.length > 0 && (
        <section className="max-w-6xl mx-auto px-6 py-14 border-t border-black/10">
          <SectionHeader eyebrow="06 — Awards" title="What recognition have I received?" icon="medal" />
          <div className="grid sm:grid-cols-2 gap-3 items-start">
            {awards.map((a) => <AwardCard key={a.id} a={a} />)}
          </div>
        </section>
      )}

      {/* TESTIMONIALS */}
      <section className="max-w-6xl mx-auto px-6 py-14 border-t border-black/10">
        <SectionHeader eyebrow="07 — Testimonials" title="What do people say about me?" icon="quote" />
        <div className="grid md:grid-cols-2 gap-5">
          {testimonials.map((t) => (
            <div key={t.id} className="bg-white rounded-lg border border-black/10 border-l-4 p-6" style={{ borderLeftColor: ACCENT }}>
              <Icon name="quote" size={26} color={`${ACCENT}45`} />
              <p className="text-sm text-black/70 italic leading-relaxed mt-2">{t.quote}</p>
              <div className="font-mono text-[11px] text-black/40 mt-4">— {t.source}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <footer className="max-w-6xl mx-auto px-6 py-16 border-t border-black/10">
        <div className="grid grid-cols-3 gap-3 mb-10">
          <a href={explorerLink({ type: "achievement" })} className="bg-white rounded-lg border border-black/10 p-5 text-center hover:border-black/25 transition-colors">
            <div className="font-display text-2xl font-semibold" style={{ color: ACCENT }}>{counts.achievements ?? "–"}</div>
            <div className="text-[11px] font-mono text-black/40 mt-1">Achievements</div>
          </a>
          <a href={explorerLink({ type: "award" })} className="bg-white rounded-lg border border-black/10 p-5 text-center hover:border-black/25 transition-colors">
            <div className="font-display text-2xl font-semibold" style={{ color: ACCENT }}>{counts.awards ?? "–"}</div>
            <div className="text-[11px] font-mono text-black/40 mt-1">Awards</div>
          </a>
          <a href={explorerLink({ type: "review" })} className="bg-white rounded-lg border border-black/10 p-5 text-center hover:border-black/25 transition-colors">
            <div className="font-display text-2xl font-semibold" style={{ color: ACCENT }}>{counts.reviews ?? "–"}</div>
            <div className="text-[11px] font-mono text-black/40 mt-1">Reviews</div>
          </a>
        </div>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="font-display text-2xl font-semibold">Want the receipts?</div>
            <p className="text-black/60 text-sm mt-2 max-w-md">
              Every claim above is backed by tagged, filterable evidence — 17 programs, achievements, awards and reviews, organised by company, role and project.
            </p>
          </div>
          <a href={EXPLORER_URL} className="font-mono text-sm px-5 py-3 rounded-full text-white text-center shrink-0" style={{ background: ACCENT }}>
            Browse the Achievement Explorer →
          </a>
        </div>
        <div className="flex items-center gap-5 mt-8 pt-8 border-t border-black/10">
          <a href="mailto:career@nedyuen.com" className="flex items-center gap-1.5 text-xs font-mono text-black/50 hover:text-black transition-colors">
            <Icon name="mail" size={14} color="currentColor" />Email
          </a>
          <a href="https://www.linkedin.com/in/nedyuen/" className="flex items-center gap-1.5 text-xs font-mono text-black/50 hover:text-black transition-colors">
            <Icon name="link" size={14} color="currentColor" />LinkedIn
          </a>
        </div>
      </footer>
    </div>
  );
}
