import { useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { Preferences } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { OptionCards, Switch } from '@/ui/choice';
import { SelectField, TextField } from '@/ui/field';
import { Group } from './group';
import { useKeeping } from './keeping';
import { beginsInTime, DEFAULT_LADDER, parseLadder } from './ladder';
import { prefWords } from './settings-words';

const GOALS = [60, 120, 180, 240, 300, 360, 480, 600, 720, 900, 1200, 1500, 1800];
const zones = (): string[] => (typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : []);
const here = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const withOwn = (list: number[], own: number) => (list.includes(own) ? list : [...list, own].sort((a, b) => a - b));

const own = words({
  time: 'وقتك', goalHint: 'الخطة بتوزّع الوقت ده على الأيام اللي فاضي فيها.', blockHint: 'الخطة مش بتحط جلسة أطول من كده، ومؤقّت التركيز بيبدأ بيها.', useHere: 'استخدم توقيت الجهاز ده: {zone}',
  lesson: 'الشرح والأسئلة', simple: 'الفكرة في كام سطر، والباقي لما تطلبه', detailed: 'كل اللي في المصدر، بترتيبه', example: 'حالة واحدة الأول، وبعدها القاعدة',
  picture: 'الصورة قبل الكلام', pictureHint: 'الرسم أو المحاكاة يظهروا الأول، والشرح المكتوب بعدهم.',
  review: 'المراجعة', today: 'لو راجعت مفهوم النهارده وافتكرته كل مرة، هيرجعلك في الأيام دي:', unsaved: 'لسه ما اتحفظش', late: 'أول مراجعة لازم تكون خلال أسبوع.', putBack: 'رجّع المحفوظ',
}, {
  time: 'Your time', goalHint: 'The plan spreads this over the days on which you are free.', blockHint: 'The plan sets no longer stretch than this, and the focus timer begins with it.', useHere: 'Use the time of this device: {zone}',
  lesson: 'Explanations and questions', simple: 'The idea in a few lines, the rest when you ask', detailed: 'Everything in the source, in its order', example: 'One case first, then the rule',
  picture: 'Picture before words', pictureHint: 'The drawing or simulation comes first and the written explanation after it.',
  review: 'Reviews', today: 'If you review an idea today and recall it every time, it comes back on these days:', unsaved: 'Not saved yet', late: 'The first review has to come within a week.', putBack: 'Put back what is kept',
});

/** Typed in full before it is kept, so this one has a button. What it would mean is drawn while it is typed. */
function Ladder({ value, onSave }: { value: number[]; onSave: (days: number[]) => void }) {
  const { comma, t, number, date } = useI18n();
  const pr = useWords(prefWords);
  const say = useWords(own);
  const show = (days: number[]) => days.map((d) => number(d)).join(comma);
  const [text, setText] = useState(show(value));
  const [asked, setAsked] = useState(false);
  const typed = parseLadder(text);
  const wrong = !typed ? pr('ladderBad') : beginsInTime(typed) ? null : say('late');
  const changed = typed ? typed.join() !== value.join() : text !== show(value);
  const [now] = useState(() => Date.now());
  const day = (d: number) => new Date(now + d * 86_400_000);
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); setAsked(true); if (typed && !wrong) { setText(show(typed)); onSave(typed); } }}>
      <TextField label={pr('ladder')} hint={pr('ladderHint')} error={asked ? wrong : null} value={text} onChange={(e) => setText(e.target.value)} />
      {typed && !wrong ? (
        <figure className="grid gap-2">
          <figcaption className="text-small text-muted">{say('today')}</figcaption>
          {/* Steps of a real staircase: each review stands as far along as the days that it waits. */}
          <ol className="flex flex-wrap items-end gap-x-1.5 gap-y-3">{typed.map((d, i) => <li key={d} className="grid min-w-fit flex-1 gap-1 text-center"><span aria-hidden className="grow-in block origin-bottom rounded-t-[0.6rem] bg-primary-soft" style={{ height: `${0.6 + (i + 1) * (3.4 / typed.length)}rem` }} /><strong className="text-small tabular-nums">{number(d)}</strong><time dateTime={day(d).toISOString().slice(0, 10)} className="text-micro text-muted">{date(day(d), { day: 'numeric', month: 'short' })}</time></li>)}</ol>
        </figure>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" look={changed ? 'primary' : 'quiet'} disabled={!changed}>{t('common.save')}</Button>
        {changed ? <Button look="quiet" onClick={() => { setText(show(value)); setAsked(false); }}>{say('putBack')}</Button> : null}
        <Button look="plain" disabled={typed?.join() === DEFAULT_LADDER.join()} onClick={() => { setText(show(DEFAULT_LADDER)); setAsked(false); }}>{pr('ladderReset')}</Button>
        <span role="status" className="text-small text-muted">{changed ? say('unsaved') : null}</span>
      </div>
    </form>
  );
}

const Pair = ({ children }: { children: ReactNode }) => <div className="grid items-start gap-5 @lg/page:grid-cols-2">{children}</div>;

/** Four short blocks. Each setting says what the app does with it, and all but the ladder are kept as they are chosen. */
export function StudySettings() {
  const { minutes, percent } = useI18n();
  const pr = useWords(prefWords);
  const say = useWords(own);
  const client = useQueryClient();
  const p = useAccount().user.preferences;
  const { set, bar } = useKeeping(() => { void client.invalidateQueries({ queryKey: ['home'] }); void client.invalidateQueries({ queryKey: ['plan'] }); });
  const number = (key: 'weekly_goal_minutes' | 'block_minutes' | 'target_mastery', e: { target: { value: string } }) => set({ [key]: Number(e.target.value) } as Partial<Preferences>);
  const r = p.reminders!;
  const device = here();
  return (
    <>
      <div className="grid grid-cols-1 items-start gap-(--gap) @5xl/page:grid-cols-2">
        <Group title={say('time')}>
          <Pair>
            <SelectField label={pr('goal')} hint={say('goalHint')} value={p.weekly_goal_minutes} onChange={(e) => number('weekly_goal_minutes', e)}>{withOwn(GOALS, p.weekly_goal_minutes!).map((g) => <option key={g} value={g}>{minutes(g)}</option>)}</SelectField>
            <SelectField label={pr('block')} hint={say('blockHint')} value={p.block_minutes} onChange={(e) => number('block_minutes', e)}>{withOwn([15, 20, 25, 30, 40, 50, 60, 75, 90], p.block_minutes!).map((g) => <option key={g} value={g}>{minutes(g)}</option>)}</SelectField>
          </Pair>
          <div className="grid gap-2">
            <SelectField label={pr('timezone')} hint={pr('timezoneHint')} value={p.timezone} onChange={(e) => set({ timezone: e.target.value })}>{[...new Set([p.timezone!, ...zones()])].map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}</SelectField>
            {device && device !== p.timezone ? <Button look="quiet" className="w-fit text-small" onClick={() => set({ timezone: device })}>{say('useHere', { zone: device.replaceAll('_', ' ') })}</Button> : null}
          </div>
        </Group>
        <Group title={say('review')}>
          <Ladder key={p.ladder!.join()} value={p.ladder!} onSave={(ladder) => set({ ladder })} />
        </Group>
      </div>
      <Group title={say('lesson')}>
        <OptionCards label={pr('explain')} value={p.explain!} onChange={(explain) => set({ explain })} options={[{ value: 'simple', label: pr('explainSimple'), hint: say('simple') }, { value: 'detailed', label: pr('explainDetailed'), hint: say('detailed') }, { value: 'example_first', label: pr('explainExample'), hint: say('example') }]} />
        <SelectField label={pr('target')} hint={pr('targetHint')} value={p.target_mastery} onChange={(e) => number('target_mastery', e)}>{withOwn([0.6, 0.7, 0.8, 0.85, 0.9, 0.95], p.target_mastery!).map((g) => <option key={g} value={g}>{percent(g)}</option>)}</SelectField>
        <div>
          <Switch label={say('picture')} hint={say('pictureHint')} checked={p.visual_first!} onChange={(visual_first) => set({ visual_first })} />
          <Switch label={pr('personalise')} hint={pr('personaliseHint')} checked={p.personalise!} onChange={(personalise) => set({ personalise })} />
        </div>
      </Group>
      <Group sketch="dish" title={pr('reminders')} hint={pr('remindersHint')}>
        <div>
          <Switch label={pr('remindersOn')} checked={r.enabled!} onChange={(enabled) => set({ reminders: { ...r, enabled } })} />
          {([['reviews', 'remindReviews'], ['exams', 'remindExams'], ['missed', 'remindMissed']] as const).map(([k, label]) => <Switch key={k} label={pr(label)} disabled={!r.enabled} checked={r[k]!} onChange={(on) => set({ reminders: { ...r, [k]: on } })} />)}
        </div>
      </Group>
      {bar}
    </>
  );
}
