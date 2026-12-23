import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { SelectField, TextArea, TextField } from '@/ui/field';
import { PageTitle } from '@/ui/text';

type Card = Schemas['CardOut'];

/** The method of loci: each idea gets a spot in a place the learner knows. The spot becomes the card's hint. */
export function Palace() {
  const { t, number } = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const subjects = useSubjects();
  const subject = params.get('subject') ?? subjects.data?.[0]?.id ?? '';
  const cards = useQuery({ queryKey: ['cards', subject], queryFn: () => api.get<Card[]>('/cards', { subject_id: subject }), enabled: Boolean(subject) });
  const [places, setPlaces] = useState(t('review.palaceDefault'));
  const [images, setImages] = useState<Record<string, string>>({});
  const spots = places.split('\n').map((p) => p.trim()).filter(Boolean).slice(0, 10);
  const pairs = (cards.data ?? []).slice(0, spots.length).map((card, i) => ({ card, place: spots[i]! }));
  const save = useMutation({
    mutationFn: () => Promise.all(pairs.map(({ card, place }) => api.patch<Card>(`/cards/${card.id}`, { hint: images[card.id]?.trim() ? `${place}: ${images[card.id]!.trim()}` : place }))),
    onSuccess: () => { toast(t('review.palaceSaved')); void client.invalidateQueries({ queryKey: ['cards'] }); void client.invalidateQueries({ queryKey: keys.reviews }); },
  });
  return (
    <div className="mx-auto grid max-w-3xl gap-7">
      <PageTitle title={t('review.palace')} hint={t('review.palaceHint')} action={<Link to="/review" className="tap inline-flex items-center underline underline-offset-4">{t('nav.review')}</Link>} />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label={t('classes.subject')} value={subject} onChange={(e) => setParams({ subject: e.target.value }, { replace: true })}>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField>
        <TextArea label={t('review.palacePlaces')} rows={5} value={places} onChange={(e) => setPlaces(e.target.value)} />
      </div>
      {!subject ? null : cards.isPending ? <LoadingBlock /> : cards.isError ? <ErrorState error={cards.error} /> : pairs.length < 3 ? <Notice tone="info">{t('review.palaceNeed')}</Notice> : (
        <form className="grid gap-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <ol className="rule border-y border-line">
            {pairs.map(({ card, place }, i) => (
              <li key={card.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_1.4fr] sm:items-end">
                <p><span className="text-small text-muted">{number(i + 1)}. {place}</span><strong dir="auto" className="block font-title text-lead">{card.front}</strong></p>
                <TextField label={t('review.palaceImage', { place })} optional dir="auto" maxLength={200} value={images[card.id] ?? ''} onChange={(e) => setImages((x) => ({ ...x, [card.id]: e.target.value }))} />
              </li>
            ))}
          </ol>
          {save.isError ? <ErrorState error={save.error} /> : null}
          <Button type="submit" className="w-fit" busy={save.isPending}>{t('review.palaceSave')}</Button>
        </form>
      )}
    </div>
  );
}
