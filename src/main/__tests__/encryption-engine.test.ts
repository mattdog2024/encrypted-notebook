import { EncryptionEngine } from '../encryption-engine';

describe('EncryptionEngine', () => {
  let engine: EncryptionEngine;

  beforeEach(() => {
    engine = new EncryptionEngine();
  });

  describe('Password Hashing and Verification', () => {
    it('should generate a salt', () => {
      const salt = engine.generateSalt();
      expect(salt).toBeDefined();
      expect(typeof salt).toBe('string');
      expect(salt.length).toBeGreaterThan(0);
    });

    it('should hash a password', () => {
      const password = 'testPassword123';
      const salt = engine.generateSalt();
      const hash = engine.hashPassword(password, salt);
      
      expect(hash).toBeDefined();
      expect(typeof hash).toBe('string');
      expect(hash.length).toBeGreaterThan(0);
    });

    it('should verify correct password', () => {
      const password = 'testPassword123';
      const salt = engine.generateSalt();
      const hash = engine.hashPassword(password, salt);
      
      const isValid = engine.verifyPassword(password, hash, salt);
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', () => {
      const password = 'testPassword123';
      const wrongPassword = 'wrongPassword456';
      const salt = engine.generateSalt();
      const hash = engine.hashPassword(password, salt);
      
      const isValid = engine.verifyPassword(wrongPassword, hash, salt);
      expect(isValid).toBe(false);
    });
  });

  describe('Key Derivation', () => {
    it('should derive a key from password', () => {
      const password = 'testPassword123';
      const salt = engine.generateSalt();
      const key = engine.deriveKey(password, salt);
      
      expect(key).toBeDefined();
      expect(Buffer.isBuffer(key)).toBe(true);
      expect(key.length).toBe(32); // 256 bits
    });

    it('should derive same key for same password and salt', () => {
      const password = 'testPassword123';
      const salt = engine.generateSalt();
      
      const key1 = engine.deriveKey(password, salt);
      const key2 = engine.deriveKey(password, salt);
      
      expect(key1.equals(key2)).toBe(true);
    });

    it('should derive different keys for different passwords', () => {
      const password1 = 'testPassword123';
      const password2 = 'differentPassword456';
      const salt = engine.generateSalt();
      
      const key1 = engine.deriveKey(password1, salt);
      const key2 = engine.deriveKey(password2, salt);
      
      expect(key1.equals(key2)).toBe(false);
    });
  });

  describe('Encryption and Decryption', () => {
    it('should encrypt and decrypt data correctly', () => {
      const plaintext = 'This is a secret message';
      const password = 'testPassword123';
      const salt = engine.generateSalt();
      const key = engine.deriveKey(password, salt);
      
      const encrypted = engine.encrypt(plaintext, key);
      const decrypted = engine.decrypt(encrypted, key);
      
      expect(decrypted).toBe(plaintext);
    });

    it('should generate unique IVs for each encryption', () => {
      const plaintext = 'This is a secret message';
      const password = 'testPassword123';
      const salt = engine.generateSalt();
      const key = engine.deriveKey(password, salt);
      
      const encrypted1 = engine.encrypt(plaintext, key);
      const encrypted2 = engine.encrypt(plaintext, key);
      
      expect(encrypted1.iv).not.toBe(encrypted2.iv);
      expect(encrypted1.ciphertext).not.toBe(encrypted2.ciphertext);
    });

    it('should produce different ciphertext for same plaintext with different keys', () => {
      const plaintext = 'This is a secret message';
      const password1 = 'password1';
      const password2 = 'password2';
      const salt = engine.generateSalt();
      
      const key1 = engine.deriveKey(password1, salt);
      const key2 = engine.deriveKey(password2, salt);
      
      const encrypted1 = engine.encrypt(plaintext, key1);
      const encrypted2 = engine.encrypt(plaintext, key2);
      
      expect(encrypted1.ciphertext).not.toBe(encrypted2.ciphertext);
    });

    it('should fail to decrypt with wrong key', () => {
      const plaintext = 'This is a secret message';
      const password1 = 'correctPassword';
      const password2 = 'wrongPassword';
      const salt = engine.generateSalt();
      
      const key1 = engine.deriveKey(password1, salt);
      const key2 = engine.deriveKey(password2, salt);
      
      const encrypted = engine.encrypt(plaintext, key1);
      
      expect(() => {
        engine.decrypt(encrypted, key2);
      }).toThrow();
    });

    it('should handle empty string encryption', () => {
      const plaintext = '';
      const password = 'testPassword123';
      const salt = engine.generateSalt();
      const key = engine.deriveKey(password, salt);
      
      const encrypted = engine.encrypt(plaintext, key);
      const decrypted = engine.decrypt(encrypted, key);
      
      expect(decrypted).toBe(plaintext);
    });

    it('should handle unicode characters', () => {
      const plaintext = '你好世界 🌍 مرحبا';
      const password = 'testPassword123';
      const salt = engine.generateSalt();
      const key = engine.deriveKey(password, salt);
      
      const encrypted = engine.encrypt(plaintext, key);
      const decrypted = engine.decrypt(encrypted, key);
      
      expect(decrypted).toBe(plaintext);
    });
  });

  describe('Re-encryption (Password Change)', () => {
    it('should re-encrypt notes with new key', () => {
      const oldPassword = 'oldPassword123';
      const newPassword = 'newPassword456';
      const salt = engine.generateSalt();
      
      const oldKey = engine.deriveKey(oldPassword, salt);
      const newKey = engine.deriveKey(newPassword, salt);
      
      // Create some encrypted notes
      const notes = [
        { id: '1', plaintext: 'First note content' },
        { id: '2', plaintext: 'Second note content' },
        { id: '3', plaintext: 'Third note content' }
      ];
      
      const encryptedNotes = notes.map(note => ({
        id: note.id,
        encryptedData: engine.encrypt(note.plaintext, oldKey)
      }));
      
      // Re-encrypt with new key
      const reEncrypted = engine.reEncryptAll(encryptedNotes, oldKey, newKey);
      
      // Verify all notes were re-encrypted
      expect(reEncrypted).toHaveLength(notes.length);
      
      // Verify each note can be decrypted with new key and matches original
      reEncrypted.forEach((reEncryptedNote, index) => {
        const decrypted = engine.decrypt(reEncryptedNote.encryptedData, newKey);
        expect(decrypted).toBe(notes[index].plaintext);
        expect(reEncryptedNote.plaintext).toBe(notes[index].plaintext);
      });
    });

    it('should fail re-encryption if old key is wrong', () => {
      const oldPassword = 'oldPassword123';
      const wrongPassword = 'wrongPassword999';
      const newPassword = 'newPassword456';
      const salt = engine.generateSalt();
      
      const oldKey = engine.deriveKey(oldPassword, salt);
      const wrongKey = engine.deriveKey(wrongPassword, salt);
      const newKey = engine.deriveKey(newPassword, salt);
      
      const encryptedNotes = [
        {
          id: '1',
          encryptedData: engine.encrypt('Test content', oldKey)
        }
      ];
      
      // Should throw when trying to decrypt with wrong key
      expect(() => {
        engine.reEncryptAll(encryptedNotes, wrongKey, newKey);
      }).toThrow();
    });

    it('should handle empty notes array', () => {
      const oldPassword = 'oldPassword123';
      const newPassword = 'newPassword456';
      const salt = engine.generateSalt();
      
      const oldKey = engine.deriveKey(oldPassword, salt);
      const newKey = engine.deriveKey(newPassword, salt);
      
      const reEncrypted = engine.reEncryptAll([], oldKey, newKey);
      
      expect(reEncrypted).toHaveLength(0);
    });

    it('should generate new IVs during re-encryption', () => {
      const oldPassword = 'oldPassword123';
      const newPassword = 'newPassword456';
      const salt = engine.generateSalt();
      
      const oldKey = engine.deriveKey(oldPassword, salt);
      const newKey = engine.deriveKey(newPassword, salt);
      
      const originalEncrypted = engine.encrypt('Test content', oldKey);
      const encryptedNotes = [
        {
          id: '1',
          encryptedData: originalEncrypted
        }
      ];
      
      const reEncrypted = engine.reEncryptAll(encryptedNotes, oldKey, newKey);
      
      // IV should be different after re-encryption
      expect(reEncrypted[0].encryptedData.iv).not.toBe(originalEncrypted.iv);
    });
  });
});
