import { simsFor } from './registry';
import { Scene } from './scenes';

/** The simulation itself, for a lesson that has it beside its text. Nothing where no simulation shows the idea. */
export function sceneFor(title: string) {
  const sim = simsFor(title)[0];
  return sim ? <Scene id={sim.id} /> : null;
}
