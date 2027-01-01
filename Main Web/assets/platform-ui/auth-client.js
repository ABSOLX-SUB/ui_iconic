const BASE = '/api/platform';

export class PlatformError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'PlatformError';
    this.status = status;
    this.code = code;
  }
}

export async function platformRequest(path, {
  method = 'GET',
  body,
  signal,
  bearer
} = {}) {
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }

  const response = await fetch(BASE + path, {
    method,
    headers,
    credentials: bearer ? 'omit' : 'same-origin',
    cache: 'no-store',
    signal,
    body: body === undefined
      ? undefined
      : JSON.stringify(body)
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const error = result?.error || result;

    const messages = {
      400: 'Check the submitted details and try again.',
      401: 'Authentication failed. Please sign in or check your credentials.',
      403: 'Access denied.',
      409: 'This resource already exists.',
      429: 'Too many requests. Please try again shortly.',
      503: 'The Platform service is unavailable.'
    };

    throw new PlatformError(
      messages[response.status] ||
        'The Platform request could not be completed.',
      response.status,
      error?.code
    );
  }

  if (!result) {
    throw new PlatformError(
      'Invalid response from Platform.',
      502,
      'INVALID_RESPONSE'
    );
  }

  return result;
}

export const authConfigured = () => true;

export let callbackError = '';

export function redirectFor() {
  return location.origin + '/';
}

export async function getAccount(signal) {
  try {
    return await platformRequest('/v1/account', {signal});
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

async function authenticate(path, body) {
  try {
    const account = await platformRequest(path, {
      method: 'POST',
      body
    });

    if (!account.id || !account.workspaceId) {
      throw new Error('Invalid account response.');
    }

    return {
      data: {account},
      error: null
    };
  } catch (error) {
    return {data: null, error};
  }
}

const unsupported = message => async () => ({
  data: null,
  error: new Error(message)
});

const client = {
  auth: {
    signUp: ({email, password, options}) =>
      authenticate('/v1/auth/sign-up', {
        name: options?.data?.full_name || '',
        email,
        password,
        ...(options?.data?.invitation_token
          ? {invitationToken: options.data.invitation_token}
          : {})
      }),

    signInWithPassword: ({email, password}) =>
      authenticate('/v1/auth/sign-in', {
        email,
        password
      }),

    signOut: async () => {
      try {
        const result = await platformRequest('/v1/auth/sign-out', {
          body: {},
          method: 'POST'
        });

        if (!result.success) {
          throw new Error('Sign-out could not be completed.');
        }

        return {data: result, error: null};
      } catch (error) {
        return {data: null, error};
      }
    },

    signInWithOAuth: unsupported(
      'Google sign-in is not available yet. Use email and password.'
    ),

    resetPasswordForEmail: unsupported(
      'Password recovery is not available yet. Contact support.'
    ),

    updateUser: unsupported(
      'Password updates are not available yet.'
    )
  }
};

export async function getAuthClient() {
  return client;
}

export async function initializeAuth() {
  // Authenticated workspace initialization is handled separately.
  // The Platform owns the HttpOnly session cookie.
}