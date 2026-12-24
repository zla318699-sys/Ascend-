import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { startNote, useCarry, useShelf } from '@/features/notes/live';
import { removeNote, treeOf } from '@/features/notes/sync';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { useLive } from '@/store/shelf';
import { Button, IconButton } from '@/ui/button';
import { dirOf } from '@/ui/direction';
import { TextArea } from '@/ui/field';

const own = words({ write: 'تعليقك على الخطوة {step}', keep: 'احفظ التعليق', yours: 'تعليقاتك هنا', at: 'الخطوة {step}', where: 'بتتحفظ مع ملاحظاتك.', remove: 'امسح التعليق' }, { write: 'Your remark on step {step}', keep: 'Keep the remark', yours: 'Your remarks here', at: 'Step {step}', where: 'Kept with your notes.', remove: 'Delete the remark' });

/** The learner's own words beside a step. They are notes like any other, and lead back to the step they were written on. */
export default function Remarks({ sim, title, step, onStep }: { sim: string; title: string; step: number; onStep: (step: number) => void }) {
  const say = useWords(own);
  const { comma, number } = useI18n();
  const shelf = useShelf();
  const { soon } = useCarry();
  const [text, setText] = useState('');
  const mine = useLive(async () => (await shelf.notes.toArray()).filter((n) => n.state !== 'removed' && n.about?.kind === 'sim' && n.about.id === sim).sort((a, b) => (a.about?.step ?? 0) - (b.about?.step ?? 0)), [shelf, sim]);
  const keep = () => { void startNote(shelf, { title: `${title}${comma}${say('at', { step: number(step + 1) })}`, body: text.trim(), doc: treeOf(text.trim()), about: { kind: 'sim', id: sim, step, page: null } }).then(() => { setText(''); soon(); }); };
  return (
    <section className="appear grid gap-3 rounded-control border border-line p-3">
      <TextArea label={say('write', { step: number(step + 1) })} hint={say('where')} rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
      <Button look="quiet" className="w-fit" disabled={!text.trim()} onClick={keep}>{say('keep')}</Button>
      {mine && mine.length > 0 ? (
        <ul aria-label={say('yours')} className="grid gap-1">
          {mine.map((n) => <li key={n.id} className="flex items-start gap-2"><button type="button" onClick={() => onStep(n.about?.step ?? 0)} className="tap grid min-w-0 flex-1 content-center rounded-control px-2 py-1 text-start hover:bg-sunken"><span className="text-micro text-muted">{say('at', { step: number((n.about?.step ?? 0) + 1) })}</span><span dir={dirOf(n.body)} className="text-small">{n.body}</span></button><IconButton label={say('remove')} onClick={() => void removeNote(shelf, n.id).then(soon)}><Trash2 size={17} aria-hidden /></IconButton></li>)}
        </ul>
      ) : null}
    </section>
  );
}
