import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useLook } from '@/ade/theme';
import { useAccount, type Arrival } from '@/app/guard';
import { Backdrop } from '@/app/backdrop';
import { PageBox } from '@/ui/page-box';
import { api } from '@/api/client';
import { keepNewest } from '@/api/newest';
import { meQuery, usePreferences } from '@/api/session';
import type { Me, Schemas } from '@/api/types';
import { Scenery } from '@/features/auth/layout';
import { RoomPicker } from '@/features/settings/rooms';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { ErrorState, LoadingBlock } from '@/ui/feedback';
import { TextField } from '@/ui/field';
import { Thing } from '@/ui/thing';
import { thingFor, type ThingName } from '@/ui/things';

type StepName = 'room' | 'time' | 'subject';
const THING: Record<StepName, ThingName> = { room: 'swatches', time: 'sundial', subject: 'cabinet' };
const WORD: Record<StepName, string> = { room: 'Room', time: 'Time', subject: 'Begin' };
/** Whoever teaches is not asked for hours to study in, and ends where a class begins. */
const LEARN: StepName[] = ['room', 'time', 'subject'], TEACH: StepName[] = ['room', 'subject'];
const own = words({ teachTitle: 'المادة اللي بتدرّسها', teachHint: 'ضيفها دلوقتي أو بعدين. بعدها هتعمل فصل وتبعت كوده للطلاب.' }, { teachTitle: 'The subject you teach', teachHint: 'Add it now or later. After it you make a class and send its code to your students.' });
const GOALS = [180, 300, 360, 480, 600, 900];

export function Welcome() {
  const { t, minutes } = useI18n();
  const me = useAccount();
  const { change } = usePreferences();
  const { theme } = useLook();
  const client = useQueryClient();
  const navigate = useNavigate();
  // An invitation, or a page that somebody sent: what they came for is still there after the welcome.
  const from = (useLocation().state as Arrival | null)?.from;
  const say = useWords(own);
  const teach = me.permissions.includes('classes.manage');
  const way = teach ? TEACH : LEARN;
  const [step, setStep] = useState(1);
  const at = way[step - 1]!;
  const [goal, setGoal] = useState(me.user.preferences.weekly_goal_minutes ?? 360);
  const [subject, setSubject] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const starters = useQuery({ queryKey: ['starters'], queryFn: () => api.get<Schemas['StarterOut'][]>('/starters'), enabled: at === 'subject' });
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
    onSuccess: async (updated) => { await keepNewest(client, meQuery.queryKey, updated); void navigate(from && from !== '/' && !from.startsWith('/welcome') ? from : me.permissions.includes('institute.view') ? '/institute' : teach ? '/classes' : '/', { replace: true }); },
  });

  const titles: Record<StepName, string> = { room: t('onboarding.roomTitle'), time: t('onboarding.timeTitle'), subject: teach ? say('teachTitle') : t('onboarding.subjectTitle') };
  const hints: Record<StepName, string> = { room: t('onboarding.roomHint'), time: t('onboarding.timeHint'), subject: teach ? say('teachHint') : t('onboarding.subjectHint') };
  return (
    <div className="relative">
    <Backdrop />
    <main className="mx-auto grid min-h-dvh w-full max-w-7xl content-start px-3 pt-3 pb-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:content-center lg:gap-8 lg:px-8">
      <Scenery thing={THING[at]} word={WORD[at]} className="h-48 lg:order-2 lg:h-auto lg:min-h-[min(42rem,86dvh)]" />
      <PageBox className="tile ink-room z-1 -mt-7 grid content-center gap-6 self-center p-5 sm:p-8 lg:mt-0">
      <div aria-hidden className="flex items-center gap-2">{way.map((_, n) => n + 1).map((i) => <span key={i} className={cx('leaf-bud border-2 transition-all duration-(--time-settle) ease-settle', i <= step ? 'size-5 border-primary bg-primary' : 'size-4 border-line-strong')} />)}</div>
      {/* Each step arrives as a whole; the bar above it only fills. */}
      <div key={step} className={cx('grid gap-6', step > 1 && 'arrive')}>
      <header className="grid gap-1">
        <p className="sr-only">{t('onboarding.step', { current: step, total: way.length })}</p>
        <h1 ref={heading} tabIndex={-1} className="text-title outline-none">{titles[at]}</h1>
        <p className="measure text-muted">{hints[at]}</p>
      </header>
      {at === 'room' ? <RoomPicker value={theme} onChoose={(id) => change({ theme: id })} /> : null}
      {at === 'time' ? (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-small font-semibold">{t('onboarding.goal')}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {GOALS.map((g) => (
              <label key={g} className="relative">
                <input type="radio" name="goal" checked={goal === g} onChange={() => setGoal(g)} className="peer absolute inset-0 opacity-0" />
                <span className="tap answer clay grid place-items-center rounded-control py-3.5 peer-checked:answer-chosen peer-checked:bg-primary-soft peer-checked:font-semibold peer-focus-visible:outline-3 peer-focus-visible:outline-focus peer-focus-visible:outline-offset-2">{minutes(g)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      {at === 'subject' ? (
        <>
          <fieldset className="grid gap-2">
            <legend className="mb-1 text-small font-semibold">{t('onboarding.starter')}</legend>
            <p className="measure text-small text-muted">{t('onboarding.starterHint')}</p>
            {starters.isPending ? <LoadingBlock lines={2} /> : starters.isError ? <ErrorState error={starters.error} onRetry={() => void starters.refetch()} /> : (
              <div className="flex flex-wrap gap-2 pt-1">
                {starters.data.map((s) => (
                  <label key={s.slug} className="relative">
                    <input type="checkbox" checked={picked.includes(s.slug)} onChange={(e) => setPicked((list) => (e.target.checked ? [...list, s.slug] : list.filter((x) => x !== s.slug)))} className="peer absolute inset-0 opacity-0" />
                    <span className="tap answer clay flex items-center gap-2 rounded-control py-1.5 ps-2 pe-4 peer-checked:answer-chosen peer-checked:bg-primary-soft peer-checked:font-semibold peer-focus-visible:outline-3 peer-focus-visible:outline-focus peer-focus-visible:outline-offset-2"><Thing name={thingFor(s.title)} sizes="3rem" className="w-11" /><bdi>{s.title}</bdi></span>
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
        {at !== 'subject' ? <Button onClick={() => { if (at === 'time') change({ weekly_goal_minutes: goal }); setStep(step + 1); }}>{t('onboarding.continue')}</Button> : <Button busy={finish.isPending} disabled={!subject.trim() && picked.length === 0} onClick={() => finish.mutate(true)}>{t('onboarding.start')}</Button>}
        {step > 1 ? <Button look="quiet" onClick={() => setStep(step - 1)}>{t('common.back')}</Button> : null}
        {at === 'subject' ? <Button look="plain" onClick={() => finish.mutate(false)}>{t('onboarding.skip')}</Button> : null}
      </div>
      </PageBox>
    </main>
    </div>
  );
}
