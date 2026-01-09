import React, { useState } from 'react';
import { Lock, Check, X } from 'lucide-react';
import Button from '../Common/Button';
import Input from '../Common/Input';

interface PasswordSetupProps {
  onSetupComplete: () => void;
}

const PasswordSetup: React.FC<PasswordSetupProps> = ({ onSetupComplete }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordRequirements = [
    { label: '至少8个字符', test: (pwd: string) => pwd.length >= 8 },
  ];

  const isPasswordValid = passwordRequirements.every((req) => req.test(password));
  const passwordsMatch = password === confirmPassword && confirmPassword !== '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isPasswordValid) {
      setError('密码不符合要求');
      return;
    }

    if (!passwordsMatch) {
      setError('两次输入的密码不一致');
      return;
    }

    setLoading(true);

    try {
      const result = await window.electronAPI.auth.createPassword(password);
      
      if (result.success) {
        onSetupComplete();
      } else {
        setError(result.error || '密码设置失败');
      }
    } catch (err) {
      setError('密码设置失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="w-full max-w-md p-8 bg-surface rounded-large shadow-large">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 mb-4 bg-primary rounded-full flex items-center justify-center">
            <Lock size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary">欢迎使用</h1>
          <p className="mt-2 text-sm text-text-secondary text-center">
            首次使用，请设置主密码保护您的笔记
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="password"
            label="设置密码"
            placeholder="请输入密码"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
          />

          <div className="space-y-2">
            {passwordRequirements.map((req, index) => (
              <div key={index} className="flex items-center gap-2 text-sm">
                {req.test(password) ? (
                  <Check size={16} className="text-success" />
                ) : (
                  <X size={16} className="text-text-disabled" />
                )}
                <span className={req.test(password) ? 'text-success' : 'text-text-secondary'}>
                  {req.label}
                </span>
              </div>
            ))}
          </div>

          <Input
            type="password"
            label="确认密码"
            placeholder="请再次输入密码"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={error}
            disabled={loading}
          />

          {confirmPassword && (
            <div className="flex items-center gap-2 text-sm">
              {passwordsMatch ? (
                <>
                  <Check size={16} className="text-success" />
                  <span className="text-success">密码匹配</span>
                </>
              ) : (
                <>
                  <X size={16} className="text-error" />
                  <span className="text-error">密码不匹配</span>
                </>
              )}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={!isPasswordValid || !passwordsMatch || loading}
          >
            {loading ? '设置中...' : '完成设置'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default PasswordSetup;
