import {
  loadClientDashboard,
  requireClientAccount,
  getConversation,
  getKnowledge,
  signInClient,
  signOutClient
} from '/assets/platform-ui/client-dashboard-client.js';

import {summaryMessage} from '/assets/platform-ui/conversation-client.js';
import {getBranding} from '/assets/platform-ui/workspace-admin-client.js';
import {isBusyEditing} from '/assets/platform-ui/dashboard-kit.js';
import {
  teamView,
  brandingView,
  supportView
} from '/assets/platform-ui/client-workspace-views.js';

const root = document.querySelector('#app');

const sections = [
  ['overview', 'Overview'],
  ['calls', 'Conversations'],
  ['agents', 'AI agents'],
  ['knowledge', 'Knowledge'],
  ['reports', 'Reports & insights'],
  ['credits', 'Credits & usage'],
  ['api-logs', 'API request logs'],
  ['team', 'Team'],
  ['branding', 'Company branding'],
  ['support', 'Support'],
  ['settings', 'Workspace settings'],
  ['unavailable', 'Other services']
];

let snapshot = null;
let branding = null;
let generation = 0;
let controller = null;
let busy = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(label, action) {
  const node = element('button', label, 'button');
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function link(label, href) {
  const node = element('a', label, 'button');
  node.href = href;
  return node;
}

function format(value) {
  if (value === null || value === undefined) {
    return 'Unavailable';
  }

  return typeof value === 'number'
    ? value.toLocaleString()
    : String(value);
}

function date(value) {
  return value
    ? new Date(value).toLocaleString()
    : 'Unavailable';
}

function duration(value) {
  return value === null || value === undefined
    ? 'Unavailable'
    : `${Math.floor(value / 60)}m ${value % 60}s`;
}

function panel(parent, title, description) {
  const node = element('section', undefined, 'panel pc-panel');
  node.append(element('h2', title));

  if (description) {
    node.append(element('p', description, 'pc-muted'));
  }

  parent.append(node);
  return node;
}

function resource(parent, item, render) {
  if (item.status === 'ready') {
    render(item.data);
    return;
  }

  parent.append(element(
    'p',
    item.status === 'forbidden'
      ? 'Your workspace role does not permit access.'
      : 'This resource is currently unavailable.',
    'pc-message'
  ));
}

function table(parent, columns, rows, action) {
  if (!rows.length) {
    parent.append(element('p', 'No records found.', 'pc-message'));
    return;
  }

  const wrap = element('div', undefined, 'pc-table-wrap');
  const grid = element('table');
  const head = element('thead');
  const heading = element('tr');

  for (const [label] of columns) {
    heading.append(element('th', label));
  }

  if (action) heading.append(element('th', 'Details'));

  head.append(heading);
  grid.append(head);

  const body = element('tbody');

  for (const item of rows) {
    const row = element('tr');

    for (const [, read] of columns) {
      row.append(element('td', format(read(item))));
    }

    if (action) {
      const cell = element('td');
      cell.append(button('View', () => action(item)));
      row.append(cell);
    }

    body.append(row);
  }

  grid.append(body);
  wrap.append(grid);
  parent.append(wrap);
}

function metrics(parent, values) {
  const grid = element('div', undefined, 'pc-metrics');

  for (const [label, value] of values) {
    const card = element('article', undefined, 'panel pc-metric');
    card.append(
      element('span', label),
      element('strong', format(value))
    );
    grid.append(card);
  }

  parent.append(grid);
}

function currentRoute() {
  const route = location.hash.slice(1);
  return sections.some(([id]) => id === route)
    ? route
    : 'overview';
}

function clearDetails() {
  const dialog = document.querySelector('#modal');
  if (dialog.open) dialog.close();
  dialog.replaceChildren();
}

async function showDetails(title, loader, renderDetails) {
  if (!snapshot || busy) return;

  const active = generation;
  const account = snapshot.account;
  const dialog = document.querySelector('#modal');

  dialog.replaceChildren(
    element('h2', title),
    element('p', 'Loading details...'),
    button('Close', clearDetails)
  );

  if (!dialog.open) dialog.showModal();

  try {
    const result = await loader(controller.signal);
    const confirmed = await requireClientAccount(controller.signal);

    if (
      active !== generation ||
      !dialog.open ||
      confirmed.id !== account.id ||
      confirmed.workspaceId !== account.workspaceId
    ) return;

    dialog.replaceChildren(
      element('h2', title),
      button('Close', clearDetails)
    );

    renderDetails(dialog, result);

  } catch (error) {
    if (active !== generation || !dialog.open) return;

    if (error.status === 401) {
      void refresh();
      return;
    }

    dialog.replaceChildren(
      element('h2', title),
      element('p', 'Details unavailable or not yet ready.'),
      button('Close', clearDetails)
    );
  }
}

function conversationDetails(item) {
  return showDetails(
    'Conversation transcript',
    signal => getConversation(item.sessionId, signal),
    (parent, result) => {
      parent.append(
        element('p', `Status: ${result.status}`),
        element('p', `Duration: ${duration(result.durationSeconds)}`),
        element('p', `Recorded LLM tokens: ${format(result.llmTokensUsed)}`)
      );

      parent.append(
        element('h3', 'Call summary'),
        element('p', result.summary ?? summaryMessage(result.analysisStatus))
      );

      if (result.outcome) {
        parent.append(element('p', `Outcome: ${result.outcome.replaceAll('_', ' ')}`));
      }

      if (result.followUpActions.length) {
        const list = element('ul');
        for (const action of result.followUpActions) list.append(element('li', action));
        parent.append(element('p', 'Next steps:'), list);
      }

      if (!result.transcript.length) {
        parent.append(element('p', 'No transcript recorded.'));
      }

      for (const message of result.transcript) {
        const entry = element('article', undefined, 'pc-transcript');

        entry.append(
          element('strong', message.speaker),
          element('small', date(message.timestamp)),
          element('p', message.text)
        );

        parent.append(entry);
      }
    }
  );
}

function knowledgeDetails(item) {
  return showDetails(
    'Knowledge source',
    signal => getKnowledge(item.id, signal),
    (parent, result) => {
      parent.append(
        element('h3', result.name),
        element('p', result.content, 'pc-preformatted')
      );
    }
  );
}

function overview(parent) {
  resource(parent, snapshot.analytics, data => {
    metrics(parent, [
      ['Conversations', data.conversations.total],
      ['Completed conversations', data.conversations.completed],
      ['Saved agents', data.resources.savedAgents],
      ['Knowledge sources', data.resources.knowledgeSources],
      ['Available tokens', data.usage.availableTokenBalance],
      ['Recorded LLM tokens', data.usage.recordedLlmTokens]
    ]);

    const section = panel(
      parent,
      'Conversation activity',
      'Last 30 UTC calendar days.'
    );

    const maximum = Math.max(
      1,
      ...data.dailyConversations.map(item => item.total)
    );

    const chart = element('div', undefined, 'pc-chart');

    for (const item of data.dailyConversations) {
      const bar = element('div', undefined, 'pc-bar');
      bar.style.height = `${Math.max(2, item.total / maximum * 100)}%`;
      bar.title = `${item.date}: ${item.total}`;
      chart.append(bar);
    }

    section.append(chart);

    section.append(element(
      'p',
      `${data.dailyConversations[0].date} to ${data.dailyConversations.at(-1).date}`,
      'pc-muted'
    ));
  });
}

function conversations(parent) {
  const section = panel(
    parent,
    'Conversation history',
    'Latest 100 workspace conversations.'
  );

  resource(section, snapshot.conversations, items => {
    table(section, [
      ['Agent', x => x.agentName],
      ['Status', x => x.status],
      ['Language', x => x.language],
      ['Duration', x => duration(x.durationSeconds)],
      ['Started', x => date(x.startedAt)]
    ], items, conversationDetails);
  });
}

function agents(parent) {
  const section = panel(parent, 'Saved AI agents');

  resource(section, snapshot.agents, items => {
    table(section, [
      ['Name', x => x.settings.name],
      ['Language', x => x.settings.language],
      ['Updated', x => date(x.updatedAt)]
    ], items);
  });

  section.append(link('Manage agents in Main Web', '/'));
}

function knowledge(parent) {
  const section = panel(parent, 'Knowledge sources');

  resource(section, snapshot.knowledge, items => {
    table(section, [
      ['Name', x => x.name],
      ['Created', x => date(x.createdAt)],
      ['Updated', x => date(x.updatedAt)]
    ], items, knowledgeDetails);
  });

  section.append(link('Manage knowledge in Main Web', '/'));
}

function reports(parent) {
  resource(parent, snapshot.analytics, data => {
    metrics(parent, [
      ['Total conversations', data.conversations.total],
      ['Completed', data.conversations.completed],
      ['Failed', data.conversations.failed],
      ['Cancelled', data.conversations.cancelled],
      ['Active', data.conversations.active],
      ['Completion rate', data.conversations.completionRate === null
        ? null : `${data.conversations.completionRate.toFixed(1)}%`],
      ['Total duration', duration(data.conversations.totalDurationSeconds)],
      ['Recorded LLM tokens', data.usage.recordedLlmTokens],
      ['Billable tokens consumed', data.usage.billableTokensConsumed]
    ]);
  });

  panel(
    parent,
    'Additional reporting',
    'Customer outcomes, response latency, recordings and CRM attribution are not connected.'
  );
}

function credits(parent) {
  const section = panel(parent, 'Platform token wallet');

  resource(section, snapshot.billing, data => {
    metrics(section, [
      ['Available tokens', data.balance]
    ]);

    table(section, [
      ['Service', x => x.service],
      ['Tokens consumed', x => x.tokensUsed],
      ['Recorded at', x => date(x.createdAt)]
    ], data.items);
  });

  section.append(element(
    'p',
    'Recorded LLM usage is separate from billable tokens. Payments and token purchases are not connected.',
    'pc-muted'
  ));
}

function logs(parent) {
  const section = panel(
    parent,
    'API request logs',
    'Latest recorded speech API requests.'
  );

  resource(section, snapshot.apiLogs, data => {
    table(section, [
      ['Request ID', x => x.requestId],
      ['Service', x => x.service],
      ['Endpoint', x => x.endpoint],
      ['HTTP status', x => x.statusCode],
      ['Duration (ms)', x => x.durationMs],
      ['Recorded at', x => date(x.createdAt)]
    ], data.items);
  });
}

function settings(parent) {
  const section = panel(parent, 'Authenticated account');

  for (const [label, value] of [
    ['Name', snapshot.account.name],
    ['Email', snapshot.account.email],
    ['Workspace ID', snapshot.account.workspaceId],
    ['Account ID', snapshot.account.id]
  ]) {
    section.append(element('p', `${label}: ${value}`));
  }

  section.append(link('Open Main Web', '/'));
}

function unavailable(parent) {
  const section = panel(
    parent,
    'Enterprise services',
    'These services require additional Platform backend functionality.'
  );

  const list = element('ul');

  for (const name of [
    'Department management',
    'CRM / ERP integrations',
    'Campaign execution',
    'Bookings, orders and follow-ups',
    'Customer outcomes and enquiries',
    'Phone numbers, IVR and licensing',
    'Workspace assistant and notifications'
  ]) {
    list.append(element('li', `${name}: Not connected`));
  }

  section.append(list);
}

const workspaceContext = () => ({
  account: snapshot.account,
  signal: controller.signal,
  onBranding: value => {
    branding = value;
    showBranding();
  }
});

// Company name, logo and colour from the workspace settings.
function showBranding() {
  const title = document.querySelector('.pc-sidebar h2');
  if (!title || !branding) return;

  const name = branding.displayName || 'icorenic';

  if (branding.logoUrl) {
    const logo = element('img', undefined, 'dk-brand-logo');
    logo.src = branding.logoUrl;
    logo.alt = name;
    logo.referrerPolicy = 'no-referrer';
    logo.addEventListener('error', () => { title.textContent = name; });
    title.replaceChildren(logo);
  } else {
    title.textContent = name;
  }

  title.style.borderBottom = `3px solid ${branding.primaryColor}`;
}

const renderers = {
  team: parent => teamView(parent, workspaceContext()),
  branding: parent => brandingView(parent, workspaceContext()),
  support: parent => supportView(parent, workspaceContext()),
  overview,
  calls: conversations,
  agents,
  knowledge,
  reports,
  credits,
  'api-logs': logs,
  settings,
  unavailable
};

function render() {
  if (!snapshot) return;

  const route = currentRoute();
  const layout = element('div', undefined, 'pc-layout');
  const sidebar = element('aside', undefined, 'pc-sidebar');

  sidebar.append(
    element('h2', 'icorenic'),
    element('p', 'Client workspace', 'pc-muted'),
    element('p', snapshot.account.name)
  );

  const nav = element('nav');

  for (const [id, label] of sections) {
    const item = element('a', label);
    item.href = `#${id}`;

    if (id === route) {
      item.className = 'active';
      item.setAttribute('aria-current', 'page');
    }

    nav.append(item);
  }

  sidebar.append(nav, link('Main Web', '/'));

  const main = element('main', undefined, 'pc-main');
  main.id = 'main';

  const header = element('header', undefined, 'pc-header');
  header.append(
    element('h1', sections.find(([id]) => id === route)[1]),
    button('Refresh', refresh),
    button('Sign out', logout)
  );

  main.append(
    header,
    element('p', `Last refreshed: ${date(snapshot.loadedAt)}`, 'pc-muted')
  );

  renderers[route](main);

  layout.append(sidebar, main);
  root.replaceChildren(layout);
  showBranding();
}

function showLogin(message = '') {
  const section = element('section', undefined, 'panel pc-login');

  const form = element('form');
  const email = element('input');
  email.type = 'email';
  email.placeholder = 'Business email';
  email.autocomplete = 'username';
  email.required = true;
  email.setAttribute('aria-label', 'Business email');

  const password = element('input');
  password.type = 'password';
  password.placeholder = 'Password';
  password.autocomplete = 'current-password';
  password.required = true;
  password.setAttribute('aria-label', 'Password');

  const submit = element('button', 'Sign in', 'button primary');
  submit.type = 'submit';

  const status = element('p', message);
  status.setAttribute('role', 'status');

  form.append(email, password, submit, status);

  form.addEventListener('submit', async event => {
    event.preventDefault();

    if (busy) return;

    busy = true;
    submit.disabled = true;

    try {
      await signInClient(email.value, password.value);
      password.value = '';
      busy = false;
      await refresh();
    } catch {
      status.textContent = 'Sign-in failed. Check your credentials.';
    } finally {
      busy = false;
      submit.disabled = false;
      password.value = '';
    }
  });

  section.append(
    element('h1', 'Welcome to your workspace'),
    element('p', 'Sign in using your ICORENIC Platform account.'),
    form,
    link('Main Web', '/')
  );

  root.replaceChildren(section);
}

function invalidate() {
  generation++;
  controller?.abort();
  controller = null;
  snapshot = null;
  branding = null;
  clearDetails();
}

async function refresh() {
  if (busy) return;

  invalidate();

  const active = generation;
  controller = new AbortController();

  root.replaceChildren(element('p', 'Loading workspace...', 'pc-login'));

  try {
    const data = await loadClientDashboard(controller.signal);

    if (active !== generation) return;

    snapshot = data;
    render();

    // Branding is decoration, so the workspace still opens without it.
    getBranding(controller.signal).then(value => {
      if (active !== generation) return;
      branding = value;
      showBranding();
    }).catch(() => {});

  } catch (error) {
    if (active !== generation) return;

    if (error.status === 401) {
      showLogin();
      return;
    }

    const section = element('section', undefined, 'panel pc-login');

    section.append(
      element('h2', 'Workspace unavailable'),
      element('p', 'Unable to load your authenticated workspace.'),
      button('Retry', refresh),
      button('Sign out', logout)
    );

    root.replaceChildren(section);
  }
}

async function logout() {
  if (busy) return;

  busy = true;
  invalidate();

  root.replaceChildren(element('p', 'Signing out...', 'pc-login'));

  try {
    await signOutClient();
    showLogin('You have signed out.');
  } catch {
    root.replaceChildren(
      element('p', 'Sign-out could not be confirmed.', 'pc-login'),
      button('Retry sign out', logout)
    );
  } finally {
    busy = false;
  }
}

window.addEventListener('hashchange', () => {
  clearDetails();
  render();
});

window.addEventListener('pagehide', () => {
  invalidate();
  root.replaceChildren();
});

window.addEventListener('pageshow', event => {
  if (event.persisted) void refresh();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && snapshot && !isBusyEditing()) {
    void refresh();
  }
});

void refresh();
