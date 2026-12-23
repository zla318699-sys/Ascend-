import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAccount } from '@/app/guard';
import { api } from '@/api/client';
import { keepNewest } from '@/api/newest';
import { meQuery, usePreferences } from '@/api/session';
import type { Me, Schemas } from '@/api/types';
import { RoomPicker } from '@/features/settings/rooms';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { ErrorState, LoadingBlock } from '@/ui/feedback';
import { TextField } from '@/ui/field';

const GOALS = [180, 300, 360, 480, 600, 900];

export function Welcome() {
  const { t, minutes } = useI18n();
  const me = useAccount();
  const { change } = usePreferences();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState(me.user.preferences.weekly_goal_minutes ?? 360);
  const [subject, setSubject] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const starters = useQuery({ queryKey: ['starters'], queryFn: () => api.get<Schemas['StarterOut'][]>('/starters'), enabled: step === 3 });
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (step > 1) heading.current?.focus(); }, [step]);

  const finish = useMutation({
    mutationFn: async (withSubject: boolean) => {
      // Days and study hours follow the clock on the learner's wall.
      await api.patch('/me/preferences', { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
      if (withSubject) {
        for (const slug of picked) await api.post(`/starters/${slug}`);
        if (subject.trim()) await api.post('/subjects', { title: subject.trim() });
      }
      return api.patch<Me>('/me', { onboarded: true });
    },
    onSuccess: async (updated) => { await keepNewest(client, meQuery.queryKey, updated); void navigate('/', { replace: true }); },
  });

  const titles = [t('onboarding.roomTitle'), t('onboarding.timeTitle'), t('onboarding.subjectTitle')];
  const hints = [t('onboarding.roomHint'), t('onboarding.timeHint'), t('onboarding.subjectHint')];
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-2xl content-start gap-6 px-5 pt-8 pb-10 sm:content-center">
      <div aria-hidden className="flex gap-1.5">{[1, 2, 3].map((i) => <span key={i} className={cx('h-1 flex-1 rounded-full transition-colors duration-(--motion-calm)', i <= step ? 'bg-primary' : 'bg-line-strong')} />)}</div>
      {/* Each step arrives as a whole; the bar above it only fills. */}
      <div key={step} className={cx('grid gap-6', step > 1 && 'arrive')}>
      <header className="grid gap-1">
        <p className="sr-only">{t('onboarding.step', { current: step, total: 3 })}</p>
        <h1 ref={heading} tabIndex={-1} className="text-title outline-none">{titles[step - 1]}</h1>
        <p className="measure text-muted">{hints[step - 1]}</p>
      </header>
      {step === 1 ? <RoomPicker onChoose={(theme) => change({ theme })} /> : null}
      {step === 2 ? (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-small font-semibold">{t('onboarding.goal')}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {GOALS.map((g) => (
              <label key={g} className="relative">
                <input type="radio" name="goal" checked={goal === g} onChange={() => setGoal(g)} className="peer absolute inset-0 opacity-0" />
                <span className="tap grid place-items-center rounded-control border border-line-strong bg-surface py-3 peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:font-semibold peer-focus-visible:outline-3 peer-focus-visible:outline-focus">{minutes(g)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      {step === 3 ? (
        <>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-small font-semibold">{t('onboarding.starter')}</legend>
            <p className="measure text-small text-muted">{t('onboarding.starterHint')}</p>
            {starters.isPending ? <LoadingBlock lines={2} /> : starters.isError ? <ErrorState error={starters.error} /> : (
              <div className="flex flex-wrap gap-2 pt-1">
                {starters.data.map((s) => (
                  <label key={s.slug} className="relative">
                    <input type="checkbox" checked={picked.includes(s.slug)} onChange={(e) => setPicked((list) => (e.target.checked ? [...list, s.slug] : list.filter((x) => x !== s.slug)))} className="peer absolute inset-0 opacity-0" />
                    <span className="tap grid place-items-center rounded-control border border-line-strong bg-surface px-4 peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:font-semibold peer-focus-visible:outline-3 peer-focus-visible:outline-focus" dir="auto">{s.title}</span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>
          <TextField label={t('onboarding.subjectName')} optional value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} dir="auto" />
        </>
      ) : null}
      </div>
      {finish.isError ? <ErrorState error={finish.error} /> : null}
      <div className="flex flex-wrap gap-2">
        {step < 3 ? <Button onClick={() => { if (step === 2) change({ weekly_goal_minutes: goal }); setStep(step + 1); }}>{t('onboarding.continue')}</Button> : <Button busy={finish.isPending} disabled={!subject.trim() && picked.length === 0} onClick={() => finish.mutate(true)}>{t('onboarding.start')}</Button>}
        {step > 1 ? <Button look="quiet" onClick={() => setStep(step - 1)}>{t('common.back')}</Button> : null}
        {step === 3 ? <Button look="plain" onClick={() => finish.mutate(false)}>{t('onboarding.skip')}</Button> : null}
      </div>
    </main>
  );
}
