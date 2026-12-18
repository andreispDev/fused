import { Download, RefreshCw, ScanSearch, Square } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/Button";
import type { ChangeSet, Scan, Scanners } from "../../../shared/types/api";
import { isScanBusy, useScans } from "../hooks/useScans";
import { SEVERITIES, SEVERITY_TEXT } from "../lib/severity";
import { FindingCard } from "./FindingCard";

type Props = {
  projectId: string;
  sets: ChangeSet[];
  renderChange: (set: ChangeSet) => React.ReactNode;
};

/** Scan the folder offline; each problem is explained, and "Fix this" proposes a change. */
export function ScanPanel({ projectId, sets, renderChange }: Props) {
  const scans = useScans(projectId);
  const [fixes, setFixes] = useState<Record<string, string>>({}); // finding id → change set id
  const scan = scans.scan;
  const busy = isScanBusy(scan) || scans.isStarting;
  const fix = (findingId: string) =>
    void scans
      .fix(findingId)
      .then((set) => setFixes((all) => ({ ...all, [findingId]: set.id })))
      .catch(() => undefined); // shown on the card
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={busy} onClick={scans.start}>
          <ScanSearch className="size-4" aria-hidden="true" />
          {busy ? "Scanning…" : "Scan"}
        </Button>
        <Button variant="secondary" disabled={scans.isUpdating || busy} onClick={scans.update}>
          <RefreshCw className="size-4" aria-hidden="true" />
          {scans.isUpdating ? "Updating… (up to a few minutes)" : "Update security data"}
        </Button>
        {scans.scanners?.can_download && (
          <Button variant="secondary" disabled={scans.isInstalling} onClick={scans.install}>
            <Download className="size-4" aria-hidden="true" />
            {scans.isInstalling ? "Downloading…" : "Get scanners"}
          </Button>
        )}
        {scan?.status === "explaining" && (
          <Button variant="ghost" onClick={() => scans.stop(scan.id)}>
            <Square className="size-4" aria-hidden="true" />
            Stop explaining
          </Button>
        )}
      </div>
      {scans.error && <p className="text-sm text-danger">{scans.error}</p>}
      {scans.scanners && <ScannerList scanners={scans.scanners} />}
      {scan && <ScanSummary scan={scan} />}
      {scan?.findings.map((finding) => {
        const set = sets.find((s) => s.id === fixes[finding.id]);
        return (
          <FindingCard
            key={finding.id}
            finding={finding}
            isWaiting={scan.status === "explaining"}
            isFixing={scans.fixingId === finding.id}
            fixError={scans.fixError?.id === finding.id ? scans.fixError.message : null}
            onFix={() => fix(finding.id)}
          >
            {set && renderChange(set)}
          </FindingCard>
        );
      })}
    </div>
  );
}

function ScannerList({ scanners }: { scanners: Scanners }) {
  return (
    <ul className="flex flex-col gap-1 text-xs" aria-label="Scanners">
      {scanners.scanners.map((s) => (
        <li key={s.name} className="flex gap-2">
          <span className={s.ready ? "text-success" : "text-fg-subtle"}>
            {s.ready ? "Ready" : "Not ready"}
          </span>
          <span className="font-medium">{s.name}</span>
          <span className="text-fg-muted">{s.ready ? s.purpose : s.missing}</span>
        </li>
      ))}
    </ul>
  );
}

function ScanSummary({ scan }: { scan: Scan }) {
  const explained = scan.findings.filter((f) => f.explanation).length;
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-3" role="status">
      <p className="text-sm font-medium">{headline(scan, explained)}</p>
      {scan.findings.length > 0 && (
        <p className="text-xs text-fg-muted tabular-nums">
          {SEVERITIES.map((s) => `${SEVERITY_TEXT[s]} ${scan.counts[s] ?? 0}`).join(" · ")}
        </p>
      )}
      {scan.notes.map((note) => (
        <p key={note} className="text-xs text-fg-subtle">
          {note}
        </p>
      ))}
    </div>
  );
}

function headline(scan: Scan, explained: number): string {
  const total = scan.findings.length;
  if (scan.status === "running") return "Scanning the folder…";
  if (scan.status === "explaining")
    return `Explaining in plain words: ${Math.min(explained + 1, total)} of ${total}…`;
  if (scan.status === "failed") return "The scan didn't finish.";
  if (total === 0) return "No problems found.";
  return total === 1 ? "1 problem found." : `${total} problems found.`;
}
