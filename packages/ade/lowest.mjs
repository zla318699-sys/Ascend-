import { contrast } from './color.mjs';

const down = (n) => Math.floor(n * 10) / 10;
const least = (inks, grounds) => down(Math.min(...inks.flatMap((ink) => grounds.map((ground) => contrast(ink, ground)))));

/**
 * The lowest contrast in every look, as it is composited: of plain text, of secondary text, and of the words on a filled
 * button or tile. Rounded down, so that what a reader is told is never better than what they see.
 */
export function lowest({ themes, styles }) {
  const modes = (theme, style) => Object.fromEntries(['light', 'dark'].map((mode) => {
    const look = theme.modes[mode].looks[style.id];
    const c = { ...theme.modes[mode].color, ...look.color };
    const grounds = look.reads.map(([, hex]) => hex);
    const filled = [[c['on-primary'], c.primary], [c['on-accent'], c.accent], ...Object.values(look.tones).map(({ bg, text }) => [text, bg])];
    return [mode, [least([c.text], grounds), least([c['text-muted']], grounds), Math.min(...filled.map(([ink, ground]) => least([ink], [ground])))]];
  }));
  return Object.fromEntries(styles.map((style) => [style.id, Object.fromEntries(themes.map((theme) => [theme.id, modes(theme, style)]))]));
}
