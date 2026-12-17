import { describe, expect, it } from "vitest";
import { droppedFiles } from "./droppedFiles";

type Entry = Partial<FileSystemEntry> & Record<string, unknown>;

function fileEntry(name: string): Entry {
  return {
    name,
    isFile: true,
    isDirectory: false,
    file: (done: (file: File) => void) => done(new File(["x"], name)),
  };
}

function folderEntry(name: string, children: Entry[]): Entry {
  let isRead = false;
  return {
    name,
    isFile: false,
    isDirectory: true,
    createReader: () => ({
      // Like a browser: the children, then an empty batch to say "that's all".
      readEntries: (done: (entries: Entry[]) => void) => {
        const batch = isRead ? [] : children;
        isRead = true;
        done(batch);
      },
    }),
  };
}

function drop(entries: Entry[], plain: File[] = []): DataTransfer {
  const items = entries.map((entry) => ({ webkitGetAsEntry: () => entry }));
  return { files: plain, items } as unknown as DataTransfer;
}

describe("droppedFiles", () => {
  it("keeps plain files as they are, even types the app can't read", async () => {
    const plain = [new File(["x"], "notes.pdf"), new File(["x"], "song.mp3")];

    const result = await droppedFiles(
      drop(
        plain.map((f) => fileEntry(f.name)),
        plain,
      ),
    );

    expect(result).toEqual({ files: plain, isCut: false });
  });

  it("opens folders and subfolders, taking only readable, visible files", async () => {
    const folder = folderEntry("project", [
      fileEntry("readme.md"),
      fileEntry("logo.psd"),
      folderEntry(".git", [fileEntry("config.txt")]),
      folderEntry("src", [fileEntry("main.py")]),
    ]);

    const { files } = await droppedFiles(drop([folder, fileEntry("extra.txt")]));

    expect(files.map((file) => file.name)).toEqual(["readme.md", "main.py", "extra.txt"]);
  });

  it("stops at the folder limit and says so", async () => {
    const many = Array.from({ length: 105 }, (_, i) => fileEntry(`n${i}.txt`));

    const { files, isCut } = await droppedFiles(drop([folderEntry("big", many)]));

    expect([files.length, isCut]).toEqual([100, true]);
  });
});
