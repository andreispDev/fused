import { FileText } from "lucide-react";
import { SidebarNavButton } from "../../../shared/components/SidebarNavButton";
import { useWorkspace } from "../../../shared/lib/workspaceStore";

/** Opens Documents: letters and Word templates (a row in the sidebar footer). */
export function DocumentsButton() {
  const { workspace, show } = useWorkspace();
  return (
    <SidebarNavButton
      icon={FileText}
      label="Documents"
      isActive={workspace.kind === "documents"}
      onClick={() => show({ kind: "documents" })}
    />
  );
}
