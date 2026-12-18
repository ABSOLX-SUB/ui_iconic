import { platformRequest } from './auth-client.js';

const BASE = '/v1/agents';

function agentPath(id) {
  if (typeof id !== 'string' || !id.trim() || id.length > 128) {
    throw new Error('Invalid agent ID.');
  }

  return `${BASE}/${encodeURIComponent(id)}`;
}

export function validateAgentSettings(settings) {
  if (!settings || typeof settings !== 'object') {
    throw new Error('Agent settings are required.');
  }

  const { name, greeting, instructions, language, knowledge } = settings;

  if (typeof name !== 'string' ||
      !name.trim() ||
      [...name].length > 100) {
    throw new Error('Agent name must contain 1-100 characters.');
  }

  if (typeof greeting !== 'string' ||
      !greeting.trim() ||
      [...greeting].length > 500) {
    throw new Error('Greeting must contain 1-500 characters.');
  }

  if (typeof instructions !== 'string' ||
      [...instructions].length > 4000) {
    throw new Error('Instructions cannot exceed 4,000 characters.');
  }

  if (language !== 'si') {
    throw new Error('The backend currently supports Sinhala only.');
  }

  if (!Array.isArray(knowledge) ||
      knowledge.length > 20 ||
      knowledge.some(text =>
        typeof text !== 'string' ||
        !text.trim() ||
        [...text].length > 2000
      )) {
    throw new Error(
      'Use up to 20 knowledge entries of 2,000 characters each.'
    );
  }

  return {
    name: name.trim(),
    greeting,
    instructions,
    language,
    knowledge: [...knowledge]
  };
}

function validateRecord(record) {
  if (!record ||
      typeof record.id !== 'string' ||
      !record.id ||
      typeof record.createdAt !== 'string' ||
      typeof record.updatedAt !== 'string' ||
      !Number.isFinite(Date.parse(record.createdAt)) ||
      !Number.isFinite(Date.parse(record.updatedAt))) {
    throw new Error('Invalid agent response from Platform.');
  }

  return {
    id: record.id,
    settings: validateAgentSettings(record.settings),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  };
}

export async function listAgents(signal) {
  const result = await platformRequest(BASE, { signal });

  if (!Array.isArray(result?.items)) {
    throw new Error('Invalid agent list from Platform.');
  }

  return result.items.map(validateRecord);
}

export async function getAgent(id, signal) {
  const result = await platformRequest(agentPath(id), { signal });
  return validateRecord(result);
}

export async function createAgent(settings, signal) {
  const result = await platformRequest(BASE, {
    method: 'POST',
    body: validateAgentSettings(settings),
    signal
  });

  return validateRecord(result);
}

export async function updateAgent(id, settings, signal) {
  const result = await platformRequest(agentPath(id), {
    method: 'PUT',
    body: validateAgentSettings(settings),
    signal
  });

  return validateRecord(result);
}

export async function deleteAgent(id, signal) {
  const result = await platformRequest(agentPath(id), {
    method: 'DELETE',
    signal
  });

  if (result?.success !== true) {
    throw new Error('Platform did not confirm agent deletion.');
  }

  return true;
}
// The agent's own AI provider ("brain"). The API key is sent once and is
// never returned by Platform; only its last 4 characters come back.
export async function getAgentLlm(id, signal) {
  return platformRequest(`${agentPath(id)}/llm`, { signal });
}

export async function saveAgentLlm(id, { provider, model, apiKey }, signal) {
  const body = { provider, model: String(model || '').trim() };
  const key = String(apiKey || '').trim();
  if (key) body.apiKey = key;
  return platformRequest(`${agentPath(id)}/llm`, {
    method: 'PUT',
    body,
    signal
  });
}

export async function deleteAgentLlm(id, signal) {
  return platformRequest(`${agentPath(id)}/llm`, {
    method: 'DELETE',
    signal
  });
}
