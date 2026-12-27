// Talks to one PixAI tab directly. Lighter than Playwright's connect() when the PC is busy.
const LIST = 'http://127.0.0.1:9333/json/list';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tabs() {
  const all = await (await fetch(LIST)).json();
  return all.filter((t) => t.type === 'page' && t.url.startsWith('https://pixai.art/generator'));
}

async function attach(tab, timeout = 30000) {
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('Could not attach to the tab')); });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); waiting.get(m.id)?.(m); waiting.delete(m.id); };
  const send = (method, params = {}) => new Promise((ok, no) => {
    const i = ++id;
    const timer = setTimeout(() => no(new Error(`Timed out: ${method}`)), timeout);
    waiting.set(i, (m) => { clearTimeout(timer); m.error ? no(new Error(m.error.message)) : ok(m.result); });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  // Runs fn inside the page. Arguments and results must be JSON-safe.
  const run = async (fn, ...args) => {
    const r = await send('Runtime.evaluate', {
      expression: `(${fn})(${args.map((a) => JSON.stringify(a)).join(',')})`,
      returnByValue: true, awaitPromise: true, userGesture: true,
    });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'Page error');
    return r.result.value;
  };
  const click = async (x, y) => {
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
      const move = type === 'mouseMoved';
      await send('Input.dispatchMouseEvent', { type, x, y, button: move ? 'none' : 'left', clickCount: move ? 0 : 1 });
    }
  };
  // A minimized or covered window counts as hidden, and Chrome then pauses page updates.
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  return { send, run, click };
}

module.exports = { tabs, attach, sleep };
