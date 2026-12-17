import {
  listKnowledge,
  getKnowledge,
  createKnowledge,
  updateKnowledge,
  deleteKnowledge
} from './knowledge-client.js';

export function isServerKnowledge(source) {
  return source?.persistence === 'server';
}

function toLocalSource(record) {
  return {
    id: record.id,
    name: record.name,
    title: record.name,
    type: 'Text',
    text: record.content,
    createdAt: record.createdAt,
    updated: record.updatedAt,
    serverUpdatedAt: record.updatedAt,
    persistence: 'server'
  };
}

export function initKnowledgePersistence({
  state,
  save,
  toast
}) {
  let busy = false;
  let loaded = false;

  async function execute(operation) {
    if (busy) {
      throw new Error(
        'Another knowledge operation is in progress.'
      );
    }

    busy = true;

    try {
      return await operation();
    } finally {
      busy = false;
    }
  }

  function persistLocal() {
    if (!save()) {
      toast(
        'Platform changes saved, but the local cache could not be updated.'
      );
    }
  }

  function upsert(record) {
    const source = toLocalSource(record);

    const index = state.knowledge.findIndex(
      item => item.id === source.id
    );

    if (index < 0) {
      state.knowledge.unshift(source);
    } else {
      state.knowledge[index] = source;
    }

    return source;
  }

  async function refresh(signal) {
    return execute(async () => {
      const summaries = await listKnowledge(signal);
      const records = [];

      const cached = new Map(
        state.knowledge
          .filter(isServerKnowledge)
          .map(source => [source.id, source])
      );

      for (const summary of summaries) {
        const previous = cached.get(summary.id);

        if (
          previous &&
          previous.serverUpdatedAt === summary.updatedAt &&
          typeof previous.text === 'string'
        ) {
          records.push(previous);
        } else {
          records.push(
            toLocalSource(
              await getKnowledge(summary.id, signal)
            )
          );
        }

        cached.delete(summary.id);
      }

      // The list endpoint returns at most 100 sources.
      // Verify previously cached records missing from the list.
      for (const previous of cached.values()) {
        try {
          records.push(
            toLocalSource(
              await getKnowledge(previous.id, signal)
            )
          );
        } catch (error) {
          if (error?.status !== 404) {
            throw error;
          }
        }
      }

      if (signal?.aborted) {
        throw new Error('Knowledge refresh cancelled.');
      }

      const localSources = state.knowledge.filter(
        source => !isServerKnowledge(source)
      );

      state.knowledge = [
        ...records,
        ...localSources
      ];

      loaded = true;
      persistLocal();

      return records;
    });
  }

  async function saveSource(input, id, signal) {
    return execute(async () => {
      const previous = id
        ? state.knowledge.find(source => source.id === id)
        : null;

      if (id && !previous) {
        throw new Error('Knowledge source not found.');
      }

      const record = isServerKnowledge(previous)
        ? await updateKnowledge(id, input, signal)
        : await createKnowledge(input, signal);

      const source = upsert(record);

      // Preserve existing local sources and agent references.
      // Migration of local references is handled separately.
      persistLocal();

      return source;
    });
  }

  async function removeSource(id, signal) {
    return execute(async () => {
      const source = state.knowledge.find(
        item => item.id === id
      );

      if (!source) {
        throw new Error('Knowledge source not found.');
      }

      if (isServerKnowledge(source)) {
        await deleteKnowledge(id, signal);
      }

      state.knowledge = state.knowledge.filter(
        item => item.id !== id
      );

      // Do not silently change saved agent runtime snapshots.
      persistLocal();

      return true;
    });
  }

  return {
    refresh,
    saveSource,
    removeSource,
    isBusy: () => busy,
    isLoaded: () => loaded
  };
}
