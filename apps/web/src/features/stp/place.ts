import { createContext, type ReactNode } from 'react';

/**
 * What can be done in the lab, where the lab has no room for it beside the words. The lesson leaves a place for it after
 * its first short paragraph, so that the scene, what it is about and what can be tried lie in one window of a phone.
 */
export const LabHands = createContext<ReactNode>(null);
