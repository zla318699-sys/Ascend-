import { useMemo, useState } from 'react';
import { PARTS, SAID, type Part } from '@/features/notes/report';
import { useI18n } from '@/i18n';
import { LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Player } from '../player';
import { useSay } from './parts';

interface Line { part: Part; ar: string; en: string; because: [string, string] }
/** One small experiment, told in seven sentences. It is made up for the exercise, and the page says so. */
const LINES: Line[] = [
  { part: 'method', ar: 'نقلنا ملف حجمه 1 جيجا بين جهازين خمس مرات بكل كابل، وسجّلنا الوقت.', en: 'We copied a 1 GB file between two computers five times with each cable and wrote down the time.', because: ['بتقول اتعمل إيه، بحيث حد تاني يقدر يعيده.', 'It says what was done, so someone else can repeat it.'] },
  { part: 'results', ar: 'متوسط السرعة مع Cat5e كان 890 ميجابت، ومع Cat6 كان 940 ميجابت.', en: 'The mean speed was 890 Mb/s with Cat5e and 940 Mb/s with Cat6.', because: ['أرقام من غير تفسير ولا رأي.', 'Numbers, with no explanation and no opinion.'] },
  { part: 'intro', ar: 'المعمل بيشتكي من بطء نقل الملفات، والتقرير ده بيحدد هل تغيير الكابلات يفرق.', en: 'The lab complains that copying files is slow. This report finds out whether new cables would help.', because: ['المشكلة، والهدف من التقرير.', 'The problem, and what the report is for.'] },
  { part: 'discussion', ar: 'الفرق صغير لأن كروت الشبكة نفسها حدها 1 جيجابت، فالكابل مش هو عنق الزجاجة.', en: 'The difference is small because the network cards stop at 1 Gb/s, so the cable is not what holds it back.', because: ['بتشرح النتيجة طلعت كده ليه.', 'It explains why the result came out this way.'] },
  { part: 'advice', ar: 'ما نغيّرش الكابلات دلوقتي، ونبدأ بترقية كروت الشبكة والسويتش.', en: 'Leave the cables for now, and upgrade the network cards and the switch first.', because: ['قرار يقدر القارئ ينفّذه.', 'A decision that the reader can act on.'] },
  { part: 'abstract', ar: 'قارنّا كابلين لحل بطء المعمل، ولقينا الفرق 50 ميجابت بس، فبنوصي بترقية الكروت الأول.', en: 'We compared two cables to fix a slow lab, found a difference of only 50 Mb/s, and advise upgrading the cards first.', because: ['الهدف والنتيجة والتوصية في جملة: ده الملخص.', 'The aim, the result and the advice in one sentence: that is the abstract.'] },
  { part: 'sources', ar: 'ANSI/TIA-568.2-D، مواصفة كابلات الشبكات.', en: 'ANSI/TIA-568.2-D, the standard for network cabling.', because: ['مصدر خارجي رجعنا له.', 'An outside source that was used.'] },
];

/** Sentences of one report, out of order. The learner sends each to its part and hears why it belongs there. */
export function ReportParts() {
  const say = useSay();
  const { locale, number } = useI18n();
  const said = SAID[locale];
  const [given, setGiven] = useState<Record<number, Part>>({});
  const [step, setStep] = useState(0);
  const right = (i: number) => given[i] === LINES[i]!.part;
  const count = LINES.filter((_, i) => right(i)).length;
  const whole = useMemo(() => PARTS.map((p) => ({ part: p, lines: LINES.map((l, i) => ({ ...l, i })).filter((l) => l.part === p && given[l.i] === p) })), [given]);
  return (
    <Player id="report-parts" title={say('كل جملة مكانها فين؟', 'Where does each sentence belong?')} step={step} total={LINES.length} onStep={setStep} mark={(i) => `${number(i + 1)}${right(i) ? ' ✓' : ''}`}
      caption={(i) => { const g = given[i]; const line = LINES[i]!; return g === undefined ? say('الجملة دي مكانها في أنهي جزء؟', 'Which part does this sentence belong to?') : right(i) ? say(`صح، ${said[line.part].title}: ${line.because[0]}`, `Right, the ${said[line.part].title.toLowerCase()}: ${line.because[1]}`) : say(`مش ${said[g].title}. اسأل نفسك: ${said[g].ask}`, `Not the ${said[g].title.toLowerCase()}. Ask yourself: ${said[g].ask}`); }}
      why={() => say('النتايج بتقول حصل إيه، والمناقشة بتقول ليه. الفصل بينهم بيخلّي القارئ يصدّق الأرقام حتى لو ما اتفقش مع تفسيرك.', 'The results say what happened, the discussion says why. Keeping them apart lets a reader trust the numbers even when they do not share your explanation.')}
      view={(i) => (
        <div className="grid gap-4">
          <blockquote className="tile ink-tone px-6 py-5 text-lead" data-tone="accent">{say(LINES[i]!.ar, LINES[i]!.en)}</blockquote>
          <ol className="grid gap-1.5">{whole.map((w) => <li key={w.part} className={cx('grid gap-0.5 rounded-control border-2 px-4 py-2 transition-colors duration-(--motion-calm)', w.lines.length ? 'border-primary' : 'border-dashed border-line-strong')}><strong className="text-small">{said[w.part].title}</strong>{w.lines.map((l) => <span key={l.i} className="appear text-small text-muted">{say(l.ar, l.en)}</span>)}</li>)}</ol>
        </div>
      )}
      extra={(
        <div className="grid grid-cols-1 gap-3">
          <fieldset><legend className="mb-2 text-small font-semibold">{say('الجزء', 'The part')}</legend><div className="flex flex-wrap gap-2">{PARTS.map((p) => <button key={p} type="button" aria-pressed={given[step] === p} disabled={right(step)} onClick={() => setGiven({ ...given, [step]: p })} className={cx('clay tap rounded-full px-4 text-small disabled:opacity-60', given[step] === p && (right(step) ? 'answer-chosen bg-success-soft text-success-text' : 'bg-error-soft text-error-text'))}>{said[p].title}</button>)}</div></fieldset>
          <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-small text-muted">{say(`${number(count)} من ${number(LINES.length)} في مكانها. التجربة والأرقام مثال للتدريب.`, `${count} of ${LINES.length} in place. The experiment and its numbers are made up for practice.`)}</p><LinkButton look="quiet" to="/notes">{say('اكتب تقريرك', 'Write your own')}</LinkButton></div>
        </div>
      )} />
  );
}
