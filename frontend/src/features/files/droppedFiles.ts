import { isAcceptedFile, MAX_FOLDER_FILES } from "./fileStatus";

/** What a drop or a picked folder gave: its files, and whether some were left out. */
export type DroppedFiles = { files: File[]; isCut: boolean };

function isDirectory(entry: FileSystemEntry): entry is FileSystemDirectoryEntry {
  return entry.isDirectory;
}

function fileOf(entry: FileSystemFileEntry): Promise<File> {
  return new Promise((resolve, reject) => entry.file(resolve, reject));
}

function childrenOf(folder: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = folder.createReader();
  const all: FileSystemEntry[] = [];
  // readEntries gives the folder in batches (about 100 each) until it returns an empty one.
  return new Promise((resolve, reject) => {
    const next = () =>
      reader.readEntries((batch) => {
        if (batch.length === 0) return resolve(all);
        all.push(...batch);
        next();
      }, reject);
    next();
  });
}

/** The readable files of a folder and its subfolders (hidden ones skipped), up to `limit`. */
async function filesIn(folder: FileSystemDirectoryEntry, limit: number): Promise<File[]> {
  const found: File[] = [];
  for (const entry of await childrenOf(folder)) {
    if (found.length > limit || entry.name.startsWith(".")) continue;
    if (isDirectory(entry)) found.push(...(await filesIn(entry, limit - found.length)));
    else if (isAcceptedFile(entry.name)) found.push(await fileOf(entry as FileSystemFileEntry));
  }
  return found;
}

/** The files of a drop. Folders are opened; files are kept as they are (the backend explains
 * a refusal), but inside a folder only the types the app reads are taken. */
export async function droppedFiles(data: DataTransfer): Promise<DroppedFiles> {
  // Read both now: the browser empties `data` once the drop event is over.
  const plain = [...data.files];
  const entries = [...data.items].map((item) => item.webkitGetAsEntry?.() ?? null);
  if (!entries.some((entry) => entry && isDirectory(entry))) return { files: plain, isCut: false };

  const files: File[] = [];
  for (const entry of entries) {
    if (!entry) continue;
    if (isDirectory(entry)) files.push(...(await filesIn(entry, MAX_FOLDER_FILES)));
    else files.push(await fileOf(entry as FileSystemFileEntry));
  }
  return { files: files.slice(0, MAX_FOLDER_FILES), isCut: files.length > MAX_FOLDER_FILES };
}

/** The files a folder picker gave, with the same rules as a dropped folder. */
export function pickedFolder(list: FileList): DroppedFiles {
  const files = [...list].filter(
    (file) => isAcceptedFile(file.name) && !file.webkitRelativePath.split("/").some(isHidden),
  );
  return { files: files.slice(0, MAX_FOLDER_FILES), isCut: files.length > MAX_FOLDER_FILES };
}

function isHidden(part: string) {
  return part.startsWith(".");
}
