import {platformRequest} from './auth-client.js';

function invalidResponse() {
  return new Error('Invalid conversation history response.');
}

function validDate(value) {
  return typeof value === 'string' &&
    Number.isFinite(Date.parse(value));
}

function nullableString(value) {
  return value === null || typeof value === 'string';
}

function nullableCount(value) {
  return value === null ||
    (Number.isSafeInteger(value) && value >= 0);
}

function validateBase(item) {
  if (
    !item ||
    typeof item.sessionId !== 'string' ||
    !/^[a-zA-Z0-9-]{1,128}$/.test(item.sessionId) ||
    !nullableString(item.agentName) ||
    !nullableString(item.language) ||
    !['active', 'completed', 'failed', 'cancelled']
      .includes(item.status) ||
    !validDate(item.startedAt) ||
    !(item.endedAt === null || validDate(item.endedAt)) ||
    !nullableCount(item.durationSeconds)
  ) {
    throw invalidResponse();
  }

  return {
    sessionId: item.sessionId,
    agentName: item.agentName,
    language: item.language,
    status: item.status,
    startedAt: item.startedAt,
    endedAt: item.endedAt,
    durationSeconds: item.durationSeconds
  };
}

export async function listConversations(signal) {
  const response = await platformRequest(
    '/v1/conversations',
    {signal}
  );

  if (
    !response ||
    !Array.isArray(response.items) ||
    response.items.length > 100
  ) {
    throw invalidResponse();
  }

  return response.items.map(item => {
    const base = validateBase(item);

    if (typeof item.resultReady !== 'boolean') {
      throw invalidResponse();
    }

    return {
      ...base,
      resultReady: item.resultReady
    };
  });
}

export async function getConversation(sessionId, signal) {
  if (
    typeof sessionId !== 'string' ||
    !/^[a-zA-Z0-9-]{1,128}$/.test(sessionId)
  ) {
    throw new Error('Invalid conversation ID.');
  }

  const response = await platformRequest(
    `/v1/conversations/${encodeURIComponent(sessionId)}`,
    {signal}
  );

  const base = validateBase(response);

  if (
    base.sessionId !== sessionId ||
    !nullableCount(response.llmTokensUsed) ||
    !Array.isArray(response.transcript)
  ) {
    throw invalidResponse();
  }

  const transcript = response.transcript.map(message => {
    if (
      !message ||
      !['user', 'agent'].includes(message.speaker) ||
      typeof message.text !== 'string' ||
      !validDate(message.timestamp)
    ) {
      throw invalidResponse();
    }

    return {
      speaker: message.speaker,
      text: message.text,
      timestamp: message.timestamp
    };
  });

  // A summary is shown only after Platform has finished writing it.
  const ready = response.analysisStatus === 'completed';

  return {
    ...base,
    llmTokensUsed: response.llmTokensUsed,
    transcript,
    analysisStatus: typeof response.analysisStatus === 'string'
      ? response.analysisStatus
      : null,
    summary: ready && typeof response.summary === 'string'
      ? response.summary
      : null,
    outcome: ready && typeof response.outcome === 'string'
      ? response.outcome
      : null,
    followUpActions: ready && Array.isArray(response.followUpActions)
      ? response.followUpActions
        .filter(item => typeof item?.reason === 'string')
        .map(item => `${item.type === 'lead' ? 'Lead' : 'Ticket'}: ${item.reason}`)
      : []
  };
}

export function summaryMessage(status) {
  if (status === 'pending' || status === 'processing') {
    return 'The summary is being written. Open this call again in a moment.';
  }

  return status === 'failed'
    ? 'The summary could not be written for this call.'
    : 'No summary is available for this call.';
}
