import { useActiveFile } from "../hooks/useActiveFile";
import { FileChip } from "./FileChip";

type Props = { uploadingName: string | null };

/** The open chat's file above the input (or the one being uploaded right now). */
export function ActiveFileChip({ uploadingName }: Props) {
  const { file, remove, isRemoving } = useActiveFile();
  if (uploadingName) return <FileChip name={uploadingName} file={null} />;
  if (!file || isRemoving) return null;
  return <FileChip name={file.original_name} file={file} onRemove={remove} />;
}
