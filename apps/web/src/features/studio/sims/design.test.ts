import { describe, expect, it } from 'vitest';
import { atomic, bank, closure, partial, repeats, split, toTables, transitive, type Depends, type Entity, type Sheet } from './design';

const dept: Entity = { name: 'departments', key: 'dept_id', others: ['title'] };
const student: Entity = { name: 'students', key: 'student_id', others: ['name'] };
describe('from a drawing to tables', () => {
  it('puts the key of the one side with the many', () => {
    const [one, many] = toTables(dept, student, '1:N');
    expect(one!.columns.some((c) => c.role === 'fk')).toBe(false);
    expect(many!.columns.at(-1)).toEqual({ name: 'dept_id', role: 'fk', to: 'departments' });
  });
  it('gives many to many a table of its own, whose key is both keys', () => {
    const made = toTables(student, { name: 'courses', key: 'course_id', others: ['title'] }, 'N:M');
    expect(made).toHaveLength(3);
    expect(made[1]).toMatchObject({ name: 'students_courses', columns: [{ name: 'student_id', role: 'both' }, { name: 'course_id', role: 'both' }] });
  });
});

const depends: Depends[] = [{ on: ['student_id'], gives: ['student', 'dept_id', 'dept'] }, { on: ['course_id'], gives: ['course'] }, { on: ['dept_id'], gives: ['dept'] }, { on: ['student_id', 'course_id'], gives: ['mark'] }];
const key = ['student_id', 'course_id'];
const sheet: Sheet = { name: 'marks', columns: ['student_id', 'student', 'dept_id', 'dept', 'course_id', 'course', 'mark'], key, rows: [[1, 'Sara', 10, 'Networks', 'C1', 'SQL', 90], [1, 'Sara', 10, 'Networks', 'C2', 'VB', 70], [2, 'Ali', 10, 'Networks', 'C1', 'SQL', 60]] };
describe('normal forms', () => {
  it('follows what decides what', () => {
    expect([...closure(['student_id'], depends)].sort()).toEqual(['dept', 'dept_id', 'student', 'student_id']);
    expect(partial(key, depends).map((d) => d.on.join())).toEqual(['student_id', 'course_id']);
    expect(transitive(['student_id'], depends).map((d) => d.on.join())).toEqual(['dept_id']);
  });
  it('makes each cell hold one value', () => { expect(atomic({ name: 'x', columns: ['id', 'phones'], key: ['id'], rows: [[1, '010|011'], [2, '012']] }, 'phones').rows).toEqual([[1, '010'], [1, '011'], [2, '012']]); });
  it('loses no row and says each thing fewer times', () => {
    const second = split(sheet, partial(key, depends), { student_id: 'students', course_id: 'courses' });
    expect(second.map((s) => [s.name, s.rows.length])).toEqual([['marks', 3], ['students', 2], ['courses', 2]]);
    expect(second[0]!.columns).toEqual(['student_id', 'course_id', 'mark']);
    const third = [second[0]!, ...split(second[1]!, transitive(['student_id'], depends), { dept_id: 'departments' }), second[2]!];
    expect(third.map((s) => s.name)).toEqual(['marks', 'students', 'departments', 'courses']);
    const cost = [[sheet], second, third].map((s) => repeats(s, depends));
    expect(cost[0]).toBeGreaterThan(cost[1]!);
    expect(cost[1]).toBeGreaterThan(cost[2]!);
    expect(cost[2]).toBe(0);
  });
});

describe('transactions', () => {
  const end = (s: Parameters<typeof bank>[0], safe: boolean) => bank(s, safe).at(-1)!;
  it('moves the money whole, or not at all', () => {
    expect(end('commit', true).disk).toEqual({ A: 60, B: 90 });
    expect(end('crash', true).disk).toEqual({ A: 100, B: 50 });
    // Nothing reaches the disk before the commit.
    expect(bank('commit', true).filter((b) => b.disk.A !== 100).map((b) => b.line)).toEqual(['COMMIT']);
  });
  it('shows a value that never was only without isolation', () => {
    expect(end('dirty', false).read[2]).toBe(60);
    expect(end('dirty', true).read[2]).toBe(100);
    expect(end('dirty', false).disk.A).toBe(100);
  });
  it('loses the first change only when the second writer does not wait', () => {
    expect(end('lost', false).disk.A).toBe(120);
    expect(end('lost', true).disk.A).toBe(130);
  });
});
