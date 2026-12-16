const PRINT_CSS = `
  body { font: 15px/1.7 system-ui, sans-serif; color: #111; max-width: 46rem; margin: 2rem auto; }
  h1 { font-size: 1.6rem; } h2 { font-size: 1.15rem; margin-top: 2rem; }
  .turn { break-inside: avoid-page; } .user { background: #f4f4f5; padding: .5rem 1rem; border-radius: .75rem; }
  table { border-collapse: collapse; } th, td { border: 1px solid #ccc; padding: .25rem .5rem; }
  pre { white-space: pre-wrap; background: #f6f6f6; padding: .75rem; border-radius: .5rem; }
  .meta { color: #666; font-size: .85rem; }
`;

/** Open the print dialog for some HTML (where "Save as PDF" lives), without leaving the app. */
export function printHtml(title: string, bodyHtml: string): void {
  // Some browsers never send afterprint to a frame: clear a leftover one first.
  document.querySelector("iframe[data-print-frame]")?.remove();
  const frame = document.createElement("iframe");
  frame.dataset.printFrame = "";
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;inset:auto;width:0;height:0;border:0";
  document.body.append(frame);
  const doc = frame.contentDocument;
  const view = frame.contentWindow;
  if (!doc || !view) return frame.remove();
  doc.title = title;
  doc.head.innerHTML = `<meta charset="utf-8"><style>${PRINT_CSS}</style>`;
  doc.body.innerHTML = bodyHtml;
  view.addEventListener("afterprint", () => frame.remove());
  view.focus();
  view.print();
}
