import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { usePreferences } from '@/api/session';
import type { Preferences } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { OptionCards, Switch } from '@/ui/choice';
import { ErrorState, useToast } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { Group } from './group';
import { DEFAULT_LADDER, parseLadder } from './ladder';
import { prefWords } from './settings-words';

const GOALS = [60, 120, 180, 240, 300, 360, 480, 600, 720, 900, 1200, 1500, 1800];
const zones = (): string[] => (typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : []);
const withOwn = (list: number[], own: number) => (list.includes(own) ? list : [...list, own].sort((a, b) => a - b));

const own = words({
  today: 'لو راجعت مفهوم النهارده وافتكرته كل مرة، هيرجعلك في الأيام دي:', unsaved: 'لسه ما اتحفظش',
  picture: 'الصورة قبل الكلام', pictureHint: 'الرسم أو المحاكاة يظهروا الأول، والشرح المكتوب بعدهم.',
}, {
  today: 'If you review an idea today and recall it every time, it comes back on these days:', unsaved: 'Not saved yet',
  picture: 'Picture before words', pictureHint: 'The drawing or simulation comes first and the written explanation after it.',
});

function Ladder({ value, onSave }: { value: number[]; onSave: (days: number[]) => void }) {
  const { comma, t, number, date } = useI18n();
  const pr = useWords(prefWords);
  const show = (days: number[]) => days.map((d) => number(d)).join(comma);
  const say = useWords(own);
  const [text, setText] = useState(show(value));
  const [wrong, setWrong] = useState(false);
  const typed = parseLadder(text);
  const changed = typed ? typed.join() !== value.join() : text !== show(value);
  const [now] = useState(() => Date.now());
  const day = (d: number) => new Date(now + d * 86_400_000);
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); setWrong(!typed); if (typed) { setText(show(typed)); onSave(typed); } }}>
      <TextField label={pr('ladder')} hint={pr('ladderHint')} error={wrong && !typed ? pr('ladderBad') : null} value={text} onChange={(e) => setText(e.target.value)} />
      {typed ? (
        <figure className="grid gap-2">
          <figcaption className="text-small text-muted">{say('today')}</figcaption>
          {/* Steps of a real staircase: each review stands as far along as the days that it waits. */}
          <ol className="flex flex-wrap items-end gap-x-1.5 gap-y-3">{typed.map((d, i) => <li key={d} className="grid min-w-fit flex-1 gap-1 text-center"><span aria-hidden className="grow-in block origin-bottom rounded-t-[0.6rem] bg-primary-soft" style={{ height: `${0.6 + (i + 1) * (3.4 / typed.length)}rem` }} /><strong className="text-small tabular-nums">{number(d)}</strong><time dateTime={day(d).toISOString().slice(0, 10)} className="grid text-micro leading-snug text-muted"><span>{date(day(d), { day: 'numeric' })}</span><span>{date(day(d), { month: 'short' })}</span></time></li>)}</ol>
        </figure>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" look={changed ? 'primary' : 'quiet'} disabled={!changed}>{t('common.save')}</Button>
        <Button look="plain" disabled={typed?.join() === DEFAULT_LADDER.join()} onClick={() => { setText(show(DEFAULT_LADDER)); setWrong(false); }}>{pr('ladderReset')}</Button>
        <span role="status" className="text-small text-muted">{changed ? say('unsaved') : null}</span>
      </div>
    </form>
  );
}

export function StudySettings() {
  const { minutes, percent } = useI18n();
  const pr = useWords(prefWords);
  const say = useWords(own);
  const toast = useToast();
  const client = useQueryClient();
  const p = useAccount().user.preferences;
  const { save, change } = usePreferences();
  const set = (patch: Partial<Preferences>) => { change(patch); void client.invalidateQueries({ queryKey: ['home'] }); void client.invalidateQueries({ queryKey: ['plan'] }); };
  const r = p.reminders!;
  return (
    <>
      <Group title={pr('study')}>
        {save.isError ? <ErrorState error={save.error} /> : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label={pr('goal')} value={p.weekly_goal_minutes} onChange={(e) => set({ weekly_goal_minutes: Number(e.target.value) })}>{withOwn(GOALS, p.weekly_goal_minutes!).map((g) => <option key={g} value={g}>{minutes(g)}</option>)}</SelectField>
          <SelectField label={pr('block')} value={p.block_minutes} onChange={(e) => set({ block_minutes: Number(e.target.value) })}>{withOwn([15, 20, 25, 30, 40, 50, 60, 75, 90], p.block_minutes!).map((g) => <option key={g} value={g}>{minutes(g)}</option>)}</SelectField>
          <SelectField label={pr('target')} hint={pr('targetHint')} value={p.target_mastery} onChange={(e) => set({ target_mastery: Number(e.target.value) })}>{withOwn([0.6, 0.7, 0.8, 0.85, 0.9, 0.95], p.target_mastery!).map((g) => <option key={g} value={g}>{percent(g)}</option>)}</SelectField>
          <SelectField label={pr('timezone')} hint={pr('timezoneHint')} value={p.timezone} onChange={(e) => set({ timezone: e.target.value })}>{[...new Set([p.timezone!, ...zones()])].map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}</SelectField>
        </div>
        <OptionCards label={pr('explain')} value={p.explain!} onChange={(explain) => set({ explain })} options={[{ value: 'simple', label: pr('explainSimple') }, { value: 'detailed', label: pr('explainDetailed') }, { value: 'example_first', label: pr('explainExample') }]} />
        <Switch label={say('picture')} hint={say('pictureHint')} checked={p.visual_first!} onChange={(visual_first) => set({ visual_first })} />
        <Ladder key={p.ladder!.join()} value={p.ladder!} onSave={(ladder) => { set({ ladder }); toast(pr('saved')); }} />
        <Switch label={pr('personalise')} hint={pr('personaliseHint')} checked={p.personalise!} onChange={(personalise) => set({ personalise })} />
      </Group>
      <Group sketch="dish" title={pr('reminders')} hint={pr('remindersHint')}>
        <div>
          <Switch label={pr('remindersOn')} checked={r.enabled!} onChange={(enabled) => set({ reminders: { ...r, enabled } })} />
          {([['reviews', 'remindReviews'], ['exams', 'remindExams'], ['missed', 'remindMissed']] as const).map(([k, label]) => <Switch key={k} label={pr(`${label}`)} disabled={!r.enabled} checked={r[k]!} onChange={(on) => set({ reminders: { ...r, [k]: on } })} />)}
        </div>
      </Group>
    </>
  );
}
