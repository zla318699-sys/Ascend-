export type System = 'iphone' | 'ipad' | 'android' | 'chromebook' | 'windows' | 'mac' | 'linux';

/** The order matters: Edge calls itself Chrome and Safari as well, an iPhone calls itself a Mac, and Android is a Linux. */
const BROWSERS: [RegExp, string][] = [[/Edg(e|A|iOS)?\//, 'Edge'], [/SamsungBrowser\//, 'Samsung Internet'], [/OPR\/|Opera/, 'Opera'], [/Firefox\/|FxiOS\//, 'Firefox'], [/Chrome\/|CriOS\//, 'Chrome'], [/Version\/[\d.]+.*Safari\//, 'Safari']];
const SYSTEMS: [RegExp, System][] = [[/iPhone|iPod/, 'iphone'], [/iPad/, 'ipad'], [/Android/, 'android'], [/CrOS/, 'chromebook'], [/Windows/, 'windows'], [/Mac OS X|Macintosh/, 'mac'], [/Linux/, 'linux']];

/** What a person would call the device they signed in from, out of what its browser says about itself. */
export function deviceOf(ua: string): { browser: string | null; system: System | null } {
  return { browser: BROWSERS.find(([is]) => is.test(ua))?.[1] ?? null, system: SYSTEMS.find(([is]) => is.test(ua))?.[1] ?? null };
}
