import {platformRequest} from './auth-client.js';

function invalidResponse() {
  return new Error('Invalid workspace analytics response.');
}

function validCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function nullableCount(value) {
  return value === null || validCount(value);
}

function nullableNumber(value) {
  return value === null ||
    (Number.isFinite(value) && value >= 0);
}

function validTimestamp(value) {
  return typeof value === 'string' &&
    Number.isFinite(Date.parse(value));
}

function validDay(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

export function validateWorkspaceAnalytics(response) {
  if (
    !response ||
    !validTimestamp(response.generatedAt)
  ) {
    throw invalidResponse();
  }

  const c = response.conversations;
  const r = response.resources;
  const u = response.usage;
  const daily = response.dailyConversations;

  if (
    !c ||
    ![
      c.total,
      c.completed,
      c.failed,
      c.cancelled,
      c.active,
      c.totalDurationSeconds
    ].every(validCount) ||
    !nullableNumber(c.completionRate) ||
    (c.completionRate !== null && c.completionRate > 100) ||
    !nullableNumber(c.averageDurationSeconds) ||
    c.total !== c.completed + c.failed + c.cancelled + c.active
  ) {
    throw invalidResponse();
  }

  if (
    !r ||
    !validCount(r.savedAgents) ||
    !validCount(r.knowledgeSources)
  ) {
    throw invalidResponse();
  }

  if (
    !u ||
    !nullableCount(u.recordedLlmTokens) ||
    ![
      u.turnsWithTokenUsage,
      u.turnsWithoutTokenUsage,
      u.billableTokensConsumed,
      u.availableTokenBalance
    ].every(validCount)
  ) {
    throw invalidResponse();
  }

  if (
    !Array.isArray(daily) ||
    daily.length !== 30
  ) {
    throw invalidResponse();
  }

  const today = new Date(response.generatedAt)
    .toISOString()
    .slice(0, 10);

  const end = Date.parse(`${today}T00:00:00.000Z`);

  const dailyConversations = daily.map((item, index) => {
    const expected = new Date(
      end - (29 - index) * 86400000
    ).toISOString().slice(0, 10);

    if (
      !item ||
      !validDay(item.date) ||
      item.date !== expected ||
      !validCount(item.total)
    ) {
      throw invalidResponse();
    }

    return {
      date: item.date,
      total: item.total
    };
  });

  return {
    generatedAt: response.generatedAt,

    conversations: {
      total: c.total,
      completed: c.completed,
      failed: c.failed,
      cancelled: c.cancelled,
      active: c.active,
      completionRate: c.completionRate,
      totalDurationSeconds: c.totalDurationSeconds,
      averageDurationSeconds: c.averageDurationSeconds
    },

    resources: {
      savedAgents: r.savedAgents,
      knowledgeSources: r.knowledgeSources
    },

    usage: {
      recordedLlmTokens: u.recordedLlmTokens,
      turnsWithTokenUsage: u.turnsWithTokenUsage,
      turnsWithoutTokenUsage: u.turnsWithoutTokenUsage,
      billableTokensConsumed: u.billableTokensConsumed,
      availableTokenBalance: u.availableTokenBalance
    },

    dailyConversations
  };
}

export async function getWorkspaceAnalytics(signal) {
  const response = await platformRequest(
    '/v1/analytics/overview',
    {signal}
  );

  return validateWorkspaceAnalytics(response);
}