import { useAccount } from '@/app/guard';
import { useWords, words } from '@/i18n/words';
import { PasswordField, TextField } from '@/ui/field';
import { settingsWords } from './settings-words';

const own = words({ code: 'الكود اللي بتدخل بيه', hint: 'اكتبه عشان نتأكد إنه إنت.' }, { code: 'The code you come in with', hint: 'Type it, so we know that it is you.' });

/** What somebody types to show that it is them: the password, or the code of a learner who has no password. */
export function Proof({ value, onChange, hint }: { value: string; onChange: (typed: string) => void; hint?: string }) {
  const st = useWords(settingsWords);
  const say = useWords(own);
  const { user } = useAccount();
  const field = { value, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  if (user.email === null) return <TextField label={say('code')} hint={say('hint')} dir="ltr" className="text-start font-mono" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} {...field} />;
  return <PasswordField label={st('currentPassword')} {...(hint ? { hint } : {})} autoComplete="current-password" {...field} />;
}
