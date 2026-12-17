import {
  getAccount,
  getAuthClient,
  platformRequest
} from './auth-client.js';

import {
  getWorkspaceAnalytics
} from './analytics-client.js';

import {
  listAgents
} from './agent-client.js';

import {
  listConversations,
  getConversation
} from './conversation-client.js';

import {
  listKnowledge,
  getKnowledge
} from './knowledge-client.js';

import {
  getApiRequestLogs
} from './api-request-log-client.js';

export {getConversation, getKnowledge};

export async function requireClientAccount(signal) {
  const account = await getAccount(signal);

  if (!account) {
    const error = new Error('Please sign in to your workspace.');
    error.status = 401;
    throw error;
  }

  if (
    typeof account.id !== 'string' ||
    !account.id ||
    typeof account.workspaceId !== 'string' ||
    !account.workspaceId ||
    typeof account.name !== 'string' ||
    typeof account.email !== 'string'
  ) {
    throw new Error('Invalid Platform account response.');
  }

  return {
    id: account.id,
    workspaceId: account.workspaceId,
    name: account.name,
    email: account.email
  };
}

export async function getClientBilling(signal) {
  const [balance, usage] = await Promise.all([
    platformRequest('/v1/tokens/balance', {signal}),
    platformRequest('/v1/tokens/usage', {signal})
  ]);

  if (
    balance?.unit !== 'tokens' ||
    !Number.isSafeInteger(balance.balance) ||
    balance.balance < 0 ||
    !Array.isArray(usage?.items) ||
    usage.items.length > 100
  ) {
    throw new Error('Invalid Platform billing response.');
  }

  const items = usage.items.map(item => {
    if (
      typeof item?.id !== 'string' ||
      ![
        'voice_agent',
        'text_to_speech',
        'speech_to_text'
      ].includes(item.service) ||
      !Number.isSafeInteger(item.tokensUsed) ||
      item.tokensUsed < 0 ||
      typeof item.createdAt !== 'string' ||
      !Number.isFinite(Date.parse(item.createdAt))
    ) {
      throw new Error('Invalid Platform usage record.');
    }

    return {
      id: item.id,
      service: item.service,
      tokensUsed: item.tokensUsed,
      createdAt: item.createdAt
    };
  });

  return {
    balance: balance.balance,
    items
  };
}

async function loadResource(loader, signal) {
  try {
    return {
      status: 'ready',
      data: await loader(signal)
    };
  } catch (error) {
    if (signal?.aborted || error.status === 401) {
      throw error;
    }

    return {
      status: error.status === 403
        ? 'forbidden'
        : 'unavailable',
      data: null
    };
  }
}

export async function loadClientDashboard(signal) {
  const account = await requireClientAccount(signal);

  const [
    analytics,
    agents,
    conversations,
    knowledge,
    billing,
    apiLogs
  ] = await Promise.all([
    loadResource(getWorkspaceAnalytics, signal),
    loadResource(listAgents, signal),
    loadResource(listConversations, signal),
    loadResource(listKnowledge, signal),
    loadResource(getClientBilling, signal),
    loadResource(getApiRequestLogs, signal)
  ]);

  const confirmed = await requireClientAccount(signal);

  if (
    confirmed.id !== account.id ||
    confirmed.workspaceId !== account.workspaceId
  ) {
    throw new Error('Workspace session changed. Please refresh.');
  }

  return {
    account: confirmed,
    analytics,
    agents,
    conversations,
    knowledge,
    billing,
    apiLogs,
    loadedAt: new Date().toISOString()
  };
}

export async function signInClient(email, password) {
  const auth = await getAuthClient();

  const {error} = await auth.auth.signInWithPassword({
    email,
    password
  });

  if (error) throw error;

  return requireClientAccount();
}

export async function signOutClient() {
  const auth = await getAuthClient();
  const {error} = await auth.auth.signOut();

  if (error) throw error;
}
