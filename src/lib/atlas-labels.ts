/** Where the names in the Atlas graph go, so that they are big enough to read and do not cover each other. */

export interface LabelNode {
  id: string;
  name: string;
  x: number;
  y: number;
  radius: number;
}

export interface LabelTitle {
  id: string;
  text: string;
  x: number;
  y: number;
}

interface Point {
  x: number;
  y: number;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** The smallest size, in CSS pixels, that a name may have on the screen. */
export const MIN_LABEL_PX = 12;

/** The size in graph units that is drawn at least MIN_LABEL_PX high when one unit is `scale` pixels. */
export function labelSize(preferred: number, scale: number): number {
  return Math.max(preferred, Math.ceil((MIN_LABEL_PX / scale) * 100) / 100);
}

// A little wider than the letters of the site's font are on average.
const LETTER_WIDTH = 0.56;

function boxAt(text: string, { x, y }: Point, size: number): Box {
  const half = (text.length * size * LETTER_WIDTH) / 2;
  return { left: x - half, right: x + half, top: y - size, bottom: y + size * 0.3 };
}

const overlap = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

function coversCircle(box: Box, node: LabelNode): boolean {
  const dx = node.x - Math.min(Math.max(node.x, box.left), box.right);
  const dy = node.y - Math.min(Math.max(node.y, box.top), box.bottom);
  return dx * dx + dy * dy < node.radius * node.radius;
}

/** Moves a centered text sideways until it is inside the graph. */
function inside(text: string, x: number, size: number, width: number): number {
  const half = (text.length * size * LETTER_WIDTH) / 2;
  return half * 2 >= width ? width / 2 : Math.min(Math.max(x, half), width - half);
}

/**
 * Places every title and as many node names as fit. The biggest nodes choose first; a name with no
 * free place gets `free: false` and is shown only while its node is pointed at or selected.
 */
export function placeLabels(
  titles: LabelTitle[],
  nodes: LabelNode[],
  {
    titleSize,
    nameSize,
    width,
    height,
    circles,
    mayCoverNamed,
  }: {
    titleSize: number;
    nameSize: number;
    width: number;
    height: number;
    /** Every circle that is drawn, also those without a name. */
    circles: LabelNode[];
    /** Whether a name may lie on another named circle when it has no better place. */
    mayCoverNamed: boolean;
  }
) {
  const taken: Box[] = [];
  const titleAt = new Map<string, Point>();
  for (const title of titles) {
    const at = { x: inside(title.text, title.x, titleSize, width), y: Math.max(title.y, titleSize) };
    titleAt.set(title.id, at);
    taken.push(boxAt(title.text, at, titleSize));
  }

  const nameAt = new Map<string, Point & { free: boolean }>();
  for (const node of [...nodes].sort((a, b) => b.radius - a.radius)) {
    const x = inside(node.name, node.x, nameSize, width);
    const side = node.radius + 4 + (node.name.length * nameSize * LETTER_WIDTH) / 2;
    const below = { x, y: node.y + node.radius + nameSize + 4 };
    const places = [
      below,
      { x, y: node.y - node.radius - 5 },
      { x: node.x + side, y: node.y + nameSize * 0.35 },
      { x: node.x - side, y: node.y + nameSize * 0.35 },
    ].map((at) => ({ at, box: boxAt(node.name, at, nameSize) }));
    const free = places.filter(
      ({ box }) =>
        box.left >= -1 &&
        box.right <= width + 1 &&
        box.top >= 0 &&
        box.bottom <= height &&
        !taken.some((other) => overlap(box, other))
    );
    const clearOf = (others: LabelNode[]) =>
      free.find(({ box }) => !others.some((other) => coversCircle(box, other)));
    const best = (clearOf(circles) ?? clearOf(nodes) ?? (mayCoverNamed ? free[0] : undefined))?.at;
    nameAt.set(node.id, { ...(best ?? below), free: Boolean(best) });
    if (best) taken.push(boxAt(node.name, best, nameSize));
  }
  return { titleAt, nameAt };
}
