// Encrypted chat history store

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import SecureCrypto from '../crypto/secureCrypto';
import { v4 as uuidv4 } from 'uuid';
// import { format } from 'date-fns'; // Unused - commented out

const storage = new MMKV();

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  encrypted?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
  modelId: string;
}

interface ChatState {
  sessions: ChatSession[];
  currentSession: ChatSession | null;
  isGenerating: boolean;
  
  // Actions
  createSession: (modelId: string, title?: string) => ChatSession;
  loadSession: (sessionId: string) => Promise<void>;
  addMessage: (content: string, role: 'user' | 'assistant') => Promise<void>;
  updateMessage: (messageId: string, content: string) => void;
  deleteSession: (sessionId: string) => Promise<void>;
  clearAllSessions: () => Promise<void>;
  setGenerating: (isGenerating: boolean) => void;
  generateTitle: (sessionId: string, firstMessage: string) => void;
}

const MAX_TITLE_LENGTH = 30;

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      sessions: [],
      currentSession: null,
      isGenerating: false,

      createSession: (modelId: string, title?: string) => {
        const newSession: ChatSession = {
          id: uuidv4(),
          title: title || 'New Chat',
          messages: [
            {
              id: uuidv4(),
              role: 'system',
              content: 'You are BitAgent, a helpful AI assistant running entirely offline on this device. You respect user privacy and never send data to external servers.',
              timestamp: new Date().toISOString(),
            }
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          modelId,
        };

        set((state) => ({
          sessions: [newSession, ...state.sessions],
          currentSession: newSession,
        }));

        return newSession;
      },

      loadSession: async (sessionId: string) => {
        // Load from encrypted storage
        try {
          const messages = await SecureCrypto.retrieveChatHistory(sessionId);
          const session = get().sessions.find(s => s.id === sessionId);
          if (session) {
            set({ 
              currentSession: { ...session, messages },
            });
          }
        } catch (error) {
          console.error('Failed to load session:', error);
          // Fallback to memory-only session
          const session = get().sessions.find(s => s.id === sessionId);
          if (session) set({ currentSession: session });
        }
      },

      addMessage: async (content: string, role: 'user' | 'assistant') => {
        const { currentSession } = get();
        if (!currentSession) return;

        const newMessage: Message = {
          id: uuidv4(),
          role,
          content,
          timestamp: new Date().toISOString(),
        };

        const updatedMessages = [...currentSession.messages, newMessage];
        const updatedSession = {
          ...currentSession,
          messages: updatedMessages,
          updatedAt: new Date().toISOString(),
        };

        // Encrypt and save to secure storage
        try {
          await SecureCrypto.storeChatHistory(currentSession.id, updatedMessages);
        } catch (error) {
          console.error('Failed to encrypt chat history:', error);
        }

        set((state) => ({
          currentSession: updatedSession,
          sessions: state.sessions.map(s => 
            s.id === currentSession.id ? updatedSession : s
          ),
        }));

        // Auto-generate title from first user message
        if (role === 'user' && currentSession.messages.length === 1) {
          get().generateTitle(currentSession.id, content);
        }
      },

      updateMessage: (messageId: string, content: string) => {
        const { currentSession } = get();
        if (!currentSession) return;

        const updatedMessages = currentSession.messages.map(msg =>
          msg.id === messageId ? { ...msg, content } : msg
        );

        const updatedSession = {
          ...currentSession,
          messages: updatedMessages,
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({
          currentSession: updatedSession,
          sessions: state.sessions.map(s =>
            s.id === currentSession.id ? updatedSession : s
          ),
        }));
      },

      deleteSession: async (sessionId: string) => {
        // Remove from encrypted storage
        try {
          await SecureCrypto.storeChatHistory(sessionId, []);
        } catch (error) {
          console.error('Failed to clear session storage:', error);
        }

        set((state) => ({
          sessions: state.sessions.filter(s => s.id !== sessionId),
          currentSession: state.currentSession?.id === sessionId ? null : state.currentSession,
        }));
      },

      clearAllSessions: async () => {
        await SecureCrypto.clearAllData();
        set({ sessions: [], currentSession: null });
      },

      setGenerating: (isGenerating: boolean) => set({ isGenerating }),

      generateTitle: (sessionId: string, firstMessage: string) => {
        // Simple title generation from first message
        const title = firstMessage.length > MAX_TITLE_LENGTH 
          ? firstMessage.substring(0, MAX_TITLE_LENGTH) + '...'
          : firstMessage;

        set((state) => ({
          sessions: state.sessions.map(s =>
            s.id === sessionId ? { ...s, title } : s
          ),
          currentSession: state.currentSession?.id === sessionId 
            ? { ...state.currentSession, title }
            : state.currentSession,
        }));
      },
    }),
    {
      name: 'bitagent-chat-storage',
      storage: createJSONStorage(() => ({
        setItem: (name, value) => storage.set(name, value),
        getItem: (name) => storage.getString(name) || null,
        removeItem: (name) => storage.delete(name),
      })),
      partialize: (state) => ({ 
        sessions: state.sessions.map(s => ({
          ...s,
          messages: [], // Don't persist messages in MMKV, use encrypted storage
        })),
      }),
    }
  )
);