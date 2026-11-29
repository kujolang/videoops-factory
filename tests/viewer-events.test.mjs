import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('viewer retains unchanged event nodes and refreshes on edits or run selection', () => {
  class Element {
    children = [];
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes.flatMap(node => node.fragment ? node.children : [node]); }
  }
  const elements = new Map();
  const context = vm.createContext({
    document: {
      createElement: () => new Element(),
      createDocumentFragment: () => Object.assign(new Element(), { fragment: true }),
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, new Element());
        return elements.get(id);
      },
    },
    fetch: () => new Promise(() => {}),
    setInterval() {},
  });
  const html = fs.readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  vm.runInContext(html.match(/<script>([\s\S]+)<\/script>/)[1], context);

  const renderRuns = vm.runInContext('renderRuns', context);
  renderRuns([{ id: 'run-a', status: 'RUNNING' }]);
  const originalRun = elements.get('runs').children[0];
  renderRuns([{ id: 'run-a', status: 'RUNNING', elapsedMs: 2000 }]);
  assert.equal(elements.get('runs').children[0], originalRun);
  vm.runInContext("selected = 'run-a'", context);
  renderRuns([{ id: 'run-a', status: 'RUNNING' }]);
  assert.match(elements.get('runs').children[0].className, /active/);

  const render = vm.runInContext('render', context);
  const state = { id: 'run-a', status: 'RUNNING' };
  const events = [{ message: 'First event' }, { message: 'Latest event' }];
  render({ state, events });
  const history = elements.get('events');
  const first = history.children[0];
  assert.equal(first.children[1].children[1].textContent, 'Latest event');
  render({ state: { ...state, elapsedMs: 1234 }, events: structuredClone(events) });
  assert.equal(history.children[0], first);
  assert.equal(elements.get('duration').textContent, '1s');

  events[1].message = 'Corrected event';
  render({ state, events });
  const corrected = history.children[0];
  assert.equal(corrected.children[1].children[1].textContent, 'Corrected event');
  assert.equal(elements.get('count').textContent, '2 events');
  render({ state: { ...state, id: 'run-b' }, events });
  assert.notEqual(history.children[0], corrected);
  render({ state, events: [] });
  assert.deepEqual(history.children, []);
});
