// Document answers carry page tags like "[p. 3]": the backend's grounding check needs them, but
// they interrupt the reading, and the Sources list under the answer already names the pages.
const PAGE_TAG = /[ \t]*\[p\.\s*\d+(?:\s*[-–,]\s*\d+)*\]/g;

/** The text without page tags such as "[p. 3]" or "[p. 2-4]". */
export function withoutPageTags(text: string): string {
  return text.replace(PAGE_TAG, "");
}
