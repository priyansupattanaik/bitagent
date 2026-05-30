import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useChatStore, Message } from '../../store/chatStore';
import { useModelStore } from '../../store/modelStore';
import LlamaService from '../../services/llamaService';
import { BrutalCard } from '../../components/ui/BrutalCard';
import { BrutalButton } from '../../components/ui/BrutalButton';
import { BrutalInput } from '../../components/ui/BrutalInput';
import { colors, spacing, typography } from '../../theme/neoBrutalism';

export const ChatScreen: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [streamingText, setStreamingText] = useState('');
  
  const { 
    currentSession, 
    addMessage, 
    updateMessage,
    isGenerating, 
    setGenerating,
    createSession,
  } = useChatStore();

  const { currentModel, initialize } = useModelStore();

  useEffect(() => {
    initialize();
  }, []);

  // Create initial session if none exists
  useEffect(() => {
    if (!currentSession && currentModel) {
      createSession(currentModel.id, 'New Conversation');
    }
  }, [currentSession, currentModel]);

  const handleSend = useCallback(async () => {
    if (!inputText.trim() || !currentModel || isGenerating) return;

    const userMessage = inputText.trim();
    setInputText('');
    setStreamingText('');

    // Add user message
    await addMessage(userMessage, 'user');
    setGenerating(true);

    // Prepare messages for model
    const messages = currentSession?.messages.map(m => ({
      role: m.role as 'system' | 'user' | 'assistant',
      content: m.content,
    })) || [];

    // Add current user message
    messages.push({ role: 'user', content: userMessage });

    // Create placeholder for assistant response
    const assistantMessageId = Date.now().toString();
    await addMessage('', 'assistant');

    try {
      let fullResponse = '';
      
      await LlamaService.generateCompletion(
        {
          messages,
          temperature: 0.7,
          maxTokens: 1024,
        },
        (token) => {
          fullResponse += token;
          setStreamingText(fullResponse);
          // Update message in real-time
          updateMessage(assistantMessageId, fullResponse);
        }
      );

      // Final update
      await addMessage(fullResponse, 'assistant');
      setStreamingText('');
    } catch (error) {
      console.error('Generation error:', error);
      updateMessage(assistantMessageId, 'Sorry, I encountered an error processing your request.');
    } finally {
      setGenerating(false);
    }
  }, [inputText, currentModel, currentSession, isGenerating]);

  const renderMessage = ({ item }: { item: Message }) => {
    if (item.role === 'system') return null; // Don't show system messages

    const isUser = item.role === 'user';
    
    return (
      <BrutalCard
  variant={isUser ? 'default' : 'accent'}
  style={[
    styles.messageCard,
    isUser ? styles.userMessage : styles.assistantMessage,
  ] as any} // Type cast to avoid style type error
  noShadow={false}
>
        <Text style={styles.messageText}>{item.content}</Text>
      </BrutalCard>
    );
  };

  if (!currentModel) {
    return (
      <SafeAreaView style={styles.container}>
        <BrutalCard variant="warning" style={styles.centerCard}>
          <Text style={styles.warningText}>No model loaded</Text>
          <Text style={styles.subText}>Please download and load a model from Settings</Text>
        </BrutalCard>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText} numberOfLines={1}>
          {currentModel.name}
        </Text>
        {isGenerating && <ActivityIndicator color={colors.accent} />}
      </View>

      <FlatList
        data={currentSession?.messages.filter(m => m.role !== 'system') || []}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesList}
        inverted={false}
      />

      {streamingText.length > 0 && (
        <BrutalCard variant="accent" style={styles.streamingCard}>
          <Text style={styles.streamingText}>{streamingText}</Text>
        </BrutalCard>
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inputContainer}
      >
        <BrutalInput
          value={inputText}
          onChangeText={setInputText}
          placeholder="Type your message..."
          multiline
          numberOfLines={3}
          style={styles.input}
        />
        <BrutalButton
          title={isGenerating ? '...' : 'Send'}
          onPress={handleSend}
          variant="accent"
          disabled={!inputText.trim() || isGenerating}
          style={styles.sendButton}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 3,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  headerText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.sizes.lg,
    fontWeight: 'bold',
    flex: 1,
  },
  messagesList: {
    padding: spacing.md,
  },
  messageCard: {
    marginVertical: spacing.sm,
    maxWidth: '85%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: colors.background,
  },
  assistantMessage: {
    alignSelf: 'flex-start',
  },
  messageText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
  },
  streamingCard: {
    margin: spacing.md,
    maxHeight: 150,
  },
  streamingText: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.sizes.sm,
    color: colors.textInverse,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 3,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    marginRight: spacing.md,
  },
  sendButton: {
    minWidth: 80,
  },
  centerCard: {
    margin: spacing.xl,
    alignItems: 'center',
  },
  warningText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.sizes.xl,
    marginBottom: spacing.md,
  },
  subText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.sizes.md,
    color: colors.textMuted,
    textAlign: 'center',
  },
});