import {
  loadAdminDashboard,
  signOutAdmin
} from '/assets/platform-ui/platform-admin-client.js';

import {isBusyEditing} from '/assets/platform-ui/dashboard-kit.js';
import {
  manageUser,
  buyersView,
  contactsView,
  supportDeskView,
  pricingView
} from '/assets/platform-ui/admin-operations-views.js';

const root = document.querySelector('#app');

const sections = {
  overview: 'Overview',
  organizations: 'Organizations',
  users: 'Users',
  agents: 'Voice agents',
  conversations: 'Conversations',
  knowledge: 'Knowledge',
  apiLogs: 'API request logs',
  usage: 'Token usage',
  buyers: 'Enterprise requests',
  contacts: 'Website messages',
  support: 'Support desk',
  pricing: 'Prices & packages',
  unavailable: 'Other operations'
};

const columns = {
  organizations: [
    ['id', 'Workspace ID'],
    ['name', 'Organization'],
    ['createdAt', 'Created']
  ],
  users: [
    ['id', 'User ID'],
    ['name', 'Name'],
    ['email', 'Email'],
    ['emailVerified', 'Email verified'],
    ['createdAt', 'Created']
  ],
  agents: [
    ['name', 'Agent'],
    ['workspaceName', 'Organization'],
    ['id', 'Agent ID'],
    ['updatedAt', 'Updated']
  ],
  conversations: [
    ['id', 'Conversation'],
    ['workspaceName', 'Organization'],
    ['status', 'Status'],
    ['durationSeconds', 'Duration (s)'],
    ['startedAt', 'Started'],
    ['endedAt', 'Ended']
  ],
  knowledge: [
    ['name', 'Source'],
    ['workspaceName', 'Organization'],
    ['updatedAt', 'Updated']
  ],
  apiLogs: [
    ['requestId', 'Request ID'],
    ['workspaceName', 'Organization'],
    ['service', 'Service'],
    ['endpoint', 'Endpoint'],
    ['statusCode', 'HTTP status'],
    ['durationMs', 'Duration (ms)'],
    ['errorCode', 'Error'],
    ['createdAt', 'Created']
  ]
};

const operations = {
  buyers: buyersView,
  contacts: contactsView,
  support: supportDeskView,
  pricing: pricingView
};

let snapshot = null;
let controller = null;
let generation = 0;
let busy = false;

function element(tag, text, className) {
  const node = document.createElement(tag);

  if (text !== undefined) {
    node.textContent = String(text);
  }

  if (className) {
    node.className = className;
  }

  return node;
}

function action(label, handler) {
  const button = element('button', label, 'pa-button');
  button.type = 'button';
  button.addEventListener('click', handler);
  return button;
}

function display(value, key = '') {
  if (value === null || value === undefined) {
    return key === 'errorCode' ? 'None' : 'Unavailable';
  }

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  if (typeof value === 'number') {
    return value.toLocaleString();
  }

  if (typeof value !== 'string') {
    return 'Unavailable';
  }

  if (key.endsWith('At') &&
      Number.isFinite(Date.parse(value))) {
    return new Date(value).toLocaleString();
  }

  return value;
}

function showMessage(title, message, retry = true) {
  root.replaceChildren();

  const panel = element('main', undefined, 'pa-message');
  panel.id = 'main';

  panel.append(
    element('h1', title),
    element('p', message)
  );

  const link = element('a', 'Open ICORENIC account');
  link.href = '/';

  panel.append(link);

  if (retry) {
    panel.append(action('Retry', refresh));
  }

  root.append(panel);
}

function metrics(container, values, definitions) {
  const grid = element('div', undefined, 'pa-metrics');

  for (const [key, label] of definitions) {
    const card = element('article', undefined, 'pa-metric');

    card.append(
      element('span', label),
      element('strong', display(values[key], key))
    );

    grid.append(card);
  }

  container.append(grid);
}

function table(container, items, fields, rowAction) {
  if (!items.length) {
    container.append(
      element('p', 'No records found.', 'pa-empty')
    );
    return;
  }

  const wrapper = element('div', undefined, 'pa-table-wrap');
  const tableNode = element('table', undefined, 'pa-table');
  const head = element('thead');
  const header = element('tr');

  for (const [, label] of fields) {
    const cell = element('th', label);
    cell.scope = 'col';
    header.append(cell);
  }

  if (rowAction) header.append(element('th', 'Action'));

  head.append(header);
  tableNode.append(head);

  const body = element('tbody');

  for (const item of items) {
    const row = element('tr');

    for (const [key] of fields) {
      row.append(element('td', display(item[key], key)));
    }

    if (rowAction) {
      const cell = element('td');
      cell.append(action(rowAction[0], () => rowAction[1](item)));
      row.append(cell);
    }

    body.append(row);
  }

  tableNode.append(body);
  wrapper.append(tableNode);
  container.append(wrapper);

  container.append(element(
    'p',
    `${items.length} records returned. Maximum 100 per list.`,
    'pa-muted'
  ));
}

function currentSection() {
  const value = location.hash.slice(1);
  return Object.hasOwn(sections, value)
    ? value
    : 'overview';
}

function render() {
  if (!snapshot || busy) return;

  const page = currentSection();

  root.replaceChildren();

  const layout = element('div', undefined, 'pa-layout');
  const sidebar = element('aside', undefined, 'pa-sidebar');

  sidebar.append(
    element('h2', 'ICORENIC'),
    element('p', 'Super Admin', 'pa-muted')
  );

  const nav = element('nav');

  for (const [key, label] of Object.entries(sections)) {
    const link = element('a', label);
    link.href = '#' + key;

    if (page === key) {
      link.setAttribute('aria-current', 'page');
    }

    nav.append(link);
  }

  sidebar.append(nav);

  const main = element('main', undefined, 'pa-main');
  main.id = 'main';

  const header = element('header', undefined, 'pa-header');
  const heading = element('div');

  heading.append(
    element('h1', sections[page]),
    element('p', operations[page] || page === 'users'
      ? 'Platform operations'
      : 'Platform reporting / Read only', 'pa-muted')
  );

  const actions = element('div', undefined, 'pa-actions');

  actions.append(
    action('Refresh', refresh),
    action('Sign out', logout)
  );

  header.append(heading, actions);
  main.append(header);

  main.append(element(
    'p',
    'Authenticated Super Admin session. Data loaded from Platform.',
    'pa-notice'
  ));

  if (page === 'overview') {
    metrics(main, snapshot.overview, [
      ['workspaces', 'Organizations'],
      ['users', 'Users'],
      ['agents', 'Saved voice agents'],
      ['conversations', 'Conversations'],
      ['knowledgeSources', 'Knowledge sources'],
      ['activeApiKeys', 'Active API keys'],
      ['recordedApiRequests', 'Recorded API requests']
    ]);

    main.append(element(
      'p',
      'Generated: ' + display(
        snapshot.overview.generatedAt,
        'generatedAt'
      ),
      'pa-muted'
    ));

  } else if (page === 'usage') {
    metrics(main, snapshot.usage, [
      ['recordedLlmTokens', 'Recorded LLM tokens'],
      ['turnsWithTokenUsage', 'Turns with recorded usage'],
      ['turnsWithoutTokenUsage', 'Turns without recorded usage'],
      ['billableTokensConsumed', 'Billable tokens consumed'],
      ['tokensCredited', 'Tokens credited'],
      ['availableTokenBalance', 'Available token balance'],
      ['walletCount', 'Wallets']
    ]);

    main.append(element(
      'p',
      'Raw LLM tokens and billable wallet tokens are separate metrics.',
      'pa-notice'
    ));

    main.append(element('h2', 'Workspace balances'));

    table(main, snapshot.usage.items, [
      ['workspaceName', 'Organization'],
      ['workspaceId', 'Workspace ID'],
      ['balance', 'Token balance']
    ]);

  } else if (page === 'unavailable') {
    main.append(element(
      'p',
      'The following operations require additional Platform services.'
    ));

    const list = element('ul');

    for (const label of [
      'Organization administration',
      'Campaign calling',
      'Telephony and IVR configuration',
      'Runtime monitoring',
      'Private deployments and licensing',
      'Customer payments'
    ]) {
      list.append(element('li', label + ' - Not connected'));
    }

    main.append(list);

  } else if (operations[page]) {
    operations[page](main, {signal: controller.signal});

  } else if (page === 'users') {
    table(main, snapshot.users, columns.users, ['Manage', user =>
      manageUser(user, updated => {
        user.name = updated.name;
        render();
      })]);

  } else {
    table(main, snapshot[page], columns[page]);
  }

  layout.append(sidebar, main);
  root.append(layout);
}

async function refresh() {
  const requestId = ++generation;

  controller?.abort();
  controller = new AbortController();

  const signal = controller.signal;

  snapshot = null;
  busy = true;

  showMessage(
    'Loading Super Admin',
    'Verifying your session and retrieving Platform data.',
    false
  );

  try {
    const result = await loadAdminDashboard(signal);

    if (requestId !== generation) return;

    snapshot = result;
    busy = false;
    render();

  } catch (error) {
    if (requestId !== generation) return;

    snapshot = null;
    busy = false;

    if (error.status === 401) {
      showMessage(
        'Sign in required',
        'Sign in through your ICORENIC account first.'
      );

    } else if (error.status === 403) {
      showMessage(
        'Access denied',
        'An active Platform Super Admin permission is required.'
      );

    } else {
      showMessage(
        'Dashboard unavailable',
        'Platform reporting could not be loaded. Please retry.'
      );
    }
  }
}

async function logout() {
  ++generation;
  controller?.abort();
  snapshot = null;
  busy = true;

  showMessage('Signing out', 'Ending your session.', false);

  try {
    await signOutAdmin();
    location.replace('/');
  } catch {
    busy = false;

    showMessage(
      'Sign-out failed',
      'Your session may still be active. Retry or open your account.',
      false
    );

    root.querySelector('main').append(
      action('Retry sign-out', logout)
    );
  }
}

window.addEventListener('hashchange', render);

window.addEventListener('pagehide', () => {
  ++generation;
  controller?.abort();
  snapshot = null;
  root.replaceChildren();
});

window.addEventListener('pageshow', event => {
  if (event.persisted) refresh();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !busy && !isBusyEditing()) {
    refresh();
  }
});

refresh();
