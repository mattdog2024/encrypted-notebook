import React, { useState } from 'react';
import { X, Lock, Check } from 'lucide-react';
import Button from '../Common/Button';
import Input from '../Common/Input';

interface ChangePasswordModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ onClose, onSuccess }) => {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordRequirements = [
    { label: '至少8个字符', test: (pwd: string) => pwd.length >= 8 },
  ];

  const isPasswordValid = passwordRequirements.every((req) => req.test(newPassword));
  const passwordsMatch = newPassword === confirmPassword && confirmPassword !== '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!oldPassword) {
      setError('请输入当前密码');
      return;
    }

    if (!isPasswordValid) {
      setError('新密码不符合要求');
      return;
    }

    if (!passwordsMatch) {
      setError('两次输入的新密码不一致');
      return;
    }

    setLoading(true);

    try {
      const result = await window.electronAPI.auth.changePassword(oldPassword, newPassword);
      
      if (result.success) {
        alert('密码修改成功！');
        onSuccess();
        onClose();
      } else {
        setError(result.error || '密码修改失败');
      }
    } catch (err) {
      setError('密码修改失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-surface rounded-large shadow-large w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
              <Lock size={20} className="text-white" />
            </div>
            <h2 className="text-xl font-semibold text-text-primary">修改密码</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-text-secondary hover:text-text-primary rounded transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="password"
            label="当前密码"
            placeholder="请输入当前密码"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            disabled={loading}
          />

          <div className="border-t border-border pt-4">
            <Input
              type="password"
              label="新密码"
              placeholder="请输入新密码"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={loading}
            />

            <div className="mt-2 space-y-2">
              {passwordRequirements.map((req, index) => (
                <div key={index} className="flex items-center gap-2 text-sm">
                  {req.test(newPassword) ? (
                    <Check size={16} className="text-success" />
                  ) : (
                    <X size={16} className="text-text-disabled" />
                  )}
                  <span className={req.test(newPassword) ? 'text-success' : 'text-text-secondary'}>
                    {req.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <Input
            type="password"
            label="确认新密码"
            placeholder="请再次输入新密码"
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

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="flex-1"
              disabled={loading}
            >
              取消
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="flex-1"
              disabled={!oldPassword || !isPasswordValid || !passwordsMatch || loading}
            >
              {loading ? '修改中...' : '确认修改'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
