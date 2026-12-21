import { useState, useRef, useEffect } from "react";

// Keep the conversation in sessionStorage so it survives navigating away (e.g. to the Explorer) and back.
// It is per-tab, gone when the tab closes, and deliberately cleared on a browser reload (checked once per document load).
const STORE_KEY = "interview.chat";
let savedChat = null;
(function loadSaved() {
  try {
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav?.type === "reload") { sessionStorage.removeItem(STORE_KEY); return; }
    savedChat = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null");
  } catch { savedChat = null; }
})();

const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');`;
const INK = "#1C2230";
const ACCENT = "#1F5C56";
const PROFILE_URL = "/";
const EXPLORER_URL = "/explorer";

const SAMPLE_QUESTIONS = [
  "What's your biggest achievement at JP Morgan?",
  "Why did you move from Operations into Transformation?",
  "What's your experience with AI and ML implementation?",
  "Tell me about a time you led without formal authority.",
];

// Minimal safe renderer: **bold**, [text](/relative-link). Nothing else is interpreted.
// Only same-site links are allowed: "/path", or a full URL on this site's own origin (converted to "/path").
function safeHref(url) {
  let u = url.trim().replace(/ /g, "%20");
  try {
    const parsed = new URL(u, window.location.origin);
    if (parsed.origin !== window.location.origin) return null;
    u = parsed.pathname + parsed.search + parsed.hash;
  } catch { return null; }
  return u.startsWith("/") ? u : null;
}

function renderInline(raw, keyBase) {
  // Models sometimes backslash-escape markdown characters (e.g. "\/explorer"); undo that first.
  const text = raw.replace(/\\(?=[\/\[\]()*_])/g, "");
  const parts = [];
  // [text](url) — url may contain spaces; **bold** may wrap a link, so bold content is rendered recursively.
  const re = /\[([^\]]+)\]\(([^)]+)\)|\*\*(.+?)\*\*/g;
  let last = 0, m, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const key = `${keyBase}-${i++}`;
    if (m[1]) {
      const href = safeHref(m[2]);
      parts.push(href
        ? <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2" style={{ color: ACCENT }}>{m[1]}</a>
        : m[1]);
    } else parts.push(<strong key={key}>{renderInline(m[3], key)}</strong>);
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function Message({ role, content, pending }) {
  const mine = role === "user";
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${mine ? "text-white" : "bg-white border border-black/10"}`}
        style={mine ? { background: ACCENT } : undefined}
      >
        {content ? content.split("\n").map((line, i) => <div key={i}>{line ? renderInline(line, i) : " "}</div>) : null}
        {pending && !content && (
          <span className="flex gap-0.5 text-black/40">
            <span className="dot">●</span>
            <span className="dot" style={{ animationDelay: "0.2s" }}>●</span>
            <span className="dot" style={{ animationDelay: "0.4s" }}>●</span>
          </span>
        )}
      </div>
    </div>
  );
}

export default function Interview() {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState(() => (Array.isArray(savedChat?.messages) ? savedChat.messages : []));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);
  const [name, setName] = useState(savedChat?.name || "");
  const [email, setEmail] = useState(savedChat?.email || "");
  const [company, setCompany] = useState(savedChat?.company || "");
  const [sessionId, setSessionId] = useState(() => savedChat?.sessionId || crypto.randomUUID());

  useEffect(() => {
    try {
      const saved = messages.filter((m) => m.content);
      if (!saved.length) sessionStorage.removeItem(STORE_KEY);
      else sessionStorage.setItem(STORE_KEY, JSON.stringify({ messages: saved, sessionId, name, email, company }));
    } catch { /* storage unavailable — chat just won't persist */ }
  }, [messages, sessionId, name, email, company]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, error]);

  async function ask(text) {
    const q = text.trim();
    if (!q || busy) return;
    setError("");
    setDraft("");
    const history = [...messages, { role: "user", content: q }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, sessionId, name: name.trim(), email: email.trim(), company: company.trim() }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "Something went wrong. Please try again.");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMessages([...history, { role: "assistant", content: acc }]);
      }
      if (!acc.trim()) throw new Error("No answer came back. Please try again.");
    } catch (e) {
      setMessages(history);
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const started = messages.length > 0;

  return (
    <div className="min-h-screen bg-[#F2F3EF] text-ink font-body flex flex-col">
      <style>{`
        ${FONT_IMPORT}
        .text-ink { color:${INK}; }
        .font-display { font-family:'Space Grotesk', sans-serif; }
        .font-body { font-family:'Inter', sans-serif; }
        .font-mono { font-family:'IBM Plex Mono', monospace; }
        @keyframes pulse-dot { 0%,100% { opacity:.3 } 50% { opacity:1 } }
        .dot { animation: pulse-dot 1.4s ease-in-out infinite; }
      `}</style>

      {/* NAV */}
      <div className="sticky top-0 z-20 backdrop-blur bg-[#F2F3EF]/90 border-b border-black/10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href={PROFILE_URL} className="font-display font-semibold tracking-tight">Ned Yuen</a>
          <div className="flex items-center gap-2">
            <a href={PROFILE_URL} className="font-mono text-xs px-3 py-1.5 rounded-full border border-black/15 text-black/60 hover:border-black/30">Career Profile</a>
            <a href={EXPLORER_URL} className="font-mono text-xs px-3 py-1.5 rounded-full border border-black/15 text-black/60 hover:border-black/30">Achievement Explorer</a>
            <span className="font-mono text-xs px-3 py-1.5 rounded-full text-white" style={{ background: ACCENT }}>Interview Mode</span>
          </div>
        </div>
      </div>

      {/* MAIN */}
      <main className="flex-1 flex flex-col px-6">
        <div className="max-w-2xl w-full mx-auto flex-1 flex flex-col py-10">
          {!started && (
            <div className="text-center mb-8">
              <div className="font-mono text-xs tracking-widest uppercase mb-4" style={{ color: ACCENT }}>InterviewNed.Now</div>
              <h1 className="font-display text-3xl md:text-4xl font-semibold leading-tight">Ask me anything about my career.</h1>
              <p className="text-black/60 text-sm mt-4 leading-relaxed max-w-md mx-auto">
                An AI assistant trained on this site's content — profile, achievements, reviews and CV — so you can
                interview me before you interview me. Answers come only from what's on record; for anything else, it'll say so.
              </p>
            </div>
          )}

          {!started && (
            <div className="mb-4 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
              <label className="block text-black/60">Your name <span className="text-black/35">(optional)</span>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. Alex" className="w-full text-sm rounded-md border border-black/15 bg-white px-2 py-1 outline-none focus:border-black/40" />
              </label>
              <label className="block text-black/60">Email <span className="text-black/35">(optional)</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} placeholder="you@company.com" className="w-full text-sm rounded-md border border-black/15 bg-white px-2 py-1 outline-none focus:border-black/40" />
              </label>
              <label className="block text-black/60">Company <span className="text-black/35">(optional)</span>
                <input value={company} onChange={(e) => setCompany(e.target.value)} maxLength={80} placeholder="e.g. Acme" className="w-full text-sm rounded-md border border-black/15 bg-white px-2 py-1 outline-none focus:border-black/40" />
              </label>
            </div>
          )}

          <div className="flex-1 space-y-3 pb-4">
            {messages.map((m, i) => (
              <Message key={i} role={m.role} content={m.content} pending={busy && i === messages.length - 1} />
            ))}
            {error && <div className="text-sm rounded-lg px-3 py-2 bg-red-50 text-red-800 border border-red-200">{error}</div>}
            <div ref={endRef} />
          </div>

          <div className="sticky bottom-0 pb-4 bg-gradient-to-t from-[#F2F3EF] via-[#F2F3EF] to-transparent pt-4">
            <div className="bg-white rounded-xl border border-black/10 p-4">
              {!started && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {SAMPLE_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => ask(q)}
                      disabled={busy}
                      className="text-[11px] font-mono px-2 py-1 rounded-md bg-black/5 text-black/60 hover:bg-black/10 text-left"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => { e.preventDefault(); ask(draft); }}
                className={`flex items-center gap-2 ${!started ? "border-t border-black/10 pt-3" : ""}`}
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={500}
                  placeholder="Ask a question about Ned's experience…"
                  className="flex-1 text-sm bg-transparent outline-none placeholder:text-black/30"
                />
                <button
                  type="submit"
                  disabled={busy || !draft.trim()}
                  className="font-mono text-xs px-3 py-1.5 rounded-full text-white disabled:opacity-40"
                  style={{ background: ACCENT }}
                >
                  {busy ? "…" : "Send"}
                </button>
              </form>
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-black/40">
              <span>AI assistant answering from Ned's records — may contain mistakes. Chats are logged so Ned can improve answers, and to follow up if you leave an email.</span>
              {started && !busy && (
                <button onClick={() => { setMessages([]); setError(""); setSessionId(crypto.randomUUID()); }} className="underline hover:text-black/70">New chat</button>
              )}
            </div>
            <div className="mt-4 flex items-center justify-center gap-3">
              <a href={PROFILE_URL} className="font-mono text-xs px-4 py-2 rounded-full border border-black/15 text-black/60 hover:border-black/30">← Back to Profile</a>
              <a href={EXPLORER_URL} className="font-mono text-xs px-4 py-2 rounded-full text-white" style={{ background: ACCENT }}>Browse Achievements →</a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
