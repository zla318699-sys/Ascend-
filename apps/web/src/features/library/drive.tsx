import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, Folder } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Confirm } from '@/ui/dialog';
import { ErrorState, LoadingBlock, Notice } from '@/ui/feedback';

type Place = Pick<Schemas['DriveFolder'], 'id' | 'name'>;
const BASE = '/integrations/google-drive';

/**
 * Reads one folder that the person picks, and brings what is new in it later.
 * `start` opens the folders at once: they have just come back from Google's page.
 */
export function DrivePicker({ subjectId, start }: { subjectId: string; start: boolean }) {
  const { t } = useI18n();
  const client = useQueryClient();
  // The way from the top folder to the open one. Closed when null.
  const [path, setPath] = useState<Place[] | null>(start ? [] : null);
  const [cutting, setCutting] = useState(false);
  const at = path?.at(-1);
  const status = useQuery({
    queryKey: ['drive', subjectId],
    queryFn: () => api.get<Schemas['DriveStatus']>(BASE, { subject_id: subjectId }),
    refetchInterval: (query) => (query.state.data?.reading ? 1500 : false),
  });
  const s = status.data;
  const folders = useQuery({ queryKey: ['drive', 'folders', at?.id ?? 'root'], queryFn: () => api.get<Schemas['DriveFolder'][]>(`${BASE}/folders`, at ? { parent: at.id } : {}), enabled: path !== null && Boolean(s?.connected), retry: false });
  const look = () => client.invalidateQueries({ queryKey: ['drive', subjectId] });
  const connect = useMutation({ mutationFn: () => api.post<Schemas['DriveConsent']>(`${BASE}/connect`, { subject_id: subjectId }), onSuccess: (r) => { window.location.assign(r.url); } });
  const take = useMutation({ mutationFn: (id: string) => api.post(`/subjects/${subjectId}/drive-sync`, { folder_id: id }), onSuccess: () => { setPath(null); return look(); } });
  const cut = useMutation({ mutationFn: () => api.delete<void>(BASE), onSuccess: () => { setCutting(false); setPath(null); return look(); } });

  // Files appear one by one while the folder is read.
  const reading = Boolean(s?.reading);
  const seen = useRef(false);
  useEffect(() => {
    if (reading || seen.current) void client.invalidateQueries({ queryKey: ['documents', subjectId] });
    seen.current = reading;
  }, [reading, status.dataUpdatedAt, client, subjectId]);

  if (!s) return null;
  if (!s.configured) return <p className="border-t border-line pt-4 text-small text-muted">{t('library.driveOff')}</p>;
  const ended = s.expired || (folders.error instanceof ApiError && folders.error.code === 'drive_expired');
  const chosen = s.folder;
  return (
    <section aria-label="Google Drive" className="grid gap-3 border-t border-line pt-4">
      {ended ? <Notice tone="warning" live>{t('errors.drive_expired')}</Notice> : null}
      {!s.connected || ended ? (
        <>
          <p className="text-small text-muted">{t('library.driveHint')}</p>
          <Button look="quiet" className="w-fit" busy={connect.isPending} onClick={() => connect.mutate()}>{t('library.driveConnect')}</Button>
          {connect.isError ? <ErrorState error={connect.error} /> : null}
        </>
      ) : path !== null ? (
        <>
          <nav aria-label={t('library.driveOpen')} className="flex flex-wrap items-center text-small">
            <button type="button" onClick={() => setPath([])} aria-current={path.length === 0 ? 'location' : undefined} className="tap rounded-control px-1.5 font-semibold hover:bg-sunken">Google Drive</button>
            {path.map((f, i) => <span key={f.id} className="flex items-center"><ChevronLeft size={16} aria-hidden className="text-icon-muted ltr:rotate-180" /><button type="button" onClick={() => setPath(path.slice(0, i + 1))} aria-current={i === path.length - 1 ? 'location' : undefined} className="tap rounded-control px-1.5 font-semibold hover:bg-sunken"><bdi>{f.name}</bdi></button></span>)}
          </nav>
          {folders.isPending ? <LoadingBlock lines={2} /> : folders.isError ? <ErrorState error={folders.error} onRetry={() => void folders.refetch()} /> : folders.data.length === 0 ? <p className="text-small text-muted">{t('library.driveEmpty')}</p> : (
            <ul className="rule max-h-56 overflow-y-auto rounded-control border border-line">
              {folders.data.map((f) => <li key={f.id}><button type="button" onClick={() => setPath([...path, f])} className="tap flex w-full items-center gap-3 px-4 text-start hover:bg-sunken"><Folder size={20} aria-hidden className="shrink-0 text-icon" /><span className="flex-1"><bdi>{f.name}</bdi></span><ChevronLeft size={18} aria-hidden className="text-icon-muted ltr:rotate-180" /></button></li>)}
            </ul>
          )}
          {at ? <Button className="w-fit" busy={take.isPending} onClick={() => take.mutate(at.id)}>{t('library.driveTake', { name: at.name })}</Button> : null}
        </>
      ) : (
        <>
          {chosen ? <p role="status" className="text-small">{reading || chosen.added === null ? t('library.driveReading', { name: chosen.name }) : chosen.added === 0 ? t('library.driveNothing', { name: chosen.name }) : t('library.driveAdded', { count: chosen.added, name: chosen.name })}</p> : <p className="text-small text-muted">{t('library.driveHint')}</p>}
          <div className="flex flex-wrap gap-2">
            {chosen ? <Button look="quiet" busy={take.isPending} disabled={reading} onClick={() => take.mutate(chosen.id)}>{t('library.driveAgain')}</Button> : null}
            <Button look="quiet" disabled={reading} onClick={() => setPath([])}>{t(chosen ? 'library.driveOther' : 'library.drive')}</Button>
            <Button look="plain" onClick={() => setCutting(true)}>{t('library.driveCut')}</Button>
          </div>
        </>
      )}
      {take.isError ? <ErrorState error={take.error} /> : null}
      <Confirm open={cutting} onClose={() => setCutting(false)} onConfirm={() => cut.mutate()} busy={cut.isPending} title={t('library.driveCut')} body={t('library.driveCutHint')} action={t('library.driveCut')} />
    </section>
  );
}
