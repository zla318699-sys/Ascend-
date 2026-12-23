import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { api } from '@/api/client';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { ErrorState } from '@/ui/feedback';
import { PasswordField, TextField } from '@/ui/field';
import { AuthLayout } from './layout';
import { useForm } from './use-form';
import { checkEmail, checkFilled, checkNewPassword } from './validate';

export function Recover() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const form = useForm({ email: '', code: '', new_password: '' }, { email: checkEmail, code: checkFilled, new_password: checkNewPassword });
  const recover = useMutation({ mutationFn: () => api.post<void>('/auth/recover', { ...form.values, email: form.values.email.trim() }), onSuccess: () => navigate('/signin', { state: { recovered: true } }) });
  const say = (name: keyof typeof form.values) => { const k = form.error(name); return k ? t(k) : null; };
  return (
    <AuthLayout title={t('auth.recover')} hint={t('auth.recoverHint')}>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (form.ready(e.currentTarget)) recover.mutate(); }}>
        {recover.isError ? <ErrorState error={recover.error} /> : null}
        <TextField label={t('auth.email')} type="email" autoComplete="username" dir="ltr" className="text-start" error={say('email')} {...form.bind('email')} />
        <TextField label={t('auth.recoveryCode')} dir="ltr" className="text-start font-mono" placeholder="ABCD-EFGH-JKLM" autoComplete="one-time-code" error={say('code')} {...form.bind('code')} />
        <PasswordField label={t('auth.newPassword')} autoComplete="new-password" hint={t('auth.passwordHint')} error={say('new_password')} {...form.bind('new_password')} />
        <Button type="submit" wide busy={recover.isPending}>{t('auth.recover')}</Button>
      </form>
      <Link to="/signin" className="tap inline-flex w-fit items-center text-small text-primary-text">{t('common.back')}</Link>
    </AuthLayout>
  );
}
