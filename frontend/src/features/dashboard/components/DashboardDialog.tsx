import {
  CheckCheck,
  FileText,
  Folder,
  MessageSquare,
  MessagesSquare,
  SpellCheck,
} from "lucide-react";
import type { ReactNode } from "react";
import { Dialog } from "../../../shared/components/Dialog";
import type { SystemStatus } from "../../../shared/types/api";
import { useDashboardDialog } from "../dashboardDialogStore";
import { useSystemStatus, useUsageStats } from "../hooks/useDashboard";
import { formatBytes, percentOf } from "../lib/format";
import { Meter } from "./Meter";
import { ModelTable } from "./ModelTable";
import { OllamaModels } from "./OllamaModels";
import { QuestionsChart } from "./QuestionsChart";
import { StatTile } from "./StatTile";

/** Usage, model speed, live system load and Ollama models in one window. */
export function DashboardDialog() {
  const { isOpen, close } = useDashboardDialog();
  const usage = useUsageStats(isOpen);
  const system = useSystemStatus(isOpen);

  return (
    <Dialog title="Dashboard" isOpen={isOpen} onClose={close} size="wide">
      <div className="-mx-6 min-h-0 overflow-y-auto px-6 pb-6">
        <Section title="Usage">
          {usage.data ? (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <StatTile label="Chats" value={usage.data.conversations} icon={MessagesSquare} />
                <StatTile label="Questions" value={usage.data.questions} icon={MessageSquare} />
                <StatTile label="Answers" value={usage.data.answers} icon={CheckCheck} />
                <StatTile label="Files" value={usage.data.files} icon={FileText} />
                <StatTile label="Folders" value={usage.data.folders} icon={Folder} />
                <StatTile
                  label="Grammar checks"
                  value={usage.data.grammar_checks}
                  icon={SpellCheck}
                />
              </div>
              <QuestionsChart days={usage.data.questions_per_day} />
            </>
          ) : (
            <Placeholder error={usage.error?.message} />
          )}
        </Section>
        <Section title="Model speed and tokens">
          {usage.data ? (
            <ModelTable models={usage.data.models} />
          ) : (
            <Placeholder error={usage.error?.message} />
          )}
        </Section>
        <Section title="This computer (live)">
          {system.data ? (
            <SystemMeters status={system.data} />
          ) : (
            <Placeholder error={system.error?.message} />
          )}
        </Section>
        <Section title="Ollama">
          {system.data ? (
            <OllamaModels ollama={system.data.ollama} />
          ) : (
            <Placeholder error={system.error?.message} />
          )}
        </Section>
      </div>
    </Dialog>
  );
}

function SystemMeters({ status }: { status: SystemStatus }) {
  return (
    <div className="flex flex-col gap-4">
      <Meter
        label="CPU"
        percent={Math.round(status.cpu_percent)}
        detail={`${Math.round(status.cpu_percent)}%`}
      />
      <Meter
        label="Memory"
        percent={percentOf(status.memory_used, status.memory_total)}
        detail={`${formatBytes(status.memory_used)} of ${formatBytes(status.memory_total)}`}
      />
      <Meter
        label="Disk (app data)"
        percent={percentOf(status.disk_used, status.disk_total)}
        detail={`${formatBytes(status.disk_used)} of ${formatBytes(status.disk_total)}`}
      />
      <p className="text-xs text-fg-subtle">
        This app’s server uses {formatBytes(status.app_memory)}.
      </p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-border py-5 first:border-t-0 first:pt-1">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Placeholder({ error }: { error: string | undefined }) {
  return <p className="text-sm text-fg-subtle">{error ?? "Loading…"}</p>;
}
