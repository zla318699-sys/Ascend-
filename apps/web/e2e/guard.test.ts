import { describe, expect, it } from 'vitest';
import { onThisComputer } from './guard';

describe('the browser tests make people, files and answers, so they run against this computer only', () => {
  it.each(['http://localhost:8100', 'https://localhost:8443', 'http://127.0.0.1:8100/', 'postgresql+psycopg://a:b@localhost:5433/ascend_e2e'])('%s is let through', (address) => { expect(onThisComputer('X', address)).toBe(address); });
  it.each(['https://my-ascend-study.vercel.app', 'http://localhost.example.com', 'https://192.168.1.4:8443', 'postgresql+psycopg://a:secret@db.example.com:5432/ascend_e2e', 'postgresql://a:secret@localhost:5432/x?host=db.example.com', 'nothing', ''])('%s is refused', (address) => {
    expect(() => onThisComputer('ASCEND_E2E_URL', address)).toThrow(/ASCEND_E2E_URL.*this computer/);
    expect(() => onThisComputer('ASCEND_E2E_URL', address)).not.toThrow(/secret/);
  });
});
