import {el, actionButton, when, form, grid, savingSelect, section, load, dialog} from './dashboard-kit.js';
import * as api from './workspace-admin-client.js';

const OWNER_ONLY = 'Only the workspace owner can manage invitations.';
const SUPPORT_CATEGORIES = ['Calls', 'Latency', 'Speech quality', 'Knowledge', 'Access', 'Usage', 'Integration', 'Other'];

export function teamView(parent, {account, signal}) {
  const members = section(parent, 'Team members', 'People who can open this workspace.');

  load(members, () => api.listMembers(signal), (box, items, reload) => {
    box.append(grid([
      ['Name', x => x.name],
      ['Email', x => x.email],
      ['Role', x => x.role === 'owner' || x.userId === account.id
        ? x.role
        : savingSelect(`Role for ${x.name}`, ['member', 'admin'], x.role,
          role => api.setMemberRole(x.userId, role))],
      ['Joined', x => when(x.joinedAt)],
      ['', x => x.role === 'owner' || x.userId === account.id
        ? ''
        : actionButton('Remove', async button => {
          if (!confirm(`Remove ${x.name} from this workspace? They will be signed out.`)) return;
          button.disabled = true;
          try {
            await api.removeMember(x.userId);
            reload();
          } catch (error) {
            button.disabled = false;
            alert(error.message);
          }
        })]
    ], items, 'No team members yet.'));
  }, {forbidden: 'Only the workspace owner or an admin can see the team.'});

  const invites = section(parent, 'Invitations',
    'Create an invitation, then send the link to that person yourself. No email is sent.');

  load(invites, () => api.listInvitations(signal), (box, items) => {
    const result = el('div');
    const list = el('div');

    box.append(form([
      ['email', 'Email', {type: 'email', required: true, max: 254}],
      ['role', 'Role', {options: ['member', 'admin']}]
    ], 'Create invitation', async (values, node) => {
      const created = await api.createInvitation(values);
      const url = api.invitationLink(created.token);

      result.replaceChildren(
        el('p', `Invitation for ${created.email}. Copy the link now; it is shown only once.`),
        el('code', url, 'dk-link'),
        actionButton('Copy link', async button => {
          try {
            await navigator.clipboard.writeText(url);
            button.textContent = 'Copied';
          } catch {
            button.textContent = 'Select the link and copy it';
          }
        })
      );

      node.reset();
      show(await api.listInvitations(signal));
      return 'Invitation created.';
    }), result, list);

    function show(rows) {
      list.replaceChildren(grid([
        ['Email', x => x.email],
        ['Role', x => x.role],
        ['Status', x => x.status],
        ['Expires', x => when(x.expiresAt)],
        ['', x => x.status !== 'pending' ? '' : actionButton('Cancel invitation', async button => {
          button.disabled = true;
          try {
            await api.revokeInvitation(x.id);
            show(await api.listInvitations(signal));
          } catch (error) {
            button.disabled = false;
            alert(error.message);
          }
        })]
      ], rows, 'No invitations yet.'));
    }

    show(items);
  }, {forbidden: OWNER_ONLY});
}

export function brandingView(parent, {signal, onBranding}) {
  const box = section(parent, 'Company branding', 'Shown in your client workspace.');

  load(box, () => api.getBranding(signal), (target, data) => {
    target.append(form([
      ['displayName', 'Company name', {required: true, max: 100, value: data.displayName}],
      ['logoUrl', 'Logo link', {type: 'url', max: 2048, value: data.logoUrl || '', hint: 'Must start with https://'}],
      ['primaryColor', 'Main colour', {type: 'color', value: data.primaryColor}],
      ['secondaryColor', 'Second colour', {type: 'color', value: data.secondaryColor}],
      ['timezone', 'Time zone', {required: true, max: 100, value: data.timezone, hint: 'For example, Asia/Colombo'}]
    ], 'Save branding', async values => {
      try {
        onBranding(await api.saveBranding({...values, logoUrl: values.logoUrl.trim() || null}));
      } catch (error) {
        throw error.status === 403
          ? new Error('Only the workspace owner or an admin can change branding.')
          : error;
      }
      return 'Branding saved.';
    }));
  });
}

export function messages(parent, items) {
  if (!items.length) parent.append(el('p', 'No replies yet.', 'dk-empty'));

  for (const item of items) {
    const entry = el('article', undefined, 'dk-message');
    entry.append(
      el('strong', item.visibility === 'internal' ? `${item.author} · internal note` : item.author),
      el('small', ` ${when(item.at)}`),
      el('p', item.text)
    );
    parent.append(entry);
  }
}

export function supportView(parent, {signal}) {
  const create = section(parent, 'Ask for help', 'Your request goes to the ICORENIC support team.');
  const list = section(parent, 'Your support tickets');

  const reload = load(list, () => api.listSupport(signal), (box, items, refresh) => {
    box.append(grid([
      ['Subject', x => x.subject],
      ['Category', x => x.category],
      ['Priority', x => x.priority],
      ['Status', x => x.status],
      ['Updated', x => when(x.updatedAt)],
      ['', x => actionButton('Open', () => openTicket(x, refresh))]
    ], items, 'No support tickets yet.'));
  });

  create.append(form([
    ['subject', 'Subject', {required: true, max: 160}],
    ['category', 'Category', {options: SUPPORT_CATEGORIES}],
    ['priority', 'Priority', {options: ['Normal', 'High', 'Critical']}],
    ['description', 'What happened?', {required: true, rows: 4, max: 4000}]
  ], 'Send to support', async (values, node) => {
    await api.createSupport(values);
    node.reset();
    reload();
    return 'Sent. You can follow the replies below.';
  }));

  function openTicket(item, refresh) {
    const {body} = dialog(item.subject);

    load(body, () => api.getSupport(item.id, signal), (box, ticket, again) => {
      box.append(
        el('p', `${ticket.status} · ${ticket.priority} · ${ticket.category}`, 'dk-note'),
        el('p', ticket.description)
      );
      messages(box, ticket.messages);
      box.append(form([
        ['message', 'Your reply', {required: true, rows: 3, max: 4000}]
      ], 'Send reply', async ({message}) => {
        await api.replySupport(item.id, message);
        again();
        refresh();
        return 'Sent.';
      }));
    });
  }
}
