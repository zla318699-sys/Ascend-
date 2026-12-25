import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, DoorOpen, Eye, Footprints, X } from 'lucide-react';
import { lazy, Suspense, useId, useMemo, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { useLook } from '@/ade/theme';
import { api } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Alive } from '@/three/gate';
import { media } from '@/ui/media';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { SelectField, TextArea, TextField } from '@/ui/field';
import { Glide, Swap } from '@/ui/motion';
import { PageHead } from '@/ui/stage';
import { staysBeside } from '@/ui/stays';
import { Tile } from '@/ui/tile';
import { anchors } from '@/three/palace-anchors';
import { dirOf } from '@/ui/direction';
import { turnCard } from './turn';

const PalaceScene = lazy(() => import('@/three/palace-scene'));
type Card = Schemas['CardOut'];
const STATIONS = ['door', 'living', 'kitchen', 'desk', 'bed'] as const;
interface Pair { card: Card; place: string }

/**
 * The room as a picture, with a pin on each station that holds an idea. Choosing one walks up to it. The list beside
 * it does the same, so the picture is never the only way in.
 */
function Room({ pairs, at, onChoose, hideNames }: { pairs: Pair[]; at: number | null; onChoose: (i: number) => void; hideNames: boolean }) {
  const { t, number } = useI18n();
  const { theme } = useLook();
  const spot = at !== null && at < STATIONS.length ? anchors[STATIONS[at]!] : null;
  const near = { transform: spot ? `scale(1.75) translate(${(50 - spot[0]) * 0.72}%, ${(50 - spot[1]) * 0.72}%)` : 'none' } as CSSProperties;
  const pins = (alive: boolean) => pairs.slice(0, STATIONS.length).map(({ place, card }, i) => {
    const here = i === at;
    // Over the picture a pin has its place in per cent. Over the live scene the scene moves it.
    const where = (station: (typeof STATIONS)[number]) => (alive ? { 'data-pin': station } : { style: { left: `${anchors[station][0]}%`, top: `${anchors[station][1]}%` } });
    return (
            <button key={card.id} type="button" onClick={() => onChoose(i)} aria-pressed={here} aria-label={`${number(i + 1)}. ${place}${hideNames ? '' : `: ${card.front}`}`} {...where(STATIONS[i]!)}
              className={cx('tap group absolute grid place-items-center rounded-full', alive ? 'invisible start-0 top-0' : '-translate-1/2')}>
              <span className={cx('grid size-9 place-items-center rounded-full border-2 border-raised font-semibold shadow-high transition-transform duration-(--time-press) ease-press group-hover:scale-110', here ? 'scale-115 bg-accent text-on-accent' : 'bg-primary text-on-primary')}>{number(i + 1)}</span>
            </button>
    );
  });
  const places = useMemo(() => STATIONS.slice(0, pairs.length), [pairs.length]);
  const picture = (
    <div className="relative transition-transform duration-(--motion-trace) ease-shift" style={near}>
      <img src={media(`/objects/${theme}/palace.avif`)} srcSet={`${media(`/objects/${theme}/palace-s.avif`)} 540w, ${media(`/objects/${theme}/palace.avif`)} 1080w`} sizes="(min-width: 64rem) 42rem, 94vw" width={1080} height={900} alt={t('review.palaceRoom')} className="block h-auto w-full" />
      {pins(false)}
    </div>
  );
  return (
    <div className="tile ink-room relative overflow-hidden [direction:ltr]" data-look="well">
      <Alive picture={picture}>{(tell) => <Suspense fallback={null}><PalaceScene label={t('review.palaceRoom')} place={at !== null && at < STATIONS.length ? STATIONS[at]! : null} places={places} overlay={pins(true)} {...tell} /></Suspense>}</Alive>
    </div>
  );
}

/** A walk through the rooms: what stands here is asked for first and shown after. Nothing is marked or kept. */
function Walk({ pairs, at, onGo, onLeave }: { pairs: Pair[]; at: number; onGo: (i: number) => void; onLeave: () => void }) {
  const { t, dir, number } = useI18n();
  const [shown, setShown] = useState<ReadonlyMap<string, string>>(new Map());
  const { card, place } = pairs[at]!;
  const back = shown.get(card.id);
  const open = back !== undefined;
  const turn = useMutation({ mutationFn: () => turnCard(card.id, 'said', ''), networkMode: 'always', onSuccess: (x) => setShown((all) => new Map(all).set(card.id, x.back.split('\n')[0] ?? '')) });
  const Next = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const Back = dir === 'rtl' ? ChevronRight : ChevronLeft;
  const picture = card.hint.startsWith(`${place}:`) ? card.hint.slice(place.length + 1).trim() : '';
  return (
    <Tile tone="velvet" petal className="grid content-between gap-5 p-6 @3xl/page:p-7">
      <header className="flex items-center justify-between gap-2"><p className="text-small text-muted">{number(at + 1)} / {number(pairs.length)}</p><IconButton label={t('review.palaceLeave')} onClick={onLeave}><X size={20} aria-hidden /></IconButton></header>
      <Swap id={card.id} className="grid gap-3">
        <h2 className="text-title"><bdi>{place}</bdi></h2>
        <p className="text-lead">{t('review.palaceAsk')}</p>
        <div aria-live="polite" className="min-h-28">
          {open ? <div className="set-down grid gap-1"><strong dir={dirOf(card.front)} className="font-title text-heading">{card.front}</strong>{picture ? <p dir={dirOf(picture)}>{picture}</p> : null}<p dir={dirOf(back)} className="text-small text-muted">{back}</p></div>
            : <Button icon={<Eye size={18} aria-hidden />} busy={turn.isPending} onClick={() => turn.mutate()}>{t('review.palaceShow')}</Button>}
          {turn.isError ? <ErrorState error={turn.error} /> : null}
        </div>
      </Swap>
      <footer className="flex items-center gap-2">
        <IconButton label={t('visual.back')} disabled={at === 0} onClick={() => onGo(at - 1)} className="clay"><Back size={22} aria-hidden /></IconButton>
        {at < pairs.length - 1 ? <Button className="flex-1" onClick={() => onGo(at + 1)}>{t('review.palaceNext')}<Next size={18} aria-hidden /></Button> : <LinkButton to="/review" className="flex-1">{t('home.reviewOpen')}</LinkButton>}
      </footer>
    </Tile>
  );
}

/** The method of loci: each idea gets a spot in a place the learner knows. The spot becomes the card's hint. */
export function Palace() {
  const { t, number } = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const group = useId();
  const [params, setParams] = useSearchParams();
  const subjects = useSubjects();
  const subject = params.get('subject') ?? subjects.data?.[0]?.id ?? '';
  const cards = useQuery({ queryKey: ['cards', subject], queryFn: () => api.get<Card[]>('/cards', { subject_id: subject }), enabled: Boolean(subject) });
  const [places, setPlaces] = useState(t('review.palaceDefault'));
  const [images, setImages] = useState<Record<string, string>>({});
  const [at, setAt] = useState<number | null>(null);
  const [walking, setWalking] = useState(false);
  const spots = useMemo(() => places.split('\n').map((p) => p.trim()).filter(Boolean).slice(0, 10), [places]);
  const pairs = useMemo<Pair[]>(() => {
    // An idea that already has its place keeps it. The others take the places that are free, in order.
    const all = cards.data ?? [];
    const home = new Map(spots.map((place) => [place, all.find((c) => c.hint === place || c.hint.startsWith(`${place}:`))]));
    const placed = new Set([...home.values()].map((c) => c?.id));
    const free = all.filter((c) => !placed.has(c.id));
    return spots.flatMap((place) => { const card = home.get(place) ?? free.shift(); return card ? [{ card, place }] : []; });
  }, [cards.data, spots]);
  const imageOf = ({ card, place }: Pair) => images[card.id] ?? (card.hint.startsWith(`${place}:`) ? card.hint.slice(place.length + 1).trim() : '');
  const save = useMutation({
    mutationFn: () => Promise.all(pairs.map((p) => api.patch<Card>(`/cards/${p.card.id}`, { hint: imageOf(p).trim() ? `${p.place}: ${imageOf(p).trim()}` : p.place }))),
    onSuccess: () => { toast(t('review.palaceSaved')); setImages({}); void client.invalidateQueries({ queryKey: ['cards'] }); void client.invalidateQueries({ queryKey: keys.reviews }); },
  });
  const ready = pairs.length >= 3;
  const saved = ready && pairs.every((p) => p.card.hint === p.place || p.card.hint.startsWith(`${p.place}:`)) && Object.keys(images).length === 0;
  const chosen = at !== null ? pairs[at] : undefined;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="key" title={t('review.palace')} hint={t('review.palaceHint')}
        action={<>{ready ? <Button icon={walking ? <DoorOpen size={18} aria-hidden /> : <Footprints size={18} aria-hidden />} onClick={() => { setWalking(!walking); setAt(walking ? null : 0); }}>{t(walking ? 'review.palaceLeave' : 'review.palaceWalk')}</Button> : subjects.isLoading || cards.isLoading ? <Button className="invisible" icon={<Footprints size={18} aria-hidden />}>{t('review.palaceWalk')}</Button> : null}</>} />
      {subjects.data?.length === 0 ? <Tile className="grid justify-items-start gap-3 p-6"><p className="text-muted">{t('review.palaceNeed')}</p><LinkButton to="/library">{t('today.emptyAction')}</LinkButton></Tile> : null}
      <div className="bento items-start @4xl/page:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div ref={staysBeside} className="@4xl/page:beside-4"><Room pairs={ready ? pairs : []} at={at} onChoose={(i) => setAt(!walking && at === i ? null : i)} hideNames={walking} /></div>
        {walking && ready ? <Walk pairs={pairs} at={at ?? 0} onGo={setAt} onLeave={() => { setWalking(false); setAt(null); }} /> : (
          <Tile className="grid gap-5 p-5 @3xl/page:p-6">
            <SelectField label={t('classes.subject')} value={subject} onChange={(e) => { setAt(null); setParams({ subject: e.target.value }, { replace: true }); }}>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField>
            {!subject ? null : cards.isPending ? <LoadingBlock /> : cards.isError ? <ErrorState error={cards.error} /> : !ready ? <Notice tone="info">{t('review.palaceNeed')}</Notice> : (
              <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
                <ol className="grid gap-1.5">
                  {pairs.map((p, i) => (
                    <li key={p.card.id} className="relative isolate rounded-control">
                      {i === at ? <Glide group={group} className="well" /> : null}
                      <button type="button" aria-expanded={i === at} onClick={() => setAt(at === i ? null : i)} className="tap grid w-full grid-cols-[auto_1fr] items-center gap-x-3 rounded-control px-2.5 py-2 text-start">
                        <span aria-hidden className={cx('grid size-7 place-items-center rounded-full text-small font-semibold', i === at ? 'bg-accent text-on-accent' : 'bg-primary text-on-primary')}>{number(i + 1)}</span>
                        <span className="min-w-0"><span className="block text-small text-muted"><bdi>{p.place}</bdi></span><strong dir={dirOf(p.card.front)} className="block truncate font-title">{p.card.front}</strong></span>
                      </button>
                      {i === at && chosen ? <div className="appear px-3 pb-3"><TextField label={t('review.palaceImage', { place: p.place })} optional dir="auto" maxLength={200} value={imageOf(p)} onChange={(e) => setImages((x) => ({ ...x, [p.card.id]: e.target.value }))} /></div> : null}
                    </li>
                  ))}
                </ol>
                {save.isError ? <ErrorState error={save.error} /> : null}
                <div className="flex flex-wrap items-center gap-3"><Button type="submit" busy={save.isPending} disabled={saved}>{t('review.palaceSave')}</Button><span className="text-small text-muted">{t(saved ? 'review.palaceKept' : 'review.palaceNotYet')}</span></div>
              </form>
            )}
            <details><summary className="tap inline-flex items-center text-small font-semibold">{t('review.palacePlaces')}</summary><TextArea label={t('review.palacePlaces')} rows={5} value={places} onChange={(e) => { setAt(null); setPlaces(e.target.value); }} /></details>
          </Tile>
        )}
      </div>
    </div>
  );
}
