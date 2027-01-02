import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { I18nProvider } from '@/i18n';
import { Net } from './net';

const devices = [{ name: 'SW1', number: 32768, mac: '' }, { name: 'SW2', number: 20480, mac: '' }, { name: 'SW3', number: 28672, mac: '' }];
const show = (props: Partial<Parameters<typeof Net>[0]> = {}) => render(<QueryClientProvider client={new QueryClient()}><LookProvider><I18nProvider><Net devices={devices} {...props} /></I18nProvider></LookProvider></QueryClientProvider>);
const heard = () => screen.getByRole('img').getAttribute('aria-label');

afterEach(() => { vi.unstubAllGlobals(); });

describe('the drawing of a network', () => {
  it('says each device with its number, and nothing of which one is right before it is solved', () => {
    show();
    expect(heard()).toBe('SW1: 32768، SW2: 20480، SW3: 28672');
    expect(document.querySelectorAll('[data-wire="on"], [data-wire="idle"], .part-tag-root')).toHaveLength(0);
  });
  it('says which one is the root when it is solved, and what stands on it', () => {
    show({ right: 'SW2', tag: 'الجذر', sparks: [{ at: 'SW1', is: 'spark' }] });
    expect(heard()).toBe('SW1: 32768، SW2: 20480، وهو الجذر، SW3: 28672، شرارة على SW1');
    expect(document.querySelector('[data-name="SW2"] .part-tag-root')).toHaveTextContent('الجذر');
    expect([...document.querySelectorAll('[data-wire]')].map((w) => w.getAttribute('data-wire'))).toEqual(['on', 'on', 'idle']);
  });
  it('says that a light stands where the spark was', () => {
    show({ right: 'SW2', tag: 'الجذر', sparks: [{ at: 'SW1', is: 'light' }] });
    expect(heard()).toContain('نور على SW1');
    expect(document.querySelector('[data-name="SW1"] img[src*="/light.webp"]')).not.toBeNull();
  });
  it('shows which one was tried by a switch that has gone out, and in words', () => {
    show({ out: ['SW1'] });
    expect(heard()).toBe('SW1: 32768، وجرّبته، SW2: 20480، SW3: 28672');
    expect(document.querySelector('[data-name="SW1"] img[src*="/switch-out.webp"]')).not.toBeNull();
  });
  it('names the addresses where they decide', () => {
    show({ devices: devices.map((d, i) => ({ ...d, number: 32768, mac: `0${'ABC'[i]}` })), right: 'SW1', tag: 'الجذر' });
    expect(heard()).toBe('SW1: 32768، وعنوانه …0A، وهو الجذر، SW2: 32768، وعنوانه …0B، SW3: 32768، وعنوانه …0C');
  });
  it('can be touched, but not what was tried already, and is no second stop for the keyboard', () => {
    const picked = vi.fn();
    show({ out: ['SW1'], onPick: picked });
    for (const name of ['SW1', 'SW2']) fireEvent.click(document.querySelector(`[data-name="${name}"]`)!);
    expect(picked.mock.calls).toEqual([['SW2']]);
    expect(document.querySelectorAll('button, [tabindex]')).toHaveLength(0);
  });
});
