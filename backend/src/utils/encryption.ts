import crypto from 'crypto';
import { config } from '../config/index.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 12 bytes recommended for GCM
const AUTH_TAG_LENGTH = 16; // 16 bytes auth tag

/**
 * Derives a 32-byte Buffer from the configured hex key or throws if invalid
 */
const getEncryptionKey = (): Buffer => {
  const hexKey = config.encryption.key;
  if (!hexKey || hexKey.length !== 64) {
    throw new Error('Invalid ENCRYPTION_KEY: Must be a 64-character hex string (32 bytes).');
  }
  return Buffer.from(hexKey, 'hex');
};

export interface EncryptedPayload {
  iv: string;         // Hex encoded IV
  authTag: string;    // Hex encoded Auth Tag
  encryptedData: string; // Hex encoded ciphertext
}

/**
 * Encrypts a plaintext string using AES-256-GCM
 * Returns a serialized string format: `iv:authTag:encryptedData` (all hex)
 */
export const encrypt = (plainText: string, _customKey?: string): string => {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag().toString('hex');
  const ivHex = iv.toString('hex');

  // Format: iv:authTag:ciphertext
  return `${ivHex}:${authTag}:${encrypted}`;
};

/**
 * Decrypts a ciphertext string created by `encrypt`
 */
export const decrypt = (serializedPayload: string, _customKey?: string): string => {
  const parts = serializedPayload.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format. Expected "iv:authTag:ciphertext".');
  }

  const [ivHex, authTagHex, encryptedData] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
};

/**
 * Encrypts any JSON-serializable object
 */
export const encryptObject = <T = unknown>(obj: T): string => {
  const jsonString = JSON.stringify(obj);
  return encrypt(jsonString);
};

/**
 * Decrypts a payload and parses it as a JSON object
 */
export const decryptObject = <T = unknown>(serializedPayload: string): T => {
  const decryptedString = decrypt(serializedPayload);
  return JSON.parse(decryptedString) as T;
};

