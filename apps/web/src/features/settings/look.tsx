import { useMemo } from 'react';
import { useLook } from '@/ade/theme';
import type { Preferences } from '@/api/types';
import { useInstall } from '@/app/install';
import { useWords } from '@/i18n/words';
import { why3D } from '@/plant/can-render';
import { Button } from '@/ui/button';
import { Segmented, Switch } from '@/ui/choice';
import { Notice } from '@/ui/feedback';
import { Group } from './group';
import { useKeeping } from './keeping';
import { Studio } from './studio';
import { settingsWords } from './settings-words';

type Change = (patch: Partial<Preferences>) => void;

/** Why a scene is a picture here, in words. A learner who expects 3D should not have to guess. */
function Scenes({ change }: { change: Change }) {
  const st = useWords(settingsWords);
  const { scene, lean } = useLook();
  const why = useMemo(() => why3D(scene, lean), [scene, lean]);
  return (
    <div className="grid content-start gap-2">
      <Segmented label={st('scene')} value={scene} onChange={(v) => change({ scene: v })} options={[{ value: 'auto', label: st('sceneAuto') }, { value: 'flat', label: st('sceneFlat') }]} />
      <p role="status" className="text-small text-muted">{st(`why3d.${why}`)}</p>
    </div>
  );
}

function Behaviour({ change }: { change: Change }) {
  const st = useWords(settingsWords);
  const look = useLook();
  return (
    <Group title={st('behaviour')} hint={st('behaviourHint')}>
      <div className="grid gap-5 @2xl/page:grid-cols-2">
        <Segmented label={st('motion')} value={look.motion} onChange={(motion) => change({ motion })} options={[{ value: 'system', label: st('motionSystem') }, { value: 'full', label: st('motionFull') }, { value: 'none', label: st('motionNone') }]} />
        <Scenes change={change} />
        <div className="grid content-start gap-2">
          <Segmented label={st('power')} value={look.power} onChange={(power) => change({ power })} options={[{ value: 'auto', label: st('powerAuto') }, { value: 'light', label: st('powerLight') }, { value: 'full', label: st('powerFull') }]} />
          <p className="text-small text-muted">{st(look.lean ? 'powerIsLight' : 'powerIsFull')}</p>
        </div>
      </div>
      <div>
        <Switch label={st('daylight')} hint={st('daylightHint')} checked={look.daylight === 'follow'} onChange={(on) => change({ daylight: on ? 'follow' : 'steady' })} />
        <Switch label={st('quiet')} hint={st('quietHint')} checked={look.quiet} onChange={(quiet) => change({ quiet })} />
      </div>
    </Group>
  );
}

function Language({ change }: { change: Change }) {
  const st = useWords(settingsWords);
  const look = useLook();
  return (
    <Group title={st('languageTitle')}>
      <div className="grid gap-5 @2xl/page:grid-cols-2">
        <Segmented label={st('language')} value={look.locale} onChange={(locale) => change({ locale })} options={[{ value: 'ar', label: <span lang="ar">{st('arabic')}</span> }, { value: 'en', label: <span lang="en">{st('english')}</span> }]} />
        <Segmented label={st('digits')} value={look.digits} onChange={(digits) => change({ digits })} options={[{ value: 'arab', label: st('digitsArab') }, { value: 'latn', label: st('digitsLatn') }]} />
      </div>
    </Group>
  );
}

function Install() {
  const st = useWords(settingsWords);
  const { status, install } = useInstall();
  return (
    <Group sketch="phone" title={st('install')} hint={st('installHint')}>
      {status === 'installed' ? <Notice tone="success">{st('installed')}</Notice> : status === 'ready' ? <Button className="w-fit" onClick={() => void install()}>{st('install')}</Button> : <p className="text-small">{st('installManual')}</p>}
    </Group>
  );
}

export function LookPage() {
  const { set, bar } = useKeeping();
  return <><Studio /><Behaviour change={set} /><Language change={set} />{bar}<Install /></>;
}
