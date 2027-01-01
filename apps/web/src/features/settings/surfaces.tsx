import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { api } from '@/api/client';
import { homeQuery, keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { HOME } from '@/features/lab/sample';
import { FIELDS, simOf } from '@/features/studio/registry';
import { Scene } from '@/features/studio/scenes';
import { FirstPage } from '@/features/today/first-page';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Segmented, Switch } from '@/ui/choice';
import { Chip, Notice, Skeleton } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { PageHead } from '@/ui/stage';
import { Prose } from '@/ui/text';
import { Tile, TileHead } from '@/ui/tile';

const MinutesChart = lazy(() => import('@/features/insights/charts').then((m) => ({ default: m.MinutesChart })));
export type SurfaceId = 'today' | 'read' | 'form' | 'chart' | 'lab';

const own = words({
  readTitle: 'كده هتقرا الدرس',
  read: 'الشرح سطوره قصيرة ومساحته هادية، والكلمة المهمة بتبان من غير ما تصرخ.\n- المصطلح الإنجليزي، زي Router أو Frame Relay، بيقف في مكانه وسط الكلام العربي.\n- الأرقام بتتكتب زي ما اخترت في اللغة.\nولو الجزء عليه رسمة، بتقف جنب الكلام أو تحته.',
  note: 'وده شكل التنبيه لما يكون فيه حاجة محتاجة تتراجع.', ask: 'فهمت، اسألني', again: 'اشرحها بطريقة تانية', part: 'الجزء التاني',
  form: 'بياناتك', name: 'اسمك', subject: 'المادة', none: 'من غير مادة', short: 'الخانة دي مطلوبة', code: 'الكود', length: 'المدة', on: 'التذكيرات', save: 'احفظ', cancel: 'إلغاء',
  minutes: 'دقايق المذاكرة', yours: 'من مذاكرتك آخر أسابيع.', sample: 'أرقام للمعاينة بس، لأن لسه مفيش مذاكرة متسجلة.', good: 'صح', due: 'قربت تتنسي', bad: 'مش دي',
}, {
  readTitle: 'This is how a lesson reads',
  read: 'The explanation has short lines and quiet space, and an important word stands out without shouting.\n- A term such as Router or Frame Relay keeps its place inside the sentence.\n- Numbers are written the way you chose under language.\nWhere a part has a drawing, it stands beside the words or under them.',
  note: 'And this is a notice, when something needs another look.', ask: 'Got it, ask me', again: 'Explain it another way', part: 'Part two',
  form: 'Your details', name: 'Your name', subject: 'Subject', none: 'No subject', short: 'This field is required', code: 'Code', length: 'Length', on: 'Reminders', save: 'Save', cancel: 'Cancel',
  minutes: 'Minutes of study', yours: 'From your own last weeks.', sample: 'Numbers for the preview only, because no study has been recorded yet.', good: 'Right', due: 'Fading', bad: 'Not this one',
});
const still = () => undefined;

/** The learner's own first page. */
function Today() {
  const me = useAccount();
  const home = useQuery(homeQuery);
  return home.data ? <FirstPage framed home={home.data} name={me.user.display_name.split(' ')[0] ?? ''} ladder={me.user.preferences.ladder ?? []} morning /> : <Skeleton className="h-96 rounded-tile" />;
}

/** The words are about the page itself. A made-up lesson would look like one from the learner's files. */
function Read() {
  const say = useWords(own);
  return (
    <Tile className="mx-auto grid max-w-3xl gap-5 p-6 @2xl/page:p-9">
      <p className="text-small text-muted">{say('part')}</p>
      <h1 className="text-title">{say('readTitle')}</h1>
      <Prose text={say('read')} className="text-reading" />
      <Notice tone="due">{say('note')}</Notice>
      <div className="flex flex-wrap gap-2"><Button>{say('ask')}</Button><Button look="quiet">{say('again')}</Button></div>
    </Tile>
  );
}

function Form() {
  const say = useWords(own);
  const me = useAccount();
  const subjects = useSubjects();
  return (
    <Tile className="mx-auto grid max-w-3xl gap-5 p-6 @2xl/page:p-9">
      <h1 className="text-title">{say('form')}</h1>
      <div className="grid gap-4 @lg/page:grid-cols-2">
        <TextField label={say('name')} value={me.user.display_name} onChange={still} />
        <SelectField label={say('subject')}><option>{subjects.data?.[0]?.title ?? say('none')}</option></SelectField>
        <TextField label={say('code')} error={say('short')} value="" onChange={still} />
        <Segmented label={say('length')} value="b" onChange={still} options={[{ value: 'a', label: '25' }, { value: 'b', label: '40' }, { value: 'c', label: '50' }]} />
      </div>
      <Switch label={say('on')} checked onChange={still} />
      <div className="flex flex-wrap gap-2"><Button>{say('save')}</Button><Button look="quiet">{say('cancel')}</Button></div>
    </Tile>
  );
}

function Chart() {
  const say = useWords(own);
  const subject = useSubjects().data?.[0]?.id;
  const data = useQuery({ queryKey: [...keys.insights, subject], queryFn: () => api.get<Schemas['InsightsOut']>('/insights', { subject_id: subject }), enabled: Boolean(subject) });
  const mine = data.data?.days.some((d) => d.minutes > 0) ? data.data.days : null;
  const shown = mine ?? HOME.week.days.map((d) => ({ ...d, answers: 0, correct: 0 }) as Schemas['DayPoint']);
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <Tile className="grid gap-4 p-6"><TileHead title={say('minutes')} /><p className="text-small text-muted">{say(mine ? 'yours' : 'sample')}</p><Suspense fallback={<Skeleton className="h-52" />}><MinutesChart days={shown} title={say('minutes')} /></Suspense></Tile>
      <Tile className="flex flex-wrap gap-2 p-6"><Chip tone="success">{say('good')}</Chip><Chip tone="due">{say('due')}</Chip><Chip tone="error">{say('bad')}</Chip></Tile>
    </div>
  );
}

/** A lab of this term, under its own name. */
const LAB = simOf('port-b')!;
const SHELF = FIELDS.find((f) => f.id === LAB.field)!;
function Lab() {
  const n = useI18n().locale === 'ar' ? 0 : 1;
  return <div className="grid grid-cols-1 gap-(--gap)"><PageHead thing={SHELF.thing} title={LAB.title[n]} hint={SHELF.title[n]} /><Scene id={LAB.id} /></div>;
}

const PAGES: Record<SurfaceId, () => React.ReactNode> = { today: Today, read: Read, form: Form, chart: Chart, lab: Lab };
/** Five kinds of page, each made of the parts that the app itself is made of. */
export default function Surface({ id }: { id: SurfaceId }) {
  const Page = PAGES[id];
  return <Page />;
}
