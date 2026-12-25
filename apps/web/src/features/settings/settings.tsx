import { Outlet, useLocation } from 'react-router';
import { useWords } from '@/i18n/words';
import { Tabs } from '@/ui/choice';
import { PageHead } from '@/ui/stage';
import type { ThingName } from '@/ui/things';
import { settingsWords } from './settings-words';
import { prefWords } from './settings-words';

const THING: Record<string, ThingName> = { study: 'sundial', account: 'key', data: 'chest' };

export function SettingsPage() {
  const pr = useWords(prefWords);
  const st = useWords(settingsWords);
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing={THING[useLocation().pathname.split('/')[2] ?? ''] ?? 'swatches'} title={st('title')} hint={st('hint')} />
      <Tabs label={st('title')} items={[{ to: '/settings', label: pr('tabLook'), end: true }, { to: '/settings/study', label: pr('tabStudy') }, { to: '/settings/account', label: pr('tabAccount') }, { to: '/settings/data', label: pr('tabData') }]} />
      <div className="grid grid-cols-1 gap-(--gap)"><Outlet /></div>
    </div>
  );
}
