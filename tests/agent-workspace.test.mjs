import test from 'node:test';
import assert from 'node:assert/strict';
import {initAgentWorkspace} from '../Main Web/assets/platform-ui/agent-workspace.js';
import {escapeHTML} from '../Main Web/core.js';

const fixture = () => ({
  agents: [],
  knowledge: [],
  calls: []
});

const create = (state, options = {}) => initAgentWorkspace({
  state,
  icon: () => '<svg></svg>',
  esc: escapeHTML,
  templates: [],
  save: () => true,
  toast: () => {},
  ...options
});

test('Agent overview uses Platform analytics instead of local counts', () => {
  const state = fixture();
  state.knowledge.push({id: 'local-only'});

  let analytics = {
    data: null,
    loading: false,
    error: ''
  };

  const workspace = create(state, {
    readAnalytics: () => analytics
  });

  const unavailable = workspace.views['agent-home']();

  assert.match(unavailable, /Knowledge sources<\/span><strong>Unavailable/);
  assert.match(unavailable, /Telephone calling<\/span><strong>Not connected/);
  assert.match(unavailable, /Browser voice available/);

  analytics = {
    loading: false,
    error: '',
    data: {
      resources: {
        savedAgents: 3,
        knowledgeSources: 7
      },
      conversations: {
        total: 12,
        completed: 10
      },
      dailyConversations: [{total: 4}, {total: 2}]
    }
  };

  const html = workspace.views['agent-home']();

  assert.match(html, /Agents<\/span><strong>3/);
  assert.match(html, /Knowledge sources<\/span><strong>7/);
  assert.match(html, /Conversations<\/span><strong>12/);
  assert.match(html, /6 conversations in the last 30/);
  assert.match(html, /10 completed sessions/);
});

test('Agent names are escaped in management cards', () => {
  const state = fixture();

  state.agents.push({
    id: 'a',
    name: '<img src=x onerror=alert(1)>',
    languages: ['si'],
    knowledge: []
  });

  const html = create(state).views.agents();

  assert.ok(html.includes('&lt;img'));
  assert.ok(!html.includes('<img src=x'));
});

class Element extends EventTarget {
  constructor() {
    super();
    this.value = '';
    this.disabled = false;
    this.hidden = false;
    this.innerHTML = '';
    this.textContent = '';
    this.classList = {
      add() {},
      remove() {}
    };
  }

  click() {
    this.dispatchEvent(new Event('click'));
  }
}

function setupCall(t) {
  const previousDocument = globalThis.document;
  const previousLocation = globalThis.location;

  const elements = new Map();

  const $ = key => {
    if (!elements.has(key)) {
      elements.set(key, new Element());
    }

    return elements.get(key);
  };

  globalThis.document = {querySelector: $};
  globalThis.location = {
    hash: '#agent-call',
    origin: 'http://localhost:5173'
  };

  t.after(() => {
    if (previousDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = previousDocument;
    }

    if (previousLocation === undefined) {
      delete globalThis.location;
    } else {
      globalThis.location = previousLocation;
    }
  });

  const state = fixture();
  const messages = [];
  let writes = 0;

  state.agents.push({
    id: 'local-draft',
    name: 'Unsaved agent',
    primary: 'si',
    languages: ['si'],
    knowledge: []
  });

  $('#ag-select').value = 'local-draft';
  $('#ag-save').disabled = true;

  const workspace = create(state, {
    toast: message => messages.push(message),
    save: () => {
      writes++;
      return true;
    }
  });

  const cleanup = workspace.bind('agent-call');
  t.after(cleanup);

  return {
    $,
    state,
    messages,
    workspace,
    cleanup,
    writes: () => writes
  };
}

test('Live call requires a saved agent and removes handlers on cleanup', async t => {
  const call = setupCall(t);
  const {$, state, messages, cleanup} = call;

  assert.equal($('#ag-message-form').hidden, true);

  $('#ag-start').click();

  await Promise.resolve();

  assert.equal(messages.length, 1);
  assert.match(messages[0], /Save this agent to Platform/);
  assert.equal($('#ag-select').disabled, false);
  assert.equal(state.calls.length, 0);
  assert.equal(call.writes(), 0);

  cleanup();

  $('#ag-start').click();

  assert.equal(messages.length, 1);
});

test('Conversation history cannot be opened or fabricated before a completed session', t => {
  const call = setupCall(t);
  const {$, state, workspace} = call;

  const html = workspace.views['agent-call']();

  assert.match(html, /Start voice conversation/);
  assert.match(html, /View conversation/);
  assert.match(html, /id="ag-save" disabled/);
  assert.match(html, /Live conversation transcript/);

  $('#ag-save').click();
  $('#ag-end').click();

  assert.equal(globalThis.location.hash, '#agent-call');
  assert.equal(state.calls.length, 0);
  assert.equal(call.writes(), 0);
  assert.equal($('#ag-save').disabled, true);
});
