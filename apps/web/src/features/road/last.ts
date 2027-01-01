/*
 * The subject that was studied last on this device. Its road is the first page, and boot.js asks for its lessons early. The
 * pages that ask and correct write it down, so whoever comes out of a lesson comes out on its road.
 */
const LAST = 'ascend.road.of';
export const lastSubject = (): string | null => { try { return localStorage.getItem(LAST); } catch { return null; } };
export const keepSubject = (id: string) => { try { localStorage.setItem(LAST, id); } catch { /* storage blocked: the first subject stands there next time */ } };
