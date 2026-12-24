import { api, ApiError, OfflineError } from './client';
import type { Schemas } from './types';

type Doc = Schemas['DocumentOut'];
/** A larger file goes in parts. A cut then costs one part, and a host that refuses requests over 4.5 MB still takes it. */
export const WHOLE = 4 * 1024 * 1024;
const PAUSES = [1_000, 3_000, 8_000, 20_000];

/** Safe for these requests only: sending a part, or asking to finish, a second time changes nothing. */
async function again<T>(send: () => Promise<T>, pauses: number[]): Promise<T> {
  for (const pause of pauses) {
    try {
      return await send();
    } catch (error) {
      if (!(error instanceof OfflineError || (error instanceof ApiError && error.status >= 500))) throw error;
      await new Promise((go) => { setTimeout(go, pause); });
    }
  }
  return send();
}

export async function sendFile(subjectId: string, file: File, kind: Doc['kind'], progress: (done: number) => void, pauses = PAUSES): Promise<Doc> {
  if (file.size <= WHOLE) {
    const form = new FormData();
    form.set('file', file);
    form.set('kind', kind);
    return api.upload<Doc>(`/subjects/${subjectId}/documents`, form);
  }
  const upload = await again(() => api.post<Schemas['UploadOut']>(`/subjects/${subjectId}/uploads`, { filename: file.name.slice(0, 200), size: file.size, kind }), pauses);
  for (let number = 0; number < upload.parts; number += 1) {
    const part = file.slice(number * upload.part_size, (number + 1) * upload.part_size);
    await again(() => api.send<void>(`/uploads/${upload.id}/parts/${number}`, part), pauses);
    progress((number + 1) / upload.parts);
  }
  return again(() => api.post<Doc>(`/uploads/${upload.id}/finish`), pauses);
}
