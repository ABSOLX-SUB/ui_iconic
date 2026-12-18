import {platformRequest} from './auth-client.js';

let billing = {
  balance: null,
  items: [],
  loaded: false,
  error: ''
};

let version = 0;

export function readBilling() {
  return {
    ...billing,
    items: billing.items.map(item => ({...item}))
  };
}

export function formatTokens(value) {
  return Number.isSafeInteger(value) && value >= 0
    ? value.toLocaleString('en-LK')
    : 'Unavailable';
}

export async function refreshBilling() {
  const requestVersion = ++version;

  try {
    const [balance, usage] = await Promise.all([
      platformRequest('/v1/tokens/balance'),
      platformRequest('/v1/tokens/usage')
    ]);

    if (
      !Number.isSafeInteger(balance.balance) ||
      balance.balance < 0 ||
      balance.unit !== 'tokens' ||
      !Array.isArray(usage.items)
    ) {
      throw new Error('Invalid billing response.');
    }

    const services = [
      'voice_agent',
      'text_to_speech',
      'speech_to_text'
    ];

    const items = usage.items.map(item => {
      if (
        typeof item.id !== 'string' ||
        !services.includes(item.service) ||
        !Number.isSafeInteger(item.tokensUsed) ||
        item.tokensUsed < 0 ||
        !Number.isFinite(Date.parse(item.createdAt))
      ) {
        throw new Error('Invalid usage record.');
      }

      return {
        id: item.id,
        service: item.service,
        tokensUsed: item.tokensUsed,
        createdAt: item.createdAt
      };
    });

    if (version !== requestVersion) return false;

    billing = {
      balance: balance.balance,
      items,
      loaded: true,
      error: ''
    };

    return true;

  } catch (error) {
    if (version !== requestVersion) return false;

    billing = {
      balance: null,
      items: [],
      loaded: false,
      error: error.message || 'Billing service unavailable.'
    };

    return false;
  }
}

export function serviceName(service) {
  return ({
    voice_agent: 'Voice Agent',
    text_to_speech: 'Text to Speech',
    speech_to_text: 'Speech to Text'
  })[service] || 'Unknown service';
}

export function updateCreditDisplay(root = document) {
  const data = readBilling();
  const value = formatTokens(data.balance);

  const credit = root.querySelector('.ic-credit-status');

  if (credit) {
    const title = credit.querySelector('.ic-credit-title');
    const values = credit.querySelector('.ic-credit-values');

    if (title) {
      title.textContent = data.loaded
        ? 'Token balance'
        : 'Balance unavailable';
    }

    if (values) {
      values.textContent = data.loaded
        ? 'Remaining ' + value + ' tokens'
        : 'Unable to load balance';
    }

    credit.setAttribute(
      'aria-label',
      'Token balance: ' + value
    );
  }

  const details = root.querySelector('.ic-credit-detail');

  if (details) {
    const rows = details.querySelectorAll('dd');

    if (rows[0]) rows[0].textContent = 'Not configured';
    if (rows[1]) rows[1].textContent = value;

    const note = details.querySelector('small');

    if (note) {
      note.textContent = data.loaded
        ? 'Platform token wallet'
        : data.error || 'Balance unavailable';
    }
  }

  const avatar = root.querySelector('#cx-account-button');

  if (avatar) {
    avatar.title = 'Remaining tokens: ' + value;
    avatar.setAttribute(
      'aria-label',
      'Account and workspace. Remaining tokens: ' + value
    );
  }
}