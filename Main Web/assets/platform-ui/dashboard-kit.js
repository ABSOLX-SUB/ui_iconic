// Small building blocks shared by the client and Super Admin dashboards.
export function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (className) node.className = className;
  return node;
}

export function actionButton(label, handler, className = 'dk-button') {
  const node = el('button', label, className);
  node.type = 'button';
  node.addEventListener('click', () => handler(node));
  return node;
}

export const when = value => value ? new Date(value).toLocaleString() : 'Not yet';

// fields: [name, label, {type, options, value, required, max, min, step, rows, hint}]
export function form(fields, submitLabel, onSubmit) {
  const node = el('form', undefined, 'dk-form');
  const status = el('p', '', 'dk-status');
  status.setAttribute('role', 'status');

  for (const [name, label, config = {}] of fields) {
    const row = el('label', undefined, 'dk-field');
    const input = document.createElement(config.options ? 'select' : config.rows ? 'textarea' : 'input');

    for (const option of config.options || []) {
      const [value, text] = Array.isArray(option) ? option : [option, option];
      const choice = el('option', text);
      choice.value = value;
      input.append(choice);
    }

    if (!config.options && !config.rows) input.type = config.type || 'text';
    if (config.rows) input.rows = config.rows;
    if (config.max !== undefined) input[config.type === 'number' ? 'max' : 'maxLength'] = config.max;
    if (config.min !== undefined) input.min = config.min;
    if (config.step !== undefined) input.step = config.step;
    input.name = name;
    input.required = Boolean(config.required);
    if (config.value !== undefined && config.value !== null) input.value = config.value;

    row.append(el('span', label), input);
    if (config.hint) row.append(el('small', config.hint));
    node.append(row);
  }

  const submit = el('button', submitLabel, 'dk-button dk-primary');
  submit.type = 'submit';
  node.append(submit, status);

  // Marks unsaved typing so the page does not refresh over it.
  node.addEventListener('input', () => { node.dataset.dirty = 'true'; });

  node.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;

    submit.disabled = true;
    status.textContent = 'Saving…';
    status.dataset.error = 'false';

    try {
      const message = await onSubmit(Object.fromEntries(new FormData(node)), node);
      delete node.dataset.dirty;
      status.textContent = message || 'Saved.';
    } catch (error) {
      status.textContent = error.message;
      status.dataset.error = 'true';
    } finally {
      submit.disabled = false;
    }
  });

  return node;
}

// columns: [label, item => text or element]
export function grid(columns, rows, empty) {
  if (!rows.length) return el('p', empty, 'dk-empty');

  const wrap = el('div', undefined, 'dk-table-wrap');
  const table = el('table', undefined, 'dk-table');
  const head = el('tr');

  for (const [label] of columns) {
    const cell = el('th', label);
    cell.scope = 'col';
    head.append(cell);
  }

  const thead = el('thead');
  thead.append(head);

  const body = el('tbody');

  for (const item of rows) {
    const row = el('tr');

    for (const [, read] of columns) {
      const value = read(item);
      const cell = el('td');
      cell.append(value instanceof Node ? value : String(value ?? '—'));
      row.append(cell);
    }

    body.append(row);
  }

  table.append(thead, body);
  wrap.append(table);
  return wrap;
}

// A list whose choice is saved immediately; it goes back if saving fails.
export function savingSelect(label, options, value, save) {
  const wrap = el('span', undefined, 'dk-choice');
  const input = el('select');
  const status = el('small', '');
  let current = value;

  input.setAttribute('aria-label', label);
  status.setAttribute('role', 'status');

  for (const option of options) {
    const node = el('option', option);
    node.value = option;
    input.append(node);
  }

  input.value = value;

  input.addEventListener('change', async () => {
    input.disabled = true;
    status.textContent = 'Saving…';

    try {
      await save(input.value);
      current = input.value;
      status.textContent = 'Saved';
    } catch (error) {
      input.value = current;
      status.textContent = error.message;
    } finally {
      input.disabled = false;
    }
  });

  wrap.append(input, status);
  return wrap;
}

export function section(parent, title, description) {
  const node = el('section', undefined, 'dk-section');
  node.append(el('h2', title));
  if (description) node.append(el('p', description, 'dk-note'));
  parent.append(node);
  return node;
}

// Loads data into its own box, with a clear message and a retry when it fails.
export function load(parent, loader, draw, {forbidden = 'Your role does not permit access.'} = {}) {
  const box = el('div');
  let request = 0;
  parent.append(box);

  async function run() {
    const current = ++request;
    if (!box.childElementCount) box.replaceChildren(el('p', 'Loading…', 'dk-empty'));

    try {
      const data = await loader();
      if (current !== request) return;
      box.replaceChildren();
      draw(box, data, run);
    } catch (error) {
      if (current !== request || error.name === 'AbortError') return;
      box.replaceChildren(el('p', error.status === 403 ? forbidden : error.message, 'dk-empty'));
      if (error.status !== 403) box.append(actionButton('Try again', run));
    }
  }

  void run();
  return run;
}

export function dialog(title) {
  const node = el('dialog', undefined, 'dk-dialog');
  const body = el('div');
  node.append(el('h2', title), body, actionButton('Close', () => node.close()));
  node.addEventListener('close', () => node.remove());
  document.body.append(node);
  node.showModal();
  return {node, body};
}

// Never refresh the page while someone is typing or reading a dialog.
export const isBusyEditing = () =>
  Boolean(document.querySelector('form[data-dirty], dialog[open]'));
