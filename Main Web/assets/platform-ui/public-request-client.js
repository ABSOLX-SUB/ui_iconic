import {platformRequest} from './auth-client.js';

const text = (form, key) => String(form.get(key) || '').trim();

export function contactPayload(form, offering = '') {
  const message = text(form, 'message');

  return {
    name: text(form, 'name'),
    email: text(form, 'email'),
    company: text(form, 'company'),
    service: text(form, 'service'),
    message: (offering ? `Selected offering: ${offering}\n\n${message}` : message).slice(0, 5000)
  };
}

export const sendContactRequest = payload =>
  platformRequest('/v1/contact/requests', {method: 'POST', body: payload});

// The page shows typographic dashes; Platform accepts plain hyphens.
export function salesPayload(form, submissionId) {
  return {
    submissionId,
    organization: text(form, 'organization'),
    email: text(form, 'email'),
    sector: text(form, 'sector'),
    volume: text(form, 'volume').replaceAll('–', '-'),
    hosting: text(form, 'hosting'),
    timeline: text(form, 'timeline'),
    languages: form.getAll('languages'),
    priorities: form.getAll('priorities'),
    requirements: text(form, 'requirements')
  };
}

// The same submissionId can be sent again safely after a lost connection.
export const sendSalesRequest = payload =>
  platformRequest('/v1/sales/requests', {method: 'POST', body: payload});
