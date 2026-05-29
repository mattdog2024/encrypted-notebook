import { EncryptionEngine } from './encryption-engine';
import { DatabaseService } from './database-service';

/**
 * 密码服务类
 * 负责密码修改和验证流程
 */
export class PasswordService {
  constructor(
    private encryptionEngine: EncryptionEngine,
    private databaseService: DatabaseService
  ) {}

  /**
   * 修改主密码
   * 验证旧密码，使用新密码重新加密所有笔记
   * 如果过程中发生错误，会自动回滚所有更改
   * 
   * @param oldPassword 旧密码
   * @param newPassword 新密码
   * @throws 如果旧密码验证失败、新密码不符合要求或重新加密失败
   */
  changePassword(oldPassword: string, newPassword: string): void {
    // 验证新密码强度
    if (newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters long');
    }

    // 获取用户配置
    const config = this.databaseService.getUserConfig();
    if (!config) {
      throw new Error('User configuration not found');
    }

    // 验证旧密码，必须使用该配置创建时保存的 KDF 参数
    const isOldPasswordValid = this.encryptionEngine.verifyPassword(
      oldPassword,
      config.passwordHash,
      config.salt,
      config.kdfIterations
    );

    if (!isOldPasswordValid) {
      throw new Error('Old password is incorrect');
    }

    try {
      const newKdfOptions = EncryptionEngine.DEFAULT_KDF_OPTIONS;

      // 派生旧密钥和新密钥
      const oldKey = this.encryptionEngine.deriveKey(oldPassword, config.salt, config.kdfIterations);
      const newSalt = this.encryptionEngine.generateSalt();
      const newKey = this.encryptionEngine.deriveKey(newPassword, newSalt, newKdfOptions.iterations);

      // 获取所有笔记的加密数据
      const encryptedNotes = this.databaseService.getAllNotesEncryptedData();

      // 重新加密所有笔记
      const reEncryptedNotes = this.encryptionEngine.reEncryptAll(
        encryptedNotes,
        oldKey,
        newKey
      );

      // 生成新密码哈希
      const newPasswordHash = this.encryptionEngine.hashPassword(newPassword, newSalt, newKdfOptions.iterations);

      // 在数据库事务中更新密码和所有笔记
      // 如果失败会自动回滚
      this.databaseService.changePassword(
        config.passwordHash,
        newPasswordHash,
        newSalt,
        newKdfOptions.iterations,
        newKdfOptions.version,
        reEncryptedNotes
      );
    } catch (error) {
      // 重新抛出错误，确保调用者知道密码修改失败
      throw new Error(
        `Password change failed and has been rolled back: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
    }
  }

  /**
   * 验证密码
   * @param password 待验证的密码
   * @returns 密码是否正确
   */
  verifyPassword(password: string): boolean {
    const config = this.databaseService.getUserConfig();
    if (!config) {
      return false;
    }

    return this.encryptionEngine.verifyPassword(
      password,
      config.passwordHash,
      config.salt,
      config.kdfIterations
    );
  }
}
