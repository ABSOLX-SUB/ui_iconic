import { validateAgentSettings } from './agent-client.js';

export function toRuntimeSettings(agent, knowledgeSources = []) {
  if (!agent || typeof agent !== 'object') {
    throw new Error('Agent configuration is required.');
  }

  if (agent.primary !== 'si') {
    throw new Error('The connected voice runtime currently supports Sinhala only.');
  }

  const ids = agent.knowledge || [];

  if (!Array.isArray(ids) || ids.length > 20) {
    throw new Error(
      'An agent can use a maximum of 20 knowledge sources.'
    );
  }

  const knowledge = ids.map(id => {
    const source = knowledgeSources.find(item => item.id === id);

    if (!source || typeof source.text !== 'string' || !source.text.trim()) {
      throw new Error('A selected knowledge source is missing or has no text.');
    }

    if ([...source.text].length > 2000) {
      throw new Error(
        `Knowledge source "${source.name}" exceeds 2,000 characters.`
      );
    }

    return source.text;
  });

  const instructions = [
    agent.prompt || 'You are a helpful Sinhala voice assistant.',
    agent.guardrails || ''
  ].filter(Boolean).join('\n\n');

  return validateAgentSettings({
    name: agent.name,
    greeting: agent.greetings?.si,
    instructions,
    language: 'si',
    knowledge
  });
}

export function attachServerRecord(agent, record) {
  return {
    ...structuredClone(agent),
    id: record.id,
    name: record.settings.name,
    updated: record.updatedAt,
    serverCreatedAt: record.createdAt,
    serverUpdatedAt: record.updatedAt,
    serverSettings: structuredClone(record.settings),
    persistence: 'server'
  };
}

export function isServerAgent(agent) {
  return agent?.persistence === 'server' &&
    typeof agent.serverCreatedAt === 'string';
}