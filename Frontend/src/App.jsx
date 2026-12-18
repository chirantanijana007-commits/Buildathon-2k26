import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { SAMPLE_EVENTS, SAMPLE_RESOURCES } from "./sample";

const EVENT_CATS = ["Tech", "Workshop", "Career", "Cultural", "Sports"];
const RES_CATS = ["Computer Science", "Web Dev", "Data and AI", "Design", "Soft Skills", "Career"];

const EVENT_FIELDS = [
  { name: "title", label: "Event name", required: true },
  { name: "category", label: "Category", options: EVENT_CATS, required: true },
  { name: "date", label: "Date", type: "date", required: true },
  { name: "venue", label: "Venue", required: true },
  { name: "description", label: "What is it about?", type: "textarea", required: true },
  { name: "organiser_name", label: "Organiser or club", required: true },
  { name: "organiser_contact", label: "Organiser email or WhatsApp number", required: true },
  { name: "link", label: "Registration link (optional)", type: "url" },
];
const RES_FIELDS = [
  { name: "title", label: "Title", required: true },
  { name: "url", label: "Link", type: "url", required: true },
  { name: "category", label: "Skill area", options: RES_CATS, required: true },
  { name: "description", label: "Why is it worth a student's time?", type: "textarea", required: true },
  { name: "posted_by", label: "Your name", required: true },
];

function contactHref(c = "") {
  if (c.includes("@")) return `mailto:${c}`;
  const digits = c.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : null;
}
const when = (d) => {
  const dt = new Date(d);
  return { day: dt.getDate(), mon: dt.toLocaleString("en-IN", { month: "short" }), full: dt.toLocaleDateString("en-IN", { weekday: "long" }) };
};

function Form({ title, fields, onSubmit, onClose }) {
  const [v, setV] = useState({});
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const submit = (e) => { e.preventDefault(); onSubmit(v); onClose(); };
  return (
    <div className="overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{title}</h2>
        {fields.map((f) => (
          <label key={f.name}>
            {f.label}
            {f.options ? (
              <select required={f.required} value={v[f.name] || ""} onChange={set(f.name)}>
                <option value="">Choose one</option>
                {f.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : f.type === "textarea" ? (
              <textarea rows="3" required={f.required} value={v[f.name] || ""} onChange={set(f.name)} />
            ) : (
              <input type={f.type || "text"} required={f.required} value={v[f.name] || ""} onChange={set(f.name)} />
            )}
          </label>
        ))}
        <div className="row">
          <button type="button" className="ghost" onClick={onClose}>Cancel</button>
          <button className="btn">Publish</button>
        </div>
      </form>
    </div>
  );
}

function EventCard({ e }) {
  const t = when(e.date);
  const href = contactHref(e.organiser_contact);
  return (
    <article className="event">
      <div className="date"><b>{t.day}</b><span>{t.mon}</span></div>
      <div className="body">
        <p className="meta">{t.full}, {e.venue} &middot; {e.category}</p>
        <h3>{e.title}</h3>
        <p>{e.description}</p>
        <div className="actions">
          {e.link && <a className="btn" href={e.link} target="_blank" rel="noreferrer">Register</a>}
          {href && <a className="ghost" href={href} target="_blank" rel="noreferrer">Contact {e.organiser_name}</a>}
        </div>
      </div>
    </article>
  );
}

function ResourceRow({ r, onUpvote }) {
  return (
    <article className="resource">
      <button className="vote" onClick={() => onUpvote(r.id)} aria-label={`Upvote ${r.title}`}>
        <span>&#9650;</span><b>{r.upvotes}</b>
      </button>
      <div>
        <p className="meta">{r.category} &middot; shared by {r.posted_by}</p>
        <h3><a href={r.url} target="_blank" rel="noreferrer">{r.title}</a></h3>
        <p>{r.description}</p>
      </div>
    </article>
  );
}

export default function App() {
  const [tab, setTab] = useState("events");
  const [events, setEvents] = useState([]);
  const [resources, setResources] = useState([]);
  const [demo, setDemo] = useState(false);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [form, setForm] = useState(null);

  useEffect(() => {
    Promise.all([api.events(), api.resources()])
      .then(([e, r]) => { setEvents(e); setResources(r); })
      .catch(() => { setDemo(true); setEvents(SAMPLE_EVENTS); setResources(SAMPLE_RESOURCES); });
  }, []);
  useEffect(() => setCat("All"), [tab]);

  const isEvents = tab === "events";
  const cats = isEvents ? EVENT_CATS : RES_CATS;
  const shown = useMemo(() => {
    const list = (isEvents ? events : resources).filter((i) =>
      (cat === "All" || i.category === cat) &&
      `${i.title} ${i.description} ${i.category}`.toLowerCase().includes(q.toLowerCase()));
    return isEvents
      ? [...list].sort((a, b) => new Date(a.date) - new Date(b.date))
      : [...list].sort((a, b) => b.upvotes - a.upvotes);
  }, [isEvents, events, resources, cat, q]);

  const addEvent = async (d) => {
    const saved = demo ? { ...d, id: Date.now() } : await api.addEvent(d);
    setEvents((p) => [saved, ...p]);
  };
  const addResource = async (d) => {
    const body = { ...d, upvotes: 0 };
    const saved = demo ? { ...body, id: Date.now() } : await api.addResource(body);
    setResources((p) => [saved, ...p]);
  };
  const upvote = async (id) => {
    if (!demo) await api.upvote(id).catch(() => {});
    setResources((p) => p.map((r) => (r.id === id ? { ...r, upvotes: r.upvotes + 1 } : r)));
  };

  return (
    <>
      <header className="top">
        <span className="logo">CampusLoop</span>
        <nav>
          <button className={isEvents ? "on" : ""} onClick={() => setTab("events")}>Events</button>
          <button className={!isEvents ? "on" : ""} onClick={() => setTab("resources")}>Skills and courses</button>
        </nav>
      </header>

      <main>
        <section className="hero">
          <h1>{isEvents ? "What's happening on campus" : "What to learn to be future ready"}</h1>
          <p>{isEvents
            ? "Find events, register, and message the organisers directly."
            : "Courses, tools and links that students recommend. Upvote the ones that helped you."}</p>
        </section>

        {demo && <p className="notice">Backend not connected, so you are seeing sample data. Start FastAPI to load real data.</p>}

        <div className="bar">
          <input placeholder={isEvents ? "Search events" : "Search skills and courses"} value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn" onClick={() => setForm(isEvents ? "event" : "resource")}>
            {isEvents ? "Post an event" : "Share a resource"}
          </button>
        </div>
        <div className="chips">
          {["All", ...cats].map((c) => (
            <button key={c} className={c === cat ? "chip on" : "chip"} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>

        <div className="list">
          {shown.length === 0 && <p className="empty">Nothing matches yet. {isEvents ? "Post the first event in this category." : "Share the first resource in this area."}</p>}
          {isEvents
            ? shown.map((e) => <EventCard key={e.id} e={e} />)
            : shown.map((r) => <ResourceRow key={r.id} r={r} onUpvote={upvote} />)}
        </div>
      </main>

      {form === "event" && <Form title="Post an event" fields={EVENT_FIELDS} onSubmit={addEvent} onClose={() => setForm(null)} />}
      {form === "resource" && <Form title="Share a resource" fields={RES_FIELDS} onSubmit={addResource} onClose={() => setForm(null)} />}
    </>
  );
}