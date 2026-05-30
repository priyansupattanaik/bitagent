// Zustand store for model management

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import LlamaService, { ModelConfig } from '../services/llamaService';

const storage = new MMKV();

interface ModelState {
  models: ModelConfig[];
  currentModel: ModelConfig | null;
  isLoading: boolean;
  loadingProgress: number;
  error: string | null;
  
  // Actions
  initialize: () => Promise<void>;
  refreshModels: () => Promise<void>;
  downloadModel: (model: ModelConfig) => Promise<void>;
  loadModel: (model: ModelConfig) => Promise<void>;
  unloadModel: () => Promise<void>;
  deleteModel: (model: ModelConfig) => Promise<void>;
  setError: (error: string | null) => void;
}

export const useModelStore = create<ModelState>()(
  persist(
    (set, get) => ({
      models: [],
      currentModel: null,
      isLoading: false,
      loadingProgress: 0,
      error: null,

      initialize: async () => {
        try {
          await LlamaService.initialize();
          await get().refreshModels();
        } catch (error) {
          set({ error: 'Failed to initialize model service' });
        }
      },

      refreshModels: async () => {
        const models = await LlamaService.checkDownloadedModels();
        set({ models });
      },

      downloadModel: async (model: ModelConfig) => {
        set({ isLoading: true, loadingProgress: 0, error: null });
        try {
          await LlamaService.downloadModel(
            model,
            (progress) => set({ loadingProgress: progress })
          );
          await get().refreshModels();
          set({ isLoading: false, loadingProgress: 100 });
        } catch (error) {
          set({ 
            isLoading: false, 
            error: error instanceof Error ? error.message : 'Download failed' 
          });
        }
      },

      loadModel: async (model: ModelConfig) => {
        if (!model.downloaded) {
          set({ error: 'Model not downloaded' });
          return;
        }

        set({ isLoading: true, error: null });
        try {
          await LlamaService.loadModel(model);
          set({ currentModel: model, isLoading: false });
        } catch (error) {
          set({ 
            isLoading: false, 
            error: error instanceof Error ? error.message : 'Failed to load model' 
          });
        }
      },

      unloadModel: async () => {
        await LlamaService.unloadModel();
        set({ currentModel: null });
      },

      deleteModel: async (model: ModelConfig) => {
        try {
          await LlamaService.deleteModel(model);
          await get().refreshModels();
        } catch (error) {
          set({ error: 'Failed to delete model' });
        }
      },

      setError: (error: string | null) => set({ error }),
    }),
    {
      name: 'bitagent-model-storage',
      storage: createJSONStorage(() => ({
        setItem: (name, value) => storage.set(name, value),
        getItem: (name) => storage.getString(name) || null,
        removeItem: (name) => storage.delete(name),
      })),
      partialize: (state) => ({ 
        models: state.models,
        currentModel: state.currentModel 
      }),
    }
  )
);