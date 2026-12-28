import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Check, ChevronDown, Footprints, Maximize2, Plus, Trash2, Undo2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { useLook } from '@/ade/theme';
import { api, OfflineError } from '@/api/client';
import { dropDevice, readDevice, writeDevice } from '@/api/offline';
import { keys, usePlant, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { levelIcon, levelInk, type Leaf } from '@/features/progress/progress';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { anchors } from '@/three/palace-anchors';
import { Alive } from '@/three/gate';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { media } from '@/ui/media';
import { Fold } from '@/ui/motion';
import { PageHead } from '@/ui/stage';
import { staysBeside } from '@/ui/stays';
import { Tile } from '@/ui/tile';
import { CORNERS, firstPalace, MOST, move, newSpot, same, setIdea, toPlaces, toSpots, wrongWith, type Spot } from './palace-places';
import { Walk, type Stop } from './palace-walk';
import { palaceWords } from './palace-words';

const PalaceScene = lazy(() => import('@/three/palace-scene'));
type Card = Schemas['CardOut'];
type Kept = Schemas['PalaceOut'];
const STATIONS = ['door', 'living', 'kitchen', 'desk', 'bed'] as const;
type Station = (typeof STATIONS)[number];
/** How far one goes up to a corner. The pins keep their size while the room grows. */
const NEAR = 1.7;
export interface Pin { n: number; name: string; /** What the button is called. On a walk it does not say which idea stands there. */ label: string; done?: boolean | undefined }

/**
 * The room as a picture, with a pin on each corner in use. Choosing one goes up to it. The list beside it holds the
 * same places and does the same, so neither the picture nor the live scene is ever the only way in.
 */
function Room({ pins, at, onChoose, floors, floor, onFloor, low }: { pins: Pin[]; at: number | null; onChoose: (n: number | null) => void; floors: number; floor: number; onFloor: (floor: number) => void; /** On a phone the room gives its height to the question under it. */ low: boolean }) {
  const say = useWords(palaceWords);
  const { number } = useI18n();
  const { theme } = useLook();
  const here = pins.findIndex((p) => p.n === at);
  const spot = here >= 0 ? anchors[STATIONS[here]!] : null;
  const near = { transform: spot ? `scale(${NEAR}) translate(${(50 - spot[0]) * 0.72}%, ${(50 - spot[1]) * 0.72}%)` : 'none' } as CSSProperties;
  const places = STATIONS.slice(0, pins.length) as unknown as Station[];
  const drawn = (alive: boolean) => (
    <div role="group" aria-label={say('pins')} className="contents">
      {pins.map((p, i) => {
        const on = p.n === at;
        // Over the picture a pin has its place in per cent. Over the live scene the scene moves it.
        const where = alive ? { 'data-pin': STATIONS[i]! } : { style: { left: `${anchors[STATIONS[i]!][0]}%`, top: `${anchors[STATIONS[i]!][1]}%` } };
        return (
          <button key={p.n} type="button" onClick={() => onChoose(on ? null : p.n)} aria-pressed={on} aria-label={p.label} {...where} className={cx('group absolute grid size-12 place-items-center rounded-full', alive ? 'invisible start-0 top-0' : '-translate-1/2')}>
            <span style={!alive && spot ? { scale: 1 / NEAR } : undefined} className={cx('grid size-11 place-items-center rounded-full border-2 border-raised font-title text-lead shadow-high transition-transform duration-(--time-press) ease-press group-hover:scale-108', on ? 'bg-accent text-on-accent' : p.done ? 'bg-success text-on-success' : 'bg-primary text-on-primary')}>{p.done && !on ? <Check size={20} strokeWidth={3} aria-hidden /> : number(p.n + 1)}</span>
            {/* A space, so that the number and the name are two words for whoever hears the button by what is written on it. */}
            {' '}
            <span aria-hidden style={!alive && spot ? { scale: 1 / NEAR, top: '82%' } : undefined} className={cx('pointer-events-none absolute top-full max-w-28 truncate rounded-full bg-overlay px-2 py-0.5 text-micro text-ink shadow-high', on ? 'block' : 'hidden @3xl/page:block')}><bdi>{p.name}</bdi></span>
          </button>
        );
      })}
    </div>
  );
  const picture = (
    <div className="relative transition-transform duration-(--motion-trace) ease-shift" style={near}>
      <img src={media(`/objects/${theme}/palace.avif`)} srcSet={`${media(`/objects/${theme}/palace-s.avif`)} 540w, ${media(`/objects/${theme}/palace.avif`)} 1080w`} sizes="(min-width: 64rem) 42rem, 94vw" width={1080} height={900} alt={say('room')} className="block h-auto w-full" />
      {drawn(false)}
    </div>
  );
  return (
    <div className="grid gap-2">
      <div className={cx('tile ink-room relative overflow-hidden [direction:ltr]', low && '@max-4xl/page:grid @max-4xl/page:h-[27dvh] @max-4xl/page:content-center')} data-look="well">
        <Alive picture={picture} ask={say('turn')}>{(tell) => <Suspense fallback={null}><PalaceScene label={say('room')} place={here >= 0 ? STATIONS[here]! : null} places={places} overlay={drawn(true)} {...tell} /></Suspense>}</Alive>
        {here >= 0 && !low ? <Button look="quiet" className="absolute start-3 top-3 text-small [direction:inherit]" icon={<Maximize2 size={16} aria-hidden />} onClick={() => onChoose(null)}>{say('whole')}</Button> : null}
      </div>
      {floors > 1 ? <Segmented label={say('floor')} hideLabel value={String(floor)} onChange={(v) => { onFloor(Number(v)); onChoose(null); }} options={[{ value: '0', label: say('first') }, { value: '1', label: say('second') }]} /> : null}
    </div>
  );
}

function Row({ spots, i, cards, leaves, open, onToggle, onChange }: { spots: Spot[]; i: number; cards: Card[]; leaves: Map<string, Leaf>; open: boolean; onToggle: () => void; onChange: (next: Spot[], field?: string) => void }) {
  const say = useWords(palaceWords);
  const { t, number, comma } = useI18n();
  const spot = spots[i]!;
  const card = cards.find((c) => c.id === spot.card);
  const leaf = card?.concept_id ? leaves.get(card.concept_id) : undefined;
  const Mark = leaf ? levelIcon[leaf.level] : null;
  const id = `place-${spot.key}`;
  const edit = (patch: Partial<Spot>, field: string) => onChange(spots.map((s, n) => (n === i ? { ...s, ...patch } : s)), field);
  return (
    <li>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className="grid min-h-14 w-full grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2 text-start transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4 @3xl/page:px-5">
        <span aria-hidden className={cx('grid size-8 place-items-center rounded-full text-small font-semibold', open ? 'bg-accent text-on-accent' : 'bg-primary text-on-primary')}>{number(i + 1)}</span>
        <span className="min-w-0"><span className="block truncate text-small text-muted"><bdi>{spot.name || say('name')}</bdi></span>
          {card ? <span className="flex min-w-0 items-center gap-2"><strong className="truncate font-semibold"><bdi>{card.front}</bdi></strong>{Mark && leaf ? <span className={cx('flex shrink-0 items-center gap-1 text-small', levelInk[leaf.level])}><Mark size={15} aria-hidden />{t(`insights.level.${leaf.level}`)}</span> : null}</span> : <span className="text-small">{say('empty')}</span>}</span>
        <ChevronDown size={18} aria-hidden className={cx('text-icon-muted transition-transform duration-(--motion-calm)', open && 'rotate-180')} />
      </button>
      <Fold id={id} open={open}>{open ? (
        <div className="grid gap-3 px-4 pt-1 pb-4 @3xl/page:px-5">
          <div className="grid gap-3 @lg/page:grid-cols-2">
            <TextField label={say('name')} dir="auto" maxLength={60} value={spot.name} onChange={(e) => edit({ name: e.target.value }, `${spot.key}-name`)} />
            <SelectField label={say('idea')} value={spot.card ?? ''} onChange={(e) => onChange(setIdea(spots, i, e.target.value || null))}><option value="">{say('none')}</option>{cards.map((c) => { const at = spots.find((s) => s.card === c.id); return <option key={c.id} value={c.id}>{at && at !== spot ? say('stands', { idea: c.front, place: at.name }) : c.front}</option>; })}</SelectField>
          </div>
          <TextField label={say('picture', { place: spot.name })} hint={say('pictureHint')} optional dir="auto" maxLength={200} value={spot.picture} onChange={(e) => edit({ picture: e.target.value }, `${spot.key}-picture`)} />
          <div className="flex gap-1">
            <IconButton label={say('up', { place: spot.name })} disabled={i === 0} onClick={() => onChange(move(spots, i, -1))}><ArrowUp size={19} aria-hidden /></IconButton>
            <IconButton label={say('down', { place: spot.name })} disabled={i === spots.length - 1} onClick={() => onChange(move(spots, i, 1))}><ArrowDown size={19} aria-hidden /></IconButton>
            <IconButton label={`${say('remove', { place: spot.name })}${card ? `${comma}${card.front}` : ''}`} onClick={() => onChange(spots.filter((_, n) => n !== i))}><Trash2 size={18} aria-hidden /></IconButton>
          </div>
        </div>
      ) : null}</Fold>
    </li>
  );
}

interface Draft { places: Schemas['Place'][]; base: string | null }
const draftKey = (subject: string) => `palace.${subject}`;

/** One palace on the desk: the room, the places in their order, and the walk through them. */
function Desk({ subject, cards, kept, draft, picker }: { subject: string; cards: Card[]; kept: Kept; draft: Draft | null; picker: React.ReactNode }) {
  const say = useWords(palaceWords);
  const { number, comma } = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const plant = usePlant(subject);
  const leaves = new Map((plant.data?.leaves ?? []).map((l) => [l.concept_id, l]));
  const [spots, setSpots] = useState<Spot[]>(() => (draft ? toSpots(draft.places) : kept.places.length > 0 ? toSpots(kept.places) : firstPalace(cards, say('names').split('\n'))));
  // Each step that can be gone back. Letters typed into one field are one step.
  const [past, setPast] = useState<{ spots: Spot[]; field?: string | undefined }[]>([]);
  const [found, setFound] = useState(draft !== null);
  const [open, setOpen] = useState<string | null>(null);
  const [floor, setFloor] = useState(0);
  const [way, setWay] = useState<{ stops: Stop[]; at: number; right: ReadonlySet<string> } | null>(null);
  const change = (next: Spot[], field?: string) => {
    if (next === spots) return;
    setPast((all) => (field && all.at(-1)?.field === field ? all : [...all.slice(-29), { spots, field }]));
    setSpots(next);
    void writeDevice(draftKey(subject), { places: toPlaces(next), base: kept.saved_at ?? null } satisfies Draft);
  };
  const undo = () => { const last = past.at(-1); if (!last) return; setPast(past.slice(0, -1)); setSpots(last.spots); void writeDevice(draftKey(subject), { places: toPlaces(last.spots), base: kept.saved_at ?? null } satisfies Draft); };
  const save = useMutation({
    mutationFn: () => api.put<Kept>(`/palaces/${subject}`, { places: toPlaces(spots) }), networkMode: 'always',
    onSuccess: (now) => { client.setQueryData(['palace', subject], now); setFound(false); void dropDevice(draftKey(subject)); toast(say('saved')); void client.invalidateQueries({ queryKey: ['cards'] }); void client.invalidateQueries({ queryKey: keys.reviews }); },
  });
  const wrong = wrongWith(spots);
  const isKept = kept.saved_at !== null && same(toPlaces(spots), kept.places);
  const stops: Stop[] = spots.flatMap((s, n) => { const card = cards.find((c) => c.id === s.card); return card ? [{ n, key: s.key, place: s.name, idea: card.front, card: card.id, picture: s.picture }] : []; });
  const now = way ? way.stops[way.at] : undefined;
  const at = way ? now?.n ?? null : spots.findIndex((s) => s.key === open);
  const shownFloor = way && now ? Math.floor(now.n / CORNERS) : floor;
  const pins: Pin[] = spots.slice(shownFloor * CORNERS, (shownFloor + 1) * CORNERS).map((s, i) => { const n = shownFloor * CORNERS + i; const idea = cards.find((c) => c.id === s.card)?.front; return { n, name: s.name, label: `${number(n + 1)} ${s.name}${way || !idea ? '' : `${comma}${idea}`}`, done: way?.right.has(s.key) }; });
  const choose = (n: number | null) => {
    if (way) { const to = way.stops.findIndex((s) => s.n === n); if (to >= 0) setWay({ ...way, at: to }); return; }
    setOpen(n === null ? null : spots[n]?.key ?? null);
  };
  const begin = (some = stops) => { setOpen(null); setWay({ stops: some, at: 0, right: new Set() }); };
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="key" title={say('title')} hint={say('hint')} action={way ? null : <Button icon={<Footprints size={18} aria-hidden />} disabled={stops.length === 0} onClick={() => begin()}>{say('walk')}</Button>} />
      <div className="grid grid-cols-1 items-start gap-(--gap) @4xl/page:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div ref={staysBeside} className="@4xl/page:beside-4"><Room pins={pins} at={at !== null && at >= 0 ? at : null} onChoose={choose} floors={Math.ceil(spots.length / CORNERS)} floor={shownFloor} onFloor={setFloor} low={way !== null} /></div>
        {way ? <Walk key={way.stops.map((s) => s.key).join()} stops={way.stops} at={way.at} onGo={(n) => setWay({ ...way, at: n })} onRight={(key) => setWay((w) => (w ? { ...w, right: new Set(w.right).add(key) } : w))} onAgain={begin} onLeave={() => setWay(null)} /> : (
          <Tile className="overflow-clip">
            <div className="grid gap-3 px-4 pt-4 pb-3 @3xl/page:px-5 @3xl/page:pt-5">{picker}
              {found && !isKept ? <Notice tone="due" action={kept.saved_at ? <Button look="plain" onClick={() => { setSpots(toSpots(kept.places)); setPast([]); setFound(false); void dropDevice(draftKey(subject)); }}>{say('back')}</Button> : null}>{say('kept')}</Notice> : null}
            </div>
            <ol aria-label={say('places')} className="rule border-t border-line">
              {spots.map((s, i) => <Row key={s.key} spots={spots} i={i} cards={cards} leaves={leaves} open={open === s.key} onToggle={() => { setOpen(open === s.key ? null : s.key); setFloor(Math.floor(i / CORNERS)); }} onChange={change} />)}
            </ol>
            <div className="grid gap-3 border-t border-line px-4 py-4 @3xl/page:px-5">
              {spots.length < MOST ? <Button look="plain" className="-ms-2 w-fit" icon={<Plus size={18} aria-hidden />} onClick={() => { const names = new Set(spots.map((s) => s.name)); let n = spots.length + 1; while (names.has(say('newPlace', { n: number(n) }))) n += 1; const spot = newSpot(say('newPlace', { n: number(n) }), cards.find((c) => !spots.some((s) => s.card === c.id))?.id ?? null); change([...spots, spot]); setOpen(spot.key); setFloor(Math.floor(spots.length / CORNERS)); }}>{say('add')}</Button> : null}
              {save.isError ? (save.error instanceof OfflineError ? <Notice tone="warning" live>{say('offline')}</Notice> : <ErrorState error={save.error} />) : null}
              {wrong ? <p role="status" className="text-small text-error-text">{say(wrong)}</p> : null}
              <div className="flex flex-wrap items-center gap-2">
                <Button busy={save.isPending} disabled={isKept || wrong !== null} onClick={() => save.mutate()}>{say('save')}</Button>
                <Button look="plain" icon={<Undo2 size={18} aria-hidden className="rtl:-scale-x-100" />} disabled={past.length === 0} onClick={undo}>{say('undo')}</Button>
              </div>
              <p role="status" className="text-small text-muted">{say(isKept ? 'saved' : 'dirty')}</p>
            </div>
          </Tile>
        )}
      </div>
    </div>
  );
}

/** The method of loci: each idea gets a corner in a place the learner knows by heart. The corner becomes the card's hint. */
export function Palace() {
  const say = useWords(palaceWords);
  const [params, setParams] = useSearchParams();
  const subjects = useSubjects();
  const subject = params.get('subject') ?? subjects.data?.[0]?.id ?? '';
  const cards = useQuery({ queryKey: ['cards', subject], queryFn: () => api.get<Card[]>('/cards', { subject_id: subject }), enabled: Boolean(subject) });
  const kept = useQuery({ queryKey: ['palace', subject], queryFn: () => api.get<Kept>(`/palaces/${subject}`), enabled: Boolean(subject) });
  // What was changed here and could not be kept yet. It counts only while nothing newer was kept from elsewhere.
  const [draft, setDraft] = useState<{ subject: string; found: Draft | null } | null>(null);
  useEffect(() => { let here = true; if (subject) void readDevice<Draft>(draftKey(subject)).then((found) => { if (here) setDraft({ subject, found: found ?? null }); }); return () => { here = false; }; }, [subject]);
  const picker = subjects.data && subjects.data.length > 1 ? <SelectField label={say('subject')} value={subject} onChange={(e) => setParams({ subject: e.target.value }, { replace: true })}>{subjects.data.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField> : null;
  const head = <PageHead thing="key" title={say('title')} hint={say('hint')} />;
  if (subjects.data?.length === 0) return <div className="grid gap-(--gap)">{head}<Tile className="grid justify-items-start gap-3 p-6"><p className="text-muted">{say('need')}</p><LinkButton to="/library">{say('library')}</LinkButton></Tile></div>;
  const error = subjects.error ?? cards.error ?? kept.error;
  if (error) return <div className="grid gap-(--gap)">{head}<ErrorState error={error} onRetry={() => { for (const q of [subjects, cards, kept]) if (q.isError) void q.refetch(); }} /></div>;
  if (!cards.data || !kept.data || draft?.subject !== subject) return <div className="grid gap-(--gap)">{head}<LoadingBlock lines={6} /></div>;
  if (cards.data.length < 3 && kept.data.places.length === 0) return <div className="grid gap-(--gap)">{head}<Tile className="grid gap-4 p-5 @3xl/page:p-6">{picker}<Notice tone="info">{say('need')}</Notice></Tile></div>;
  return <Desk key={subject} subject={subject} cards={cards.data} kept={kept.data} draft={draft.found && draft.found.base === (kept.data.saved_at ?? null) ? draft.found : null} picker={picker} />;
}
