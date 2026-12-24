// Types for opal-loop.engine.js (the engine itself is plain JavaScript).
export interface OpalLoopConfig {
  scale: number;
  color: string;
  /** The three colours of the room that it carries: a dark one, a light one and a warm one. */
  deep: string;
  bright: string;
  warm: string;
  roughness: number;
  transmission: number;
  iridescence: number;
  exposure: number;
  tilt: number;
  speed: number;
  animate: boolean;
}

export interface OpalLoopHandle {
  ready: Promise<void>;
  update(next: OpalLoopConfig): void;
  setTime(seconds: number): void;
  getState(): { elapsed: number; paused: boolean; drawCalls: number; triangles: number } | undefined;
  destroy(): void;
}

export function buildOpalLoop(root: HTMLElement, initial: OpalLoopConfig): OpalLoopHandle;
