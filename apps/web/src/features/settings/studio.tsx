import { CircleCheck, FlaskConical, Undo2 } from 'lucide-react';
import { lazy, memo, Suspense, useDeferredValue, useId, useState, type ReactNode } from 'react';
import { CONTRAST } from '@/ade/contrast';
import { DEFAULTS, LookScope, useLook, useMedia, type Look } from '@/ade/theme';
import { LIGHT, STYLES, THEMES } from '@/ade/rooms';
import type { ColourMode, Hour, StyleId, ThemeId } from '@/ade/tokens';
import { usePreferences } from '@/api/session';
import { Frame, type Shown } from '@/features/lab/frame';
import { Sample, useStyles } from '@/features/lab/styles';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { ErrorState, Skeleton } from '@/ui/feedback';
import { staysBelow, staysBeside } from '@/ui/stays';
import { Thing } from '@/ui/thing';
import { useWide } from '@/ui/use-wide';
import { Group } from './group';
import { settingsWords } from './settings-words';
import type { SurfaceId } from './surfaces';

const Surface = lazy(() => import('./surfaces'));
const HOURS = Object.keys(LIGHT) as Hour[];
const PAGES = ['today', 'read', 'form', 'chart', 'lab'] as const satisfies SurfaceId[];
type Decision = 'room' | 'style' | 'light';
/** What the three decisions decide. The hour is only looked at: it follows the clock. */
type Chosen = Pick<Look, 'theme' | 'style' | 'mode'>;

const own = words({
  which: 'اختار إيه', on: 'على صفحة', page: { today: 'اليوم', read: 'قراءة', form: 'نموذج', chart: 'رسم بياني', lab: 'معمل' }, preview: 'معاينة صفحة {page}. {look}',
  compare: 'قارن', before: 'شكلك دلوقتي', after: 'اللي بتجرّبه', contrast: 'النص الأساسي {text}\u00a0لـ\u00a0١، والثانوي {muted}\u00a0لـ\u00a0١. المطلوب {least}\u00a0لـ\u00a0١ على الأقل.',
  keeping: 'بيتحفظ', kept: 'اتحفظ على حسابك.', previous: 'رجّع اللي قبله', first: 'شكل البداية',
}, {
  which: 'What to choose', on: 'On a page', page: { today: 'Today', read: 'Reading', form: 'Form', chart: 'Chart', lab: 'Lab' }, preview: 'Preview of a page: {page}. {look}',
  compare: 'Compare', before: 'Your look now', after: 'What you are trying', contrast: 'Main text {text} to 1, secondary text {muted} to 1. The least allowed is {least} to 1.',
  keeping: 'Saving', kept: 'Saved to your account.', previous: 'Bring back the one before', first: 'The first look',
});

/** One of the app's own pages in a look that is only being tried. */
const Preview = memo(function Preview({ look, page, label }: { look: Shown; page: SurfaceId; label: string }) {
  const wide = useWide();
  return <Frame look={look} label={label} {...(wide ? {} : { width: 400, height: 330 })}><Suspense fallback={<Skeleton className="h-80 rounded-tile" />}><Surface id={page} /></Suspense></Frame>;
});

/** A small grid of real radios, each with a picture that is drawn by the look itself. */
function Picks<T extends string>({ label, value, items, onChoose }: { label: string; value: T; items: { id: T; name: string; told: string; picture: ReactNode }[]; onChoose: (id: T) => void }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="grid grid-cols-3 gap-2.5">
        {items.map((x) => (
          <label key={x.id} className="relative block">
            <input type="radio" name={name} value={x.id} checked={x.id === value} onChange={() => onChoose(x.id)} aria-label={x.told} className="peer absolute inset-0 opacity-0" />
            <span aria-hidden className="grid h-full content-start overflow-hidden rounded-control border border-line bg-raised outline-offset-2 outline-focus peer-checked:outline-3 peer-focus-visible:outline-3 peer-focus-visible:outline-dashed">
              {x.picture}<span className="px-2 py-1.5 text-center text-small leading-tight">{x.name}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Three decisions: the room, the style and the light. Each is seen at once on five kinds of page, and the account hears
 * of nothing until the one button that says so is pressed. How much moves, and how much the device draws, is not a look:
 * it stands on its own below.
 */
export function Studio() {
  const { t, locale, number } = useI18n();
  const st = useWords(settingsWords);
  const say = useWords(own);
  const look = useLook();
  const wide = useWide();
  const ready = useStyles();
  const night = useMedia('(prefers-color-scheme: dark)');
  const { change, save } = usePreferences();
  const [draft, setDraft] = useState<Partial<Chosen> & { hour?: Hour }>({});
  const [page, setPage] = useState<SurfaceId>('today');
  const [decision, setDecision] = useState<Decision>('style');
  const [seeing, setSeeing] = useState<'before' | 'after'>('after');
  const [last, setLast] = useState<Chosen | null>(null);
  const [tried, setTried] = useState<Chosen | null>(null);
  const mine: Chosen = { theme: look.theme, style: look.style, mode: look.mode };
  const want = { ...mine, hour: look.hour, ...draft };
  const differs = want.theme !== mine.theme || want.style !== mine.style || want.mode !== mine.mode;
  const drawn = (x: Chosen & { hour: Hour }): Shown => ({ theme: x.theme, style: x.style, hour: x.hour, mode: x.mode === 'system' ? (night ? 'dark' : 'light') : x.mode });
  const now: Shown = differs && seeing === 'before' ? drawn({ ...mine, hour: want.hour }) : drawn(want);
  // A whole page is drawn again for every choice, so it follows the choice instead of holding it up.
  const later = useDeferredValue(JSON.stringify(now));
  const nameOf = (x: Shown) => st('shown', { style: STYLES.find((s) => s.id === x.style)!.name[locale], room: THEMES.find((r) => r.id === x.theme)!.name[locale] });
  const use = (next: Chosen) => { setLast(mine); setTried(next); setDraft({}); setSeeing('after'); change(next); };
  const [text, muted] = CONTRAST[now.style][now.theme][now.mode];
  const samples = { theme: useDeferredValue(want.theme), mode: useDeferredValue(drawn(want).mode), hour: want.hour };
  const decisions: Record<Decision, ReactNode> = {
    room: <Picks<ThemeId> label={st('room')} value={want.theme} onChoose={(theme) => setDraft({ ...draft, theme })} items={THEMES.map((r) => ({ id: r.id, name: r.name[locale], told: `${r.name[locale]}. ${r.mood[locale]}`, picture: <Room id={r.id} mode={samples.mode} /> }))} />,
    style: <><Picks<StyleId> label={st('style')} value={want.style} onChoose={(style) => setDraft({ ...draft, style })} items={STYLES.map((s) => ({ id: s.id, name: s.name[locale], told: `${s.name[locale]}. ${s.idea[locale]}`, picture: ready ? <Sample {...samples} style={s.id} small /> : <Skeleton className="h-18" /> }))} /><p className="text-small text-muted">{STYLES.find((s) => s.id === want.style)!.idea[locale]}.</p></>,
    light: (
      <div className="grid gap-4">
        <Segmented label={st('light')} hideLabel value={want.mode} onChange={(mode) => setDraft({ ...draft, mode })} options={[{ value: 'system', label: st('modeSystem') }, { value: 'light', label: st('modeLight') }, { value: 'dark', label: st('modeDark') }]} />
        <Segmented label={st('previewHour')} value={want.hour} onChange={(hour) => setDraft({ ...draft, hour })} options={HOURS.map((h) => ({ value: h, label: st(`hour.${h}`) }))} />
      </div>
    ),
  };
  const heads: Record<Decision, [title: string, hint?: string]> = { room: [st('room'), st('roomHint')], style: [st('style'), st('styleHint')], light: [st('light')] };
  const compare = differs ? <Segmented label={say('compare')} hideLabel value={seeing} onChange={setSeeing} options={[{ value: 'before', label: say('before') }, { value: 'after', label: say('after') }]} /> : null;
  const bar = (
    <div ref={staysBelow} className={cx('pane ink-room flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-tile px-4 py-3', !wide && 'z-10 -mx-2', !wide && differs && 'sticky bottom-24')}>
      <p className={cx('min-w-0 text-small', wide ? 'flex-[1_1_11rem]' : 'flex-[1_1_7rem]')} aria-live="polite"><strong className={cx('block', wide && 'text-body')}>{nameOf(drawn(want))}</strong><span className={cx('text-muted', !wide && differs && 'sr-only')}>{differs ? st('onlyShown') : save.isPending ? say('keeping') : save.isSuccess && tried ? say('kept') : st('isMine')}</span></p>
      {differs ? (
        <>
          {wide ? compare : null}
          <span className="flex gap-2"><Button onClick={() => use({ theme: want.theme, style: want.style, mode: want.mode })}>{st('useIt')}</Button><Button look="plain" onClick={() => { setDraft({}); setSeeing('after'); }}>{t('common.cancel')}</Button></span>
        </>
      ) : (
        <span className="flex flex-wrap gap-2">
          {last ? <Button look="quiet" icon={<Undo2 size={18} aria-hidden className="rtl:-scale-x-100" />} onClick={() => { use(last); setLast(null); }}>{say('previous')}</Button> : null}
          {mine.theme !== DEFAULTS.theme || mine.style !== DEFAULTS.style || mine.mode !== DEFAULTS.mode ? <Button look="plain" onClick={() => setDraft({ theme: DEFAULTS.theme, style: DEFAULTS.style, mode: DEFAULTS.mode })}>{say('first')}</Button> : null}
        </span>
      )}
    </div>
  );
  const preview = (
    <>
      <Segmented label={say('on')} hideLabel value={page} onChange={setPage} options={PAGES.map((x) => ({ value: x, label: say(`page.${x}`) }))} />
      <Preview look={JSON.parse(later) as Shown} page={page} label={say('preview', { page: say(`page.${page}`), look: nameOf(now) })} />
      <p className="flex items-start gap-2 px-1 text-small text-muted"><CircleCheck size={17} aria-hidden className="mt-0.5 shrink-0 text-success-text" />{say('contrast', { text: number(text), muted: number(muted), least: number(4.5) })}</p>
    </>
  );
  const failed = save.isError && tried ? <ErrorState error={save.error} onRetry={() => change(tried)} /> : null;
  // What is done last comes last for a keyboard as well: the choices, what they look like, and the button.
  return (
    <Group title={st('studio')} hint={st('studioHint')}>
      {wide ? (
        <div className="grid grid-cols-[21rem_minmax(0,1fr)] items-start gap-x-(--gap)">
          <div className="grid grid-cols-1 gap-5">
            {(Object.keys(heads) as Decision[]).map((d) => <section key={d} className="grid gap-2.5"><header><h3 className="font-semibold">{heads[d][0]}</h3>{heads[d][1] ? <p className="text-small text-muted">{heads[d][1]}</p> : null}</header>{decisions[d]}</section>)}
          </div>
          <div ref={staysBeside} className="beside-4 grid grid-cols-1 gap-3">{preview}{failed}{bar}</div>
        </div>
      ) : (
        <>
          <div className="-mx-2 grid grid-cols-1 gap-3">{preview}{compare}</div>
          <div className="grid grid-cols-1 gap-3"><Segmented label={say('which')} hideLabel value={decision} onChange={setDecision} options={(Object.keys(heads) as Decision[]).map((d) => ({ value: d, label: heads[d][0] }))} />{decisions[decision]}</div>
          {failed}{bar}
        </>
      )}
      <LinkButton look="plain" to="/lab" icon={<FlaskConical size={18} aria-hidden />} className="-ms-3 w-fit">{st('lab')}</LinkButton>
    </Group>
  );
}

const Room = ({ id, mode }: { id: ThemeId; mode: ColourMode }) => (
  <LookScope theme={id} style="botanical" mode={mode} className="block"><span className="stage relative block h-18 rounded-none"><span className="stage-set daylight block [--table-h:34%]" /><Thing name="seed" sizes="5rem" className="absolute inset-x-0 bottom-0.5 mx-auto w-16" /></span></LookScope>
);
