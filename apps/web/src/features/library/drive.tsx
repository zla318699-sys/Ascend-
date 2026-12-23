import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Folder } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { ErrorState, LoadingBlock, useToast } from '@/ui/feedback';

/** Reads one folder the learner picks. Shown only when the server has Google credentials. */
export function DriveButton({ subjectId }: { subjectId: string }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const status = useQuery({ queryKey: ['drive'], queryFn: () => api.get<Schemas['DriveStatus']>('/integrations/google-drive') });
  const folders = useQuery({ queryKey: ['drive', 'folders'], queryFn: () => api.get<Schemas['DriveFolder'][]>('/integrations/google-drive/folders'), enabled: open && Boolean(status.data?.connected) });
  const connect = useMutation({ mutationFn: () => api.post<Schemas['DriveConsent']>('/integrations/google-drive/connect'), onSuccess: (r) => { window.location.assign(r.url); } });
  const sync = useMutation({ mutationFn: (folder: Schemas['DriveFolder']) => api.post(`/subjects/${subjectId}/drive-sync`, { folder_id: folder.id }), onSuccess: () => { setOpen(false); toast(t('library.status.queued')); void client.invalidateQueries({ queryKey: ['documents', subjectId] }); } });
  if (!status.data) return null;
  if (!status.data.configured) return <p className="text-small text-muted">{t('library.driveOff')}</p>;
  return (
    <div className="grid gap-3 border-t border-line pt-4">
      <p className="text-small text-muted">{t('library.driveHint')}</p>
      {status.data.connected ? <Button look="quiet" className="w-fit" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{t('library.drive')}</Button> : <Button look="quiet" className="w-fit" busy={connect.isPending} onClick={() => connect.mutate()}>{t('library.driveConnect')}</Button>}
      {connect.isError ? <ErrorState error={connect.error} /> : null}
      {open ? folders.isPending ? <LoadingBlock lines={2} /> : folders.isError ? <ErrorState error={folders.error} /> : (
        <ul className="rule max-h-64 overflow-y-auto rounded-control border border-line">
          {folders.data.map((f) => <li key={f.id}><button type="button" disabled={sync.isPending} onClick={() => sync.mutate(f)} className="tap flex w-full items-center gap-3 px-4 text-start hover:bg-sunken"><Folder size={20} aria-hidden className="shrink-0 text-icon" /><bdi>{f.name}</bdi></button></li>)}
        </ul>
      ) : null}
    </div>
  );
}
