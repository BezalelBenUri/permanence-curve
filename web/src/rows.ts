/** The map labels and the rows of the coast view share this grid, so they line up. */
export const HEAD = 166;
const FOOT = 44;

export const rowHeight = (height: number, count: number, head = HEAD) =>
  Math.max(0, height - head - FOOT) / count;
export const rowY = (height: number, count: number, i: number, head = HEAD) =>
  head + rowHeight(height, count, head) * (i + 0.5);
