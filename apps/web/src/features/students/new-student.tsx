import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useWords } from '@/i18n/words';
import { ErrorState } from '@/ui/feedback';
import { TextField } from '@/ui/field';
import { CodeCard } from './code-card';
import { OwnerPage } from './page';
import { studentWords } from './student-words';

export function NewStudent() {
  const say = useWords(studentWords);
  const client = useQueryClient();
  const [name, setName] = useState('');
  const make = useMutation({ mutationFn: () => api.post<Schemas['NewCodeOut']>('/students', { name: name.trim() }), onSuccess: () => client.invalidateQueries({ queryKey: keys.students }) });
  return (
    <OwnerPage title={say('newTitle')} hint={say('newHint')}>
      {make.data ? (
        <>
          <CodeCard code={make.data} />
          <p className="learner-after"><button type="button" onClick={() => { make.reset(); setName(''); }}>{say('another')}</button><Link to="/students">{say('back')}</Link></p>
        </>
      ) : (
        <form className="learner-form" onSubmit={(e) => { e.preventDefault(); if (name.trim() && !make.isPending) make.mutate(); }}>
          <TextField label={say('name')} hint={say('nameHint')} dir="auto" autoComplete="off" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          {make.isError ? <ErrorState error={make.error} /> : null}
          <button type="submit" className="road-gold" disabled={!name.trim() || make.isPending} aria-busy={make.isPending}>{say('makeIt')}</button>
          <p className="learner-after"><Link to="/students">{say('back')}</Link></p>
        </form>
      )}
    </OwnerPage>
  );
}
