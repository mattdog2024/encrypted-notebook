import { pbkdf2Sync, randomBytes, createCipheriv, createDecipheriv, timingSafeEqual } from 'crypto';

/**
 * 加密数据结构
 */
export interface EncryptedData {
  ciphertext: string;  // Base64 编码的密文
  iv: string;          // Base64 编码的初始化向量
  authTag: string;     // Base64 编码的认证标签
}

export interface KdfOptions {
  algorithm: 'pbkdf2-sha256';
  iterations: number;
  version: number;
}

/**
 * 加密引擎类
 * 负责密码哈希、密钥派生、数据加密和解密
 */
export class EncryptionEngine {
  static readonly DEFAULT_KDF_OPTIONS: KdfOptions = {
    algorithm: 'pbkdf2-sha256',
    iterations: 310000,
    version: 2
  };

  private static readonly KEY_LENGTH = 32; // 256 bits for AES-256
  private static readonly SALT_LENGTH = 32;
  private static readonly IV_LENGTH = 16;
  private static readonly ALGORITHM = 'aes-256-gcm';

  /**
   * 生成随机盐值
   * @returns Base64 编码的盐值
   */
  generateSalt(): string {
    return randomBytes(EncryptionEngine.SALT_LENGTH).toString('base64');
  }

  /**
   * 使用 PBKDF2 算法对密码进行哈希
   * @param password 原始密码
   * @param salt 盐值（Base64 编码）
   * @param iterations PBKDF2 迭代次数；默认使用当前安全参数
   * @returns Base64 编码的密码哈希
   */
  hashPassword(
    password: string,
    salt: string,
    iterations = EncryptionEngine.DEFAULT_KDF_OPTIONS.iterations
  ): string {
    const saltBuffer = Buffer.from(salt, 'base64');
    const hash = pbkdf2Sync(
      password,
      saltBuffer,
      iterations,
      EncryptionEngine.KEY_LENGTH,
      'sha256'
    );
    return hash.toString('base64');
  }

  /**
   * 验证密码是否正确
   * @param password 待验证的密码
   * @param hash 存储的密码哈希（Base64 编码）
   * @param salt 盐值（Base64 编码）
   * @param iterations 存储该哈希时使用的 PBKDF2 迭代次数
   * @returns 密码是否匹配
   */
  verifyPassword(
    password: string,
    hash: string,
    salt: string,
    iterations = EncryptionEngine.DEFAULT_KDF_OPTIONS.iterations
  ): boolean {
    const computedHash = Buffer.from(this.hashPassword(password, salt, iterations), 'base64');
    const storedHash = Buffer.from(hash, 'base64');

    if (computedHash.length !== storedHash.length) {
      return false;
    }

    return timingSafeEqual(computedHash, storedHash);
  }

  /**
   * 从密码派生加密密钥
   * 使用 PBKDF2 算法派生 AES-256 密钥
   * @param password 用户密码
   * @param salt 盐值（Base64 编码）
   * @param iterations PBKDF2 迭代次数；必须与创建/验证配置一致
   * @returns 派生的密钥 Buffer
   */
  deriveKey(
    password: string,
    salt: string,
    iterations = EncryptionEngine.DEFAULT_KDF_OPTIONS.iterations
  ): Buffer {
    const saltBuffer = Buffer.from(salt, 'base64');
    return pbkdf2Sync(
      password,
      saltBuffer,
      iterations,
      EncryptionEngine.KEY_LENGTH,
      'sha256'
    );
  }

  /**
   * 加密数据
   * 使用 AES-256-GCM 算法加密
   * @param plaintext 明文内容
   * @param key 加密密钥
   * @returns 加密数据对象
   */
  encrypt(plaintext: string, key: Buffer): EncryptedData {
    // 生成唯一的 IV
    const iv = randomBytes(EncryptionEngine.IV_LENGTH);
    
    // 创建加密器
    const cipher = createCipheriv(EncryptionEngine.ALGORITHM, key, iv);
    
    // 加密数据
    let ciphertext = cipher.update(plaintext, 'utf8', 'base64');
    ciphertext += cipher.final('base64');
    
    // 获取认证标签
    const authTag = cipher.getAuthTag();
    
    return {
      ciphertext,
      iv: iv.toString('base64'),
      authTag: authTag.toString('base64')
    };
  }

  /**
   * 解密数据
   * 使用 AES-256-GCM 算法解密
   * @param encryptedData 加密数据对象
   * @param key 解密密钥
   * @returns 明文内容
   */
  decrypt(encryptedData: EncryptedData, key: Buffer): string {
    // 解码 Base64 数据
    const iv = Buffer.from(encryptedData.iv, 'base64');
    const authTag = Buffer.from(encryptedData.authTag, 'base64');
    
    // 创建解密器
    const decipher = createDecipheriv(EncryptionEngine.ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    
    // 解密数据
    let plaintext = decipher.update(encryptedData.ciphertext, 'base64', 'utf8');
    plaintext += decipher.final('utf8');
    
    return plaintext;
  }

  /**
   * 重新加密所有笔记（用于密码修改）
   * @param encryptedNotes 加密的笔记数组（包含加密数据）
   * @param oldKey 旧密钥
   * @param newKey 新密钥
   * @returns 使用新密钥重新加密的笔记数据数组
   */
  reEncryptAll(
    encryptedNotes: Array<{ id: string; encryptedData: EncryptedData }>,
    oldKey: Buffer,
    newKey: Buffer
  ): Array<{ id: string; encryptedData: EncryptedData; plaintext: string }> {
    const reEncryptedNotes: Array<{ id: string; encryptedData: EncryptedData; plaintext: string }> = [];

    for (const note of encryptedNotes) {
      try {
        // 使用旧密钥解密
        const plaintext = this.decrypt(note.encryptedData, oldKey);
        
        // 使用新密钥加密
        const newEncryptedData = this.encrypt(plaintext, newKey);
        
        reEncryptedNotes.push({
          id: note.id,
          encryptedData: newEncryptedData,
          plaintext
        });
      } catch (error) {
        // 如果任何笔记解密失败，抛出错误以触发回滚
        throw new Error(`Failed to re-encrypt note ${note.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return reEncryptedNotes;
  }
}
