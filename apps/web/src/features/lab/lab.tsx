import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { useLook } from '@/ade/theme';
import { LIGHT, STYLES, THEMES } from '@/ade/rooms';
import type { Hour, StyleId, ThemeId } from '@/ade/tokens';
import { usePreferences } from '@/api/session';
import { roadIsOpen } from '@/app/lock';
import { Shelf, SubjectTile } from '@/features/library/subject-tile';
import { turnRoad } from '@/features/road/key';
import { AnswerForm, ConfidencePicker, Stem, type Answer } from '@/features/study/question';
import { FirstPage } from '@/features/today/first-page';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton } from '@/ui/button';
import { Segmented, Switch } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { Chip, Meter, Notice, Skeleton, useToast } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { Pieces } from '@/ui/progress';
import { PageHead } from '@/ui/stage';
import { Tile, TileHead } from '@/ui/tile';
import { WhenSeen } from '@/ui/when-seen';
import { Frame, type Shown } from './frame';
import { GROWTH, HOME, QUESTION, SUBJECTS } from './sample';
import { useStyles } from './styles';
import { settingsWords } from '@/features/settings/settings-words';

const own = words({
  title: 'معمل الأشكال', hint: 'نفس الشاشة، ونفس المحتوى، ونفس الوظايف، في تسع ستايلات. بيختلف الشكل بس.', sample: 'البيانات هنا طالب وهمي ثابت، مش بياناتك.',
  screen: 'الشاشة', home: 'اليوم', question: 'سؤال', library: 'المكتبة', parts: 'المكوّنات', size: 'المقاس', desktop: 'كمبيوتر', phone: 'موبايل', view: 'العرض', all: 'كلهم جنب بعض', one: 'واحد واحد', room: 'الغرفة',
  road: 'الشكل الجديد: طريق بمحطات', roadHint: 'مقفول لكل الناس. تقدر تفتحه على الجهاز ده بس، لمادة Switching، وترجع منه من صفحة «أنا».', roadOpen: 'افتحه على الجهاز ده', roadShut: 'ارجع للشكل القديم',
  base: 'الأساس', use: 'استخدمه في التطبيق', used: 'ستايل {name} اتطبّق.', mine: 'ده ستايلك', prev: 'الستايل اللي قبله', next: 'الستايل اللي بعده', of: '{at} من {total}', frame: '{screen} بستايل {style}',
  name: 'اسمك', email: 'البريد', pick: 'اختار', on: 'مفتوح', off: 'مقفول', primary: 'الزرار الأساسي', quiet: 'زرار هادي', plain: 'زرار نصي', danger: 'امسح', disabled: 'مش متاح', good: 'صح', due: 'قرّب يتنسي', bad: 'غلط', note: 'رسالة بتقول إيه اللي حصل وتعمل إيه.', progress: 'التقدّم', tones: 'الخامات', velvet: 'قطيفة', paper: 'ورق', tint: 'لون هادي', well: 'تجويف',
}, {
  title: 'Style Lab', hint: 'One screen, one content, the same functions, in nine styles. Only the look differs.', sample: 'The data here is a made-up learner, always the same. It is not yours.',
  screen: 'Screen', home: 'Today', question: 'Question', library: 'Library', parts: 'Parts', size: 'Size', desktop: 'Desktop', phone: 'Phone', view: 'View', all: 'Side by side', one: 'One by one', room: 'Room',
  road: 'The new look: a road of stations', roadHint: 'Locked for everybody. You can open it on this device only, for Switching, and go back from the page “Me”.', roadOpen: 'Open it on this device', roadShut: 'Back to the old look',
  base: 'Base', use: 'Use it in the app', used: 'The {name} style is on.', mine: 'This is your style', prev: 'Previous style', next: 'Next style', of: '{at} of {total}', frame: '{screen} in the {style} style',
  name: 'Your name', email: 'Email', pick: 'Choose', on: 'On', off: 'Off', primary: 'Primary button', quiet: 'Quiet button', plain: 'Plain button', danger: 'Delete', disabled: 'Not available', good: 'Right', due: 'Fading', bad: 'Wrong', note: 'A message that says what happened and what to do.', progress: 'Progress', tones: 'Materials', velvet: 'Velvet', paper: 'Paper', tint: 'Quiet colour', well: 'Well',
});
const SCREENS = ['home', 'question', 'library', 'parts'] as const;
type Screen = (typeof SCREENS)[number];
const HOURS = Object.keys(LIGHT) as Hour[];

function QuestionScreen() {
  const { t } = useI18n();
  const [answer, setAnswer] = useState<Answer>({ option: 'o0' });
  return (
    <div className="mx-auto grid max-w-3xl gap-(--gap)">
      <div className="pane ink-room flex items-center gap-4 rounded-full px-5 py-3"><Pieces pieces={['done', 'done', 'now', 'left', 'left']} /></div>
      <Tile className="grid gap-6 p-5 @2xl/page:p-8"><Stem text={QUESTION.stem} level={2} /><AnswerForm question={QUESTION} value={answer} onChange={setAnswer} /><ConfidencePicker value={2} onChange={() => undefined} /></Tile>
      <div className="flex gap-3"><Button size="large">{t('study.submit')}</Button><Button size="large" look="plain">{t('study.dontKnow')}</Button></div>
    </div>
  );
}

function LibraryScreen() {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="cabinet" title={t('library.title')} hint={t('library.hint')} action={<Button>{t('library.addSubject')}</Button>} />
      <Shelf shape="grid">{SUBJECTS.map((s) => <li key={s.id}><SubjectTile subject={s} growth={GROWTH.get(s.id)} /></li>)}</Shelf>
    </div>
  );
}

function PartsScreen() {
  const say = useWords(own);
  return (
    <div className="bento @2xl/page:grid-cols-2 @5xl/page:grid-cols-3">
      <Tile className="grid content-start gap-3 p-5"><TileHead title={say('parts')} /><div className="flex flex-wrap gap-2.5"><Button>{say('primary')}</Button><Button look="quiet">{say('quiet')}</Button><Button look="plain">{say('plain')}</Button><Button look="danger">{say('danger')}</Button><Button disabled>{say('disabled')}</Button></div></Tile>
      <Tile className="grid content-start gap-4 p-5"><TextField label={say('name')} defaultValue="Zain" /><SelectField label={say('pick')}><option>Switching</option></SelectField></Tile>
      <Tile className="grid content-start gap-3 p-5"><Segmented label={say('view')} value="a" onChange={() => undefined} options={[{ value: 'a', label: '1' }, { value: 'b', label: '2' }, { value: 'c', label: '3' }]} /><Switch label={say('on')} checked onChange={() => undefined} /><Switch label={say('off')} checked={false} onChange={() => undefined} /></Tile>
      <Tile className="grid content-start gap-4 p-5"><div className="flex flex-wrap gap-2"><Chip tone="success">{say('good')}</Chip><Chip tone="due">{say('due')}</Chip><Chip tone="error">{say('bad')}</Chip></div><Meter value={0.62} label={say('progress')} /><Notice tone="info">{say('note')}</Notice></Tile>
      <Tile tone="velvet" petal className="grid content-end gap-1 p-6"><p className="font-title text-title">{say('velvet')}</p><p className="text-small text-muted">{say('tones')}</p></Tile>
      <div className="grid grid-cols-1 gap-(--gap)"><Tile tone="accent" className="p-5">{say('tint')}</Tile><Tile look="well" className="p-5">{say('well')}</Tile><Tile className="p-5">{say('paper')}</Tile></div>
    </div>
  );
}

function ScreenOf({ screen }: { screen: Screen }): ReactNode {
  if (screen === 'question') return <QuestionScreen />;
  if (screen === 'library') return <LibraryScreen />;
  if (screen === 'parts') return <PartsScreen />;
  return <FirstPage framed home={HOME} name="زين" ladder={[1, 4, 7, 14, 30, 60]} morning />;
}

/** For whoever decides about the look: the same screen in every style, and one button that puts a style on. */
export function StyleLab() {
  const say = useWords(own);
  const { locale, dir, number } = useI18n();
  const st = useWords(settingsWords);
  const look = useLook();
  const toast = useToast();
  const { change } = usePreferences();
  const ready = useStyles();
  const [params, setParams] = useSearchParams();
  const [room, setRoom] = useState<ThemeId>(look.theme);
  const [mode, setMode] = useState(look.resolvedMode);
  const [hour, setHour] = useState<Hour>('day');
  const screen = SCREENS.find((s) => s === params.get('screen')) ?? 'home';
  const phone = params.get('size') === 'phone';
  const at = STYLES.findIndex((s) => s.id === params.get('style'));
  const put = (key: string, value: string | null) => { const next = new URLSearchParams(params); if (value === null) next.delete(key); else next.set(key, value); setParams(next, { replace: true }); };
  const size = phone ? { width: 400, height: 860 } : { width: 1240, height: 800 };
  const frame = (style: StyleId, name: string) => {
    const shown: Shown = { theme: room, style, mode, hour };
    return <Frame look={shown} {...size} label={say('frame', { screen: say(screen), style: name })}><ScreenOf screen={screen} /></Frame>;
  };
  const use = (style: StyleId, name: string) => { change({ style }); toast(say('used', { name })); };
  const tag = (index: number) => {
    const s = STYLES[index]!;
    return (
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h2 className="flex items-baseline gap-2 font-title text-heading">{s.name[locale]}{s.reference === 'base' ? <span className="font-body text-micro font-normal text-muted">{say('base')}</span> : null}</h2><p className="measure text-small text-muted">{s.idea[locale]}</p></div>
        {look.style === s.id ? <Chip tone="success">{say('mine')}</Chip> : <Button look="quiet" onClick={() => use(s.id, s.name[locale])}>{say('use')}</Button>}
      </div>
    );
  };
  const step = (by: number) => put('style', STYLES[(at + by + STYLES.length) % STYLES.length]!.id);
  const Next = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const Prev = dir === 'rtl' ? ChevronRight : ChevronLeft;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="swatches" title={say('title')} hint={say('hint')}><p className="text-small text-muted">{say('sample')}</p></PageHead>
      <Tile className="flex flex-wrap items-center justify-between gap-3 p-4 @3xl/page:p-5">
        <div className="min-w-0 flex-[1_1_18rem]"><TileHead title={say('road')} /><p className="measure mt-1 text-small text-muted">{say('roadHint')}</p></div>
        <Button look="quiet" onClick={() => turnRoad(!roadIsOpen())}>{say(roadIsOpen() ? 'roadShut' : 'roadOpen')}</Button>
      </Tile>
      <Tile className="grid items-end gap-4 p-4 @2xl/page:grid-cols-2 @3xl/page:p-5 @5xl/page:grid-cols-4">
        <Segmented label={say('screen')} value={screen} onChange={(v) => put('screen', v)} options={SCREENS.map((s) => ({ value: s, label: say(s) }))} />
        <Segmented label={say('size')} value={phone ? 'phone' : 'desktop'} onChange={(v) => put('size', v === 'phone' ? v : null)} options={[{ value: 'desktop', label: say('desktop') }, { value: 'phone', label: say('phone') }]} />
        <Segmented label={st('light')} value={mode} onChange={setMode} options={[{ value: 'light', label: st('modeLight') }, { value: 'dark', label: st('modeDark') }]} />
        <Segmented label={say('view')} value={at < 0 ? 'all' : 'one'} onChange={(v) => put('style', v === 'one' ? look.style : null)} options={[{ value: 'all', label: say('all') }, { value: 'one', label: say('one') }]} />
        <SelectField label={say('room')} value={room} onChange={(e) => setRoom(e.target.value as ThemeId)}>{THEMES.map((x) => <option key={x.id} value={x.id}>{x.name[locale]}</option>)}</SelectField>
        <div className="@2xl/page:col-span-1 @5xl/page:col-span-2"><Segmented label={st('previewHour')} value={hour} onChange={setHour} options={HOURS.map((h) => ({ value: h, label: st(`hour.${h}`) }))} /></div>
      </Tile>
      {!ready ? <Skeleton className="aspect-8/5 rounded-tile" /> : at >= 0 ? (
        <section className="grid gap-4" aria-live="polite">
          <div className="flex items-center gap-3"><IconButton label={say('prev')} className="clay" onClick={() => step(-1)}><Prev size={22} aria-hidden /></IconButton><IconButton label={say('next')} className="clay" onClick={() => step(1)}><Next size={22} aria-hidden /></IconButton><p className="text-small text-muted">{say('of', { at: number(at + 1), total: number(STYLES.length) })}</p></div>
          {tag(at)}
          <div className={cx(phone && 'mx-auto w-full max-w-sm')}>{frame(STYLES[at]!.id, STYLES[at]!.name[locale])}</div>
        </section>
      ) : (
        <ul className={cx('grid gap-x-(--gap) gap-y-8', phone ? 'grid-cols-2 @3xl/page:grid-cols-3 @5xl/page:grid-cols-5' : '@3xl/page:grid-cols-2')}>
          {STYLES.map((s, i) => <li key={s.id} className="grid content-start gap-3"><WhenSeen placeholder={<Skeleton className="rounded-tile" style={{ aspectRatio: `${size.width} / ${size.height}` }} />}>{frame(s.id, s.name[locale])}</WhenSeen>{tag(i)}</li>)}
        </ul>
      )}
    </div>
  );
}
