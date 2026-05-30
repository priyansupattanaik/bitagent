const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

/**
 * Metro configuration for BitAgent
 * Supports large GGUF model files
 */
const config = {
  resolver: {
    assetExts: [
      'bin',
      'gguf',
      'onnx',
      'ort',
      'pt',
      'pth',
      'weights',
      ...getDefaultConfig(__dirname).resolver.assetExts,
    ],
  },
  maxWorkers: 2,
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);