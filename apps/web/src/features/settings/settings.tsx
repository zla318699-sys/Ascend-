import { Outlet, useLocation } from 'react-router';
import { useI18n } from '@/i18n';
import { Tabs } from '@/ui/choice';
import { PageHead } from '@/ui/stage';
import type { ThingName } from '@/ui/things';

const THING: Record<string, ThingName> = { study: 'sundial', account: 'key', data: 'chest' };

export function SettingsPage() {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing={THING[useLocation().pathname.split('/')[2] ?? ''] ?? 'swatches'} word="Yours" title={t('settings.title')} hint={t('settings.hint')} />
      <Tabs label={t('settings.title')} items={[{ to: '/settings', label: t('prefs.tabLook'), end: true }, { to: '/settings/study', label: t('prefs.tabStudy') }, { to: '/settings/account', label: t('prefs.tabAccount') }, { to: '/settings/data', label: t('prefs.tabData') }]} />
      <div className="grid grid-cols-1 gap-(--gap)"><Outlet /></div>
    </div>
  );
}
