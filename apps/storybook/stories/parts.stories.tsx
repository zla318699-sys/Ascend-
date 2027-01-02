import { BookOpen, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ApiError, OfflineError } from '@/api/client';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { OptionCards, Segmented, Switch } from '@/ui/choice';
import { Tabs } from '@/ui/tabs';
import { Confirm, Dialog } from '@/ui/dialog';
import { Chip, EmptyState, ErrorState, LoadingBlock, Meter, Notice, Skeleton, useToast } from '@/ui/feedback';
import { InlineSelect, PasswordField, SelectField, TextArea, TextField } from '@/ui/field';
import { Panes } from '@/ui/panes';
import { Pieces } from '@/ui/progress';
import { SearchField } from '@/ui/search-field';
import { Prose, Section } from '@/ui/text';
import { LinkTile, Tile, TileHead } from '@/ui/tile';
import { Way } from '@/ui/way';
import Missing from '@/app/missing';
import preview from '../.storybook/preview';

const meta = preview.meta({ title: 'Parts' });
const Row = ({ children }: { children: React.ReactNode }) => <div className="flex flex-wrap items-center gap-3">{children}</div>;

export const Buttons = meta.story({
  render: () => (
    <div className="grid gap-5">
      {(['primary', 'quiet', 'feature', 'danger', 'plain'] as const).map((look) => <Row key={look}><Button look={look}>كمّل الدرس</Button><Button look={look} size="large" icon={<BookOpen size={20} aria-hidden />}>ابدأ</Button><Button look={look} busy>بيتحفظ</Button><Button look={look} disabled>مقفول</Button></Row>)}
      <Row><LinkButton to="/">رابط</LinkButton><IconButton label="امسح"><Trash2 size={20} aria-hidden /></IconButton><IconButton label="ضيف"><Plus size={20} aria-hidden /></IconButton></Row>
      <Button wide>بعرض المكان كله</Button>
    </div>
  ),
});

function Choosing() {
  const [a, setA] = useState<'day' | 'night' | 'auto'>('day');
  const [b, setB] = useState<'simple' | 'detailed'>('simple');
  const [on, setOn] = useState(true);
  return (
    <div className="grid max-w-xl gap-6">
      <Segmented label="الإضاءة" value={a} onChange={setA} options={[{ value: 'day', label: 'نهاري' }, { value: 'night', label: 'ليلي' }, { value: 'auto', label: 'مع الجهاز' }]} />
      <OptionCards label="الشرح" value={b} onChange={setB} options={[{ value: 'simple', label: 'بسيط', hint: 'أقصر طريق للفكرة' }, { value: 'detailed', label: 'مفصّل', hint: 'كل خطوة بسببها' }]} />
      <Switch label="تذكير بالمراجعة" hint="مرة واحدة في اليوم" checked={on} onChange={setOn} />
      <Switch label="مقفول" checked={false} disabled onChange={() => {}} />
      <Tabs label="أقسام" items={[{ to: '/', label: 'الدروس', end: true }, { to: '/map', label: 'الخريطة' }, { to: '/bank', label: 'الأسئلة' }]} />
    </div>
  );
}
export const Choices = meta.story({ render: () => <Choosing /> });

export const Fields = meta.story({
  render: () => (
    <div className="grid max-w-xl gap-5">
      <TextField label="اسم المادة" hint="زي ما هو مكتوب على الكتاب" defaultValue="Switching" />
      <TextField label="البريد الإلكتروني" error="العنوان ده ناقص." defaultValue="name@" dir="ltr" />
      <TextField label="مقفول" disabled defaultValue="مش بيتغيّر" />
      <PasswordField label="كلمة السر" defaultValue="olive-branch" autoComplete="off" />
      <TextArea label="ملاحظة" optional rows={3} placeholder="اكتب هنا" />
      <SelectField label="الأسبوع"><option>٦ ساعات</option><option>١٠ ساعات</option></SelectField>
      <Row><span>رتّب حسب</span><InlineSelect label="الترتيب"><option>الأحدث</option><option>الأصعب</option></InlineSelect></Row>
    </div>
  ),
});

function Saying() {
  const toast = useToast();
  return (
    <div className="grid max-w-2xl gap-5">
      <Row>{(['neutral', 'info', 'success', 'warning', 'due', 'error'] as const).map((t) => <Chip key={t} tone={t}>{t}</Chip>)}</Row>
      {(['info', 'success', 'warning', 'due', 'error'] as const).map((t) => <Notice key={t} tone={t} action={<Button look="plain">افتح</Button>}>جملة واحدة بتقول حصل إيه، وتعمل إيه بعده.</Notice>)}
      <Meter value={0.64} label="٦٤٪ متقن" /><Meter value={0.2} tone="error" label="٢٠٪" />
      <Pieces label="٣ أجزاء من ٥" pieces={['done', 'done', 'now', 'left', 'parked']} />
      <Button className="w-fit" look="quiet" onClick={() => toast('اتحفظ.')}>وريني الرسالة</Button>
    </div>
  );
}
export const Feedback = meta.story({ render: () => <Saying /> });

export const Waiting = meta.story({ render: () => <div className="grid gap-5"><LoadingBlock lines={3} /><div className="grid grid-cols-3 gap-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div></div> });
export const Empty = meta.story({ render: () => <Tile className="p-2"><EmptyState level={1} thing="lens" title="مفيش نتايج" hint="جرّب كلمة تانية، أو افتح المكتبة." action={<LinkButton to="/library">المكتبة</LinkButton>} /></Tile> });
export const Problems = meta.story({ render: () => <div className="grid gap-4"><ErrorState error={new OfflineError()} onRetry={() => {}} /><ErrorState error={new ApiError({ status: 404, code: 'not_found', title: 'Not found' })} back="/" /><ErrorState error={new ApiError({ status: 500, code: 'internal', title: 'Internal' })} onRetry={() => {}} /></div> });

export const Tiles = meta.story({
  render: () => (
    <div className="bento sm:grid-cols-2 lg:grid-cols-3">
      {(['plain', 'primary', 'accent', 'secondary', 'velvet'] as const).map((tone) => <Tile key={tone} tone={tone} petal={tone === 'velvet'} className="grid gap-2 p-5"><TileHead title={tone} action={<Button look="plain">افتح</Button>} /><p>سطر واحد بيشرح البلاطة دي.</p></Tile>)}
      <Tile look="well" className="p-5">well</Tile><Tile look="pane" className="p-5">pane</Tile>
      <LinkTile to="/" className="p-5">بلاطة بتفتح صفحة</LinkTile>
    </div>
  ),
});

export const Text = meta.story({ render: () => <Section title="عنوان قسم" hint="سطر تحته"><Prose text={'فقرة فيها **كلمة مهمة** ومصطلح `MAC table`.\n\n- نقطة\n- نقطة تانية\n\n1. خطوة\n2. خطوة تانية'} /></Section> });

function Asking() {
  const [open, setOpen] = useState(true);
  const [sure, setSure] = useState(false);
  return (
    <div className="min-h-96"><Row><Button onClick={() => setOpen(true)}>افتح النافذة</Button><Button look="danger" onClick={() => setSure(true)}>امسح</Button></Row>
      <Dialog open={open} onClose={() => setOpen(false)} title="اعمل بطاقة" footer={<Button onClick={() => setOpen(false)}>احفظ</Button>}><TextField label="الوش" defaultValue="يعني إيه VLAN؟" /></Dialog>
      <Confirm open={sure} onClose={() => setSure(false)} onConfirm={() => setSure(false)} title="تمسح المادة؟" body="دروسها وبطاقاتها هتتمسح معاها، ومش هترجع." action="امسح" />
    </div>
  );
}
export const Dialogs = meta.story({ render: () => <Asking /> });

function Finding() {
  const [value, setValue] = useState('سوي');
  return (
    <div className="grid max-w-xl gap-5">
      <SearchField label="دوّر في دروسك" value={value} onChange={setValue} />
      <Tile className="p-2"><Way to="/review" icon={RotateCcw} title="راجع ٧ بطاقات" why="قرّبت تتنسي، ١٠ دقايق" urgent /><Way to="/study" icon={BookOpen} title="كمّل الدرس" why="وقفت عند الجزء ٣ من ٤" /></Tile>
    </div>
  );
}
export const Ways = meta.story({ name: 'Search field and ways on', render: () => <Finding /> });
export const TwoPanes = meta.story({
  name: 'A text and what belongs to it',
  render: () => (
    <Panes label="الدرس" first="الشرح" words={{ close: 'اقفل العمود', open: (what) => `افتح ${what}` }} main={<Tile className="p-6"><Prose text="السويتش بيتعلّم عنوان كل جهاز من الإطار اللي بييجي منه." /></Tile>}
      beside={[{ id: 'try', label: 'التجربة', body: <Tile className="min-h-48 p-6">التجربة هنا</Tile> }, { id: 'terms', label: 'المصطلحات', body: <Tile className="min-h-48 p-6"><bdi>MAC table</bdi></Tile> }]} />
  ),
});
export const Nowhere = meta.story({ name: 'An address that leads nowhere', render: () => <Missing /> });
