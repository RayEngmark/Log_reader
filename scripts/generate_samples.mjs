// Generate a dummy logs tree for testing Log Reader.
// Usage:
//   node scripts/generate_samples.mjs [OUT_DIR]
// Default OUT_DIR: %USERPROFILE%\Documents\log-reader-samples

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";

const OUT = process.argv[2] ?? join(homedir(), "Documents", "log-reader-samples");

// Tiny deterministic PRNG so runs produce consistent but varied output.
function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}
const pick = (rand) => (arr) => arr[Math.floor(rand() * arr.length)];

function pad(n, w = 2) {
  return String(n).padStart(w, "0");
}

function fmtTs(d) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(
    d.getUTCDate(),
  )} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(
    d.getUTCSeconds(),
  )}.${pad(d.getUTCMilliseconds(), 3)}`;
}

function fmtIso(d) {
  return d.toISOString();
}

function fmtNginxTs(d) {
  const mon = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getUTCMonth()];
  return `${pad(d.getUTCDate())}/${mon}/${d.getUTCFullYear()}:${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} +0000`;
}

const SERVICES = ["acme.Server", "acme.Api", "acme.Db", "acme.Auth", "acme.Cache", "acme.Worker", "acme.Queue"];
const USERS = ["alice", "bob", "carol", "dave", "erin", "frank", "gina"];
const ROUTES = ["/api/users", "/api/orders", "/api/login", "/api/search", "/dashboard", "/health", "/api/orders/42", "/api/products"];
const UAS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36",
  "curl/8.4.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15",
  "PostmanRuntime/7.36",
  "python-requests/2.32.0",
];
const IPS = ["192.168.1.42", "10.0.0.5", "10.0.0.12", "203.0.113.7", "203.0.113.19", "198.51.100.4", "172.16.3.88"];

const STACK = [
  "java.lang.NullPointerException: \"order\" is null",
  "    at com.acme.OrderService.process(OrderService.java:118)",
  "    at com.acme.OrderController.post(OrderController.java:42)",
  "    at com.acme.ApiHandler.dispatch(ApiHandler.java:97)",
  "    at com.acme.server.Connection.run(Connection.java:214)",
  "    at java.base/java.util.concurrent.ThreadPoolExecutor.runWorker(ThreadPoolExecutor.java:1136)",
  "    at java.base/java.util.concurrent.ThreadPoolExecutor$Worker.run(ThreadPoolExecutor.java:635)",
  "    at java.base/java.lang.Thread.run(Thread.java:833)",
];

const DB_STACK = [
  "org.postgresql.util.PSQLException: ERROR: duplicate key value violates unique constraint \"orders_pkey\"",
  "  Detail: Key (id)=(4931) already exists.",
  "    at org.postgresql.core.v3.QueryExecutorImpl.receiveErrorResponse(QueryExecutorImpl.java:2675)",
  "    at org.postgresql.core.v3.QueryExecutorImpl.processResults(QueryExecutorImpl.java:2365)",
  "    at org.postgresql.core.v3.QueryExecutorImpl.execute(QueryExecutorImpl.java:355)",
  "    at org.postgresql.jdbc.PgStatement.executeInternal(PgStatement.java:490)",
];

// --- App log (Java-ish) ------------------------------------------------------
function genAppLog({ startIso, lineCount, seed, errorRate = 0.03, stacktraceRate = 0.3 }) {
  const rand = prng(seed);
  const p = pick(rand);
  const startMs = new Date(startIso).getTime();
  const lines = [];
  let ms = startMs;
  for (let i = 0; i < lineCount; i++) {
    ms += 40 + Math.floor(rand() * 300);
    const d = new Date(ms);
    const ts = fmtTs(d);
    const svc = p(SERVICES);
    const roll = rand();
    if (roll < errorRate) {
      const user = p(USERS);
      const route = p(ROUTES);
      lines.push(`${ts} [req-${100 + (i % 900)}] ERROR com.${svc} - Failed to process POST ${route} user=${user}`);
      if (rand() < stacktraceRate) {
        for (const s of STACK) lines.push(s);
      }
    } else if (roll < errorRate + 0.08) {
      lines.push(`${ts} [worker-${1 + (i % 8)}] WARN  com.${svc} - ${p([
        "Slow query detected 812ms",
        "Cache miss rate 42% exceeds threshold 30%",
        "Connection pool at 90% capacity",
        "Retrying upstream call after 502",
      ])}`);
    } else if (roll < 0.85) {
      const user = p(USERS);
      const route = p(ROUTES);
      const status = p([200, 200, 200, 201, 204, 301, 404]);
      const dur = Math.floor(5 + rand() * 200);
      lines.push(`${ts} [req-${100 + (i % 900)}] INFO  com.${svc} - ${p(["GET","POST","PUT","DELETE"])} ${route} -> ${status} (${dur}ms) user=${user}`);
    } else {
      lines.push(`${ts} [worker-${1 + (i % 8)}] DEBUG com.${svc} - ${p([
        "Token validated for user=" + p(USERS),
        "Query planned: Seq Scan on orders",
        "Heartbeat ok leader=node-02",
        "Scheduled job 'refresh-cache' running",
      ])}`);
    }
  }
  return lines.join("\r\n") + "\r\n";
}

// --- Nginx access ------------------------------------------------------------
function genNginxAccess({ startIso, lineCount, seed }) {
  const rand = prng(seed);
  const p = pick(rand);
  const startMs = new Date(startIso).getTime();
  const lines = [];
  let ms = startMs;
  for (let i = 0; i < lineCount; i++) {
    ms += 30 + Math.floor(rand() * 800);
    const d = new Date(ms);
    const ip = p(IPS);
    const user = rand() < 0.2 ? p(USERS) : "-";
    const method = p(["GET","GET","GET","POST","POST","PUT","DELETE"]);
    const route = p(ROUTES);
    const proto = p(["HTTP/1.1","HTTP/2.0"]);
    const status = p([200,200,200,200,204,301,302,400,401,404,500,502]);
    const bytes = Math.floor(80 + rand() * 60000);
    const referer = rand() < 0.5 ? "https://example.com/" : "-";
    const ua = p(UAS);
    lines.push(`${ip} - ${user} [${fmtNginxTs(d)}] "${method} ${route} ${proto}" ${status} ${bytes} "${referer}" "${ua}"`);
  }
  return lines.join("\n") + "\n";
}

// --- Nginx error -------------------------------------------------------------
function genNginxError({ startIso, lineCount, seed }) {
  const rand = prng(seed);
  const p = pick(rand);
  const startMs = new Date(startIso).getTime();
  const lines = [];
  let ms = startMs;
  for (let i = 0; i < lineCount; i++) {
    ms += 2000 + Math.floor(rand() * 20000);
    const d = new Date(ms);
    const ts = `${d.getUTCFullYear()}/${pad(d.getUTCMonth()+1)}/${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
    const level = p(["error","error","warn","notice"]);
    const msg = p([
      `*${Math.floor(rand()*9999)} open() "/var/www/html${p(ROUTES)}" failed (2: No such file or directory)`,
      `*${Math.floor(rand()*9999)} upstream timed out (110: Connection timed out) while connecting to upstream`,
      `*${Math.floor(rand()*9999)} client intended to send too large body: ${Math.floor(rand()*20)+1} bytes`,
      `SSL_do_handshake() failed (SSL: error:0A000410:SSL routines::sslv3 alert handshake failure)`,
    ]);
    lines.push(`${ts} [${level}] 12345#0: ${msg}`);
  }
  return lines.join("\n") + "\n";
}

// --- Postgres DB log ---------------------------------------------------------
function genDbLog({ startIso, lineCount, seed }) {
  const rand = prng(seed);
  const p = pick(rand);
  const startMs = new Date(startIso).getTime();
  const lines = [];
  let ms = startMs;
  lines.push(`${fmtTs(new Date(ms))} UTC LOG:  database system is ready to accept connections`);
  for (let i = 0; i < lineCount; i++) {
    ms += 50 + Math.floor(rand() * 600);
    const d = new Date(ms);
    const ts = fmtTs(d) + " UTC";
    const roll = rand();
    if (roll < 0.03) {
      lines.push(`${ts} ERROR:  duplicate key value violates unique constraint "orders_pkey"`);
      for (const s of DB_STACK) lines.push(s);
    } else if (roll < 0.10) {
      const q = p([
        "SELECT * FROM orders WHERE user_id = $1",
        "UPDATE sessions SET last_seen = now() WHERE id = $1",
        "INSERT INTO events (ts, user_id, kind, payload) VALUES ($1,$2,$3,$4)",
      ]);
      const dur = 600 + Math.floor(rand() * 1200);
      lines.push(`${ts} WARNING:  slow query (${dur}ms): ${q}`);
    } else if (roll < 0.25) {
      lines.push(`${ts} NOTICE:  autovacuum: processing "public.${p(["orders","users","events","sessions"])}"`);
    } else {
      lines.push(`${ts} LOG:  ${p([
        "connection authorized: user=" + p(USERS) + " database=app",
        "disconnection: session time: 0:00:00.0" + Math.floor(rand()*9) + " user=" + p(USERS),
        "checkpoint starting: time",
        "checkpoint complete: wrote 42 buffers (0.3%)",
      ])}`);
    }
  }
  return lines.join("\n") + "\n";
}

// --- Client (desktop / mobile) JSON-ish structured logs ----------------------
function genClientLog({ startIso, lineCount, seed, platform }) {
  const rand = prng(seed);
  const p = pick(rand);
  const startMs = new Date(startIso).getTime();
  const lines = [];
  let ms = startMs;
  for (let i = 0; i < lineCount; i++) {
    ms += 25 + Math.floor(rand() * 500);
    const d = new Date(ms);
    const ts = fmtIso(d);
    const level = p(["INFO","INFO","INFO","DEBUG","DEBUG","WARN","ERROR"]);
    const mod = p(["App","Network","Auth","Sync","UI","Store"]);
    let msg;
    if (level === "ERROR") {
      msg = p([
        "failed to upload batch: NetworkError: Failed to fetch",
        "render crashed: TypeError: Cannot read properties of undefined (reading 'length')",
        "auth token expired; re-authenticating",
      ]);
    } else if (level === "WARN") {
      msg = p([
        "retrying request after 502",
        "cache quota 92% full, evicting",
        "clock skew detected: " + Math.floor(rand()*4000) + " ms",
      ]);
    } else if (level === "DEBUG") {
      msg = p([
        "fetching GET " + p(ROUTES),
        "cache hit key=" + p(["user:42","session:abc","orders:recent"]),
        "queue depth=" + Math.floor(rand()*8),
      ]);
    } else {
      msg = p([
        `session started sessionId=${Math.random().toString(36).slice(2,10)} platform=${platform}`,
        "logged in user=" + p(USERS),
        "opened screen=" + p(["home","settings","orders","profile","search"]),
      ]);
    }
    lines.push(`[${ts}] ${level.padEnd(5)} ${mod}: ${msg}`);
  }
  return lines.join("\n") + "\n";
}

async function writeTree() {
  await mkdir(OUT, { recursive: true });
  const specs = [
    { dir: "production/2026-04-22", name: "app.log", type: "app", startIso: "2026-04-22T08:00:00Z", lines: 3500, seed: 101 },
    { dir: "production/2026-04-22", name: "nginx-access.log", type: "access", startIso: "2026-04-22T08:00:00Z", lines: 6000, seed: 102 },
    { dir: "production/2026-04-22", name: "nginx-error.log", type: "nginx-error", startIso: "2026-04-22T08:00:00Z", lines: 120, seed: 103 },

    { dir: "production/2026-04-23", name: "app.log", type: "app", startIso: "2026-04-23T07:30:00Z", lines: 4200, seed: 201 },
    { dir: "production/2026-04-23", name: "nginx-access.log", type: "access", startIso: "2026-04-23T07:30:00Z", lines: 7500, seed: 202 },
    { dir: "production/2026-04-23", name: "db.log", type: "db", startIso: "2026-04-23T07:30:00Z", lines: 2200, seed: 203 },

    { dir: "production/2026-04-24", name: "app.log", type: "app", startIso: "2026-04-24T08:15:00Z", lines: 6500, seed: 301, errorRate: 0.06, stacktraceRate: 0.6 },
    { dir: "production/2026-04-24", name: "nginx-access.log", type: "access", startIso: "2026-04-24T08:15:00Z", lines: 8500, seed: 302 },
    { dir: "production/2026-04-24", name: "db.log", type: "db", startIso: "2026-04-24T08:15:00Z", lines: 3200, seed: 303 },

    { dir: "staging", name: "app.log", type: "app", startIso: "2026-04-24T10:00:00Z", lines: 1800, seed: 401 },
    { dir: "staging", name: "app-2026-04-20.log", type: "app", startIso: "2026-04-20T09:00:00Z", lines: 2200, seed: 402 },

    { dir: "client", name: "desktop-2026-04-24.log", type: "client", startIso: "2026-04-24T07:55:00Z", lines: 1400, seed: 501, platform: "desktop" },
    { dir: "client", name: "mobile-2026-04-24.log", type: "client", startIso: "2026-04-24T07:40:00Z", lines: 1600, seed: 502, platform: "ios" },

    { dir: "archive", name: "old-app.txt", type: "app", startIso: "2025-11-03T06:00:00Z", lines: 500, seed: 601 },
  ];

  for (const s of specs) {
    const dirPath = join(OUT, s.dir);
    await mkdir(dirPath, { recursive: true });
    const fpath = join(dirPath, s.name);
    let content;
    switch (s.type) {
      case "app":
        content = genAppLog({ startIso: s.startIso, lineCount: s.lines, seed: s.seed, errorRate: s.errorRate ?? 0.03, stacktraceRate: s.stacktraceRate ?? 0.3 });
        break;
      case "access":
        content = genNginxAccess({ startIso: s.startIso, lineCount: s.lines, seed: s.seed });
        break;
      case "nginx-error":
        content = genNginxError({ startIso: s.startIso, lineCount: s.lines, seed: s.seed });
        break;
      case "db":
        content = genDbLog({ startIso: s.startIso, lineCount: s.lines, seed: s.seed });
        break;
      case "client":
        content = genClientLog({ startIso: s.startIso, lineCount: s.lines, seed: s.seed, platform: s.platform });
        break;
      default:
        content = "";
    }
    await writeFile(fpath, content, "utf8");
    console.log(`wrote ${fpath} (${content.length.toLocaleString()} bytes)`);
  }

  const readme = [
    "Log Reader — Sample Logs",
    "",
    "Generated fixtures for exercising the Log Reader app.",
    "",
    "Folders:",
    "  production/<date>/   — server-side logs: app (Java-ish), nginx access/error, postgres",
    "  staging/             — smaller staging-env logs",
    "  client/              — desktop + mobile client structured logs",
    "  archive/             — older .txt-style archive log",
    "",
    "Open Log Reader, click 'Open Folder…', and pick this folder.",
    "Try:",
    "  1. Click production/2026-04-24/app.log — expect ~6,500 lines with ERROR + stacktraces.",
    "  2. Search regex:  ERROR.*Failed",
    "  3. Add a filter:  Include /ERROR/, Exclude /uuid=[a-f0-9-]+/",
    "  4. Toggle severity levels in the right panel.",
    "",
  ].join("\r\n");
  await writeFile(join(OUT, "README.txt"), readme, "utf8");
  console.log(`\nDone. Sample tree at: ${OUT}`);
}

writeTree().catch((err) => {
  console.error(err);
  process.exit(1);
});
