import { describe, expect, it } from 'vitest';
import { answerOf, runSql, SqlError, type Table } from './sql';

const tables: Table[] = [
  { name: 'students', columns: ['id', 'name', 'dept_id'], rows: [[1, 'Sara', 1], [2, 'Ali', 2], [3, 'Mona', null], [4, 'Omar', 1]] },
  { name: 'departments', columns: ['id', 'title'], rows: [[1, 'Networks'], [2, 'Programming'], [3, 'Maintenance']] },
  { name: 'grades', columns: ['student_id', 'course', 'mark'], rows: [[1, 'SQL', 90], [1, 'VB', 70], [2, 'SQL', 60], [4, 'VB', 85], [4, 'SQL', null]] },
];
const run = (q: string) => runSql(q, tables);
const rows = (q: string) => answerOf(run(q));
const fails = (q: string) => { try { run(q); return 'no error'; } catch (e) { return e instanceof SqlError ? `${e.kind}:${e.word}` : String(e); } };

describe('SELECT, part by part', () => {
  it('works in the order a database reasons in, not in the order it is written', () => {
    const stages = run("SELECT title, COUNT(*) AS n FROM students s JOIN departments d ON s.dept_id = d.id WHERE name <> 'Ali' GROUP BY title HAVING COUNT(*) > 1 ORDER BY n DESC LIMIT 1");
    expect(stages.map((s) => s.id)).toEqual(['from', 'join', 'where', 'group', 'having', 'select', 'order', 'limit']);
    expect(answerOf(stages)).toEqual([['Networks', 2]]);
  });
  it('keeps what a part takes away in sight, marked', () => {
    const where = run('SELECT name FROM students WHERE dept_id = 1').find((s) => s.id === 'where')!;
    expect(where.rows).toHaveLength(4);
    expect(where.gone).toEqual([1, 2]);
    expect(where.count).toBe(2);
  });
  it('joins: INNER leaves out what has no match, LEFT fills it with NULL', () => {
    expect(rows('SELECT name, title FROM students JOIN departments ON dept_id = departments.id')).toEqual([['Sara', 'Networks'], ['Ali', 'Programming'], ['Omar', 'Networks']]);
    expect(rows('SELECT name, title FROM students LEFT JOIN departments ON dept_id = departments.id')).toContainEqual(['Mona', null]);
  });
  it('treats NULL as unknown', () => {
    expect(rows('SELECT name FROM students WHERE dept_id <> 1')).toEqual([['Ali']]);
    expect(rows('SELECT name FROM students WHERE NOT dept_id = 1')).toEqual([['Ali']]);
    expect(rows('SELECT name FROM students WHERE dept_id = NULL')).toEqual([]);
    expect(rows('SELECT name FROM students WHERE dept_id IS NULL')).toEqual([['Mona']]);
    expect(rows('SELECT COUNT(*), COUNT(mark), AVG(mark) FROM grades')).toEqual([[5, 4, 76.25]]);
  });
  it('knows LIKE, IN, BETWEEN, OR and brackets', () => {
    expect(rows("SELECT name FROM students WHERE name LIKE '%a' OR id IN (4)")).toEqual([['Sara'], ['Mona'], ['Omar']]);
    expect(rows('SELECT course FROM grades WHERE mark BETWEEN 70 AND 85 AND (course = \'VB\')')).toEqual([['VB'], ['VB']]);
  });
  it('groups, and counts nothing as nought', () => {
    expect(rows('SELECT course, MAX(mark) FROM grades GROUP BY course ORDER BY course')).toEqual([['SQL', 90], ['VB', 85]]);
    expect(rows('SELECT COUNT(*) FROM students WHERE id > 99')).toEqual([[0]]);
  });
  it('sorts with NULL as the lowest, as MySQL and SQL Server do, and removes repeats', () => {
    expect(rows('SELECT mark FROM grades ORDER BY mark').map((r) => r[0])).toEqual([null, 60, 70, 85, 90]);
    expect(rows('SELECT mark FROM grades ORDER BY mark DESC').map((r) => r[0])).toEqual([90, 85, 70, 60, null]);
    expect(rows('SELECT DISTINCT course FROM grades')).toEqual([['SQL'], ['VB']]);
  });
  it('says what is wrong by its name', () => {
    expect(fails('SELECT name')).toBe('from:');
    expect(fails('SELECT name FROM pupils')).toBe('table:pupils');
    expect(fails('SELECT age FROM students')).toBe('column:age');
    expect(fails('SELECT id FROM students JOIN departments ON dept_id = departments.id')).toBe('ambiguous:id');
    expect(fails('SELECT name, COUNT(*) FROM students')).toBe('group:name');
    expect(fails('SELECT name FROM students WHERE COUNT(*) > 1')).toBe('group:WHERE');
    expect(fails('SELECT name FORM students')).toBe('syntax:FORM');
    expect(fails('SELECT name FROM students WHERE')).toBe('syntax:');
    expect(fails('DELETE FROM students')).toBe('syntax:DELETE');
  });
});
