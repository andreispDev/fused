import { GitCompare, RefreshCw, ScanSearch, Unlink } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "../../../shared/components/ConfirmDialog";
import { IconButton } from "../../../shared/components/IconButton";
import { Tabs } from "../../../shared/components/Tabs";
import type { ChangeSet, LinkedFolder } from "../../../shared/types/api";
import { useChanges } from "../hooks/useChanges";
import { readingCount, useLinkedFolder } from "../hooks/useLinkedFolder";
import { ChangeRequest } from "./ChangeRequest";
import { ChangeSetCard } from "./ChangeSetCard";
import { FolderFiles } from "./FolderFiles";
import { LinkFolderForm } from "./LinkFolderForm";
import { ScanPanel } from "./ScanPanel";

/** A project's folder on this computer: its files on the left; changes and scans on the right. */
export function WorkspacePanel({ projectId }: { projectId: string }) {
  const linked = useLinkedFolder(projectId);
  const changes = useChanges(projectId);
  const [chosen, setChosen] = useState<string[]>([]);
  const [isUnlinking, setIsUnlinking] = useState(false);
  const renderChange = (set: ChangeSet) => (
    <ChangeSetCard key={set.id} set={set} actingOn={changes.actingOn} onAct={changes.act} />
  );
  if (linked.isLoading) return null;
  if (!linked.folder)
    return (
      <LinkFolderForm onLink={linked.link} isLinking={linked.isLinking} error={linked.error} />
    );
  return (
    <div className="flex h-full min-h-0">
      <div className="flex w-72 shrink-0 flex-col gap-3 border-r border-border p-3">
        <div className="flex items-start gap-1">
          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-xs font-medium" title={linked.folder.path}>
              {linked.folder.path}
            </p>
            <p className="text-xs text-fg-subtle">{statusText(linked.folder)}</p>
          </div>
          <IconButton
            icon={RefreshCw}
            label="Read the folder again"
            size="sm"
            onClick={() => linked.sync()}
          />
          <IconButton
            icon={Unlink}
            label="Unlink the folder"
            size="sm"
            onClick={() => setIsUnlinking(true)}
          />
        </div>
        {linked.error && <p className="text-xs text-danger">{linked.error}</p>}
        <FolderFiles files={linked.files} chosen={chosen} onChoose={setChosen} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col px-4">
        <Tabs
          label="Folder work"
          tabs={[
            {
              id: "changes",
              label: "Changes",
              icon: GitCompare,
              content: (
                <>
                  <ChangeRequest
                    chosen={chosen}
                    isProposing={changes.isProposing}
                    error={changes.proposeError}
                    onPropose={(request) => changes.propose({ request, files: chosen })}
                  />
                  {changes.actError && <p className="text-sm text-danger">{changes.actError}</p>}
                  {changes.sets.map((set) => renderChange(set))}
                </>
              ),
            },
            {
              id: "problems",
              label: "Problems",
              icon: ScanSearch,
              content: (
                <ScanPanel projectId={projectId} sets={changes.sets} renderChange={renderChange} />
              ),
            },
          ]}
        />
      </div>
      <ConfirmDialog
        title="Unlink this folder?"
        message="The app forgets its files and the change history, so Undo is no longer possible. Nothing on your disk is deleted."
        confirmLabel="Unlink"
        isOpen={isUnlinking}
        isPending={linked.isUnlinking}
        onCancel={() => setIsUnlinking(false)}
        onConfirm={() => void linked.unlink().finally(() => setIsUnlinking(false))}
      />
    </div>
  );
}

function statusText(folder: LinkedFolder): string {
  const reading = readingCount(folder);
  if (reading > 0 || !folder.indexed_at)
    return reading > 0 ? `Reading ${reading} files…` : "Reading…";
  const failed = folder.failed ? ` · ${folder.failed} not read` : "";
  return `${folder.ready} files read · ${folder.skipped} skipped${failed}`;
}
