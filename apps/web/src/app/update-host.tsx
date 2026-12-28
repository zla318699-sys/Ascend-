import { lazy, Suspense } from 'react';

/** Keeps the app on this device, and speaks up when a newer version waits. No page waits for that, so its code comes after the page. */
const Prompt = lazy(() => import('./update').then((m) => ({ default: m.UpdatePrompt }), () => ({ default: () => null })));
export const UpdatePrompt = () => <Suspense fallback={null}><Prompt /></Suspense>;
