import { PasswordService } from '../password-service';
import { EncryptionEngine } from '../encryption-engine';
import { DatabaseService } from '../database-service';
import { tmpdir } from 'os';
import { join } from 'path';
import { unlinkSync, existsSync } from 'fs';

describe('PasswordService', () => {
  let passwordService: PasswordService;
  let encryptionEngine: EncryptionEngine;
  let databaseService: DatabaseService;
  let testDbPath: string;

  beforeEach(() => {
    // Create a temporary database for testing
    testDbPath = join(tmpdir(), `test-password-${Date.now()}.db`);
    encryptionEngine = new EncryptionEngine();
    databaseService = new DatabaseService(testDbPath);
    passwordService = new PasswordService(encryptionEngine, databaseService);

    // Set up initial user config
    const salt = encryptionEngine.generateSalt();
    const passwordHash = encryptionEngine.hashPassword('initialPassword123', salt);
    databaseService.saveUserConfig({
      passwordHash,
      salt,
      kdfAlgorithm: 'pbkdf2-sha256' as const,
      kdfIterations: EncryptionEngine.DEFAULT_KDF_OPTIONS.iterations,
      kdfVersion: EncryptionEngine.DEFAULT_KDF_OPTIONS.version,
      failedAttempts: 0,
      lockUntil: null
    });
  });

  afterEach(() => {
    databaseService.close();
    if (existsSync(testDbPath)) {
      unlinkSync(testDbPath);
    }
  });

  describe('Password Verification', () => {
    it('should verify correct password', () => {
      const isValid = passwordService.verifyPassword('initialPassword123');
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', () => {
      const isValid = passwordService.verifyPassword('wrongPassword');
      expect(isValid).toBe(false);
    });

    it('should return false when no user config exists', () => {
      // Create a new database without user config
      const emptyDbPath = join(tmpdir(), `test-empty-${Date.now()}.db`);
      const emptyDb = new DatabaseService(emptyDbPath);
      const emptyPasswordService = new PasswordService(encryptionEngine, emptyDb);

      const isValid = emptyPasswordService.verifyPassword('anyPassword');
      expect(isValid).toBe(false);

      emptyDb.close();
      if (existsSync(emptyDbPath)) {
        unlinkSync(emptyDbPath);
      }
    });
  });

  describe('Password Change', () => {
    it('should successfully change password', () => {
      const oldPassword = 'initialPassword123';
      const newPassword = 'newPassword456';

      // Create some notes with the old password
      const config = databaseService.getUserConfig()!;
      const oldKey = encryptionEngine.deriveKey(oldPassword, config.salt);

      const note1Content = 'First note content';
      const note2Content = 'Second note content';

      const encrypted1 = encryptionEngine.encrypt(note1Content, oldKey);
      const encrypted2 = encryptionEngine.encrypt(note2Content, oldKey);

      const note1 = databaseService.createNote(
        { title: 'Note 1', content: note1Content, categoryId: null },
        encrypted1
      );
      const note2 = databaseService.createNote(
        { title: 'Note 2', content: note2Content, categoryId: null },
        encrypted2
      );

      // Change password
      passwordService.changePassword(oldPassword, newPassword);

      // Verify new password works
      expect(passwordService.verifyPassword(newPassword)).toBe(true);
      expect(passwordService.verifyPassword(oldPassword)).toBe(false);

      // Verify notes can be decrypted with new password
      const newConfig = databaseService.getUserConfig()!;
      const newKey = encryptionEngine.deriveKey(newPassword, newConfig.salt);

      const encryptedNotes = databaseService.getAllNotesEncryptedData();
      expect(encryptedNotes).toHaveLength(2);

      const decrypted1 = encryptionEngine.decrypt(encryptedNotes[0].encryptedData, newKey);
      const decrypted2 = encryptionEngine.decrypt(encryptedNotes[1].encryptedData, newKey);

      // Content should match original (order might differ)
      const decryptedContents = [decrypted1, decrypted2].sort();
      const originalContents = [note1Content, note2Content].sort();
      expect(decryptedContents).toEqual(originalContents);
    });

    it('should reject weak new password', () => {
      const oldPassword = 'initialPassword123';
      const weakPassword = 'weak';

      expect(() => {
        passwordService.changePassword(oldPassword, weakPassword);
      }).toThrow('New password must be at least 8 characters long');

      // Old password should still work
      expect(passwordService.verifyPassword(oldPassword)).toBe(true);
    });

    it('should reject incorrect old password', () => {
      const wrongOldPassword = 'wrongPassword';
      const newPassword = 'newPassword456';

      expect(() => {
        passwordService.changePassword(wrongOldPassword, newPassword);
      }).toThrow('Old password is incorrect');

      // Original password should still work
      expect(passwordService.verifyPassword('initialPassword123')).toBe(true);
    });

    it('should rollback on failure', () => {
      const oldPassword = 'initialPassword123';
      const newPassword = 'newPassword456';

      // Create a note
      const config = databaseService.getUserConfig()!;
      const oldKey = encryptionEngine.deriveKey(oldPassword, config.salt);
      const noteContent = 'Test note';
      const encrypted = encryptionEngine.encrypt(noteContent, oldKey);

      databaseService.createNote(
        { title: 'Test Note', content: noteContent, categoryId: null },
        encrypted
      );

      // Mock a failure by closing the database connection temporarily
      // This is a simplified test - in real scenarios, failures could happen during re-encryption
      const originalGetAllNotesEncryptedData = databaseService.getAllNotesEncryptedData.bind(databaseService);
      
      // Temporarily replace method to simulate failure
      databaseService.getAllNotesEncryptedData = () => {
        throw new Error('Simulated database error');
      };

      expect(() => {
        passwordService.changePassword(oldPassword, newPassword);
      }).toThrow();

      // Restore original method
      databaseService.getAllNotesEncryptedData = originalGetAllNotesEncryptedData;

      // Old password should still work
      expect(passwordService.verifyPassword(oldPassword)).toBe(true);
      expect(passwordService.verifyPassword(newPassword)).toBe(false);

      // Note should still be decryptable with old password
      const encryptedNotes = databaseService.getAllNotesEncryptedData();
      const decrypted = encryptionEngine.decrypt(encryptedNotes[0].encryptedData, oldKey);
      expect(decrypted).toBe(noteContent);
    });

    it('should handle password change with no notes', () => {
      const oldPassword = 'initialPassword123';
      const newPassword = 'newPassword456';

      // Change password with no notes
      passwordService.changePassword(oldPassword, newPassword);

      // Verify new password works
      expect(passwordService.verifyPassword(newPassword)).toBe(true);
      expect(passwordService.verifyPassword(oldPassword)).toBe(false);
    });

    it('should handle password change with many notes', () => {
      const oldPassword = 'initialPassword123';
      const newPassword = 'newPassword456';

      // Create multiple notes
      const config = databaseService.getUserConfig()!;
      const oldKey = encryptionEngine.deriveKey(oldPassword, config.salt);

      const noteContents: string[] = [];
      for (let i = 0; i < 10; i++) {
        const content = `Note content ${i}`;
        noteContents.push(content);
        const encrypted = encryptionEngine.encrypt(content, oldKey);
        databaseService.createNote(
          { title: `Note ${i}`, content, categoryId: null },
          encrypted
        );
      }

      // Change password
      passwordService.changePassword(oldPassword, newPassword);

      // Verify all notes can be decrypted with new password
      const newConfig = databaseService.getUserConfig()!;
      const newKey = encryptionEngine.deriveKey(newPassword, newConfig.salt);

      const encryptedNotes = databaseService.getAllNotesEncryptedData();
      expect(encryptedNotes).toHaveLength(10);

      const decryptedContents = encryptedNotes.map(note =>
        encryptionEngine.decrypt(note.encryptedData, newKey)
      );

      // All original contents should be present
      noteContents.forEach(content => {
        expect(decryptedContents).toContain(content);
      });
    });
  });
});
