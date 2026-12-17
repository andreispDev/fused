import { FolderOpen, FolderSearch } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/Button";
import { TextInput } from "../../../shared/components/TextInput";
import { useIsDesktop } from "../../health";
import { pickFolder } from "../lib/pickFolder";

type Props = { onLink: (path: string) => void; isLinking: boolean; error: string | null };

const PROMISES = [
  "Files are read where they are, never copied. Chats with the Reader role answer from them.",
  "Keys and passwords (.env, .pem, ...), node_modules, build folders and .gitignore'd files are skipped.",
  "The AI only proposes changes. Nothing is written until you approve each file, and Undo puts the old version back.",
];

/** No folder yet: paste its path (or pick it, in the desktop app) and link it. */
export function LinkFolderForm({ onLink, isLinking, error }: Props) {
  const [path, setPath] = useState("");
  const isDesktop = useIsDesktop();
  const browse = async () => {
    const picked = await pickFolder();
    if (picked) setPath(picked);
  };
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 p-8">
      <div className="flex items-center gap-2">
        <FolderOpen className="size-5 text-fg-muted" aria-hidden="true" />
        <h2 className="text-base font-semibold">Link a folder on this computer</h2>
      </div>
      <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-fg-muted">
        {PROMISES.map((promise) => (
          <li key={promise}>{promise}</li>
        ))}
      </ul>
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (path.trim()) onLink(path.trim());
        }}
      >
        <label htmlFor="folder-path" className="text-chip font-medium">
          Folder path
        </label>
        <div className="flex gap-2">
          <TextInput
            id="folder-path"
            value={path}
            placeholder="C:\Users\you\Projects\shop"
            spellCheck={false}
            onChange={(event) => setPath(event.target.value)}
          />
          {isDesktop && (
            <Button variant="secondary" onClick={() => void browse()}>
              <FolderSearch className="size-4" aria-hidden="true" />
              Browse
            </Button>
          )}
          <Button type="submit" disabled={!path.trim() || isLinking}>
            {isLinking ? "Linking…" : "Link folder"}
          </Button>
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
      </form>
    </div>
  );
}
