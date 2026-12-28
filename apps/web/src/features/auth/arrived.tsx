import { useLocation } from 'react-router';
import type { Arrival } from '@/app/guard';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Notice } from '@/ui/feedback';

const own = words({
  expired: 'خرجت من حسابك عشان عدّى وقت طويل. ادخل تاني، وهترجع لنفس المكان.', invited: 'معاك دعوة. ادخل بحسابك أو اعمل واحد ليك، وبعدها إنت اللي بتقبلها.',
}, {
  expired: 'You were signed out because a long time went by. Sign in again and you are back where you were.', invited: 'You have an invitation. Sign in or make an account of your own, and then accept it yourself.',
});

/** Why this person sees the way in, when there is more to it than a first visit. */
export function Arrived() {
  const state = useLocation().state as Arrival | null;
  const { t } = useI18n();
  const say = useWords(own);
  return (
    <>
      {state?.recovered ? <Notice tone="success" live>{t('auth.recovered')}</Notice> : null}
      {state?.expired ? <Notice tone="info" live>{say('expired')}</Notice> : null}
      {state?.from?.includes('#join=') ? <Notice tone="info">{say('invited')}</Notice> : null}
    </>
  );
}
