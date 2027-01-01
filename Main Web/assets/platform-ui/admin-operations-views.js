import {el, actionButton, when, form, grid, savingSelect, section, load, dialog} from './dashboard-kit.js';
import * as api from './workspace-admin-client.js';
import {messages} from './client-workspace-views.js';

const SUPPORT_STATUSES = ['Open', 'Investigating', 'Waiting on client', 'Resolved', 'Closed'];

export function manageUser(user, onChange) {
  const {body} = dialog(user.email);

  load(body, () => api.getManagedUser(user.id), (box, data, reload) => {
    box.append(form([
      ['name', 'Name', {required: true, max: 100, value: data.name}]
    ], 'Save name', async ({name}) => {
      onChange(await api.renameUser(user.id, name));
      return 'Name saved.';
    }), el('h3', 'Workspaces'), grid([
      ['Organization', x => x.workspaceName],
      ['Role', x => x.role === 'owner'
        ? 'owner (protected)'
        : savingSelect(`Role in ${x.workspaceName}`, ['member', 'admin'], x.role, async role => {
          try {
            await api.setUserRole(user.id, role);
          } catch (error) {
            throw error.status === 409 ? new Error('This role cannot be changed.') : error;
          }
        })]
    ], data.memberships, 'This user has no workspace.'));
  });
}

export function buyersView(parent, {signal}) {
  const box = section(parent, 'Enterprise requests', 'Sent from the Enterprise requirements form.');

  load(box, () => api.listBuyers(signal), (target, items) => target.append(grid([
    ['Organization', x => x.organization],
    ['Email', x => x.email],
    ['Sector', x => x.sector],
    ['Monthly calls', x => x.volume],
    ['Received', x => when(x.createdAt)],
    ['Status', x => savingSelect(`Status for ${x.organization}`,
      ['new', 'contacted', 'qualified', 'closed'], x.status,
      async status => { await api.setBuyerStatus(x.id, status); x.status = status; })],
    ['', x => actionButton('Details', () => {
      const {body} = dialog(x.organization);
      for (const [label, value] of [
        ['Hosting', x.hosting],
        ['Timeline', x.timeline || 'Not given'],
        ['Languages', x.languages.join(', ')],
        ['Priorities', x.priorities.join(', ') || 'Not given'],
        ['Requirements', x.requirements || 'Not given'],
        ['Email notice', x.emailStatus || 'Not sent']
      ]) body.append(el('h3', label), el('p', value));
    })]
  ], items, 'No enterprise requests yet.')));
}

export function contactsView(parent, {signal}) {
  const box = section(parent, 'Website messages', 'Sent from the Contact form.');

  load(box, () => api.listContacts(signal), (target, items) => target.append(grid([
    ['Name', x => x.name],
    ['Email', x => x.email],
    ['Company', x => x.company || 'Not given'],
    ['Interested in', x => x.service],
    ['Received', x => when(x.createdAt)],
    ['Status', x => savingSelect(`Status for ${x.name}`,
      ['new', 'contacted', 'closed'], x.status,
      async status => { await api.setContactStatus(x.id, status); x.status = status; })],
    ['', x => actionButton('Read', () => {
      const {body} = dialog(`Message from ${x.name}`);
      const entry = el('div', undefined, 'dk-message');
      entry.append(el('p', x.message));
      body.append(entry);
    })]
  ], items, 'No messages yet.')));
}

export function supportDeskView(parent, {signal}) {
  const box = section(parent, 'Support desk', 'Tickets from client workspaces.');

  load(box, () => api.listAdminSupport(signal), (target, items, refresh) => target.append(grid([
    ['Subject', x => x.subject],
    ['Category', x => x.category],
    ['Priority', x => x.priority],
    ['Status', x => x.status],
    ['Assigned to', x => x.owner],
    ['Updated', x => when(x.updatedAt)],
    ['', x => actionButton('Open', () => openTicket(x, refresh))]
  ], items, 'No support tickets yet.')));

  function openTicket(item, refresh) {
    const {body} = dialog(item.subject);

    load(body, () => api.getAdminSupport(item.id, signal), (target, ticket, again) => {
      target.append(el('p', ticket.description));
      messages(target, ticket.messages);
      target.append(form([
        ['status', 'Status', {options: SUPPORT_STATUSES, value: ticket.status}],
        ['priority', 'Priority', {options: ['Normal', 'High', 'Critical'], value: ticket.priority}],
        ['owner', 'Assigned to', {max: 100, value: ticket.owner}],
        ['visibility', 'Who can see the reply', {options: [['public', 'Client and support'], ['internal', 'Support only']]}],
        ['message', 'Reply or note', {rows: 3, max: 4000}]
      ], 'Save', async ({message, ...values}) => {
        await api.updateAdminSupport(item.id, {
          ...values,
          ...(message.trim() ? {message: message.trim()} : {})
        });
        again();
        refresh();
        return 'Saved.';
      }));
    });
  }
}

export function pricingView(parent, {signal}) {
  const rates = section(parent, 'Usage prices', 'How much usage one billing token pays for. New calls use the active prices.');

  load(rates, () => api.getPricing(signal), (box, data, reload) => {
    const active = data.items.find(x => x.version === data.activeVersion);

    if (!active) box.append(el('p', 'No prices are active yet.', 'dk-empty'));

    box.append(form([
      ['llmTokensPerUnit', 'AI text tokens per billing token'],
      ['ttsCharactersPerUnit', 'Text-to-speech characters per billing token'],
      ['sttMillisecondsPerUnit', 'Speech-to-text milliseconds per billing token']
    ].map(([key, label]) => [key, label, {
      type: 'number', required: true, min: 1, max: 5000000, step: 1, value: active?.[key]
    }]), 'Publish prices', async values => {
      if (!confirm('Publish these prices? They become active for all customers now.')) {
        throw new Error('Nothing was published.');
      }
      await api.publishPricing(Object.fromEntries(
        Object.entries(values).map(([key, value]) => [key, Number(value)])
      ));
      reload();
      return 'Published.';
    }), grid([
      ['Published', x => when(x.createdAt)],
      ['AI text', x => x.llmTokensPerUnit],
      ['Text to speech', x => x.ttsCharactersPerUnit],
      ['Speech to text (ms)', x => x.sttMillisecondsPerUnit],
      ['', x => x.version === data.activeVersion ? 'Active' : 'Old']
    ], data.items, 'No price history yet.'));
  });

  const packs = section(parent, 'Token packages', 'Packages customers can buy once payments are switched on.');

  load(packs, () => api.listTokenPacks(signal), (box, items, reload) => {
    box.append(form([
      ['name', 'Package name', {required: true, max: 100}],
      ['tokens', 'Tokens', {type: 'number', required: true, min: 1, max: 2147483647, step: 1}],
      ['price', 'Price', {type: 'number', required: true, min: 0.01, max: 21474836, step: 0.01}],
      ['currency', 'Currency', {options: ['LKR', 'USD']}],
      ['environment', 'Use', {options: [['sandbox', 'Testing'], ['live', 'Real payments']]}]
    ], 'Add package', async values => {
      await api.createTokenPack({
        name: values.name.trim(),
        tokens: Number(values.tokens),
        priceMinor: Math.round(Number(values.price) * 100),
        currency: values.currency,
        environment: values.environment,
        active: true
      });
      reload();
      return 'Added.';
    }), grid([
      ['Name', x => x.name],
      ['Tokens', x => x.tokens.toLocaleString()],
      ['Price', x => `${x.currency} ${(x.priceMinor / 100).toFixed(2)}`],
      ['Use', x => x.environment === 'live' ? 'Real payments' : 'Testing'],
      ['Status', x => savingSelect(`Status for ${x.name}`, ['On', 'Off'], x.active ? 'On' : 'Off',
        value => api.setTokenPackActive(x.id, value === 'On'))]
    ], items, 'No packages yet.'));
  });
}
