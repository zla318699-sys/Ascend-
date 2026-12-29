/**
 * The new look (docs/adr/0023) stands beside the old one and is locked for everybody. One device can open it for itself, in
 * the Style Lab. The key is in features/road/key.ts.
 */
export const roadIsOpen = (): boolean => { try { return localStorage.getItem('ascend.road') === 'open'; } catch { return false; } };
