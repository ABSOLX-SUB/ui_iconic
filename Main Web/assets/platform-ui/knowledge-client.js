import { platformRequest } from './auth-client.js';

const BASE = '/v1/knowledge';

function knowledgePath(id) {
  if (
    typeof id !== 'string' ||
    !/^[a-zA-Z0-9-]{1,128}$/.test(id)
  ) {
    throw new Error('Invalid knowledge source ID.');
  }

  return `${BASE}/${encodeURIComponent(id)}`;
}

export function validateKnowledgeInput(input) {
  if (
    !input ||
    typeof input.name !== 'string' ||
    typeof input.content !== 'string'
  ) {
    throw new Error('Knowledge name and content are required.');
  }

  const name = input.name.trim();
  const content = input.content.trim();

  if (!name || [...name].length > 100) {
    throw new Error(
      'Source name must contain 1-100 characters.'
    );
  }

  if (!content || [...content].length > 100000) {
    throw new Error(
      'Knowledge content must contain 1-100,000 characters.'
    );
  }

  if (name.includes('\0') || content.includes('\0')) {
    throw new Error(
      'Knowledge contains invalid characters.'
    );
  }

  return { name, content };
}

function validateSummary(record) {
  if (
    !record ||
    typeof record.id !== 'string' ||
    !/^[a-zA-Z0-9-]{1,128}$/.test(record.id) ||
    typeof record.name !== 'string' ||
    !record.name.trim() ||
    [...record.name].length > 100 ||
    typeof record.createdAt !== 'string' ||
    typeof record.updatedAt !== 'string' ||
    !Number.isFinite(Date.parse(record.createdAt)) ||
    !Number.isFinite(Date.parse(record.updatedAt))
  ) {
    throw new Error(
      'Invalid knowledge response from Platform.'
    );
  }

  return {
    id: record.id,
    name: record.name,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  };
}

function validateRecord(record, expectedId) {
  const summary = validateSummary(record);

  if (expectedId && summary.id !== expectedId) {
    throw new Error(
      'Platform returned an unexpected knowledge source.'
    );
  }

  const input = validateKnowledgeInput({
    name: record.name,
    content: record.content
  });

  return {
    ...summary,
    content: input.content
  };
}

export async function listKnowledge(signal) {
  const result = await platformRequest(BASE, { signal });

  if (
    !Array.isArray(result?.items) ||
    result.items.length > 100
  ) {
    throw new Error(
      'Invalid knowledge list from Platform.'
    );
  }

  const items = result.items.map(validateSummary);

  if (
    new Set(items.map(item => item.id)).size !== items.length
  ) {
    throw new Error(
      'Platform returned duplicate knowledge sources.'
    );
  }

  return items;
}

export async function getKnowledge(id, signal) {
  const result = await platformRequest(
    knowledgePath(id),
    { signal }
  );

  return validateRecord(result, id);
}

export async function createKnowledge(input, signal) {
  const result = await platformRequest(BASE, {
    method: 'POST',
    body: validateKnowledgeInput(input),
    signal
  });

  return validateRecord(result);
}

export async function updateKnowledge(id, input, signal) {
  const result = await platformRequest(
    knowledgePath(id),
    {
      method: 'PUT',
      body: validateKnowledgeInput(input),
      signal
    }
  );

  return validateRecord(result, id);
}

export async function deleteKnowledge(id, signal) {
  const result = await platformRequest(
    knowledgePath(id),
    {
      method: 'DELETE',
      signal
    }
  );

  if (result?.success !== true) {
    throw new Error(
      'Platform did not confirm knowledge deletion.'
    );
  }

  return true;
}
