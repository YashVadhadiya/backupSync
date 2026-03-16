import crypto from 'crypto';
import config from '../../config/constants.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

function getKey() {
  const masterKey = config.security.vaultMasterKey;
  if (!masterKey || masterKey.length < 32) {
    throw new Error('VAULT_MASTER_KEY must be at least 32 characters');
  }
  return masterKey.slice(0, 32);
}

export function encrypt(plaintext) {
  if (typeof plaintext === 'object') {
    plaintext = JSON.stringify(plaintext);
  }
  
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = getKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(plaintext, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  
  const authTag = cipher.getAuthTag();
  
  return iv.toString('base64') + ':' + authTag.toString('base64') + ':' + encrypted;
}

export function decrypt(encryptedData) {
  const parts = encryptedData.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted data format');
  }
  
  const iv = Buffer.from(parts[0], 'base64');
  const authTag = Buffer.from(parts[1], 'base64');
  const encrypted = parts[2];
  
  const key = getKey();
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted, 'base64', 'utf8');
  decrypted += decipher.final('utf8');
  
  try {
    return JSON.parse(decrypted);
  } catch {
    return decrypted;
  }
}

export function hashApiKey(apiKey) {
  return crypto.createHash('sha256').update(apiKey).digest('hex');
}

export function generateApiKey() {
  return 'sk_live_' + crypto.randomBytes(24).toString('hex');
}

export function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}
