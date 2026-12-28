import { Skeleton } from '@/ui/feedback';
import { StageSet } from '@/ui/stage';

/** The tiles before the first answer. */
export function HomeWaiting() {
  return (
    <div className="grid grid-cols-1 gap-(--gap)" role="status">
      <div className="stage min-h-64 @2xl/page:min-h-72"><StageSet /></div>
      <Skeleton className="h-26 rounded-tile" />
      <div className="bento grid-cols-1 @5xl/page:grid-cols-12"><Skeleton className="h-72 rounded-tile @5xl/page:col-span-7" /><Skeleton className="h-72 rounded-tile @5xl/page:col-span-5" /></div>
    </div>
  );
}
