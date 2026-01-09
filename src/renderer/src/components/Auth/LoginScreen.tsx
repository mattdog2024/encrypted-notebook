import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import Button from '../Common/Button';
import Input from '../Common/Input';

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(3);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTime, setLockTime] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await window.electronAPI.auth.verifyPassword(password);
      
      if (result.success) {
        onLoginSuccess();
      } else {
        const newAttempts = attempts - 1;
        setAttempts(newAttempts);
        
        if (newAttempts === 0) {
          setIsLocked(true);
          setLockTime(30);
          setError('密码错误次数过多，已锁定30秒');
          
          // 倒计时
          const interval = setInterval(() => {
            setLockTime((prev) => {
              if (prev <= 1) {
                clearInterval(interval);
                setIsLocked(false);
                setAttempts(3);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        } else {
          setError(`密码错误，剩余尝试次数: ${newAttempts}`);
        }
      }
    } catch (err) {
      setError('登录失败，请重试');
    } finally {
      setLoading(false);
      setPassword('');
    }
  };

  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="w-full max-w-md p-8 bg-surface rounded-large shadow-large">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 mb-4 bg-primary rounded-full flex items-center justify-center">
            <Lock size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary">加密随身记事本</h1>
          <p className="mt-2 text-sm text-text-secondary">请输入密码解锁</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="password"
            placeholder="请输入密码"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error}
            disabled={isLocked || loading}
          />

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={isLocked || loading || !password}
          >
            {isLocked ? `锁定中 (${lockTime}秒)` : loading ? '验证中...' : '解锁'}
          </Button>

          {!isLocked && attempts < 3 && (
            <p className="text-sm text-center text-text-secondary">
              剩余尝试次数: {attempts}
            </p>
          )}
        </form>
      </div>
    </div>
  );
};

export default LoginScreen;
