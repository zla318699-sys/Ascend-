import { useQuery } from '@tanstack/react-query';
import { FlaskConical } from 'lucide-react';
import { memo, useDeferredValue, useMemo, useState } from 'react';
import { useLook } from '@/ade/theme';
import { LIGHT, STYLES, THEMES, type Hour } from '@/ade/tokens';
import { homeQuery } from '@/api/queries';
import { usePreferences } from '@/api/session';
import { useAccount } from '@/app/guard';
import { useInstall } from '@/app/install';
import { Frame, type Shown } from '@/features/lab/frame';
import { StylePicker } from '@/features/lab/styles';
import { HomeView } from '@/features/today/home-view';
import { useI18n } from '@/i18n';
import { why3D } from '@/plant/can-render';
import { Button, LinkButton } from '@/ui/button';
import { Segmented, Switch } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { Notice, Skeleton } from '@/ui/feedback';
import { staysBelow, staysBeside } from '@/ui/stays';
import { useWide } from '@/ui/use-wide';
import { Group } from './group';
import { RoomPicker } from './rooms';

const HOURS = Object.keys(LIGHT) as Hour[];

/** The learner's own first page in a look that is only being tried. */
const Preview = memo(function Preview({ name, ...look }: Shown & { name: string }) {
  const { t } = useI18n();
  const me = useAccount();
  const wide = useWide();
  const home = useQuery(homeQuery);
  if (!home.data) return <Skeleton className={cx('rounded-tile', wide ? 'aspect-1180/740' : 'aspect-400/520')} />;
  return <Frame look={look} label={t('settings.preview', { look: name })} {...(wide ? {} : { width: 400, height: 520 })}><HomeView home={home.data} name={me.user.display_name.split(' ')[0] ?? ''} ladder={me.user.preferences.ladder ?? []} morning /></Frame>;
});

/** What is chosen here is only looked at, until the one button that says otherwise is pressed. */
function Studio() {
  const { t, locale } = useI18n();
  const look = useLook();
  const { change } = usePreferences();
  const [draft, setDraft] = useState<Partial<Shown>>({});
  // A whole page is drawn again for every choice, so it follows the choice instead of holding it up.
  const later = useDeferredValue(draft);
  const mine: Shown = { theme: look.theme, style: look.style, mode: look.resolvedMode, hour: look.hour };
  const shown = { ...mine, ...draft };
  const differs = shown.theme !== mine.theme || shown.style !== mine.style || shown.mode !== mine.mode;
  const room = THEMES.find((x) => x.id === shown.theme)!.name[locale];
  const style = STYLES.find((x) => x.id === shown.style)!.name[locale];
  const name = t('settings.shown', { style, room });
  const seen = { ...mine, ...later };
  const use = () => { change({ theme: shown.theme, style: shown.style, ...(shown.mode === mine.mode ? {} : { mode: shown.mode }) }); setDraft({}); };
  return (
    <Group title={t('settings.studio')} hint={t('settings.studioHint')}>
      <div className="grid items-start gap-x-(--gap) gap-y-6 @5xl/page:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div ref={staysBeside} className="z-10 grid gap-3 @max-5xl/page:-mx-2 @5xl/page:beside-4 @5xl/page:order-2">
          <Preview theme={seen.theme} style={seen.style} mode={seen.mode} hour={seen.hour} name={name} />
          <div ref={staysBelow} className="pane ink-room flex flex-wrap items-center justify-between gap-3 rounded-tile px-4 py-3 @max-5xl/page:sticky @max-5xl/page:bottom-24" aria-live="polite">
            <p className="min-w-0 text-small"><strong className="block text-body">{name}</strong><span className="text-muted">{t(differs ? 'settings.onlyShown' : 'settings.isMine')}</span></p>
            {differs ? <span className="flex gap-2"><Button onClick={use}>{t('settings.useIt')}</Button><Button look="plain" onClick={() => setDraft({})}>{t('common.cancel')}</Button></span> : null}
          </div>
        </div>
        <div className="grid gap-7">
          <section className="grid gap-3"><header><h3 className="text-lead font-semibold">{t('settings.style')}</h3><p className="text-small text-muted">{t('settings.styleHint')}</p></header><StylePicker look={shown} onChoose={(s) => setDraft({ ...draft, style: s })} /></section>
          <section className="grid gap-3"><header><h3 className="text-lead font-semibold">{t('settings.room')}</h3><p className="text-small text-muted">{t('settings.roomHint')}</p></header><RoomPicker value={shown.theme} mode={shown.mode} onChoose={(theme) => setDraft({ ...draft, theme })} /></section>
          <div className="grid gap-5 @2xl/page:grid-cols-2">
            <Segmented label={t('settings.previewLight')} value={shown.mode} onChange={(mode) => setDraft({ ...draft, mode })} options={[{ value: 'light', label: t('settings.modeLight') }, { value: 'dark', label: t('settings.modeDark') }]} />
            <Segmented label={t('settings.previewHour')} value={shown.hour} onChange={(hour) => setDraft({ ...draft, hour })} options={HOURS.map((h) => ({ value: h, label: t(`settings.hour.${h}`) }))} />
          </div>
          <LinkButton look="quiet" to="/lab" icon={<FlaskConical size={18} aria-hidden />} className="w-fit">{t('settings.lab')}</LinkButton>
        </div>
      </div>
    </Group>
  );
}

/** Why a scene is a picture here, in words. A learner who expects 3D should not have to guess. */
function Scenes() {
  const { t } = useI18n();
  const { scene, lean } = useLook();
  const { change } = usePreferences();
  const why = useMemo(() => why3D(scene, lean), [scene, lean]);
  return (
    <div className="grid content-start gap-2">
      <Segmented label={t('settings.scene')} value={scene} onChange={(v) => change({ scene: v })} options={[{ value: 'auto', label: t('settings.sceneAuto') }, { value: 'flat', label: t('settings.sceneFlat') }]} />
      <p role="status" className="text-small text-muted">{t(`settings.why3d.${why}`)}</p>
    </div>
  );
}

function Behaviour() {
  const { t } = useI18n();
  const look = useLook();
  const { change } = usePreferences();
  return (
    <Group title={t('settings.behaviour')}>
      <div className="grid gap-5 @2xl/page:grid-cols-2">
        <Segmented label={t('settings.light')} value={look.mode} onChange={(mode) => change({ mode })} options={[{ value: 'system', label: t('settings.modeSystem') }, { value: 'light', label: t('settings.modeLight') }, { value: 'dark', label: t('settings.modeDark') }]} />
        <Segmented label={t('settings.motion')} value={look.motion} onChange={(motion) => change({ motion })} options={[{ value: 'system', label: t('settings.motionSystem') }, { value: 'full', label: t('settings.motionFull') }, { value: 'none', label: t('settings.motionNone') }]} />
        <Scenes />
        <div className="grid content-start gap-2">
          <Segmented label={t('settings.power')} value={look.power} onChange={(power) => change({ power })} options={[{ value: 'auto', label: t('settings.powerAuto') }, { value: 'light', label: t('settings.powerLight') }, { value: 'full', label: t('settings.powerFull') }]} />
          <p className="text-small text-muted">{t(look.lean ? 'settings.powerIsLight' : 'settings.powerIsFull')}</p>
        </div>
        <Segmented label={t('settings.language')} value={look.locale} onChange={(locale) => change({ locale })} options={[{ value: 'ar', label: <span lang="ar">{t('settings.arabic')}</span> }, { value: 'en', label: <span lang="en">{t('settings.english')}</span> }]} />
        <Segmented label={t('settings.digits')} value={look.digits} onChange={(digits) => change({ digits })} options={[{ value: 'arab', label: t('settings.digitsArab') }, { value: 'latn', label: t('settings.digitsLatn') }]} />
      </div>
      <div>
        <Switch label={t('settings.daylight')} hint={t('settings.daylightHint')} checked={look.daylight === 'follow'} onChange={(on) => change({ daylight: on ? 'follow' : 'steady' })} />
        <Switch label={t('settings.quiet')} hint={t('settings.quietHint')} checked={look.quiet} onChange={(quiet) => change({ quiet })} />
      </div>
    </Group>
  );
}

function Install() {
  const { t } = useI18n();
  const { status, install } = useInstall();
  return (
    <Group sketch="phone" title={t('settings.install')} hint={t('settings.installHint')}>
      {status === 'installed' ? <Notice tone="success">{t('settings.installed')}</Notice> : status === 'ready' ? <Button className="w-fit" onClick={() => void install()}>{t('settings.install')}</Button> : <p className="text-small">{t('settings.installManual')}</p>}
    </Group>
  );
}

export const LookPage = () => <><Studio /><Behaviour /><Install /></>;
