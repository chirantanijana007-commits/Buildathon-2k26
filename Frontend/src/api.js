const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function req(path, opts = {}) {
  const res = await fetch(BASE + path, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export const api = {
  events: () => req("/events/"),
  addEvent: (d) => req("/events/", { method: "POST", body: JSON.stringify(d) }),
  resources: () => req("/resources/"),
  addResource: (d) => req("/resources/", { method: "POST", body: JSON.stringify(d) }),
  upvote: (id) => req(`/resources/${id}/upvote`, { method: "POST" }),
};