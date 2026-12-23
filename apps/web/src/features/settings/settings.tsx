import { Outlet } from 'react-router';
import { useI18n } from '@/i18n';
import { Tabs } from '@/ui/choice';

export function SettingsPage() {
  const { t } = useI18n();
  return (
    <div className="grid max-w-3xl gap-6">
      <h1 className="text-title">{t('settings.title')}</h1>
      <Tabs label={t('settings.title')} items={[{ to: '/settings', label: t('prefs.tabLook'), end: true }, { to: '/settings/study', label: t('prefs.tabStudy') }, { to: '/settings/account', label: t('prefs.tabAccount') }, { to: '/settings/data', label: t('prefs.tabData') }]} />
      <Outlet />
    </div>
  );
}
