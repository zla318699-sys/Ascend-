import { describe, expect, it } from 'vitest';
import { canRender3D, type Device } from './can-render';

const laptop: Device = { webgl: true, software: false, memory: 8, cores: 8, saveData: false, scene: 'auto' };

describe('when the plant is drawn in 3D', () => {
  it('is on for an ordinary laptop with 7 GB, which reports 4 or 8', () => {
    expect(canRender3D(laptop)).toBe(true);
    expect(canRender3D({ ...laptop, memory: 4, cores: 4 })).toBe(true);
  });
  it('stays a drawing when the learner chose it', () => expect(canRender3D({ ...laptop, scene: 'flat' })).toBe(false));
  it('stays a drawing on weak or careful devices', () => {
    for (const weak of [{ webgl: false }, { software: true }, { memory: 2 }, { cores: 2 }, { saveData: true }]) expect(canRender3D({ ...laptop, ...weak })).toBe(false);
  });
  it('does not guess against a browser that hides its memory', () => expect(canRender3D({ ...laptop, memory: undefined })).toBe(true));
});
