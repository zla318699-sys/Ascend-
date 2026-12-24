import { describe, expect, it } from 'vitest';
import { readVb, roundVb, runVb, VbError, type Value } from './vb';

const run = (source: string, options?: Parameters<typeof runVb>[1]) => runVb(readVb(source), options);
const out = (source: string, options?: Parameters<typeof runVb>[1]) => { const r = run(source, options); if (r.error) throw r.error; return r.moments.at(-1)!.output; };
const last = (source: string): Record<string, Value> => Object.fromEntries(run(source).moments.at(-1)!.variables.map((v) => [v.name, v.value]));
const fault = (source: string, options?: Parameters<typeof runVb>[1]) => { try { const e = run(source, options).error; return e ? [e.kind, e.line, e.word] : null; } catch (e) { return e instanceof VbError ? [e.kind, e.line, e.word] : String(e); } };

describe('a small Visual Basic', () => {
  it('keeps the type of a variable', () => {
    expect(last('Dim a As Integer = 7 / 2\nDim b As Double = 7 / 2\nDim c As String = 5\nDim d As Boolean')).toEqual({ a: 4, b: 3.5, c: '5', d: false });
    expect([0.5, 1.5, 2.5, 3.5, -0.5, 2.6].map(roundVb).map((n) => n + 0)).toEqual([0, 2, 2, 4, 0, 3]);
  });
  it('follows the order of signs', () => {
    expect(last('Dim x As Double = 2 + 3 * 4 ^ 2 - 10 \\ 4\nDim y As Integer = 17 Mod 5 * 2\nDim s As String = "a" & 1 + 2')).toEqual({ x: 48, y: 7, s: 'a3' });
  });
  it('takes one arm of an If, and says what each test gave', () => {
    const r = run('Dim m As Integer = 72\nIf m >= 85 Then\n  Console.WriteLine("A")\nElseIf m >= 65 Then\n  Console.WriteLine("C")\nElse\n  Console.WriteLine("F")\nEnd If');
    expect(r.moments.at(-1)!.output).toEqual(['C']);
    expect(r.moments.filter((m) => m.what === 'test').map((m) => [m.line, m.value])).toEqual([[2, false], [4, true]]);
    expect(out('Dim x As Integer = 3\nIf x > 2 Then Console.WriteLine("big") Else Console.WriteLine("small")')).toEqual(['big']);
  });
  it('counts with For, forwards, backwards and not at all', () => {
    expect(out('Dim i As Integer\nFor i = 1 To 3\nConsole.WriteLine(i)\nNext i')).toEqual(['1', '2', '3']);
    expect(out('For i = 10 To 1 Step -4\nConsole.WriteLine(i)\nNext')).toEqual(['10', '6', '2']);
    expect(out('For i = 5 To 1\nConsole.WriteLine(i)\nNext')).toEqual([]);
    // The counter has already gone past the end when the loop is over.
    expect(last('Dim i As Integer\nFor i = 1 To 3\nNext')).toEqual({ i: 4 });
  });
  it('repeats with While, Until, and with the test at the end', () => {
    expect(out('Dim n As Integer = 3\nDo While n > 0\nConsole.WriteLine(n)\nn -= 1\nLoop')).toEqual(['3', '2', '1']);
    expect(out('Dim n As Integer = 9\nDo\nConsole.WriteLine(n)\nn += 1\nLoop Until n > 5')).toEqual(['9']);
    expect(out('Dim n As Integer\nWhile n < 2\nn = n + 1\nEnd While\nConsole.WriteLine(n)')).toEqual(['2']);
    expect(out('For i = 1 To 9\nIf i = 3 Then Exit For\nConsole.WriteLine(i)\nNext')).toEqual(['1', '2']);
  });
  it('chooses with Select Case', () => {
    const grade = (n: number) => out(`Dim g As Integer = ${n}\nSelect Case g\nCase 90 To 100\nConsole.WriteLine("A")\nCase Is >= 50\nConsole.WriteLine("pass")\nCase 0, 1\nConsole.WriteLine("zero")\nCase Else\nConsole.WriteLine("fail")\nEnd Select`)[0];
    expect([95, 60, 1, 30].map(grade)).toEqual(['A', 'pass', 'zero', 'fail']);
  });
  it('runs an event with what the form holds', () => {
    const source = 'Private Sub Button1_Click(sender As Object, e As EventArgs) Handles Button1.Click\nDim n As Integer\nn = CInt(TextBox1.Text) * 2\nLabel1.Text = "= " & n\nEnd Sub';
    const program = readVb(source);
    expect(program.controls.sort()).toEqual(['Button1', 'Label1', 'TextBox1']);
    expect(runVb(program).moments).toHaveLength(2);
    expect(runVb(program, { event: 'Button1', texts: { TextBox1: '21' } }).moments.at(-1)!.controls.Label1).toBe('= 42');
    expect(fault(source, { event: 'Button1', texts: { TextBox1: 'abc' } })).toEqual(['cast', 3, '"abc"']);
  });
  it('asks InputBox and reads a text as numbers', () => {
    expect(out('Dim a As String = InputBox("?")\nConsole.WriteLine(Val(a) + 1)\nConsole.WriteLine(Len(UCase(a)))', { inputs: ['12kg'] })).toEqual(['13', '4']);
    expect(fault('Dim a As String = InputBox("?")')).toEqual(['input', 1, '']);
  });
  it('names a mistake and the line it is on', () => {
    expect(fault('Dim a As Integer = 1\nb = a')).toEqual(['undeclared', 2, 'b']);
    expect(fault('Dim a As Integer\nDim a As String')).toEqual(['twice', 2, 'a']);
    expect(fault('Dim a As Integer = 5 \\ 0')).toEqual(['zero', 1, '']);
    expect(fault('Dim a As Integer = 3000000000')).toEqual(['overflow', 1, '3000000000']);
    expect(fault('If 1 = 1 Then\nConsole.WriteLine(1)')).toEqual(['unclosed', 1, '']);
    expect(fault('Next')).toEqual(['unopened', 1, 'Next']);
    expect(fault('Dim a As Number')).toEqual(['type', 1, 'Number']);
    expect(fault('Dim a = 3')).toEqual(['syntax', 1, '=']);
    expect(fault('Do While True\nLoop')?.[0]).toBe('endless');
  });
  it('keeps what ran before a mistake', () => {
    const r = run('Console.WriteLine("before")\nDim x As Integer = "ten"');
    expect(r.moments.at(-1)!.output).toEqual(['before']);
    expect(r.error?.line).toBe(2);
  });
  it('leaves remarks alone, but not a mark inside a text', () => { expect(out("Console.WriteLine(\"it's\") ' a remark")).toEqual(["it's"]); });
});
