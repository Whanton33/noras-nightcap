// Add a name here, one string each, when the list arrives.
const VOTERS = [];

// Add a label here when a bottle photo is in public/bottles/.
const LABELS = [{ id: "01", src: "/bottles/01.jpg" }];

const OPEN = true;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type",
  "access-control-allow-methods": "POST,OPTIONS",
  "content-type": "application/json",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: CORS });
}

function allowed(password) {
  return String(password || "").trim().toLowerCase() === "bourbon";
}

export class VoteBook {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS ballots (
        name TEXT PRIMARY KEY,
        first_id TEXT NOT NULL,
        second_id TEXT NOT NULL,
        updated INTEGER NOT NULL
      )
    `);
  }

  tally() {
    const scores = Object.fromEntries(LABELS.map((label) => [label.id, 0]));
    const cursor = this.ctx.storage.sql.exec("SELECT first_id, second_id FROM ballots");
    for (const row of cursor) {
      if (scores[row.first_id] != null) scores[row.first_id] += 2;
      if (scores[row.second_id] != null) scores[row.second_id] += 1;
    }
    return LABELS.map((label) => ({ id: label.id, points: scores[label.id] }));
  }

  async fetch(request) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }
    if (!allowed(body.password)) return json({ ok: false }, 401);

    const url = new URL(request.url);
    if (url.pathname === "/api/session") {
      return json({ ok: true, voters: VOTERS, labels: LABELS, open: OPEN });
    }
    if (url.pathname === "/api/tally") {
      return json({ ok: true, tally: this.tally(), open: OPEN });
    }
    if (url.pathname === "/api/mine") {
      const name = String(body.name || "");
      let first = null;
      let second = null;
      const cursor = this.ctx.storage.sql.exec(
        "SELECT first_id, second_id FROM ballots WHERE name = ?",
        name,
      );
      for (const row of cursor) {
        first = row.first_id;
        second = row.second_id;
      }
      return json({ ok: true, first, second });
    }
    if (url.pathname === "/api/ballot") {
      if (!OPEN) return json({ ok: false }, 403);
      const name = String(body.name || "").trim();
      const first = String(body.first || "");
      const second = String(body.second || "");
      const ids = new Set(LABELS.map((label) => label.id));
      if (!VOTERS.includes(name) || first === second || !ids.has(first) || !ids.has(second)) {
        return json({ ok: false }, 400);
      }
      this.ctx.storage.sql.exec(
        `INSERT INTO ballots (name, first_id, second_id, updated) VALUES (?, ?, ?, ?)
         ON CONFLICT(name) DO UPDATE SET
           first_id = excluded.first_id,
           second_id = excluded.second_id,
           updated = excluded.updated`,
        name,
        first,
        second,
        Date.now(),
      );
      return json({ ok: true, tally: this.tally() });
    }
    return json({ ok: false }, 404);
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    const stub = env.VOTES.get(env.VOTES.idFromName("nightcap"));
    return stub.fetch(request);
  },
};
