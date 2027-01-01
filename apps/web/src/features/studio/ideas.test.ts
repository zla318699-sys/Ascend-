import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIELDS, fieldsFor, simsFor } from './registry';

/** The names that a subject gives its ideas, out of the file that it is written in. */
const ideas = (slug: string) => [...readFileSync(join(process.cwd(), `../api/ascend/learning/starter/${slug}.toml`), 'utf8').matchAll(/^key = .*\ntitle = "(.*)"$/gm)].map(([, title]) => JSON.parse(`"${title}"`) as string);

describe('the lab that an idea leads to', () => {
  // Frame Relay is no Ethernet frame, and a private network over the internet is no VLAN: a lesson that showed the lab of the other would teach something wrong.
  it.each(FIELDS.map((f) => [f.slug, f.id]))('is one of its own subject, in %s', (slug, field) => {
    const titles = ideas(slug);
    expect(titles.length).toBeGreaterThan(4);
    const first = titles.map((title) => [title, simsFor(title)[0]?.field ?? null]).filter(([, led]) => led !== null);
    expect(first.filter(([, led]) => led !== field)).toEqual([]);
    if (fieldsFor([]).some((f) => f.slug === slug)) expect(first.length).toBeGreaterThan(0);
  });
});
