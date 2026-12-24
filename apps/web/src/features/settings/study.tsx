import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { usePreferences } from '@/api/session';
import type { Preferences } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { OptionCards, Switch } from '@/ui/choice';
import { ErrorState, useToast } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { Group } from './group';
import { DEFAULT_LADDER, parseLadder } from './ladder';

const GOALS = [60, 120, 180, 240, 300, 360, 480, 600, 720, 900, 1200, 1500, 1800];
const zones = (): string[] => (typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : []);
const withOwn = (list: number[], own: number) => (list.includes(own) ? list : [...list, own].sort((a, b) => a - b));

function Ladder({ value, onSave }: { value: number[]; onSave: (days: number[]) => void }) {
  const { t, number } = useI18n();
  const show = (days: number[]) => days.map((d) => number(d)).join('، ');
  const [text, setText] = useState(show(value));
  const [wrong, setWrong] = useState(false);
  const save = (days: number[] | null) => { setWrong(!days); if (days) { setText(show(days)); onSave(days); } };
  return (
    <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); save(parseLadder(text)); }}>
      <TextField label={t('prefs.ladder')} hint={t('prefs.ladderHint')} error={wrong ? t('prefs.ladderBad') : null} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex gap-2"><Button type="submit" look="quiet">{t('common.save')}</Button><Button look="plain" onClick={() => save(DEFAULT_LADDER)}>{t('prefs.ladderReset')}</Button></div>
    </form>
  );
}

export function StudySettings() {
  const { t, minutes, percent } = useI18n();
  const toast = useToast();
  const client = useQueryClient();
  const p = useAccount().user.preferences;
  const { save, change } = usePreferences();
  const set = (patch: Partial<Preferences>) => { change(patch); void client.invalidateQueries({ queryKey: ['home'] }); void client.invalidateQueries({ queryKey: ['plan'] }); };
  const r = p.reminders!;
  return (
    <div className="rule">
      <Group title={t('prefs.study')}>
        {save.isError ? <ErrorState error={save.error} /> : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label={t('prefs.goal')} value={p.weekly_goal_minutes} onChange={(e) => set({ weekly_goal_minutes: Number(e.target.value) })}>{withOwn(GOALS, p.weekly_goal_minutes!).map((g) => <option key={g} value={g}>{minutes(g)}</option>)}</SelectField>
          <SelectField label={t('prefs.block')} value={p.block_minutes} onChange={(e) => set({ block_minutes: Number(e.target.value) })}>{withOwn([15, 20, 25, 30, 40, 50, 60, 75, 90], p.block_minutes!).map((g) => <option key={g} value={g}>{minutes(g)}</option>)}</SelectField>
          <SelectField label={t('prefs.target')} hint={t('prefs.targetHint')} value={p.target_mastery} onChange={(e) => set({ target_mastery: Number(e.target.value) })}>{withOwn([0.6, 0.7, 0.8, 0.85, 0.9, 0.95], p.target_mastery!).map((g) => <option key={g} value={g}>{percent(g)}</option>)}</SelectField>
          <SelectField label={t('prefs.timezone')} hint={t('prefs.timezoneHint')} value={p.timezone} onChange={(e) => set({ timezone: e.target.value })}>{[...new Set([p.timezone!, ...zones()])].map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}</SelectField>
        </div>
        <OptionCards label={t('prefs.explain')} value={p.explain!} onChange={(explain) => set({ explain })} options={[{ value: 'simple', label: t('prefs.explainSimple') }, { value: 'detailed', label: t('prefs.explainDetailed') }, { value: 'example_first', label: t('prefs.explainExample') }]} />
        <Ladder value={p.ladder!} onSave={(ladder) => { set({ ladder }); toast(t('prefs.saved')); }} />
        <Switch label={t('prefs.personalise')} hint={t('prefs.personaliseHint')} checked={p.personalise!} onChange={(personalise) => set({ personalise })} />
      </Group>
      <Group title={t('prefs.reminders')} hint={t('prefs.remindersHint')}>
        <div>
          <Switch label={t('prefs.remindersOn')} checked={r.enabled!} onChange={(enabled) => set({ reminders: { ...r, enabled } })} />
          {([['reviews', 'remindReviews'], ['exams', 'remindExams'], ['missed', 'remindMissed']] as const).map(([k, label]) => <Switch key={k} label={t(`prefs.${label}`)} disabled={!r.enabled} checked={r[k]!} onChange={(on) => set({ reminders: { ...r, [k]: on } })} />)}
        </div>
      </Group>
    </div>
  );
}
