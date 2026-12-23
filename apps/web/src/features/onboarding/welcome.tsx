import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAccount } from '@/app/guard';
import { api } from '@/api/client';
import { meQuery, usePreferences } from '@/api/session';
import type { Me } from '@/api/types';
import { RoomPicker } from '@/features/settings/rooms';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { ErrorState } from '@/ui/feedback';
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
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (step > 1) heading.current?.focus(); }, [step]);

  const finish = useMutation({
    mutationFn: async (withSubject: boolean) => {
      if (withSubject && subject.trim()) await api.post('/subjects', { title: subject.trim() });
      return api.patch<Me>('/me', { onboarded: true });
    },
    onSuccess: (updated) => { client.setQueryData(meQuery.queryKey, updated); void navigate('/', { replace: true }); },
  });

  const titles = [t('onboarding.roomTitle'), t('onboarding.timeTitle'), t('onboarding.subjectTitle')];
  const hints = [t('onboarding.roomHint'), t('onboarding.timeHint'), t('onboarding.subjectHint')];
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-2xl content-start gap-6 px-5 pt-8 pb-10 sm:content-center">
      <div aria-hidden className="flex gap-1.5">{[1, 2, 3].map((i) => <span key={i} className={cx('h-1 flex-1 rounded-full transition-colors duration-(--motion-calm)', i <= step ? 'bg-primary' : 'bg-line-strong')} />)}</div>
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
      {step === 3 ? <TextField label={t('onboarding.subjectName')} value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} placeholder="Switching" dir="auto" /> : null}
      {finish.isError ? <ErrorState error={finish.error} /> : null}
      <div className="flex flex-wrap gap-2">
        {step < 3 ? <Button onClick={() => { if (step === 2) change({ weekly_goal_minutes: goal }); setStep(step + 1); }}>{t('onboarding.continue')}</Button> : <Button busy={finish.isPending} disabled={!subject.trim()} onClick={() => finish.mutate(true)}>{t('onboarding.start')}</Button>}
        {step > 1 ? <Button look="quiet" onClick={() => setStep(step - 1)}>{t('common.back')}</Button> : null}
        {step === 3 ? <Button look="plain" onClick={() => finish.mutate(false)}>{t('onboarding.skip')}</Button> : null}
      </div>
    </main>
  );
}
