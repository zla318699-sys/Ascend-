import { deviceOf } from '@/features/settings/device';

interface Hints { getHighEntropyValues?: (of: string[]) => Promise<{ model?: string }> }
const NAMES = { iphone: 'iPhone', ipad: 'iPad', android: 'Android', chromebook: 'Chromebook', windows: 'Windows', mac: 'Mac', linux: 'Linux' };

/** What this phone calls itself, so the owner knows which one is asking. Chrome on Android tells the model, and the others only the kind. */
export async function phoneName(): Promise<string> {
  const { system, browser } = deviceOf(navigator.userAgent);
  const kind = [system ? NAMES[system] : null, browser].filter(Boolean).join(', ');
  try {
    const model = (await (navigator as Navigator & { userAgentData?: Hints }).userAgentData?.getHighEntropyValues?.(['model']))?.model;
    return (model || kind).slice(0, 80);
  } catch { return kind.slice(0, 80); }
}
