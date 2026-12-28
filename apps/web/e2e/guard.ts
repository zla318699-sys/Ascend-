/** An address for the browser tests. They make people, upload files and answer questions, so it is this computer's or nothing. */
export function onThisComputer(name: string, address: string) {
  let host = '';
  // The scheme of a database is not one that URL knows, and its host can also be named after a question mark.
  try { const url = new URL(address.replace(/^postgresql(\+\w+)?:/, 'http:')); host = [url.hostname, ...url.searchParams.getAll('host'), ...url.searchParams.getAll('hostaddr')].join(' '); } catch { /* no address at all */ }
  if (!host || host.split(' ').some((h) => !['localhost', '127.0.0.1', '[::1]'].includes(h))) throw new Error(`${name} does not name this computer. The browser tests write what they need, so they never run against a published address.`);
  return address;
}
