import {platformRequest} from './auth-client.js';

const id = value => encodeURIComponent(value);

function items(result) {
  if (!Array.isArray(result?.items)) throw new Error('Invalid response from Platform.');
  return result.items;
}

const list = path => async signal => items(await platformRequest(path, {signal}));
const send = (method, path, body) => platformRequest(path, {method, body});

// Customer workspace
export const listMembers = list('/v1/workspace/members');
export const setMemberRole = (userId, role) => send('PATCH', `/v1/workspace/members/${id(userId)}`, {role});
export const removeMember = userId => send('DELETE', `/v1/workspace/members/${id(userId)}`);
export const listInvitations = list('/v1/workspace/invitations');
export const createInvitation = values => send('POST', '/v1/workspace/invitations', values);
export const revokeInvitation = invitation => send('DELETE', `/v1/workspace/invitations/${id(invitation)}`);
export const getBranding = signal => platformRequest('/v1/workspace/settings', {signal});
export const saveBranding = values => send('PATCH', '/v1/workspace/settings', values);
export const listSupport = list('/v1/support/tickets');
export const getSupport = (ticket, signal) => platformRequest(`/v1/support/tickets/${id(ticket)}`, {signal});
export const createSupport = values => send('POST', '/v1/support/tickets', values);
export const replySupport = (ticket, message) => send('PATCH', `/v1/support/tickets/${id(ticket)}`, {message});

// The secret travels after the # so it is never sent in a page request.
export const invitationLink = token => `${location.origin}/#sign-up/agent/${token}`;

// Super Admin
export const getManagedUser = (user, signal) => platformRequest(`/v1/admin/users/${id(user)}`, {signal});
export const renameUser = (user, name) => send('PATCH', `/v1/admin/users/${id(user)}`, {name});
export const setUserRole = (user, role) => send('PATCH', `/v1/admin/users/${id(user)}/role`, {role});
export const listBuyers = list('/v1/admin/buyers');
export const setBuyerStatus = (buyer, status) => send('PATCH', `/v1/admin/buyers/${id(buyer)}`, {status});
export const listContacts = list('/v1/admin/contact/requests');
export const setContactStatus = (contact, status) => send('PATCH', `/v1/admin/contact/requests/${id(contact)}`, {status});
export const listAdminSupport = list('/v1/admin/support/tickets');
export const getAdminSupport = (ticket, signal) => platformRequest(`/v1/admin/support/tickets/${id(ticket)}`, {signal});
export const updateAdminSupport = (ticket, values) => send('PATCH', `/v1/admin/support/tickets/${id(ticket)}`, values);
export const getPricing = signal => platformRequest('/v1/admin/pricing', {signal});
export const publishPricing = rates => send('POST', '/v1/admin/pricing', rates);
export const listTokenPacks = list('/v1/admin/token-packs');
export const createTokenPack = values => send('POST', '/v1/admin/token-packs', values);
export const setTokenPackActive = (pack, active) => send('PATCH', `/v1/admin/token-packs/${id(pack)}`, {active});
