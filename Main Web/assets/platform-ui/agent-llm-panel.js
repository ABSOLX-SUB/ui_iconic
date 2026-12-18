// "AI brain" tab in the agent editor: lets a customer use their own AI
// provider and API key for one agent. The key is sent to Platform once and
// is never shown again (only its last 4 characters).

import { getAgentLlm, saveAgentLlm, deleteAgentLlm } from './agent-client.js';

const PROVIDERS = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    models: ['gemini-3.5-flash-lite'],
    keyHelp: 'Create a key in Google AI Studio.'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    models: ['deepseek-chat'],
    keyHelp: 'Create a key at platform.deepseek.com.'
  },
  {
    id: 'claude',
    name: 'Claude (Anthropic)',
    models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'],
    keyHelp: 'Create a key in the Claude Console (console.anthropic.com).'
  },
  {
    id: 'openai',
    name: 'OpenAI',
    models: [],
    keyHelp: 'Create a key at platform.openai.com.'
  }
];

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);

const providerById = id => PROVIDERS.find(p => p.id === id) || PROVIDERS[0];

function statusText(state) {
  if (!state?.configured) {
    return 'This agent uses Icorenic’s built-in AI. Calls use your Icorenic tokens.';
  }
  return `This agent uses your own ${esc(providerById(state.provider).name)} ` +
    `(${esc(state.model)}), key ending ${esc(state.keyHint)}.`;
}

function render(panel, state, message = '', error = false) {
  const current = providerById(state?.provider);
  const configured = Boolean(state?.configured);

  panel.innerHTML = `
    <h3>Use your own AI as this agent’s brain.</h3>
    <p>Connect your own AI account. Only this agent uses it, and the AI
      company bills you directly for it. Speech (listening and speaking)
      still runs on Icorenic.</p>
    <div class="notice ${configured ? 'success' : ''}" data-llm-status>${statusText(state)}</div>
    <form data-llm-form autocomplete="off">
      <div class="form-grid">
        <label class="field"><span>AI provider</span>
          <select name="llm-provider">
            ${PROVIDERS.map(p => `<option value="${p.id}" ${p.id === current.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select>
        </label>
        <label class="field"><span>Model</span>
          <input name="llm-model" list="llm-model-list" maxlength="100" required
            spellcheck="false" value="${esc(state?.model || current.models[0] || '')}"
            placeholder="Model name">
          <datalist id="llm-model-list"></datalist>
        </label>
      </div>
      <label class="field"><span>API key</span>
        <input name="llm-key" type="password" maxlength="512" spellcheck="false"
          autocomplete="new-password"
          placeholder="${configured ? 'Saved. Leave empty to keep it, or paste a new key' : 'Paste your API key'}">
        <small class="muted" data-llm-help></small>
      </label>
      <p class="muted small">Your key is stored encrypted and is never shown again.
        Keep your AI account’s spending limit set.</p>
      <div class="modal-actions">
        <button class="btn dark" type="submit" data-llm-save>Save AI settings</button>
        ${configured ? '<button class="btn light" type="button" data-llm-remove>Stop using my AI</button>' : ''}
      </div>
      ${message ? `<div role="status" class="notice ${error ? 'warning' : 'success'}" data-llm-message>${esc(message)}</div>` : ''}
    </form>`;

  const form = panel.querySelector('[data-llm-form]');
  const providerSelect = form.elements['llm-provider'];
  const modelInput = form.elements['llm-model'];
  const keyInput = form.elements['llm-key'];

  const syncProvider = () => {
    const provider = providerById(providerSelect.value);
    panel.querySelector('#llm-model-list').innerHTML =
      provider.models.map(m => `<option value="${esc(m)}">`).join('');
    panel.querySelector('[data-llm-help]').textContent = provider.keyHelp;
    const changed = provider.id !== state?.provider;
    keyInput.required = !configured || changed;
    keyInput.placeholder = configured && !changed
      ? 'Saved. Leave empty to keep it, or paste a new key'
      : 'Paste your API key';
  };

  providerSelect.addEventListener('change', () => {
    const provider = providerById(providerSelect.value);
    modelInput.value = provider.models[0] || '';
    syncProvider();
  });
  syncProvider();

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('[data-llm-save]');
    button.disabled = true;
    try {
      const saved = await saveAgentLlm(panel.dataset.agentId, {
        provider: providerSelect.value,
        model: modelInput.value,
        apiKey: keyInput.value
      });
      keyInput.value = '';
      render(panel, saved, 'Saved. Live calls with this agent now use your AI.');
    } catch (error) {
      const text = error?.code === 'KEY_REQUIRED'
        ? 'Enter the API key for this AI provider.'
        : error?.code === 'OWN_AI_UNAVAILABLE'
          ? 'Own AI keys are not enabled on this server yet.'
          : error?.status === 400
            ? 'Check the model name and API key.'
            : error?.message || 'Could not save the AI settings.';
      render(panel, state, text, true);
    }
  });

  form.querySelector('[data-llm-remove]')?.addEventListener('click', async () => {
    try {
      const cleared = await deleteAgentLlm(panel.dataset.agentId);
      render(panel, cleared, 'Removed. This agent uses Icorenic’s AI again.');
    } catch (error) {
      render(panel, state, error?.message || 'Could not remove the AI settings.', true);
    }
  });
}

async function mount(panel) {
  panel.dataset.ready = '1';

  if (panel.dataset.server !== '1') {
    panel.innerHTML = `<h3>Use your own AI as this agent’s brain.</h3>
      <div class="notice">Save this agent first, then come back to connect your own AI.</div>`;
    return;
  }

  panel.innerHTML = '<p class="muted">Loading AI settings…</p>';

  try {
    render(panel, await getAgentLlm(panel.dataset.agentId));
  } catch (error) {
    panel.innerHTML = `<h3>Use your own AI as this agent’s brain.</h3>
      <div class="notice">${esc(error?.code === 'NOT_FOUND'
        ? 'Save this agent first, then come back to connect your own AI.'
        : error?.status === 404
          ? 'Own AI keys are not enabled on this server yet.'
          : error?.message || 'Could not load the AI settings.')}</div>`;
  }
}

export function initAgentLlmPanel() {
  const scan = () => {
    document
      .querySelectorAll('#agent-llm-panel:not([data-ready])')
      .forEach(mount);
  };

  new MutationObserver(scan).observe(document.body, {
    childList: true,
    subtree: true
  });
  scan();
}
