import { ArrowDown, ArrowUp, Check, X } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { IconButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { TextArea, TextField } from '@/ui/field';
import { useSlide } from '@/ui/use-slide';
import { dirOf } from '@/ui/direction';

export type Question = Schemas['QuestionOut'];
export type Answer = Schemas['AnswerIn'];
type Solution = Schemas['Solution'];

export const isFilled = (kind: Question['kind'], a: Answer): boolean => {
  switch (kind) {
    case 'choice': return Boolean(a.option);
    case 'multi': return (a.options?.length ?? 0) > 0;
    case 'boolean': return typeof a.value === 'boolean';
    case 'order': return (a.order?.length ?? 0) > 0;
    default: return Boolean(a.text?.trim());
  }
};
/** What "I don't remember" sends. */
export const nothing = (kind: Question['kind']): Answer => (kind === 'short' || kind === 'cloze' || kind === 'numeric' ? { text: '' } : {});

/** The first line asks. What follows is the text being asked about. */
export function Stem({ text, level = 1 }: { text: string; level?: 1 | 2 | 3 }) {
  const [first, ...rest] = text.split('\n');
  const Heading = `h${level}` as 'h1';
  return (
    <div className="grid gap-3">
      <Heading dir={dirOf(first)} className={level === 1 ? 'text-title' : 'text-heading'}>{first}</Heading>
      {rest.length > 0 ? <p dir={dirOf(rest.join(' '))} className="well measure px-4 py-3 text-lead">{rest.join('\n').replace(/^«|»$/g, '')}</p> : null}
    </div>
  );
}

function Option({ type, name, checked, onChange, label, state, locked }: { type: 'radio' | 'checkbox'; name: string; checked: boolean; onChange: () => void; label: ReactNode; state?: 'right' | 'wrong' | undefined; locked: boolean }) {
  const { t } = useI18n();
  return (
    <label className={cx('relative block', locked && 'cursor-default')}>
      <input type={type} name={name} checked={checked} disabled={locked} onChange={onChange} className="peer absolute inset-0 opacity-0" />
      <span className={cx(
        'answer flex min-h-15 items-center gap-3.5 rounded-control px-4.5 py-3.5 peer-focus-visible:outline-(length:--focus-width) peer-focus-visible:outline-offset-(--focus-gap) peer-focus-visible:outline-focus',
        state === 'right' ? 'bg-success-soft text-success-text shadow-[inset_0_0_0_2px_var(--success)]' : state === 'wrong' ? 'bg-error-soft text-error-text shadow-[inset_0_0_0_2px_var(--error)]' : checked ? 'answer-chosen bg-primary-soft text-on-primary-soft' : 'clay ink-room',
      )}>
        <span aria-hidden className={cx('grid size-6 shrink-0 place-items-center border-2', type === 'radio' ? 'rounded-full' : 'rounded-[6px]', state ? 'border-current' : checked ? 'border-primary bg-primary text-on-primary' : 'border-field-line')}>
          {state === 'right' ? <Check size={16} strokeWidth={3} /> : state === 'wrong' ? <X size={16} strokeWidth={3} /> : checked && type === 'checkbox' ? <Check size={16} strokeWidth={3} /> : checked ? <span className="size-2.5 rounded-full bg-on-primary" /> : null}
        </span>
        <span className="min-w-0 flex-1"><bdi>{label}</bdi></span>
        {state ? <span className="sr-only">{t(state === 'right' ? 'study.solution' : 'study.yourAnswer')}</span> : null}
      </span>
    </label>
  );
}

interface FormProps { question: Question; value: Answer; onChange: (answer: Answer) => void; locked?: boolean; solution?: Solution | undefined }

/** Put in order with two buttons a row. The rows slide, so it stays clear which one moved. */
function Ordered({ options, value, locked, onChange }: { options: Question['options']; value: string[] | null | undefined; locked: boolean; onChange: (order: string[]) => void }) {
  const { t } = useI18n();
  const order = value?.length ? value : options.map((o) => o.id);
  const list = useSlide<HTMLOListElement>(order.join());
  const text = new Map(options.map((o) => [o.id, o.text]));
  const move = (i: number, by: number) => {
    const next = [...order];
    [next[i], next[i + by]] = [next[i + by]!, next[i]!];
    onChange(next);
  };
  return (
    <div className="grid gap-2"><p className="text-small text-muted">{t('study.orderHint')}</p>
      <ol ref={list} className="grid gap-2">
        {order.map((id, i) => (
          <li key={id} data-row={id} className="clay ink-room flex min-h-14 items-center gap-2 rounded-control ps-4 pe-1.5">
            <span className="min-w-0 flex-1 py-2"><bdi>{text.get(id)}</bdi></span>
            {locked ? null : <>
              <IconButton label={t('study.up', { item: text.get(id) })} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={20} aria-hidden /></IconButton>
              <IconButton label={t('study.down', { item: text.get(id) })} disabled={i === order.length - 1} onClick={() => move(i, 1)}><ArrowDown size={20} aria-hidden /></IconButton>
            </>}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** One answer control for lessons, practice and exams. After marking it shows the key in place. */
export function AnswerForm({ question, value, onChange, locked = false, solution }: FormProps) {
  const { t } = useI18n();
  const name = useId();
  const stateOf = (id: string, checked: boolean) => (!solution ? undefined : solution.ids?.includes(id) ? 'right' as const : checked ? 'wrong' as const : undefined);
  switch (question.kind) {
    case 'choice':
      return (
        <fieldset className="grid gap-2.5"><legend className="sr-only">{t('study.chooseOne')}</legend>
          {question.options.map((o) => <Option key={o.id} type="radio" name={name} checked={value.option === o.id} locked={locked} onChange={() => onChange({ option: o.id })} label={o.text} state={stateOf(o.id, value.option === o.id)} />)}
        </fieldset>
      );
    case 'multi': {
      const chosen = value.options ?? [];
      return (
        <fieldset className="grid gap-2.5"><legend className="mb-2 text-small text-muted">{t('study.chooseMany')}</legend>
          {question.options.map((o) => <Option key={o.id} type="checkbox" name={name} checked={chosen.includes(o.id)} locked={locked} onChange={() => onChange({ options: chosen.includes(o.id) ? chosen.filter((x) => x !== o.id) : [...chosen, o.id] })} label={o.text} state={stateOf(o.id, chosen.includes(o.id))} />)}
        </fieldset>
      );
    }
    case 'boolean':
      return (
        <fieldset className="grid grid-cols-2 gap-2.5 tiny:grid-cols-1"><legend className="sr-only">{t('study.chooseOne')}</legend>
          {[true, false].map((v) => <Option key={String(v)} type="radio" name={name} checked={value.value === v} locked={locked} onChange={() => onChange({ value: v })} label={t(v ? 'study.yes' : 'study.no')} state={!solution ? undefined : solution.value === v ? 'right' : value.value === v ? 'wrong' : undefined} />)}
        </fieldset>
      );
    case 'order': return <Ordered options={question.options} value={value.order} locked={locked} onChange={(order) => onChange({ order })} />;
    case 'numeric':
      return <TextField label={t('study.numberAnswer')} inputMode="decimal" autoComplete="off" dir="ltr" className="max-w-52 text-lead" maxLength={40} readOnly={locked} value={value.text ?? ''} onChange={(e) => onChange({ text: e.target.value })} />;
    case 'cloze':
      return <TextField label={t('study.yourAnswer')} autoComplete="off" autoCapitalize="off" dir="auto" className="max-w-md text-lead" maxLength={200} readOnly={locked} value={value.text ?? ''} onChange={(e) => onChange({ text: e.target.value })} />;
    default:
      return <TextArea label={t('study.yourAnswer')} placeholder={t('study.answerPlaceholder')} rows={5} maxLength={6000} readOnly={locked} value={value.text ?? ''} onChange={(e) => onChange({ text: e.target.value })} />;
  }
}

export type Confidence = 1 | 2 | 3;
export function ConfidencePicker({ value, onChange }: { value: Confidence | null; onChange: (value: Confidence) => void }) {
  const { t } = useI18n();
  return (
    <Segmented label={t('study.confidence')} value={value === null ? null : (String(value) as '1')} onChange={(v) => onChange(Number(v) as Confidence)}
      options={[{ value: '1', label: t('study.guess') }, { value: '2', label: t('study.half') }, { value: '3', label: t('study.sure') }]} />
  );
}
