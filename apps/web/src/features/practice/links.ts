/** The addresses of a sitting. By themselves, because a page that only leads to one should not fetch what is around it. */
export const practiceLink = (subjectId?: string | null, conceptIds: string[] = []) => {
  const query = new URLSearchParams();
  if (subjectId) query.set('subject', subjectId);
  if (conceptIds.length > 0) query.set('concepts', conceptIds.join(','));
  const text = query.toString();
  return `/practice${text ? `?${text}` : ''}`;
};

/** One idea out of the notebook: a short reminder, then two questions that are not the missed one. */
export const mendLink = (subjectId: string, conceptId: string) => `/practice?focus=mistakes&subject=${subjectId}&concepts=${conceptId}`;
/** A sitting made only of ideas that went wrong and are not put right yet. */
export const recoveryLink = (subjectId?: string | null) => `/practice?focus=mistakes${subjectId ? `&subject=${subjectId}` : ''}`;
