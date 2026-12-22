// Draws the picker's track: the logo's "F", stretched to one branch per link.
// Each row is 56 × 80 units: the trunk runs at x = 7 and each branch curves out to a node.
const ROW = 80;
const MIDDLE = ROW / 2;
const TOP_BRANCH = `M44 ${MIDDLE} H30 C16 ${MIDDLE} 7 49 7 63 V${ROW}`;
const BRANCH = `M44 ${MIDDLE} H36 C20 ${MIDDLE} 10 49 7 68`;

/** One path; pathLength 1 lets the CSS draw it in whatever its real length is. */
const path = (name: string, d: string) =>
  `<path class="${name}" pathLength="1" d="${d}" />`;

function row(index: number, isLast: boolean): string {
  const isFirst = index === 0;
  const trunk = isFirst ? "" : path("trunk", `M7 0 V${isLast ? ROW - 6 : ROW}`);
  const branch = path("branch", isFirst ? TOP_BRANCH : BRANCH);
  const end = isLast
    ? `<circle class="end" cx="7" cy="${ROW - 2}" r="6" />`
    : "";
  const node = `<circle cx="46" cy="${MIDDLE}" r="6" />`;
  return `<svg viewBox="0 0 56 ${ROW}" aria-hidden="true" style="--i:${index}">${trunk}${branch}${node}${end}</svg>`;
}

export function drawTracks(links: HTMLAnchorElement[]): void {
  links.forEach((link, i) =>
    link.insertAdjacentHTML("afterbegin", row(i, i === links.length - 1)),
  );
}
