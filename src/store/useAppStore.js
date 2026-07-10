import { create } from 'zustand';

const API_BASE_URL = 'http://localhost:8000';

const generateId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const normalizeDbFile = (file) => {
  const id = file.id ?? file.file_id ?? file._id ?? file.uuid ?? file.name ?? generateId();
  const size = Number(file.size ?? file.file_size ?? file.bytes ?? 0);

  return {
    id: String(id),
    dbId: String(id),
    source: 'db',
    name: file.name ?? file.filename ?? file.original_name ?? 'Без имени',
    size: Number.isFinite(size) ? size : 0,
    date: file.date ?? file.created_at ?? file.uploaded_at ?? null,
    raw: file,
  };
};

const normalizeDbFilesResponse = (data) => {
  const files = Array.isArray(data) ? data : data?.files;

  if (!Array.isArray(files)) {
    return [];
  }

  return files.map(normalizeDbFile);
};

const appendCompareFile = (formData, fieldName, compareFile) => {
  if (!compareFile) {
    return;
  }

  if (compareFile.source === 'db') {
    formData.append(`${fieldName}_id`, compareFile.dbId ?? compareFile.id);
    return;
  }

  if (compareFile.source === 'local' && compareFile.file) {
    formData.append(`${fieldName}_upload`, compareFile.file);
  }
};

const normalizeComparisonResponse = (data) => {
  const similarityValue = Number(data?.similarityScore ?? data?.similarity_score ?? data?.score);

  return {
    similarityScore: Number.isFinite(similarityValue) ? similarityValue : null,
    diffResult: data?.diffResult ?? data?.diff_result ?? data?.diff ?? '',
  };
};

export const useAppStore = create((set, get) => ({
  activeTab: 'profile',
  setActiveTab: (activeTab) => set({ activeTab }),
  dbFiles: [],
  fetchDbFiles: async () => {
    try {
      console.info('fetchDbFiles: request');
      const response = await fetch(`${API_BASE_URL}/api/v1/files`);

      if (!response.ok) {
        throw new Error('Failed to fetch db files');
      }

      const data = await response.json();
      console.info('fetchDbFiles: response', data);
      set({ dbFiles: normalizeDbFilesResponse(data) });
    } catch {
      console.error('fetchDbFiles: failed');
      set({ dbFiles: [] });
    }
  },
  uploadDbFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    console.info('uploadDbFile: request', file.name, file.size);

    const response = await fetch(`${API_BASE_URL}/api/v1/files`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      console.error('uploadDbFile: failed', file.name, response.status);
      throw new Error('Failed to upload file');
    }

    console.info('uploadDbFile: success', file.name);
    await get().fetchDbFiles();
  },
  deleteDbFile: async (fileId) => {
    console.info('deleteDbFile: request', fileId);
    const response = await fetch(`${API_BASE_URL}/api/v1/files/${fileId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      console.error('deleteDbFile: failed', fileId, response.status);
      throw new Error('Failed to delete file');
    }

    console.info('deleteDbFile: success', fileId);
    set((state) => ({
      dbFiles: state.dbFiles.filter((file) => String(file.id) !== String(fileId)),
    }));
  },
  compareFileLeft: null,
  compareFileRight: null,
  similarityScore: null,
  diffResult: null,
  isComparing: false,
  setCompareFileLeft: (compareFileLeft) =>
    set({
      compareFileLeft,
      similarityScore: null,
      diffResult: null,
      isComparing: false,
    }),
  setCompareFileRight: (compareFileRight) =>
    set({
      compareFileRight,
      similarityScore: null,
      diffResult: null,
      isComparing: false,
    }),
  clearCompare: () =>
    set({
      compareFileLeft: null,
      compareFileRight: null,
      similarityScore: null,
      diffResult: null,
      isComparing: false,
    }),
  runComparison: async () => {
    const state = get();

    if (!state.compareFileLeft || !state.compareFileRight || state.isComparing) {
      return;
    }

    console.info('runComparison: request', {
      left: state.compareFileLeft?.name,
      right: state.compareFileRight?.name,
      leftSource: state.compareFileLeft?.source,
      rightSource: state.compareFileRight?.source,
    });
    set({ isComparing: true, similarityScore: null, diffResult: null });

    try {
      const formData = new FormData();
      appendCompareFile(formData, 'file1', state.compareFileLeft);
      appendCompareFile(formData, 'file2', state.compareFileRight);

      const response = await fetch(`${API_BASE_URL}/api/v1/compare`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Comparison request failed');
      }

      const data = await response.json();
      const normalized = normalizeComparisonResponse(data);

      console.info('runComparison: response', normalized);
      set({
        isComparing: false,
        similarityScore: normalized.similarityScore,
        diffResult: normalized.diffResult,
      });
    } catch {
      console.error('runComparison: failed');
      set({ isComparing: false, similarityScore: null, diffResult: null });
    }
  },
}));
