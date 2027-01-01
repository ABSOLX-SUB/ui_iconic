import {platformRequest} from './auth-client.js';

// Records kept in the customer's account. Only these fields are accepted by Platform.
export const RECORD_FIELDS = {
  tickets: ['name', 'customer', 'number', 'priority', 'status', 'transcript', 'recordingUrl', 'notes'],
  leads: ['name', 'number', 'status', 'followup', 'task', 'notes'],
  'product-sheets': ['name', 'rate', 'from', 'to', 'description'],
  campaigns: ['name', 'purpose', 'language', 'audience', 'instructions', 'status']
};

export const CAMPAIGN_PURPOSES = [
  'Appointment reminders',
  'Lead follow-up',
  'Customer feedback',
  'Service updates',
  'Cold outreach'
];

export const CAMPAIGN_LANGUAGES = ['Sinhala', 'Tamil', 'English', 'Multilingual'];

export const isAccountRecord = kind => Object.hasOwn(RECORD_FIELDS, kind);

export function recordPayload(kind, record) {
  const payload = {};

  for (const key of RECORD_FIELDS[kind]) {
    if (record[key] !== undefined && record[key] !== null) {
      payload[key] = key === 'rate' ? Number(record[key]) : record[key];
    }
  }

  return payload;
}

const validRecord = item => item &&
  typeof item.id === 'string' &&
  typeof item.name === 'string' &&
  Number.isFinite(Date.parse(item.updated));

function checked(item) {
  if (!validRecord(item)) throw new Error('Invalid record response from Platform.');
  return item;
}

export async function listRecords(kind, signal) {
  const items = [];

  // Platform returns 100 records at a time.
  for (let offset = 0; ; offset += 100) {
    const page = await platformRequest(`/v1/${kind}?limit=100&offset=${offset}`, {signal});

    if (!Array.isArray(page.items)) throw new Error('Invalid record response from Platform.');

    items.push(...page.items.map(checked));

    if (!page.hasMore || !page.items.length) return items;
  }
}

export const createRecord = async (kind, record) => checked(
  await platformRequest(`/v1/${kind}`, {method: 'POST', body: recordPayload(kind, record)})
);

export const updateRecord = async (kind, id, record) => checked(
  await platformRequest(`/v1/${kind}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: recordPayload(kind, record)
  })
);

export const deleteRecord = (kind, id) =>
  platformRequest(`/v1/${kind}/${encodeURIComponent(id)}`, {method: 'DELETE'});

const api = {
  list: listRecords,
  create: createRecord,
  update: updateRecord,
  remove: deleteRecord
};

// Holds the loaded records and tells the page when they change.
export function createRecordStore({enabled, onChange, client = api}) {
  const kinds = {};
  const entry = kind => kinds[kind] ||= {status: 'idle', items: [], error: '', request: 0};

  async function load(kind) {
    const current = entry(kind);
    const request = ++current.request;

    current.status = 'loading';

    try {
      const items = await client.list(kind);
      if (request !== current.request) return;
      Object.assign(current, {status: 'ready', items, error: ''});
    } catch (error) {
      if (request !== current.request) return;
      Object.assign(current, {status: 'error', error: error.message});
    }

    onChange(kind);
  }

  function put(kind, record) {
    const current = entry(kind);

    // A list that is still loading may not include this change, so load it again.
    if (current.status === 'loading') void load(kind);

    current.items = [record, ...current.items.filter(item => item.id !== record.id)];
    return record;
  }

  return {
    handles: kind => enabled && isAccountRecord(kind),
    items: kind => entry(kind).items,
    status: kind => entry(kind).status,
    error: kind => entry(kind).error,

    // Called while a page is drawn; starts the first load only.
    ensure(kind) {
      if (enabled && entry(kind).status === 'idle') void load(kind);
    },

    refresh: load,

    async save(kind, record, id) {
      return put(kind, id
        ? await client.update(kind, id, record)
        : await client.create(kind, record));
    },

    async remove(kind, id) {
      await client.remove(kind, id);

      const current = entry(kind);
      if (current.status === 'loading') void load(kind);
      current.items = current.items.filter(item => item.id !== id);
    },

    // Copies older browser-only records to the account. Returns the ones that failed.
    async importLocal(kind, records) {
      const failed = [];

      for (const record of records) {
        try {
          put(kind, await client.create(kind, record));
        } catch (error) {
          failed.push({record, error});
        }
      }

      return failed;
    }
  };
}
