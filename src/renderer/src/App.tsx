import React, { useState, useEffect } from 'react';
import LoginScreen from './components/Auth/LoginScreen';
import PasswordSetup from './components/Auth/PasswordSetup';
import MainLayout from './components/Layout/MainLayout';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkLoginStatus();
  }, []);

  const checkLoginStatus = async () => {
    try {
      const status = await window.electronAPI.auth.getLoginStatus();
      setNeedsSetup(status.needsSetup);
      setIsLoggedIn(status.isLoggedIn);
    } catch (error) {
      console.error('Failed to check login status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
  };

  const handleSetupComplete = () => {
    setNeedsSetup(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-text-secondary">加载中...</div>
      </div>
    );
  }

  if (needsSetup) {
    return <PasswordSetup onSetupComplete={handleSetupComplete} />;
  }

  if (!isLoggedIn) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return <MainLayout />;
}

export default App;
