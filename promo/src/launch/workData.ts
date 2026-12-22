// Sample data (all fictional) for the documents, project and code scenes.
import type { ChangeSet, DocTemplate, FileChange, FolderFile, LinkedFolder, Note, Scan } from "@/shared/types/api";
import type { Route } from "../app/fakeBackend";

const at = (day: number, hour = 9) => new Date(2026, 3, day, hour).toISOString();
export const PROJECT = { launch: "l-launch", hiring: "l-hiring", shop: "l-shop" } as const;

// ---- Word templates ----
const TEMPLATES: DocTemplate[] = [
  { id: "wt-1", name: "Monthly report", fields: ["Month", "Team", "New clients", "Top result", "Next step", "Prepared by"], created_at: at(2) },
  { id: "wt-2", name: "Leave request", fields: ["Name", "Dates", "Reason"], created_at: at(2) },
  { id: "wt-3", name: "Meeting invite", fields: ["Topic", "Date", "Place"], created_at: at(3) },
];
export const REQUEST = "April report for the Sales team: 14 new clients, best month so far. Next, hire two people. By Maya Cruz.";
export const FILLED: [field: string, value: string][] = [
  ["Month", "April 2026"], ["Team", "Sales"], ["New clients", "14"],
  ["Top result", "Best month so far"], ["Next step", "Hire two people"], ["Prepared by", "Maya Cruz"],
];

// ---- project notes ----
const note = (id: string, title: string, body: string, day: number): Note => ({ id, project_id: PROJECT.launch, title, body, created_at: at(day), updated_at: at(day, 11) });
const NOTES = [
  note("wn-1", "Launch day plan", "## Before 9:00\n- Prices are updated\n- The announcement email is ready\n\n## At launch\n1. Send the email\n2. Post on the website\n3. Watch the first orders\n\n**Decided:** Maya answers customers on the first day.", 27),
  note("wn-2", "Ideas for the video", "- Keep it short", 26),
  note("wn-3", "Questions from customers", "- When does it ship?", 25),
];

// ---- code folder ----
const LINKED: LinkedFolder = { path: "D:\\Projects\\online-shop", linked_at: at(20), indexed_at: at(28, 8), skipped: 3, total: 42, ready: 42, failed: 0 };
const codeFile = (path: string, kb: number): FolderFile => ({ id: `wf-${path}`, path, size_bytes: kb * 1024, status: "ready", editable: true, error_msg: null });
const CODE_FILES = [
  codeFile("app.py", 6), codeFile("config/settings.py", 2), codeFile("shop/orders.py", 9), codeFile("shop/products.py", 7),
  codeFile("shop/templates/order.html", 4), codeFile("requirements.txt", 1),
];
const SCAN: Scan = {
  id: "ws-1", started_at: at(28, 8), status: "done", scanners: ["bandit", "semgrep", "gitleaks", "osv-scanner"], notes: [],
  counts: { high: 0, medium: 1, low: 1 },
  findings: [
    { id: "wp-1", scanner: "bandit", rule: "B608", severity: "medium", path: "shop/orders.py", line: 41, title: "A database query is built from typed text", detail: "", fix_hint: "", explanation: "The query pastes in what someone typed. A crafted email could read other customers' orders. Passing the value separately keeps typed text as plain text.", can_fix: true },
    { id: "wp-2", scanner: "osv-scanner", rule: "PYSEC", severity: "low", path: "requirements.txt", line: 3, title: "An old library has a known problem", detail: "", fix_hint: "", explanation: "A newer version of this library fixes it.", can_fix: true },
  ],
};
/** The fix the model proposes, before and after it is approved. */
export const fixAs = (status: FileChange["status"]): ChangeSet[] => [
  {
    id: "wc-1", request: "Fix the database query", created_at: at(28, 8),
    summary: "Passes the email as a value, so typed text can't change the query.",
    changes: [{
      id: "wc-1a", path: "shop/orders.py", status, added: 1, removed: 1,
      diff: ["@@ -39,4 +39,4 @@", " def orders_for(email):", "     cur = db.cursor()", "-    cur.execute(f\"SELECT * FROM orders WHERE email = '{email}'\")", "+    cur.execute(\"SELECT * FROM orders WHERE email = ?\", (email,))", "     return cur.fetchall()"],
    }],
  },
];
/** What the code folder's change list shows now; the app refetches it. */
export const changesNow = { sets: fixAs("proposed") };

export const WORK_ROUTES: Route[] = [
  ["GET", /^\/templates$/, () => TEMPLATES],
  ["GET", /^\/templates\/[^/]+\/text$/, () => ({ paragraphs: ["Monthly report"] })],
  ["GET", /^\/letters$/, () => []],
  ["GET", /^\/folders\/l-launch\/notes$/, () => NOTES],
  ["GET", /^\/folders\/l-shop\/workspace$/, () => LINKED],
  ["GET", /^\/folders\/l-shop\/workspace\/files$/, () => CODE_FILES],
  ["GET", /^\/folders\/l-shop\/changes$/, () => changesNow.sets],
  ["GET", /^\/folders\/l-shop\/scans\/latest$/, () => SCAN],
  ["POST", /^\/findings\/[^/]+\/fix$/, () => changesNow.sets[0]],
];
