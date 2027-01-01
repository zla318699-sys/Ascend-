import { Check, CircleDashed, Hourglass, Lightbulb, LightbulbOff, Repeat, TriangleAlert, X } from 'lucide-react';
import { Fragment, useState } from 'react';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { SelectField } from '@/ui/field';
import { Player, type Guess } from '../player';
import { box, PICK, term, useSay } from './parts';
import { CASES, command, DCE, firstFault, fix, ip, lamps, NAMES, next, rows, standing, STOPS, type Fault, type Key, type LampState, type Line, type Name, type Stop } from './serial-line-rules';

/** One step before the check, one for each lamp, and one for what comes of it. */
const LAST = STOPS.length + 1;
const STOP_OF: Record<Key, Stop> = { port: 'port', clock: 'clock', encapsulation: 'frame', authentication: 'frame', host: 'address' };
const LAMP: Record<LampState, { icon: typeof Lightbulb; look: string }> = {
  left: { icon: CircleDashed, look: 'border-line text-muted' }, waits: { icon: Hourglass, look: 'border-line bg-sunken text-muted' },
  lit: { icon: Lightbulb, look: 'border-success bg-success-soft text-success-text' }, dark: { icon: LightbulbOff, look: 'border-error bg-error-soft text-error-text' },
};
/** The order in which the four ways to mend a case are offered, so that none stands in the place of its own case. */
const OFFERED = [2, 0, 3, 1];

/** A command on a line of its own. An address may take a new line after a dot. With very large letters the longest word still has to fit its card, so the card sets a limit to them. */
const Typed = ({ text }: { text: string }) => <code dir="ltr" className="text-[length:min(var(--type-small),9cqi)] leading-snug font-semibold">{text.split('.').map((part, n) => <Fragment key={n}>{n > 0 ? <>.<wbr /></> : null}{part}</Fragment>)}</code>;

/** One end of the line, with the kind of end it is. */
const End = ({ who }: { who: Name }) => <div className={cx(box, 'gap-0.5 border-line-strong bg-raised px-3 py-1.5 tiny:px-1')}><strong>{who}</strong><span className={cx('rounded-full px-2 text-micro tiny:px-1', who === DCE ? 'bg-accent-soft font-semibold text-on-accent-soft' : 'text-muted')}>{who === DCE ? 'DCE' : 'DTE'}</span></div>;

/** Two routers that do not reach each other. The learner reads and changes what is typed on them, and the check goes up from the cable. */
export function SerialLine() {
  const say = useSay();
  const { number } = useI18n();
  const [chosen, setChosen] = useState(0);
  const [line, setLine] = useState<Line>(CASES[0]!);
  const [tapped, setTapped] = useState<{ who: Name; key: Key } | null>(null);
  const [step, setStep] = useState(0);
  const first = firstFault(line);
  const dark = first ? STOPS.indexOf(first.stop) : STOPS.length;
  const open = (n: number) => { setChosen(n); setLine(CASES[n]!); setTapped(null); setStep(0); };
  const tap = (who: Name, key: Key) => { setLine(next(line, who, key)); setTapped({ who, key }); setStep(0); };

  const name = (s: Stop) => ({ port: say('الطبقة الأولى', 'Layer 1'), clock: say('السرعة', 'The speed'), frame: say('الطبقة الثانية', 'Layer 2'), address: say('الطبقة الثالثة', 'Layer 3') })[s];
  const label: Record<Key, string> = { port: say('المنفذ', 'Port'), clock: say('السرعة', 'Speed'), encapsulation: say('التغليف', 'Encapsulation'), authentication: say('المصادقة', 'Authentication'), host: say('العنوان', 'Address') };
  const { R1, R2 } = line;

  /** What is wrong: a few words for the lamp, and a sentence for who does not see the drawing. */
  const wrong = (f: Fault): [few: string, whole: string] => {
    const n = f.who[0]!, both = f.who.length > 1;
    const places = { network: say('عنوان الشبكة نفسها', 'the address of the network itself'), broadcast: say('عنوان البث', 'the broadcast address'), outside: say('عنوان من شبكة تانية', 'an address of another network'), free: '' };
    const is = (who: Name) => places[standing(line[who].host)];
    return {
      closed: both ? [say('المنفذين مقفولين', 'Both ports are closed'), say(`المنفذين مكتوب عليهم ${term('shutdown')}، يعني مقفولين، فمفيش إشارة على الخط.`, 'Both ports say shutdown, so they are closed and there is no signal on the line.')]
        : [say(`منفذ ${term(n)} مقفول`, `The port of ${n} is closed`), say(`منفذ ${term(n)} مكتوب عليه ${term('shutdown')}، يعني مقفول، فمفيش إشارة على الخط.`, `The port of ${n} says shutdown, so it is closed and there is no signal on the line.`)],
      none: [say(`مفيش ${term('clock rate')} على ${term(DCE)}`, `No clock rate on ${DCE}`), say(`طرف الـ ${term('DCE')} هو ${term(DCE)}، ومفيش عليه ${term('clock rate')}، فمحدش بيحدد سرعة الخط.`, `${DCE} is the DCE end and has no clock rate, so nothing sets the speed of the line.`)],
      extra: [say(`${term('clock rate')} زيادة على ${term(n)}`, `A clock rate too many, on ${n}`), say(`${term('clock rate')} مكتوبة على ${term(n)} كمان، وهي بتتكتب على طرف الـ ${term('DCE')} بس، وهو ${term(DCE)}.`, `${n} has a clock rate as well, and it belongs on the DCE end only, which is ${DCE}.`)],
      swapped: [say(`${term('clock rate')} على الطرف الغلط`, 'The clock rate is on the wrong end'), say(`${term('clock rate')} مكتوبة على ${term('R2')}، بس طرف الـ ${term('DCE')} هو ${term(DCE)}.`, `The clock rate is on R2, but the DCE end is ${DCE}.`)],
      encapsulation: [say('التغليف مختلف', 'Different encapsulation'), say(`${term('R1')} بيغلّف بـ ${term(R1.encapsulation)}، و${term('R2')} بيغلّف بـ ${term(R2.encapsulation)}، فمش فاهمين إطارات بعض.`, `R1 uses ${R1.encapsulation} and R2 uses ${R2.encapsulation}, so neither can read the frames of the other.`)],
      authentication: [say('المصادقة مختلفة', 'Different authentication'), say(`الطرفين ${term('ppp')}، بس المصادقة على ${term('R1')} هي ${term(R1.authentication)}، وعلى ${term('R2')} هي ${term(R2.authentication)}.`, `Both ends use ppp, but R1 asks for ${R1.authentication} and R2 for ${R2.authentication}.`)],
      unfit: [both ? say('العنوانين ما ينفعوش', 'Neither address can be used') : say(`${term(n)} عليه ${is(n)}`, `${n} has ${is(n)}`), f.who.map((w) => say(`${term(w)} عليه ${term(ip(line[w].host))}، وده ${is(w)}.`, `${w} has ${ip(line[w].host)}, which is ${is(w)}.`)).join(' ')],
      same: [say('نفس العنوان على الطرفين', 'The same address on both'), say(`الراوترين عليهم نفس العنوان ${term(ip(R1.host))}. كل طرف محتاج عنوان لوحده.`, `Both routers have ${ip(R1.host)}. Each end needs an address of its own.`)],
    }[f.kind] as [string, string];
  };
  const well: Record<Stop, [few: string, whole: string]> = {
    port: [say('المنفذين مفتوحين', 'Both ports are open'), say(`الكابل سليم، والمنفذين مكتوب عليهم ${term('no shutdown')}.`, 'The cable is fine, and both ports say no shutdown.')],
    clock: [say(`${term(64000)} على ${term(DCE)} بس`, `64000 on ${DCE} only`), say(`طرف الـ ${term('DCE')} هو ${term(DCE)}، وعليه ${term('clock rate 64000')}، والطرف التاني مفيش عليه سرعة.`, `${DCE} is the DCE end and has clock rate 64000, and the other end has none.`)],
    frame: R1.encapsulation === 'ppp' ? [say(`${term('ppp')} و${term(R1.authentication)} على الطرفين`, `ppp and ${R1.authentication} on both`), say(`التغليف ${term('ppp')} على الطرفين، والمصادقة ${term(R1.authentication)} على الطرفين.`, `Both ends use ppp, and both ask for ${R1.authentication}.`)]
      : [say(`${term('hdlc')} على الطرفين`, 'hdlc on both'), say(`التغليف ${term('hdlc')} على الطرفين، فكل راوتر بيفهم إطارات التاني.`, 'Both ends use hdlc, so each router reads the frames of the other.')],
    address: [say('عنوانين مختلفين، نفس الشبكة', 'Two addresses, one network'), say(`${term(ip(R1.host))} و${term(ip(R2.host))}: عنوانين مختلفين في نفس الشبكة.`, `${ip(R1.host)} and ${ip(R2.host)} are two different addresses in the same network.`)],
  };
  const lamp = (state: LampState, s: Stop) => (state === 'left' ? say('لسه ما اتفحصتش', 'Not checked yet') : state === 'waits' ? say('مستنية اللي تحتها', 'Waits for the one below') : state === 'dark' ? wrong(first!)[0] : well[s][0]);
  const mend = (l: Line) => fix(l).map((c) => (c.value === '' ? say(`شيل ${term('clock rate')} من ${term(c.who)}`, `take clock rate off ${c.who}`) : say(`اكتب ${term(command(c.key, c.value))} على ${term(c.who)}`, `type ${command(c.key, c.value)} on ${c.who}`))).join(say(' و', ' and '));

  const caption = (i: number) => {
    if (i === 0) {
      if (!tapped) return say(`${term('R1')} و${term('R2')} على خط ${term('Serial')} واحد، ومش شايفين بعض. اقرا إعداداتهم، وبعدها امشي من تحت لفوق.`, 'R1 and R2 share one serial line and cannot reach each other. Read their settings, then go up from the bottom.');
      const now = command(tapped.key, line[tapped.who][tapped.key]);
      return `${now ? say(`كتبت على ${term(tapped.who)}: ${term(now)}.`, `You typed on ${tapped.who}: ${now}.`) : say(`شيلت ${term('clock rate')} من ${term(tapped.who)}.`, `You took clock rate off ${tapped.who}.`)} ${say('افحص الخط من تحت تاني.', 'Check the line from the bottom again.')}`;
    }
    if (i === LAST) {
      if (!first) return `${say('كل اللمبات منوّرة، والخط متصل.', 'Every lamp is lit, and the line is connected.')} ${say(`أول غلطة في الحالة دي كانت في ${name(firstFault(CASES[chosen]!)!.stop)}.`, `The first fault of this case was here: ${name(firstFault(CASES[chosen]!)!.stop).toLowerCase()}.`)}`;
      const other = first.kind === 'encapsulation' ? 'hdlc' : first.kind === 'authentication' ? R2.authentication : null;
      return say(`الخط مش متصل، وواقف عند ${name(first.stop)}. التصليح: ${mend(line)}${other ? `، أو خلّي الطرفين ${term(other)}` : ''}، وبعدها افحص من تحت تاني.`, `The line is not connected. It stops at ${name(first.stop).toLowerCase()}. To mend it, ${mend(line)}${other ? `, or use ${other} on both ends` : ''}, then check from the bottom again.`);
    }
    const s = STOPS[i - 1]!;
    if (i - 1 === dark + 1) return say(`${name(s)} مستنية ${name(first!.stop)}. حتى لو إعداداتها سليمة، مش هتشتغل قبل اللي تحتها.`, `${name(s)} waits for ${name(first!.stop).toLowerCase()}. Even with the right settings, it does not work before what is below it.`);
    if (i - 1 > dark) return say(`${name(s)} كمان مستنية ${name(first!.stop)}. نصلّح اللي تحت الأول، وبعدها نشوف اللي فوقه.`, `${name(s)} waits for ${name(first!.stop).toLowerCase()} as well. We mend what is below first, and then look at what is above.`);
    return i - 1 < dark ? `${well[s][1]} ${say(`لمبة ${name(s)} نوّرت.`, `${name(s)} lights up.`)}` : `${wrong(first!)[1]} ${say(`لمبة ${name(s)} ضلمة.`, `${name(s)} stays dark.`)}`;
  };
  // Only while a case is as it was given: after the first tap the learner is mending, and knows what was typed.
  const guess = (i: number): Guess | null => {
    if (tapped || !first) return null;
    if (i === 0) return { ask: say('الغلط الأول في أنهي طبقة؟ ولا في السرعة؟', 'Which layer has the first fault, or is it the speed?'), options: STOPS.map(name), right: dark };
    if (i === LAST - 1) return { ask: say('إيه اللي يصلّح الغلطة دي؟', 'What mends this fault?'), options: OFFERED.map((n) => mend(CASES[n]!)).map((t) => t.charAt(0).toUpperCase() + t.slice(1)), right: OFFERED.indexOf(chosen) };
    return i === dark + 1 ? { ask: say('واللي فوقها، هينوّر؟', 'And what is above it, does it light up?'), options: [say('أيوه، لو إعداداته سليمة', 'Yes, if its own settings are right'), say('لأ، مستني اللي تحته', 'No, it waits for what is below')], right: 1 } : null;
  };
  const why = [
    say('كل طبقة واقفة على اللي تحتها. علشان كده بنبدأ من الكابل والمنفذ، ونطلع واحدة واحدة.', 'Each layer stands on the one below it. That is why we begin at the cable and the port, and go up one at a time.'),
    say(`${term('shutdown')} بتقفل المنفذ من الراوتر نفسه، و${term('no shutdown')} بتفتحه. لازم الطرفين يبقوا مفتوحين.`, 'shutdown closes the port from the router itself, and no shutdown opens it. Both ends have to be open.'),
    say(`خط الـ ${term('Serial')} محتاج طرف واحد يحدد السرعة، وهو الـ ${term('DCE')}. الـ ${term('DTE')} بياخدها منه، فما بنكتبش عليه ${term('clock rate')}.`, 'A serial line needs one end to set the speed, and that is the DCE. The DTE takes it from there, so no clock rate is typed on it.'),
    say(`لازم نفس التغليف على الطرفين، ولو ما كتبتش حاجة يبقى ${term('hdlc')}. ومع ${term('ppp')} لازم نفس نوع المصادقة كمان. الـ ${term('username')} والـ ${term('password')} هنا مكتوبين صح.`, 'Both ends need the same encapsulation, and with nothing typed it is hdlc. With ppp they need the same kind of authentication as well. The username and password are already right here.'),
    say(`القناع ${term('255.255.255.252')} بيسيب أربع عناوين: ${term('.0')} للشبكة، و${term('.3')} للبث، ويفضل ${term('.1')} و${term('.2')} للطرفين. و${term('.5')} في شبكة تانية.`, 'The mask 255.255.255.252 leaves four addresses: .0 for the network, .3 for broadcast, and .1 and .2 for the two ends. .5 is in another network.'),
    say('اكتب لكل غلطة تلات حاجات: الغلط إيه، والتصليح إيه، والطبقة كام.', 'For each fault write three things: what is wrong, how it is mended, and its layer.'),
  ];
  return (
    <Player id="serial-line" title={say('شغّل الخط', 'Bring the link up')} step={step} total={LAST + 1} onStep={setStep} caption={caption} guess={guess} why={(i) => why[i]}
      mark={(i) => (i === 0 ? say('قبل الفحص', 'Before') : i === LAST ? say('النتيجة', 'The result') : name(STOPS[i - 1]!))}
      extra={(asks) => (
        <div className="flex flex-wrap items-end gap-3">
          <div className={PICK}><SelectField label={say('الحالة', 'The case')} value={chosen} onChange={(e) => open(Number(e.target.value))}>{CASES.map((_, n) => <option key={n} value={n}>{say(`الحالة ${number(n + 1)}`, `Case ${n + 1}`)}</option>)}</SelectField></div>
          {asks ? null : <Button look="quiet" disabled={step === LAST} onClick={() => setStep(LAST)}>{say('افحص الخط كله', 'Check the whole line')}</Button>}
        </div>
      )}
      view={(i) => {
        const now = lamps(line, i), up = i === LAST && !first, down = i === LAST && first !== null;
        return (
          <div className="grid grid-cols-1 gap-4">
            <div dir="ltr" className="flex flex-wrap items-center justify-between gap-2">
              <End who="R1" />
              <div className="grid min-w-0 flex-1 basis-24 gap-1.5 text-small tiny:order-last tiny:basis-full">
                <span className={cx('flex flex-wrap items-center justify-center gap-1.5 text-center', up ? 'font-semibold text-success-text' : down ? 'font-semibold text-error-text' : 'text-muted')}>{up ? <Check size={18} aria-hidden /> : down ? <X size={18} aria-hidden /> : null}<bdi>{up ? say('متصل', 'Connected') : down ? say('مش متصل', 'Not connected') : 'Serial'}</bdi></span>
                <span aria-hidden className={cx('border-t-4 transition-colors duration-(--motion-calm)', up ? 'border-success' : down ? 'border-dashed border-error' : 'border-dashed border-line-strong')} />
              </div>
              <End who="R2" />
            </div>
            <p className="text-small text-muted">{say('اضغط على أي سطر علشان تغيّره.', 'Press any line to change it.')}</p>
            <div dir="ltr" className="grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))] items-start gap-x-2 gap-y-4">
              {NAMES.map((who) => (
                <div key={who} role="group" aria-label={say(`إعدادات ${who}`, `Settings of ${who}`)} className="@container grid grid-cols-1 gap-1.5">
                  <strong aria-hidden className="px-1 text-small">{who}</strong>
                  <ul className="grid grid-cols-1 gap-1.5">{rows(line[who]).map((key) => {
                    const state = now[STOPS.indexOf(STOP_OF[key])]!, text = command(key, line[who][key]);
                    const bad = state === 'dark' && first!.key === key && first!.who.includes(who);
                    return (
                      <li key={key}>
                        <button type="button" onClick={() => tap(who, key)} className={cx('tap grid w-full content-center rounded-control px-3 py-1.5 text-start tiny:px-2', bad ? 'border border-error bg-error-soft text-error-text shadow-[var(--clay-shadow)]' : 'clay')}>
                          <span className="sr-only">{say(`غيّر على ${who}: `, `Change on ${who}: `)}</span>
                          <span className="flex items-center justify-between gap-1 text-[length:min(var(--type-micro),9cqi)]"><bdi className={cx(!bad && 'text-muted')}>{label[key]}</bdi>{bad ? <TriangleAlert size={16} aria-hidden className="shrink-0" /> : state === 'lit' ? <Check size={16} aria-hidden className="shrink-0 text-success-text" /> : <Repeat size={14} aria-hidden className="shrink-0 text-icon-muted" />}</span>
                          {text ? <Typed text={text} /> : <bdi className="text-small">{say('فاضية', 'empty')}</bdi>}
                          <span className="sr-only">{bad ? say('، فيها غلط', ', wrong') : state === 'lit' ? say('، سليمة', ', right') : ''}</span>
                        </button>
                      </li>
                    );
                  })}</ul>
                </div>
              ))}
            </div>
            <ol aria-label={say('اللمبات، من تحت لفوق', 'The lamps, from the bottom up')} className="flex flex-col-reverse gap-1.5">
              {STOPS.map((s, n) => { const { icon: Icon, look } = LAMP[now[n]!]; return <li key={s} className={cx('flex items-center gap-3 rounded-control border px-3 py-2 text-[length:min(var(--type-small),6.5cqi)] leading-snug transition-colors duration-(--motion-calm) tiny:gap-2 tiny:px-2', look)}><Icon size={20} aria-hidden className="shrink-0" /><span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3"><strong className="font-semibold">{name(s)}</strong><span>{lamp(now[n]!, s)}</span></span></li>; })}
            </ol>
          </div>
        );
      }} />
  );
}
