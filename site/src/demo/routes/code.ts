// The sample code folder: its files, the scan and the fixes to approve or undo.
import type { ChangeStatus } from "@/shared/types/api";
import { CODE_FILES, FIXES, LINKED, SCAN, SCANNERS } from "../data/code";
import { PROJECT } from "../data/projects";
import { newId } from "../data/time";
import { db } from "../db";
import { DemoError, off, route, wait } from "../router";

const SCAN_MS = 1800;
const WRITER_MS = 900;

function runScan() {
  db.scan = {
    ...SCAN,
    id: newId(),
    status: "running",
    findings: [],
    counts: { high: 0, medium: 0, low: 0 },
  };
  setTimeout(() => {
    db.scan = { ...SCAN, id: db.scan.id, started_at: new Date().toISOString() };
  }, SCAN_MS);
  return db.scan;
}

async function proposeFix(findingId: string) {
  const fix = FIXES[findingId];
  if (!fix) throw new DemoError("The demo has no fix for this one.");
  await wait(WRITER_MS);
  const id = newId();
  const changes = fix.changes.map((change) => ({
    ...change,
    id: `${id}-${change.id}`,
  }));
  const set = { ...fix, id, created_at: new Date().toISOString(), changes };
  db.changeSets = [set, ...db.changeSets];
  return set;
}

function markChange(changeId: string, status: ChangeStatus) {
  db.changeSets = db.changeSets.map((set) => ({
    ...set,
    changes: set.changes.map((c) => (c.id === changeId ? { ...c, status } : c)),
  }));
  return db.changeSets
    .flatMap((set) => set.changes)
    .find((c) => c.id === changeId);
}

const isShop = (id: string | undefined) => id === PROJECT.shop;
export const CODE_ROUTES = [
  route("GET", "/folders/:id/workspace", ({ params: [id] }) =>
    isShop(id) ? LINKED : null,
  ),
  route(
    "PUT",
    "/folders/:id/workspace",
    off(
      "The demo can't open folders on your computer. The project “Online shop” has a sample one.",
    ),
  ),
  route("POST", "/folders/:id/workspace/sync", () => null),
  route("GET", "/folders/:id/workspace/files", ({ params: [id] }) =>
    isShop(id) ? CODE_FILES : [],
  ),
  route("GET", "/folders/:id/changes", ({ params: [id] }) =>
    isShop(id) ? db.changeSets : [],
  ),
  route(
    "POST",
    "/folders/:id/changes",
    off(
      "The demo has no AI to write changes. Open Problems and press “Fix this” to see one.",
    ),
  ),
  route("POST", "/changes/:id/apply", ({ params: [id = ""] }) =>
    markChange(id, "applied"),
  ),
  route("POST", "/changes/:id/reject", ({ params: [id = ""] }) =>
    markChange(id, "rejected"),
  ),
  route("POST", "/changes/:id/undo", ({ params: [id = ""] }) =>
    markChange(id, "undone"),
  ),
  route("GET", "/scanners", () => SCANNERS),
  route("GET", "/folders/:id/scans/latest", ({ params: [id] }) =>
    isShop(id) ? db.scan : null,
  ),
  route("POST", "/folders/:id/scans", runScan),
  route("POST", "/folders/:id/security-data", () => SCANNERS),
  route("POST", "/findings/:id/fix", ({ params: [id = ""] }) => proposeFix(id)),
];
