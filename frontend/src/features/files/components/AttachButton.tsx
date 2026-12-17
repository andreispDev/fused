import { Files, FolderOpen, Paperclip } from "lucide-react";
import { useRef, type ChangeEvent } from "react";
import { pickedFolder, type DroppedFiles } from "../droppedFiles";
import { ACCEPTED_FILE_TYPES } from "../fileStatus";
import { Chip } from "../../../shared/components/Chip";
import { Menu } from "../../../shared/components/Menu";

type Props = { onFiles: (picked: DroppedFiles) => void };

/** "Attach" pill in the chat input: pick files (or a whole folder) to answer from. */
export function AttachButton({ onFiles }: Props) {
  const filesRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const take = (event: ChangeEvent<HTMLInputElement>, fromFolder: boolean) => {
    const list = event.target.files;
    if (list?.length) onFiles(fromFolder ? pickedFolder(list) : { files: [...list], isCut: false });
    event.target.value = ""; // picking the same files again still triggers onChange
  };
  return (
    <>
      <Menu
        label="Attach"
        align="start"
        trigger={
          <Chip icon={Paperclip} title="Add files or a folder to answer from">
            Attach
          </Chip>
        }
        items={[
          { label: "Files…", icon: Files, onSelect: () => filesRef.current?.click() },
          { label: "A folder…", icon: FolderOpen, onSelect: () => folderRef.current?.click() },
        ]}
      />
      <input
        ref={filesRef}
        type="file"
        multiple
        accept={ACCEPTED_FILE_TYPES}
        className="hidden"
        aria-label="Choose files to attach"
        onChange={(event) => take(event, false)}
      />
      <input
        ref={folderRef}
        type="file"
        // A folder picker: every file inside it, with its path (non-standard but in all engines).
        {...{ webkitdirectory: "" }}
        className="hidden"
        aria-label="Choose a folder to attach"
        onChange={(event) => take(event, true)}
      />
    </>
  );
}
