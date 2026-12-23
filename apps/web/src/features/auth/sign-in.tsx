import { useMutation } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';
import { api } from '@/api/client';
import { useAdoptMe } from '@/api/session';
import type { Me } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { ErrorState, Notice } from '@/ui/feedback';
import { PasswordField, TextField } from '@/ui/field';
import { AuthLayout } from './layout';
import { useForm } from './use-form';
import { checkEmail, checkFilled } from './validate';

export function SignIn() {
  const { t } = useI18n();
  const adopt = useAdoptMe();
  const recovered = (useLocation().state as { recovered?: boolean } | null)?.recovered;
  const form = useForm({ email: '', password: '' }, { email: checkEmail, password: checkFilled });
  const signIn = useMutation({ mutationFn: () => api.post<Me>('/auth/login', { ...form.values, email: form.values.email.trim() }), onSuccess: adopt });
  const say = (name: 'email' | 'password') => { const k = form.error(name); return k ? t(k) : null; };
  return (
    <AuthLayout title={t('auth.signInTitle')} hint={t('auth.signInHint')}>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (form.ready(e.currentTarget)) signIn.mutate(); }}>
        {recovered ? <Notice tone="success" live>{t('auth.recovered')}</Notice> : null}
        {signIn.isError ? <ErrorState error={signIn.error} /> : null}
        <TextField label={t('auth.email')} type="email" inputMode="email" autoComplete="username" dir="ltr" className="text-start" placeholder="name@example.com" error={say('email')} {...form.bind('email')} />
        <PasswordField label={t('auth.password')} autoComplete="current-password" error={say('password')} {...form.bind('password')} />
        <Button type="submit" wide busy={signIn.isPending}>{t('auth.signIn')}</Button>
      </form>
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-small">
        <p>{t('auth.noAccount')} <Link to="/register" className="tap inline-flex items-center font-semibold text-primary-text">{t('auth.register')}</Link></p>
        <Link to="/recover" className="tap inline-flex items-center text-primary-text">{t('auth.forgot')}</Link>
      </div>
    </AuthLayout>
  );
}
