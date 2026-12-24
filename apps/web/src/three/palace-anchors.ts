/** Written by art/anchors.py: where each station lies in the picture of the palace, in per cent from the upper left. */
export const anchors = {
  door: [42.37, 72.45],
  living: [53.97, 58.52],
  kitchen: [71.07, 44.37],
  desk: [39.31, 36.46],
  bed: [28.32, 54.69],
} as const satisfies Record<string, readonly [number, number]>;
