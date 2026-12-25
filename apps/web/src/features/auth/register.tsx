import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { api } from '@/api/client';
import { useAdoptMe } from '@/api/session';
import type { Me, Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { OptionCards } from '@/ui/choice';
import { ErrorState } from '@/ui/feedback';
import { PasswordField, TextField } from '@/ui/field';
import { Arrived } from './arrived';
import { AuthLayout } from './layout';
import { useForm } from './use-form';
import { checkEmail, checkFilled, checkNewPassword } from './validate';

type Kind = 'student' | 'teacher' | 'institute';

export function Register() {
  const { t } = useI18n();
  const adopt = useAdoptMe();
  const arrival: unknown = useLocation().state;
  const [kind, setKind] = useState<Kind>('student');
  // On a public address only people with the owner's code may sign up.
  const options = useQuery({ queryKey: ['auth', 'options'], queryFn: () => api.get<Schemas['AuthOptions']>('/auth/options'), staleTime: Infinity });
  const closed = options.data?.signup === 'code';
  const form = useForm(
    { code: '', display_name: '', organization_name: '', email: '', password: '' },
    { ...(closed ? { code: checkFilled } : {}), display_name: checkFilled, ...(kind === 'student' ? {} : { organization_name: checkFilled }), email: checkEmail, password: checkNewPassword },
  );
  const create = useMutation({
    mutationFn: () => {
      const { organization_name, ...rest } = form.values;
      return api.post<Me>('/auth/register', { ...rest, email: rest.email.trim(), account_type: kind, ...(kind === 'student' ? {} : { organization_name }) });
    },
    onSuccess: adopt,
  });
  const say = (name: keyof typeof form.values) => { const k = form.error(name); return k ? t(k) : null; };
  return (
    <AuthLayout title={t('auth.registerTitle')} hint={t('auth.registerHint')}>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (form.ready(e.currentTarget)) create.mutate(); }}>
        <Arrived />
        {create.isError ? <ErrorState error={create.error} /> : null}
        <OptionCards label={t('auth.accountType')} value={kind} onChange={setKind} options={[
          { value: 'student', label: t('auth.student'), hint: t('auth.studentHint') },
          { value: 'teacher', label: t('auth.teacher'), hint: t('auth.teacherHint') },
          { value: 'institute', label: t('auth.institute'), hint: t('auth.instituteHint') },
        ]} />
        <TextField label={t('auth.name')} autoComplete="name" maxLength={80} error={say('display_name')} {...form.bind('display_name')} />
        {kind === 'student' ? null : <TextField label={t('auth.organization')} autoComplete="organization" maxLength={80} error={say('organization_name')} {...form.bind('organization_name')} />}
        <TextField label={t('auth.email')} type="email" inputMode="email" autoComplete="username" dir="ltr" className="text-start" placeholder="name@example.com" error={say('email')} {...form.bind('email')} />
        <PasswordField label={t('auth.password')} autoComplete="new-password" hint={t('auth.passwordHint')} error={say('password')} {...form.bind('password')} />
        {/* Last, because a server that was asleep says late that it wants a code, and nothing above should move then. */}
        {closed ? <TextField label={t('auth.signupCode')} hint={t('auth.signupCodeHint')} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={60} dir="ltr" className="text-start" error={say('code')} {...form.bind('code')} /> : null}
        <Button type="submit" wide busy={create.isPending}>{t('auth.register')}</Button>
      </form>
      <p className="text-small">{t('auth.haveAccount')} <Link to="/signin" state={arrival} className="tap inline-flex items-center font-semibold text-primary-text">{t('auth.signIn')}</Link></p>
    </AuthLayout>
  );
}
