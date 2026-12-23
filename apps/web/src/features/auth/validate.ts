import type { Key } from '@/i18n';

/** Checked when a field is left, and again on submit. */
export const checkEmail = (value: string): Key | null => (!value.trim() ? 'auth.required' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()) ? null : 'auth.emailInvalid');
export const checkNewPassword = (value: string): Key | null => (!value ? 'auth.required' : value.length < 10 ? 'auth.short' : null);
export const checkFilled = (value: string): Key | null => (value.trim() ? null : 'auth.required');
