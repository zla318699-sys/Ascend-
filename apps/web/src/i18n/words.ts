import { useCallback } from 'react';
import { useI18n } from '.';
import { translate, type Keys, type Shape, type Tree, type Values } from './core';

/** Both languages of one feature. They travel with the feature's own file, so the first visit does not carry them. */
export interface Words<T> { ar: T; en: Shape<T> }
export const words = <const T extends object>(ar: T, en: Shape<T>): Words<T> => ({ ar, en });

export function useWords<T extends object>(own: Words<T>) {
  const format = useI18n();
  return useCallback((key: Keys<T>, values?: Values) => translate(own[format.locale] as Tree, key as string, values, format), [own, format]);
}
