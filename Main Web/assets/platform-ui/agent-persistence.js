import { getKnowledge } from './knowledge-client.js';
import { isServerKnowledge } from './knowledge-persistence.js';

import {
  listAgents,
  getAgent,
  createAgent,
  updateAgent,
  deleteAgent
} from './agent-client.js';

import {
  toRuntimeSettings,
  attachServerRecord,
  isServerAgent
} from './agent-mapping.js';

export function initAgentPersistence({
  state,
  freshAgent,
  save,
  toast
}) {
  let busy = false;
  let loaded = false;

  function persistLocal() {
    if (!save()) {
      toast(
        'Runtime settings saved on the server, but local editor storage failed.'
      );
      return false;
    }

    return true;
  }

  async function execute(operation) {
    if (busy) {
      throw new Error('Another agent operation is in progress.');
    }

    busy = true;

    try {
      return await operation();
    } finally {
      busy = false;
    }
  }

  function restoreRecord(record, previous) {
    if (
      previous &&
      previous.serverUpdatedAt === record.updatedAt
    ) {
      return attachServerRecord(previous, record);
    }

    const agent = previous
      ? structuredClone(previous)
      : freshAgent();

    agent.name = record.settings.name;
    agent.primary = 'si';
    agent.languages = [
      ...new Set(['si', ...(agent.languages || [])])
    ];

    agent.greetings = {
      ...agent.greetings,
      si: record.settings.greeting
    };

    agent.prompt = record.settings.instructions;
    agent.guardrails = '';

    agent.knowledge = record.settings.knowledge.map(text => {
      let source = state.knowledge.find(
        item => item.text === text
      );

      if (!source) {
        source = {
          id: crypto.randomUUID(),
          name: 'Saved agent knowledge',
          title: 'Saved agent knowledge',
          type: 'Text',
          text,
          updated: new Date().toISOString()
        };

        state.knowledge.push(source);
      }

      return source.id;
    });

    return attachServerRecord(agent, record);
  }

  async function refresh() {
    return execute(async () => {
      const records = await listAgents();
      const previous = [...state.agents];

      const serverAgents = records.map(record =>
        restoreRecord(
          record,
          previous.find(agent => agent.id === record.id)
        )
      );

      const returnedIds = new Set(
        records.map(record => record.id)
      );

      // The API currently returns at most 100 records.
      // Check missing cached agents individually before
      // treating them as deleted.
      for (const agent of previous) {
        if (!isServerAgent(agent) ||
            returnedIds.has(agent.id)) {
          continue;
        }

        try {
          const record = await getAgent(agent.id);
          serverAgents.push(
            restoreRecord(record, agent)
          );
        } catch (error) {
          if (error.status !== 404) {
            throw error;
          }
        }
      }

      const localDrafts = previous.filter(
        agent => !isServerAgent(agent)
      );

      state.agents = [
        ...serverAgents,
        ...localDrafts
      ];

      loaded = true;
      persistLocal();

      return state.agents;
    });
  }

  async function resolveKnowledgeForSave(agent) {
    const ids = agent.knowledge || [];

    if (!Array.isArray(ids) || ids.length > 20) {
      throw new Error(
        'An agent can use a maximum of 20 knowledge sources.'
      );
    }

    if (new Set(ids).size !== ids.length) {
      throw new Error('Duplicate knowledge sources are not allowed.');
    }

    const resolved = [];

    for (const id of ids) {
      const source = state.knowledge.find(
        item => item.id === id
      );

      if (!source) {
        throw new Error(
          'A selected knowledge source is missing. Review the knowledge attachments.'
        );
      }

      let current = source;

      if (isServerKnowledge(source)) {
        try {
          const record = await getKnowledge(id);

          current = {
            ...source,
            name: record.name,
            title: record.name,
            text: record.content,
            updated: record.updatedAt,
            serverUpdatedAt: record.updatedAt
          };
        } catch (error) {
          if (error?.status === 404) {
            throw new Error(
              `Knowledge source "${source.name}" was deleted. Remove its attachment before saving.`
            );
          }

          throw new Error(
            `Could not retrieve "${source.name}" from Platform. Agent was not saved.`
          );
        }
      }

      if (
        typeof current.text !== 'string' ||
        !current.text.trim()
      ) {
        throw new Error(
          `Knowledge source "${current.name}" has no content.`
        );
      }

      if ([...current.text].length > 2000) {
        throw new Error(
          `Knowledge source "${current.name}" exceeds the agent runtime limit of 2,000 characters.`
        );
      }

      resolved.push(current);
    }

    return resolved;
  }

  async function saveAgent(agent) {
    return execute(async () => {
      const draft = structuredClone(agent);
      const resolvedKnowledge =
        await resolveKnowledgeForSave(draft);

      const settings = toRuntimeSettings(
        draft,
        resolvedKnowledge
      );

      const record = isServerAgent(draft)
        ? await updateAgent(draft.id, settings)
        : await createAgent(settings);

      const saved = attachServerRecord(draft, record);

      for (const source of resolvedKnowledge) {
        if (!isServerKnowledge(source)) continue;

        const sourceIndex = state.knowledge.findIndex(
          item => item.id === source.id
        );

        if (sourceIndex >= 0) {
          const cached = state.knowledge[sourceIndex];

          if (
            Date.parse(source.serverUpdatedAt) >=
            Date.parse(cached.serverUpdatedAt)
          ) {
            state.knowledge[sourceIndex] = source;
          }
        }
      }

      const index = state.agents.findIndex(
        item => item.id === draft.id
      );

      if (index >= 0) {
        state.agents[index] = saved;
      } else {
        state.agents.unshift(saved);
      }

      const localSaved = persistLocal();

      return { agent: saved, localSaved };
    });
  }

  async function duplicateAgent(id) {
    const original = state.agents.find(
      agent => agent.id === id
    );

    if (!original) {
      throw new Error('Agent not found.');
    }

    const draft = structuredClone(original);

    draft.id = crypto.randomUUID();
    draft.name = original.name + ' copy';

    delete draft.persistence;
    delete draft.serverCreatedAt;
    delete draft.serverUpdatedAt;
    delete draft.serverSettings;
    delete draft.versions;

    return saveAgent(draft);
  }

  async function removeAgent(id) {
    return execute(async () => {
      const agent = state.agents.find(
        item => item.id === id
      );

      if (!agent) {
        throw new Error('Agent not found.');
      }

      if (isServerAgent(agent)) {
        await deleteAgent(id);
      }

      state.agents = state.agents.filter(
        item => item.id !== id
      );

      const localSaved = save();

      return { localSaved };
    });
  }

  return {
    refresh,
    saveAgent,
    duplicateAgent,
    removeAgent,
    isBusy: () => busy,
    isLoaded: () => loaded
  };
}