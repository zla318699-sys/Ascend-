import { Search } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { Sketch } from '@/ui/sketch';

const Palette = lazy(() => import('@/features/search/palette'));
const own = words({
  page: 'مفيش صفحة هنا', pageHint: 'الرابط اتغيّر أو اتمسح.', item: 'الحاجة دي مش هنا', itemHint: 'اتمسحت، أو مش متاحة لحسابك.',
  back: 'ارجع', home: 'روح لليوم', search: 'دوّر',
}, {
  page: 'There is no page here', pageHint: 'The link has changed or was deleted.', item: 'This is not here', itemHint: 'It was deleted, or your account cannot open it.',
  back: 'Go back', home: 'Go to today', search: 'Search',
});

/** A page opened by itself, from another app or a new tab, has nothing behind it. */
const somethingBehind = () => ('navigation' in window ? (window.navigation as { canGoBack: boolean }).canGoBack : window.history.length > 1);

/**
 * An address that leads nowhere, or a thing that is not there for this person. What was deleted and what belongs to
 * somebody else say the same, so nobody learns from here that it exists.
 */
export default function Missing({ item }: { item?: boolean }) {
  const say = useWords(own);
  const navigate = useNavigate();
  const [behind] = useState(somethingBehind);
  const [looking, setLooking] = useState(false);
  return (
    <section className="mx-auto grid w-full max-w-md grid-cols-1 justify-items-center gap-1 py-[min(11dvh,6rem)] text-center">
      <Sketch name="loupe" show className="mb-2 w-40 max-w-full" />
      <h1 className="text-title">{say(item ? 'item' : 'page')}</h1>
      <p className="text-muted">{say(item ? 'itemHint' : 'pageHint')}</p>
      <div className="flex flex-wrap justify-center gap-2 pt-4">
        {behind ? <Button onClick={() => void navigate(-1)}>{say('back')}</Button> : null}
        <LinkButton look={behind ? 'quiet' : 'primary'} to="/">{say('home')}</LinkButton>
        <Button look="plain" icon={<Search size={18} aria-hidden />} aria-haspopup="dialog" onClick={() => setLooking(true)}>{say('search')}</Button>
      </div>
      {looking ? <Suspense fallback={null}><Palette query="" onClose={() => setLooking(false)} /></Suspense> : null}
    </section>
  );
}
