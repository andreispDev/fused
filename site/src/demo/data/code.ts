// The sample code folder: its files, the scan report and the fixes the demo "proposes".
import type {
  ChangeSet,
  FolderFile,
  LinkedFolder,
  Scan,
  Scanners,
} from "@/shared/types/api";
import { at } from "./time";

const codeFile = (path: string, kb: number): FolderFile => ({
  id: `code-${path}`,
  path,
  size_bytes: kb * 1024,
  status: "ready",
  editable: true,
  error_msg: null,
});
export const CODE_FILES = [
  codeFile("app.py", 6),
  codeFile("config/settings.py", 2),
  codeFile("shop/orders.py", 9),
  codeFile("shop/products.py", 7),
  codeFile("shop/templates/order.html", 4),
  codeFile("requirements.txt", 1),
];
export const LINKED: LinkedFolder = {
  path: "D:\\Projects\\online-shop",
  linked_at: at(-8),
  indexed_at: at(0, 8),
  skipped: 3,
  total: CODE_FILES.length,
  ready: CODE_FILES.length,
  failed: 0,
};

const scanner = (name: string, purpose: string) => ({
  name,
  purpose,
  ready: true,
  missing: null,
});
export const SCANNERS: Scanners = {
  can_download: false,
  scanners: [
    scanner("Bandit", "Python security problems"),
    scanner("Semgrep", "Code patterns that often cause bugs"),
    scanner("gitleaks", "Passwords and keys written in files"),
    scanner("OSV-Scanner", "Libraries with known vulnerabilities"),
  ],
};

const FINDING = { detail: "", fix_hint: "", can_fix: true };
export const SCAN: Scan = {
  id: "s-1",
  started_at: at(0, 8),
  status: "done",
  scanners: ["bandit", "semgrep", "gitleaks", "osv-scanner"],
  notes: [],
  counts: { high: 0, medium: 1, low: 1 },
  findings: [
    {
      ...FINDING,
      id: "query",
      scanner: "bandit",
      rule: "B608",
      severity: "medium",
      path: "shop/orders.py",
      line: 41,
      title: "A database query is built from typed text",
      explanation:
        "The query pastes in what someone typed. A crafted email could read other customers' orders. Passing the value separately keeps typed text as plain text.",
    },
    {
      ...FINDING,
      id: "library",
      scanner: "osv-scanner",
      rule: "outdated-library",
      severity: "low",
      path: "requirements.txt",
      line: 3,
      title: "An old library has a known problem",
      explanation: "A newer version of this library fixes it.",
    },
  ],
};

/** The prepared fix of each finding above. */
export const FIXES: Record<string, Omit<ChangeSet, "id" | "created_at">> = {
  query: {
    request: "Fix the database query",
    summary:
      "Passes the email as a value, so typed text can't change the query.",
    changes: [
      {
        id: "query-change",
        path: "shop/orders.py",
        status: "proposed",
        added: 1,
        removed: 1,
        diff: [
          "@@ -39,4 +39,4 @@",
          " def orders_for(email):",
          "     cur = db.cursor()",
          "-    cur.execute(f\"SELECT * FROM orders WHERE email = '{email}'\")",
          '+    cur.execute("SELECT * FROM orders WHERE email = ?", (email,))',
          "     return cur.fetchall()",
        ],
      },
    ],
  },
  library: {
    request: "Update the old library",
    summary: "Moves the library to the version with the fix.",
    changes: [
      {
        id: "library-change",
        path: "requirements.txt",
        status: "proposed",
        added: 1,
        removed: 1,
        diff: [
          "@@ -2,3 +2,3 @@",
          " flask",
          "-example-lib==1.0.0",
          "+example-lib==1.0.4",
          " gunicorn",
        ],
      },
    ],
  },
};
