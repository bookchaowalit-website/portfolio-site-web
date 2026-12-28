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

// How wide a letter is, on the generous side. Titles are long, so their wide and narrow letters even out.
const TITLE_LETTER = 0.56;
const NAME_LETTER = 0.64;

function boxAt(text: string, { x, y }: Point, size: number, letter: number): Box {
  const half = (text.length * size * letter) / 2;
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
function inside(text: string, x: number, size: number, letter: number, width: number): number {
  const half = (text.length * size * letter) / 2;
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
    named,
    mayCoverNamed,
  }: {
    titleSize: number;
    nameSize: number;
    width: number;
    height: number;
    /** Which nodes show their name all the time when there is room. */
    named: (node: LabelNode) => boolean;
    /** Whether a name may lie on another named circle when it has no better place. */
    mayCoverNamed: boolean;
  }
) {
  const taken: Box[] = [];
  const titleAt = new Map<string, Point>();
  for (const title of titles) {
    const at = { x: inside(title.text, title.x, titleSize, TITLE_LETTER, width), y: Math.max(title.y, titleSize) };
    titleAt.set(title.id, at);
    taken.push(boxAt(title.text, at, titleSize, TITLE_LETTER));
  }

  const inTitles = [...taken];
  const namedNodes = nodes.filter(named);
  const placed = new Map<string, { at: Point; box: Box; free: boolean }>();
  for (const node of [...nodes].sort((a, b) => b.radius - a.radius)) {
    const x = inside(node.name, node.x, nameSize, NAME_LETTER, width);
    const side = node.radius + 4 + (node.name.length * nameSize * NAME_LETTER) / 2;
    const places = [
      { x, y: node.y + node.radius + nameSize + 4 },
      { x, y: node.y - node.radius - 5 },
      { x: node.x + side, y: node.y + nameSize * 0.35 },
      { x: node.x - side, y: node.y + nameSize * 0.35 },
    ].map((at) => ({ at, box: boxAt(node.name, at, nameSize, NAME_LETTER) }));
    const allowed = places.filter(
      ({ box }) =>
        box.left >= -1 &&
        box.right <= width + 1 &&
        box.top >= 0 &&
        box.bottom <= height &&
        !inTitles.some((title) => overlap(box, title))
    );
    const free = allowed.filter(({ box }) => !taken.some((other) => overlap(box, other)));
    const clearOf = (others: LabelNode[]) =>
      free.find(({ box }) => !others.some((other) => coversCircle(box, other)));
    const best = named(node)
      ? (clearOf(nodes) ?? clearOf(namedNodes) ?? (mayCoverNamed ? free[0] : undefined))
      : undefined;
    if (best) taken.push(best.box);
    placed.set(node.id, { ...(best ?? free[0] ?? allowed[0] ?? places[0]), free: Boolean(best) });
  }

  // `covers` lists the names that must make way while this one is shown.
  const nameAt = new Map(
    [...placed].map(([id, { at, box, free }]) => [
      id,
      {
        ...at,
        free,
        covers: [...placed].filter(([other, { box: b }]) => other !== id && overlap(box, b)).map(([other]) => other),
      },
    ])
  );
  return { titleAt, nameAt };
}
