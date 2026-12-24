import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { keepNewest } from './newest';

describe('the newest answer stays on the screen', () => {
  it('drops a question that was asked earlier and answers later', async () => {
    const client = new QueryClient();
    let answerLate = (_: string): void => undefined;
    // A page that opens with a remembered state and checks it at once, over a slow connection.
    const watching = new QueryObserver(client, { queryKey: ['session'], queryFn: () => new Promise<string>((done) => { answerLate = done; }), initialData: 'explain', staleTime: 0 });
    const stop = watching.subscribe(() => undefined);
    expect(client.getQueryState(['session'])?.fetchStatus).toBe('fetching');
    await keepNewest(client, ['session'], 'recall');
    answerLate('explain');
    await new Promise((done) => setTimeout(done, 20));
    expect(watching.getCurrentResult().data).toBe('recall');
    expect(client.getQueryState(['session'])?.fetchStatus).toBe('idle');
    stop();
  });
});
