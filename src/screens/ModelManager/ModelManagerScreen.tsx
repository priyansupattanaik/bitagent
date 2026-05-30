import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Text,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useModelStore } from '../../store/modelStore';
import { BrutalCard } from '../../components/ui/BrutalCard';
import { BrutalButton } from '../../components/ui/BrutalButton';
import { colors, spacing, typography } from '../../theme/neoBrutalism';
import { ModelConfig } from '../../services/llamaService';

export const ModelManagerScreen: React.FC = () => {
  const {
    models,
    currentModel,
    isLoading,
    loadingProgress,
    error,
    initialize,
    refreshModels,
    downloadModel,
    loadModel,
    unloadModel,
    deleteModel,
    setError,
  } = useModelStore();

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    initialize();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshModels();
    setRefreshing(false);
  };

  const handleDownload = (model: ModelConfig) => {
    Alert.alert(
      'Download Model',
      `Download ${model.name} (${(model.size / 1024 / 1024).toFixed(0)} MB)? This requires internet connection.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Download',
          onPress: () => downloadModel(model),
        },
      ]
    );
  };

  const handleLoad = async (model: ModelConfig) => {
    if (currentModel?.id === model.id) {
      await unloadModel();
    } else {
      await loadModel(model);
    }
  };

  const handleDelete = (model: ModelConfig) => {
    Alert.alert(
      'Delete Model',
      `Delete ${model.name}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteModel(model),
        },
      ]
    );
  };

  const formatSize = (bytes: number): string => {
    const mb = bytes / 1024 / 1024;
    if (mb > 1024) return `${(mb / 1024).toFixed(2)} GB`;
    return `${mb.toFixed(0)} MB`;
  };

  const renderModelItem = ({ item }: { item: ModelConfig }) => {
    const isCurrent = currentModel?.id === item.id;
    const isDownloading = isLoading && !item.downloaded;

    return (
      <BrutalCard
        variant={isCurrent ? 'accent' : 'default'}
        style={styles.modelCard}
      >
        <View style={styles.modelHeader}>
          <Text style={styles.modelName}>{item.name}</Text>
          <Text style={styles.modelSize}>{formatSize(item.size)}</Text>
        </View>

        <Text style={styles.modelDetails}>
          Context: {item.contextWindow} tokens • {item.quantization}
        </Text>

        {isDownloading && (
          <View style={styles.progressContainer}>
            <View style={[styles.progressBar, { width: `${loadingProgress}%` }]} />
            <Text style={styles.progressText}>{loadingProgress.toFixed(1)}%</Text>
          </View>
        )}

        <View style={styles.buttonRow}>
          {!item.downloaded ? (
            <BrutalButton
              title="Download"
              onPress={() => handleDownload(item)}
              variant="accent"
              disabled={isLoading}
              style={styles.actionButton}
            />
          ) : (
            <>
              <BrutalButton
                title={isCurrent ? 'Unload' : 'Load'}
                onPress={() => handleLoad(item)}
                variant={isCurrent ? 'secondary' : 'primary'}
                disabled={isLoading}
                style={styles.actionButton}
              />
              <BrutalButton
                title="Delete"
                onPress={() => handleDelete(item)}
                variant="danger"
                disabled={isCurrent || isLoading}
                style={styles.actionButton}
              />
            </>
          )}
        </View>

        {isCurrent && (
          <Text style={styles.statusText}>✓ Currently Active</Text>
        )}
      </BrutalCard>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Model Manager</Text>
        <BrutalButton
          title="Refresh"
          onPress={handleRefresh}
          variant="secondary"
          size="sm"
        />
      </View>

      {error && (
        <BrutalCard variant="warning" style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <BrutalButton
            title="Dismiss"
            onPress={() => setError(null)}
            variant="secondary"
            size="sm"
          />
        </BrutalCard>
      )}

      {isLoading && models.length === 0 && (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Initializing...</Text>
        </View>
      )}

      <FlatList
        data={models}
        renderItem={renderModelItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        ListEmptyComponent={
          <BrutalCard style={styles.emptyCard}>
            <Text style={styles.emptyText}>No models found</Text>
          </BrutalCard>
        }
      />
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
    borderBottomWidth: 3,
    borderBottomColor: colors.border,
  },
  headerText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.sizes.xl,
    fontWeight: 'bold',
  },
  list: {
    padding: spacing.md,
  },
  modelCard: {
    marginBottom: spacing.md,
  },
  modelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  modelName: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.sizes.lg,
    fontWeight: 'bold',
    flex: 1,
  },
  modelSize: {
    fontFamily: typography.fontFamily.mono,
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
  },
  modelDetails: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  progressContainer: {
    height: 20,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 4,
    marginBottom: spacing.md,
    overflow: 'hidden',
    position: 'relative',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.accent,
  },
  progressText: {
    position: 'absolute',
    width: '100%',
    textAlign: 'center',
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.sizes.xs,
    lineHeight: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
  statusText: {
    marginTop: spacing.sm,
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.sizes.sm,
    color: colors.success,
    textAlign: 'center',
  },
  errorCard: {
    margin: spacing.md,
    alignItems: 'center',
  },
  errorText: {
    fontFamily: typography.fontFamily.bold,
    color: colors.error,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.sizes.md,
  },
  emptyCard: {
    margin: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.sizes.md,
    color: colors.textMuted,
  },
});