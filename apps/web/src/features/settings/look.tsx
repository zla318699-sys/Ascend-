import { useLook } from '@/ade/theme';
import { usePreferences } from '@/api/session';
import { useInstall } from '@/app/install';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { Notice } from '@/ui/feedback';
import { Group } from './group';
import { RoomPicker } from './rooms';

function Look() {
  const { t } = useI18n();
  const look = useLook();
  const { change } = usePreferences();
  return (
    <Group title={t('settings.look')}>
      <RoomPicker onChoose={(theme) => change({ theme })} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Segmented label={t('settings.light')} value={look.mode} onChange={(mode) => change({ mode })} options={[{ value: 'system', label: t('settings.modeSystem') }, { value: 'light', label: t('settings.modeLight') }, { value: 'dark', label: t('settings.modeDark') }]} />
        <Segmented label={t('settings.motion')} value={look.motion} onChange={(motion) => change({ motion })} options={[{ value: 'system', label: t('settings.motionSystem') }, { value: 'full', label: t('settings.motionFull') }, { value: 'none', label: t('settings.motionNone') }]} />
        <Segmented label={t('settings.language')} value={look.locale} onChange={(locale) => change({ locale })} options={[{ value: 'ar', label: <span lang="ar">{t('settings.arabic')}</span> }, { value: 'en', label: <span lang="en">{t('settings.english')}</span> }]} />
        <Segmented label={t('settings.digits')} value={look.digits} onChange={(digits) => change({ digits })} options={[{ value: 'arab', label: t('settings.digitsArab') }, { value: 'latn', label: t('settings.digitsLatn') }]} />
        <Segmented label={t('settings.scene')} value={look.scene} onChange={(scene) => change({ scene })} options={[{ value: 'auto', label: t('settings.sceneAuto') }, { value: 'flat', label: t('settings.sceneFlat') }]} />
      </div>
    </Group>
  );
}

function Install() {
  const { t } = useI18n();
  const { status, install } = useInstall();
  return (
    <Group title={t('settings.install')} hint={t('settings.installHint')}>
      {status === 'installed' ? <Notice tone="success">{t('settings.installed')}</Notice> : status === 'ready' ? <Button className="w-fit" onClick={() => void install()}>{t('settings.install')}</Button> : <p className="text-small">{t('settings.installManual')}</p>}
    </Group>
  );
}

export const LookPage = () => <div className="rule"><Look /><Install /></div>;
