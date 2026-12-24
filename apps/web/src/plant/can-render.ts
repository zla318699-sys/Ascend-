export interface Device { webgl: boolean; software: boolean; memory: number | undefined; cores: number; saveData: boolean; scene: 'auto' | 'flat' }

/** The drawing says the same thing, so 3D is only for devices that will not feel it. */
export const canRender3D = (d: Device): boolean => d.scene === 'auto' && d.webgl && !d.software && !d.saveData && (d.memory ?? 4) >= 4 && d.cores >= 4;

export type Why = 'on' | 'chosen' | 'lean' | 'saver' | 'weak' | 'webgl' | 'software';
/** The one reason that decides, in the order a person could do something about it. */
export const reason3D = (d: Device, lean = false): Why =>
  d.scene === 'flat' ? 'chosen' : lean ? 'lean' : d.saveData ? 'saver' : (d.memory ?? 4) < 4 || d.cores < 4 ? 'weak' : !d.webgl ? 'webgl' : d.software ? 'software' : 'on';

let known: { webgl: boolean; software: boolean } | undefined;
function readWebgl() {
  if (known) return known;
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  known = { webgl: Boolean(gl), software: /swiftshader|llvmpipe|software|basic render/i.test(name) };
  return known;
}

export function readDeviceFor3D(scene: 'auto' | 'flat'): Device {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const base = { memory: nav.deviceMemory, cores: nav.hardwareConcurrency || 4, saveData: Boolean(nav.connection?.saveData), scene };
  // Opening a WebGL context costs time, so the cheap questions come first.
  return canRender3D({ ...base, webgl: true, software: false }) ? { ...base, ...readWebgl() } : { ...base, webgl: false, software: false };
}

export const why3D = (scene: 'auto' | 'flat', lean: boolean): Why => reason3D(readDeviceFor3D(scene), lean);
