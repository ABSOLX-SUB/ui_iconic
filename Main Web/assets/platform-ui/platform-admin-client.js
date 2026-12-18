import {
  platformRequest,
  PlatformError,
  getAuthClient,
} from './auth-client.js';

function invalidResponse() {
  return new PlatformError(
    'Invalid administrator response.',
    502,
    'INVALID_RESPONSE'
  );
}

export async function getAdminSession(signal) {
  const result = await platformRequest(
    '/v1/admin/session',
    { signal }
  );

  if (
    typeof result.userId !== 'string' ||
    !result.userId ||
    result.role !== 'super_admin'
  ) {
    throw invalidResponse();
  }

  return {
    userId: result.userId,
    role: result.role
  };
}

const overviewFields = [
  'users',
  'workspaces',
  'agents',
  'knowledgeSources',
  'conversations',
  'activeApiKeys',
  'recordedApiRequests'
];

const usageFields = [
  'turnsWithTokenUsage',
  'turnsWithoutTokenUsage',
  'billableTokensConsumed',
  'tokensCredited',
  'availableTokenBalance',
  'walletCount'
];

function isTotal(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function isDate(value) {
  return typeof value === 'string' &&
    Number.isFinite(Date.parse(value));
}

function validateTotals(result, fields) {
  if (
    !isDate(result.generatedAt) ||
    !fields.every(field => isTotal(result[field]))
  ) {
    throw invalidResponse();
  }

  return result;
}

function validateList(result) {
  if (
    !Array.isArray(result.items) ||
    result.items.length > 100 ||
    result.items.some(item =>
      !item ||
      typeof item !== 'object' ||
      Array.isArray(item)
    )
  ) {
    throw invalidResponse();
  }

  return result.items;
}

export async function getAdminOverview(signal) {
  const result = await platformRequest(
    '/v1/admin/overview',
    { signal }
  );

  return validateTotals(result, overviewFields);
}

async function getList(resource, signal) {
  const result = await platformRequest(
    `/v1/admin/${resource}`,
    { signal }
  );

  return validateList(result);
}

export const getAdminOrganizations = signal =>
  getList('organizations', signal);

export const getAdminUsers = signal =>
  getList('users', signal);

export const getAdminAgents = signal =>
  getList('agents', signal);

export const getAdminConversations = signal =>
  getList('conversations', signal);

export const getAdminKnowledge = signal =>
  getList('knowledge', signal);

export const getAdminApiLogs = signal =>
  getList('api-logs', signal);

export async function getAdminUsage(signal) {
  const result = await platformRequest(
    '/v1/admin/usage',
    { signal }
  );

  validateTotals(result, usageFields);
  validateList(result);

  if (
    result.recordedLlmTokens !== null &&
    !isTotal(result.recordedLlmTokens)
  ) {
    throw invalidResponse();
  }

  if (result.items.some(item =>
    typeof item.workspaceId !== 'string' ||
    typeof item.workspaceName !== 'string' ||
    !isTotal(item.balance)
  )) {
    throw invalidResponse();
  }

  return result;
}

export async function loadAdminDashboard(signal) {
  const session = await getAdminSession(signal);

  const [
    overview,
    organizations,
    users,
    agents,
    conversations,
    knowledge,
    apiLogs,
    usage
  ] = await Promise.all([
    getAdminOverview(signal),
    getAdminOrganizations(signal),
    getAdminUsers(signal),
    getAdminAgents(signal),
    getAdminConversations(signal),
    getAdminKnowledge(signal),
    getAdminApiLogs(signal),
    getAdminUsage(signal)
  ]);

  const currentSession = await getAdminSession(signal);

  if (currentSession.userId !== session.userId) {
    throw new PlatformError(
      'Administrator session changed.',
      403,
      'FORBIDDEN'
    );
  }

  return {
    session: currentSession,
    overview,
    organizations,
    users,
    agents,
    conversations,
    knowledge,
    apiLogs,
    usage
  };
}

export async function signOutAdmin() {
  const client = await getAuthClient();
  const result = await client.auth.signOut();

  if (result.error) {
    throw result.error;
  }
}
