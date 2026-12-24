/** The named parts of the processor model. Apart from the scene, so that a page can know them without loading it. */
export const LAYERS = ['socket', 'board', 'die', 'lid'] as const;
export type Layer = (typeof LAYERS)[number];
export const BLOCKS = ['control', 'alu', 'registers', 'cache', 'clock', 'bus'] as const;
export type Block = (typeof BLOCKS)[number];
