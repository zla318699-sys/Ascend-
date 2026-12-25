import { useMutation } from '@tanstack/react-query';
import { Eye, X } from 'lucide-react';
import { useState } from 'react';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { dirOf } from '@/ui/direction';
import { ErrorState } from '@/ui/feedback';
import { TextField } from '@/ui/field';
import { Swap } from '@/ui/motion';
import { Tile } from '@/ui/tile';
import { names } from './palace-places';
import { palaceWords } from './palace-words';
import { turnCard, type How } from './turn';

export interface Stop { n: number; key: string; place: string; idea: string; card: string; picture: string }
/** How a place was answered: `right` stays empty until somebody who said it to themselves has said how it went. */
interface Said { how: How; right: boolean | null; back: string }

/**
 * A walk through the places. What stands in one is asked for first, by writing it, by saying it to oneself, or by owning
 * that it is gone, and only then shown. Any place can be gone to; nothing here changes a review date.
 */
export function Walk({ stops, at, onGo, onRight, onAgain, onLeave }: { stops: Stop[]; at: number; onGo: (n: number) => void; onRight: (key: string) => void; onAgain: (stops: Stop[]) => void; onLeave: () => void }) {
  const say = useWords(palaceWords);
  const { number } = useI18n();
  const [said, setSaid] = useState<ReadonlyMap<string, Said>>(new Map());
  const [text, setText] = useState('');
  const [over, setOver] = useState(false);
  const stop = stops[at]!;
  const answer = said.get(stop.key);
  const keep = (key: string, x: Said) => { setSaid((all) => new Map(all).set(key, x)); if (x.right) onRight(key); };
  const turn = useMutation({
    mutationFn: ({ how, words }: { how: How; words: string }) => turnCard(stop.card, how, words), networkMode: 'always',
    onSuccess: (x, { how, words }) => { keep(stop.key, { how, back: x.back.split('\n')[0] ?? '', right: how === 'wrote' ? names(words, stop.idea) : how === 'forgot' ? false : null }); setText(''); },
  });
  const right = stops.filter((s) => said.get(s.key)?.right).length;
  const missed = stops.filter((s) => !said.get(s.key)?.right);
  const go = (n: number) => { turn.reset(); setText(''); onGo(n); };
  // The next one that has not been answered, so that a jump ahead leaves nothing out.
  const next = [...stops.keys()].map((k) => (at + 1 + k) % stops.length).find((k) => !said.has(stops[k]!.key));
  if (over) return (
    <Tile tone="velvet" petal className="grid content-start gap-5 p-6 @3xl/page:p-7">
      <div className="grid gap-1"><h2 className="text-title">{say('result', { right: number(right), all: number(stops.length) })}</h2><p className="text-small text-muted">{missed.length === 0 ? say('all') : say('note')}</p></div>
      {missed.length > 0 ? <div className="grid gap-1.5"><h3 className="text-small text-muted">{say('missed')}</h3><ul aria-label={say('missed')} className="grid gap-1">{missed.map((s) => <li key={s.key}><bdi className="font-semibold">{s.idea}</bdi> <span className="text-small text-muted"><bdi>{s.place}</bdi></span></li>)}</ul></div> : null}
      <div className="flex flex-wrap gap-2">{missed.length > 0 ? <Button onClick={() => onAgain(missed)}>{say('again')}</Button> : null}<LinkButton look={missed.length > 0 ? 'quiet' : 'primary'} to="/review">{say('review')}</LinkButton><Button look="plain" onClick={onLeave}>{say('leave')}</Button></div>
    </Tile>
  );
  return (
    <Tile tone="velvet" petal className="grid content-between gap-5 p-6 @3xl/page:p-7">
      <header className="flex items-center justify-between gap-2"><p className="text-small text-muted">{say('station', { n: number(at + 1), all: number(stops.length) })}</p><IconButton label={say('leave')} onClick={onLeave}><X size={20} aria-hidden /></IconButton></header>
      <Swap id={stop.key} className="grid gap-4">
        <h2 className="text-title"><bdi>{stop.place}</bdi></h2>
        <div aria-live="polite" className="grid min-h-40 content-start gap-3">
          {answer ? (
            <div className="set-down grid gap-1"><p className="text-small">{say(answer.how === 'wrote' ? (answer.right ? 'right' : 'wrong') : 'here')}</p><strong dir={dirOf(stop.idea)} className="font-title text-heading">{stop.idea}</strong>{stop.picture ? <p dir={dirOf(stop.picture)}>{stop.picture}</p> : null}<p dir={dirOf(answer.back)} className="text-small text-muted">{answer.back}</p>
              {answer.right === null ? <div role="group" aria-label={say('wasRight')} className="flex flex-wrap items-center gap-2 pt-2"><span className="text-small">{say('wasRight')}</span><Button look="quiet" onClick={() => keep(stop.key, { ...answer, right: true })}>{say('yes')}</Button><Button look="plain" onClick={() => keep(stop.key, { ...answer, right: false })}>{say('no')}</Button></div> : null}</div>
          ) : (
            <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (text.trim()) turn.mutate({ how: 'wrote', words: text }); }}>
              <TextField label={say('who')} dir="auto" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />
              <div className="flex flex-wrap gap-2"><Button type="submit" icon={<Eye size={18} aria-hidden />} busy={turn.isPending} disabled={!text.trim()}>{say('look')}</Button><Button look="quiet" disabled={turn.isPending} onClick={() => turn.mutate({ how: 'said', words: '' })}>{say('said')}</Button><Button look="plain" disabled={turn.isPending} onClick={() => turn.mutate({ how: 'forgot', words: '' })}>{say('forgot')}</Button></div>
            </form>
          )}
          {turn.isError ? <ErrorState error={turn.error} /> : null}
        </div>
      </Swap>
      <footer>{answer && answer.right !== null ? (next === undefined ? <Button className="w-full" onClick={() => setOver(true)}>{say('finish')}</Button> : <Button className="w-full" onClick={() => go(next)}>{say('next')}</Button>) : null}</footer>
    </Tile>
  );
}
