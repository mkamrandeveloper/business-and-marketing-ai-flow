// tests/unit/crypto.test.ts
import { encrypt, decrypt, encryptCredentials, decryptCredentials, generateEncryptionKey, hashWebhookSecret, verifyWebhookSignature } from '../../src/lib/crypto';

describe('Crypto Utilities', () => {
  beforeAll(() => {
    // Set a valid 32-byte (64 hex chars) test key
    process.env.ENCRYPTION_KEY = 'a'.repeat(64);
  });

  describe('encrypt() / decrypt()', () => {
    it('should encrypt and decrypt a string correctly', () => {
      const plaintext = 'Hello, AIFlow!';
      const encrypted = encrypt(plaintext);
      expect(encrypted).not.toBe(plaintext);
      expect(typeof encrypted).toBe('string');
      const decrypted = decrypt(encrypted);
      expect(decrypted).toBe(plaintext);
    });

    it('should produce different ciphertext for the same input (random IV)', () => {
      const plaintext = 'same input';
      const enc1 = encrypt(plaintext);
      const enc2 = encrypt(plaintext);
      expect(enc1).not.toBe(enc2);
    });

    it('should handle long strings', () => {
      const long = 'x'.repeat(10000);
      expect(decrypt(encrypt(long))).toBe(long);
    });

    it('should handle JSON strings', () => {
      const json = JSON.stringify({ apiKey: 'sk-test-123', secret: 'mysecret', nested: { value: 42 } });
      expect(decrypt(encrypt(json))).toBe(json);
    });
  });

  describe('encryptCredentials() / decryptCredentials()', () => {
    it('should roundtrip credential objects correctly', () => {
      const creds = { apiKey: 'sk-openai-test', org: 'org-123', model: 'gpt-4' };
      const encrypted = encryptCredentials(creds);
      const decrypted = decryptCredentials<typeof creds>(encrypted);
      expect(decrypted).toEqual(creds);
    });
  });

  describe('generateEncryptionKey()', () => {
    it('should generate a 64 char hex string', () => {
      const key = generateEncryptionKey();
      expect(key).toHaveLength(64);
      expect(/^[0-9a-f]+$/.test(key)).toBe(true);
    });
  });

  describe('hashWebhookSecret() / verifyWebhookSignature()', () => {
    const payload = '{"event":"test","data":{"id":1}}';
    const secret = 'whsec_test_secret_123';

    it('should generate consistent HMAC signatures', () => {
      const sig1 = hashWebhookSecret(payload, secret);
      const sig2 = hashWebhookSecret(payload, secret);
      expect(sig1).toBe(sig2);
      expect(sig1).toHaveLength(64);
    });

    it('should verify correct signatures', () => {
      const sig = hashWebhookSecret(payload, secret);
      expect(verifyWebhookSignature(payload, sig, secret)).toBe(true);
    });

    it('should reject incorrect signatures', () => {
      expect(verifyWebhookSignature(payload, 'a'.repeat(64), secret)).toBe(false);
    });

    it('should reject signatures for tampered payloads', () => {
      const sig = hashWebhookSecret(payload, secret);
      expect(verifyWebhookSignature('tampered payload', sig, secret)).toBe(false);
    });
  });
});
