import React, { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Lock, ArrowRight, ShieldCheck } from 'lucide-react';
import { shakeElement } from '../../animations/gsapUtils';

const SessionLockModal = () => {
  const { user, isLocked, unlockSession, logout } = useAuth();
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const boxRef = useRef(null);

  if (!isLocked) return null;

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!password) return;
    setIsLoading(true);
    setError('');

    const success = await unlockSession(password);
    setIsLoading(false);
    if (success) {
      setPassword('');
    } else {
      setError('Incorrect password. Please try again.');
      shakeElement(boxRef.current);
    }
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div
        ref={boxRef}
        className="w-full max-w-sm bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#22283A] rounded-3xl p-8 shadow-2xl text-center"
      >
        <div className="w-16 h-16 rounded-2xl bg-black dark:bg-white text-white dark:text-black flex items-center justify-center mx-auto mb-5 shadow-lg">
          <Lock className="w-8 h-8" />
        </div>

        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
          Session Locked
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
          Logged in as <span className="font-semibold text-gray-800 dark:text-gray-200">{user?.name}</span>
        </p>

        <form onSubmit={handleUnlock} className="space-y-4">
          <div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password to unlock"
              autoFocus
              className="w-full px-4 py-3 text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white transition-all"
            />
            {error && <p className="text-xs text-rose-500 mt-2">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 bg-black dark:bg-white text-white dark:text-black font-semibold rounded-xl text-sm hover:opacity-90 transition-opacity flex items-center justify-center space-x-2"
          >
            <span>{isLoading ? 'Verifying...' : 'Unlock Session'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-800">
          <button
            type="button"
            onClick={logout}
            className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
          >
            Or log out of this account
          </button>
        </div>
      </div>
    </div>
  );
};

export default SessionLockModal;
