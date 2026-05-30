// Cross-platform encryption for BitAgent
// Uses Web Crypto API (Hermes/React Native 0.76+)

// No native modules needed - using Web Crypto API
import * as Keychain from 'react-native-keychain';
import EncryptedStorage from 'react-native-encrypted-storage';

// Removed unused Aes destructuring

// Access Web Crypto API from Hermes
const getCrypto = () => {
  if (typeof global.crypto !== 'undefined' && global.crypto.subtle) {
    return global.crypto;
  }
  throw new Error('Web Crypto API not available. Ensure Hermes is enabled.');
};

export class SecureCrypto {
  private static instance: SecureCrypto;
  private masterKey: Uint8Array | null = null;

  static getInstance(): SecureCrypto {
    if (!SecureCrypto.instance) {
      SecureCrypto.instance = new SecureCrypto();
    }
    return SecureCrypto.instance;
  }

  // Initialize with biometric-protected key
  async initialize(): Promise<void> {
    try {
      const existingKey = await Keychain.getGenericPassword({
        service: 'com.bitagent.masterkey',
      });

      if (existingKey) {
        this.masterKey = Buffer.from(existingKey.password, 'base64');
      } else {
        // Generate new 256-bit key
        const newKey = getCrypto().getRandomValues(new Uint8Array(32));
        this.masterKey = newKey;
        
        await Keychain.setGenericPassword('master', Buffer.from(newKey).toString('base64'), {
          service: 'com.bitagent.masterkey',
          accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET,
          accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        });
      }
    } catch (error) {
      console.error('Failed to initialize secure storage:', error);
      throw error;
    }
  }

  // AES-256-GCM encryption
  async encrypt(plaintext: string): Promise<{ ciphertext: string; iv: string; tag: string }> {
    if (!this.masterKey) {
      throw new Error('SecureCrypto not initialized');
    }

    const iv = getCrypto().getRandomValues(new Uint8Array(12));
    const encoder = new TextEncoder();
    const data = encoder.encode(plaintext);

    const cryptoKey = await getCrypto().subtle.importKey(
      'raw',
      this.masterKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );

    const encrypted = await getCrypto().subtle.encrypt(
      { name: 'AES-GCM', iv },
      cryptoKey,
      data
    );

    const encryptedArray = new Uint8Array(encrypted);
    const tag = encryptedArray.slice(-16);
    const ciphertext = encryptedArray.slice(0, -16);

    return {
      ciphertext: Buffer.from(ciphertext).toString('base64'),
      iv: Buffer.from(iv).toString('base64'),
      tag: Buffer.from(tag).toString('base64'),
    };
  }

  // AES-256-GCM decryption
  async decrypt(ciphertext: string, iv: string, tag: string): Promise<string> {
    if (!this.masterKey) {
      throw new Error('SecureCrypto not initialized');
    }

    const ivBytes = Buffer.from(iv, 'base64');
    const tagBytes = Buffer.from(tag, 'base64');
    const cipherBytes = Buffer.from(ciphertext, 'base64');

    const combined = new Uint8Array(cipherBytes.length + tagBytes.length);
    combined.set(cipherBytes);
    combined.set(tagBytes, cipherBytes.length);

    const cryptoKey = await getCrypto().subtle.importKey(
      'raw',
      this.masterKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    const decrypted = await getCrypto().subtle.decrypt(
      { name: 'AES-GCM', iv: ivBytes },
      cryptoKey,
      combined
    );

    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  }

  // Secure storage for chat history
  async storeChatHistory(chatId: string, messages: any[]): Promise<void> {
    const encrypted = await this.encrypt(JSON.stringify(messages));
    await EncryptedStorage.setItem(
      `chat_${chatId}`,
      JSON.stringify(encrypted)
    );
  }

  async retrieveChatHistory(chatId: string): Promise<any[]> {
    const stored = await EncryptedStorage.getItem(`chat_${chatId}`);
    if (!stored) return [];
    
    const { ciphertext, iv, tag } = JSON.parse(stored);
    const decrypted = await this.decrypt(ciphertext, iv, tag);
    return JSON.parse(decrypted);
  }

  // Clear all data
  async clearAllData(): Promise<void> {
    await EncryptedStorage.clear();
    await Keychain.resetGenericPassword({ service: 'com.bitagent.masterkey' });
    this.masterKey = null;
  }
}

export default SecureCrypto.getInstance();