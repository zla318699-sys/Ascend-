/** The palette is one, and anything may open it. It listens for this, so nothing else has to carry its code. */
export const PALETTE = 'ascend:palette';
export const openPalette = (query = '') => { window.dispatchEvent(new CustomEvent<string>(PALETTE, { detail: query })); };
