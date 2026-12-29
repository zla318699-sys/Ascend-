import { useEffect } from 'react';

const FIELD = "main :is(textarea, input:not([type='radio'], [type='checkbox'], [type='range']))";

/**
 * A keyboard on the glass takes half of a phone, and the page is told (interactive-widget in index.html). What is left
 * belongs to the field and its button: `[data-writing]` on the root says that somebody writes, and app.css lets the bar
 * with the five ways step aside.
 *
 * A button takes the focus from the field in the very moment it is pressed. A bar that came back then would stand under
 * the finger and take the press for itself. So it comes back as soon as the press is over, and not before.
 */
export function useWriting() {
  useEffect(() => {
    const root = document.documentElement;
    let back: ReturnType<typeof setTimeout> | undefined;
    let held = false;
    const writes = () => document.activeElement?.matches(FIELD) ?? false;
    const look = () => {
      clearTimeout(back);
      if (writes()) root.dataset.writing = '';
      // The press of a finger is told in one go, so whatever waits its turn comes after it.
      else if (!held) back = setTimeout(() => { if (!writes()) delete root.dataset.writing; });
    };
    // A field that is taken away with the focus in it says nothing. The next touch finds that out.
    const hold = () => { held = true; look(); };
    const release = () => { held = false; look(); };
    const all = [['focusin', look], ['focusout', look], ['pointerdown', hold], ['pointerup', release], ['pointercancel', release]] as const;
    for (const [what, then] of all) document.addEventListener(what, then);
    look();
    return () => { for (const [what, then] of all) document.removeEventListener(what, then); clearTimeout(back); delete root.dataset.writing; };
  }, []);
}
