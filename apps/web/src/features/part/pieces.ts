import { media } from '@/ui/media';

/** What is drawn for a lesson of Switching: art/worlds/lesson.py. The two stations are those of the road. */
const file = (name: string) => media(`/worlds/switching/${name}.webp`);
export const piece = { device: file('switch'), out: file('switch-out'), spark: file('spark'), light: file('light'), notebook: file('notebook'), strip: file('strip'), before: file('cyan-r'), after: file('gold-l') } as const;
