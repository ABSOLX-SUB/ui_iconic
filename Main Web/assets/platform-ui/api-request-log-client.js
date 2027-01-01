import {platformRequest} from './auth-client.js';

const ENDPOINTS = Object.freeze({
  tts: '/v1/text-to-speech',
  stt: '/v1/speech-to-text'
});

const ERROR_CODES = new Set([
  'INVALID_REQUEST',
  'UNAUTHORIZED',
  'INSUFFICIENT_BALANCE',
  'RATE_LIMITED',
  'SERVICE_UNAVAILABLE',
  'INTERNAL_ERROR'
]);

function invalidResponse() {
  return new Error('Invalid API request log response.');
}

function validIdentifier(value) {
  return typeof value === 'string' &&
    /^[a-zA-Z0-9._:-]{1,128}$/.test(value);
}

export function validateApiRequestLogs(response) {
  if (
    !response ||
    !Array.isArray(response.items) ||
    response.items.length > 100
  ) {
    throw invalidResponse();
  }

  const ids = new Set();

  const items = response.items.map(item => {
    if (
      !item ||
      !validIdentifier(item.id) ||
      !validIdentifier(item.requestId) ||
      !Object.hasOwn(ENDPOINTS, item.service) ||
      item.method !== 'POST' ||
      item.endpoint !== ENDPOINTS[item.service] ||
      !Number.isInteger(item.statusCode) ||
      item.statusCode < 200 ||
      item.statusCode > 599 ||
      !Number.isInteger(item.durationMs) ||
      item.durationMs < 0 ||
      item.durationMs > 2147483647 ||
      typeof item.createdAt !== 'string' ||
      !Number.isFinite(Date.parse(item.createdAt)) ||
      ids.has(item.id)
    ) {
      throw invalidResponse();
    }

    if (
      (item.statusCode < 400 && item.errorCode !== null) ||
      (item.statusCode >= 400 && !ERROR_CODES.has(item.errorCode))
    ) {
      throw invalidResponse();
    }

    ids.add(item.id);

    return {
      id: item.id,
      requestId: item.requestId,
      service: item.service,
      method: item.method,
      endpoint: item.endpoint,
      statusCode: item.statusCode,
      durationMs: item.durationMs,
      errorCode: item.errorCode,
      createdAt: item.createdAt
    };
  });

  return {items};
}

export async function getApiRequestLogs(signal) {
  const response = await platformRequest(
    '/v1/api-logs',
    {signal}
  );

  return validateApiRequestLogs(response);
}
