// BitAgent Llama Service - Offline AI Inference
// Uses llama.rn for local GGUF model execution

import { initLlama, loadLlamaModelInfo, LlamaContext } from 'llama.rn';
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

export interface ModelConfig {
  id: string;
  name: string;
  fileName: string;
  size: number; // in bytes
  contextWindow: number;
  quantization: string;
  downloaded: boolean;
  path?: string;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CompletionParams {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  stopWords?: string[];
}

export class LlamaService {
  private static instance: LlamaService;
  private context: LlamaContext | null = null;
  private currentModel: ModelConfig | null = null;
  private modelDir: string;

  private constructor() {
    // Store models in external storage for large files
    this.modelDir = Platform.OS === 'android' 
      ? `${RNFS.ExternalDirectoryPath}/models`
      : `${RNFS.DocumentDirectoryPath}/models`;
  }

  static getInstance(): LlamaService {
    if (!LlamaService.instance) {
      LlamaService.instance = new LlamaService();
    }
    return LlamaService.instance;
  }

  // Initialize models directory
  async initialize(): Promise<void> {
    const exists = await RNFS.exists(this.modelDir);
    if (!exists) {
      await RNFS.mkdir(this.modelDir);
    }
  }

  // Get available models configuration
  getAvailableModels(): ModelConfig[] {
    return [
      {
        id: 'smollm2-1.7b-q4',
        name: 'SmolLM2 1.7B (Q4_K_M)',
        fileName: 'SmolLM2-1.7B-Instruct-Q4_K_M.gguf',
        size: 1060000000, // ~1.06 GB
        contextWindow: 2048,
        quantization: 'Q4_K_M',
        downloaded: false,
      },
      {
        id: 'smollm2-1.7b-q5',
        name: 'SmolLM2 1.7B (Q5_K_M)',
        fileName: 'SmolLM2-1.7B-Instruct-Q5_K_M.gguf',
        size: 1230000000, // ~1.23 GB
        contextWindow: 2048,
        quantization: 'Q5_K_M',
        downloaded: false,
      },
      {
        id: 'qwen2-0.5b-q4',
        name: 'Qwen2 0.5B (Q4_K_M)',
        fileName: 'qwen2-0.5b-instruct-q4_k_m.gguf',
        size: 350000000, // ~350 MB
        contextWindow: 2048,
        quantization: 'Q4_K_M',
        downloaded: false,
      },
    ];
  }

  // Check which models are already downloaded
  async checkDownloadedModels(): Promise<ModelConfig[]> {
    const models = this.getAvailableModels();
    const updatedModels = await Promise.all(
      models.map(async (model) => {
        const modelPath = `file://${this.modelDir}/${model.fileName}`;
        const exists = await RNFS.exists(`${this.modelDir}/${model.fileName}`);
        return {
          ...model,
          downloaded: exists,
          path: exists ? modelPath : undefined,
        };
      })
    );
    return updatedModels;
  }

  // Download model from HuggingFace (one-time internet use for download only)
  // In production, distribute models with app or use local file picker
  async downloadModel(model: ModelConfig, progressCallback: (progress: number) => void): Promise<void> {
    const modelPath = `${this.modelDir}/${model.fileName}`;
    
    // HuggingFace direct download URLs
    const hfUrls: Record<string, string> = {
      'smollm2-1.7b-q4': 'https://huggingface.co/bartowski/SmolLM2-1.7B-Instruct-GGUF/resolve/main/SmolLM2-1.7B-Instruct-Q4_K_M.gguf',
      'smollm2-1.7b-q5': 'https://huggingface.co/bartowski/SmolLM2-1.7B-Instruct-GGUF/resolve/main/SmolLM2-1.7B-Instruct-Q5_K_M.gguf',
      'qwen2-0.5b-q4': 'https://huggingface.co/Qwen/Qwen2-0.5B-Instruct-GGUF/resolve/main/qwen2-0.5b-instruct-q4_k_m.gguf',
    };

    const url = hfUrls[model.id];
    if (!url) throw new Error('Unknown model ID');

    try {
      const download = RNFS.downloadFile({
        fromUrl: url,
        toFile: modelPath,
        begin: () => progressCallback(0),
        progress: (res) => {
          const percentage = (res.bytesWritten / res.contentLength) * 100;
          progressCallback(percentage);
        },
      });

      const result = await download.promise;
      if (result.statusCode !== 200) {
        throw new Error(`Download failed with status ${result.statusCode}`);
      }

      // Verify file size
      const stats = await RNFS.stat(modelPath);
      if (stats.size < model.size * 0.9) {
        throw new Error('Downloaded file is incomplete');
      }

    } catch (error) {
      // Clean up partial download
      if (await RNFS.exists(modelPath)) {
        await RNFS.unlink(modelPath);
      }
      throw error;
    }
  }

  // Load model into memory
  async loadModel(model: ModelConfig): Promise<void> {
    if (!model.path) throw new Error('Model not downloaded');

    // Release previous model if exists
    if (this.context) {
      await this.context.release();
      this.context = null;
    }

    try {
      // Verify model info first
      const info = await loadLlamaModelInfo(model.path);
      console.log('Model info:', info);

      // Initialize context with optimized params for mobile
            this.context = await initLlama({
        model: model.path,
        use_mlock: true,
        n_ctx: model.contextWindow,
        n_gpu_layers: Platform.OS === 'ios' ? 99 : 0,
        n_threads: 4,
        n_batch: 512,
        // seed: -1, // Removed - not supported in this version
      });

      this.currentModel = model;
      console.log(`Model ${model.name} loaded successfully`);
    } catch (error) {
      console.error('Failed to load model:', error);
      throw error;
    }
  }

  // Generate completion
  async generateCompletion(
    params: CompletionParams,
    onToken: (token: string) => void
  ): Promise<string> {
    if (!this.context) {
      throw new Error('No model loaded');
    }

    const stopWords = [
      '</s>', '<|end|>', '<|eot_id|>', '<|end_of_text|>', 
      'Human:', 'User:', 'Assistant:', '<|im_start|>', '<|im_end|>'
    ];

    try {
            const result = await this.context.completion(
        {
          messages: params.messages,
          n_predict: params.maxTokens || 512,
          temperature: params.temperature || 0.7,
          stop: [...stopWords, ...(params.stopWords || [])],
          top_k: 40,
          top_p: 0.9,
          // repeat_penalty: 1.1, // Removed - not supported in this version
        },
        (data) => {
          // Stream tokens in real-time
          if (data.token) {
            onToken(data.token);
          }
        }
      );

      return result.text || '';
    } catch (error) {
      console.error('Completion error:', error);
      throw error;
    }
  }

  // Simple text completion (non-chat)
  async generateText(
    prompt: string,
    onToken: (token: string) => void,
    maxTokens: number = 256
  ): Promise<string> {
    if (!this.context) {
      throw new Error('No model loaded');
    }

    const stopWords = ['</s>', '<|end|>', 'User:', 'Human:'];

    try {
      const result = await this.context.completion(
        {
          prompt,
          n_predict: maxTokens,
          temperature: 0.7,
          stop: stopWords,
        },
        (data) => {
          if (data.token) onToken(data.token);
        }
      );

      return result.text || '';
    } catch (error) {
      console.error('Text generation error:', error);
      throw error;
    }
  }

  // Unload model to free memory
  async unloadModel(): Promise<void> {
    if (this.context) {
      await this.context.release();
      this.context = null;
      this.currentModel = null;
    }
  }

  // Get current model info
  getCurrentModel(): ModelConfig | null {
    return this.currentModel;
  }

  // Check if model is loaded
  isModelLoaded(): boolean {
    return this.context !== null;
  }

  // Delete downloaded model
  async deleteModel(model: ModelConfig): Promise<void> {
    if (this.currentModel?.id === model.id) {
      await this.unloadModel();
    }

    const modelPath = `${this.modelDir}/${model.fileName}`;
    if (await RNFS.exists(modelPath)) {
      await RNFS.unlink(modelPath);
    }
  }
}

export default LlamaService.getInstance();