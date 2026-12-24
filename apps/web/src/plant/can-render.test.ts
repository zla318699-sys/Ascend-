import { describe, expect, it } from 'vitest';
import { canRender3D, reason3D, type Device } from './can-render';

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

describe('why there is a picture instead of a scene', () => {
  it('names the one reason that decides', () => {
    expect(reason3D(laptop)).toBe('on');
    expect(reason3D({ ...laptop, scene: 'flat', webgl: false })).toBe('chosen');
    expect(reason3D(laptop, true)).toBe('lean');
    expect(reason3D({ ...laptop, saveData: true })).toBe('saver');
    expect(reason3D({ ...laptop, cores: 2, webgl: false })).toBe('weak');
    expect(reason3D({ ...laptop, webgl: false })).toBe('webgl');
    expect(reason3D({ ...laptop, software: true })).toBe('software');
  });
  it('never says "on" where the scene would not be drawn', () => {
    for (const d of [{ webgl: false }, { software: true }, { memory: 2 }, { cores: 2 }, { saveData: true }, { scene: 'flat' as const }]) expect(reason3D({ ...laptop, ...d })).not.toBe('on');
  });
});
