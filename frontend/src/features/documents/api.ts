import {
  deleteResource,
  getJson,
  postForFile,
  postForm,
  sendJson,
  type MadeFile,
} from "../../shared/lib/http";
import type { DocBlock, DocTemplate, Letter } from "../../shared/types/api";

const template = (id: string) => `/templates/${encodeURIComponent(id)}`;
const letter = (id: string) => `/letters/${encodeURIComponent(id)}`;

/** GET /api/letters: last changed first. */
export function listLetters(): Promise<Letter[]> {
  return getJson<Letter[]>("/letters");
}

/** POST /api/letters */
export function createLetter(): Promise<Letter> {
  return sendJson<Letter>("POST", "/letters", { title: "", html: "" });
}

/** PATCH /api/letters/{id} */
export function updateLetter(id: string, changes: { title?: string; html?: string }) {
  return sendJson<Letter>("PATCH", letter(id), changes);
}

/** DELETE /api/letters/{id} */
export function deleteLetter(id: string): Promise<void> {
  return deleteResource(letter(id));
}

/** GET /api/templates: newest first. */
export function listTemplates(): Promise<DocTemplate[]> {
  return getJson<DocTemplate[]>("/templates");
}

/** POST /api/templates (a .docx file) */
export function uploadTemplate(file: File): Promise<DocTemplate> {
  const form = new FormData();
  form.append("file", file);
  return postForm<DocTemplate>("/templates", form);
}

/** DELETE /api/templates/{id} */
export function deleteTemplate(id: string): Promise<void> {
  return deleteResource(template(id));
}

/** GET /api/templates/{id}/text: the template's lines. */
export async function templateText(id: string): Promise<string[]> {
  return (await getJson<{ paragraphs: string[] }>(`${template(id)}/text`)).paragraphs;
}

/** POST /api/templates/{id}/fields: turn some text into {{field}}. */
export function markField(id: string, text: string, field: string): Promise<DocTemplate> {
  return sendJson<DocTemplate>("POST", `${template(id)}/fields`, { text, field });
}

/** POST /api/templates/{id}/suggest: the Writer's values for the fields. */
export async function suggestValues(id: string, request: string): Promise<Record<string, string>> {
  const reply = await sendJson<{ values: Record<string, string> }>(
    "POST",
    `${template(id)}/suggest`,
    { request },
  );
  return reply.values;
}

/** POST /api/templates/{id}/fill: the filled Word file. */
export function fillTemplate(id: string, values: Record<string, string>): Promise<MadeFile> {
  return postForFile(`${template(id)}/fill`, { values }, "Document.docx");
}

/** POST /api/export/word */
export function exportWord(title: string, blocks: DocBlock[]): Promise<MadeFile> {
  return postForFile("/export/word", { title, blocks }, "Document.docx");
}

/** POST /api/export/excel */
export function exportExcel(title: string, tables: string[][][]): Promise<MadeFile> {
  return postForFile("/export/excel", { title, tables }, "Tables.xlsx");
}
