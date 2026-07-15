import { useState } from 'react';
import axios from 'axios';

function Login({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('Staff');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setRole('Staff');
    setError('');
  };

  const toggleMode = () => {
    resetForm();
    setIsRegister((prev) => !prev);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isRegister && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const payload = isRegister
        ? { username, password, role }
        : { username, password };

      const res = await axios.post(endpoint, payload);
      if (res.data.success) {
        onLogin(res.data.data.user, res.data.data.token);
      }
    } catch (err) {
      setError(err.response?.data?.message || (isRegister ? 'Registration failed.' : 'Login failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-warm-50 flex flex-col items-center justify-center p-4">
      {/* Subtle background pattern */}
      <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #102a43 1px, transparent 0)', backgroundSize: '40px 40px' }} />

      <div className="relative w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-navy-900 to-navy-700 shadow-warm-lg mb-4">
            <span className="text-warm-300 font-bold text-xl">R</span>
          </div>
          <h1 className="text-2xl font-bold text-navy-900 tracking-tight">RetailMart</h1>
          <p className="text-navy-400 text-sm mt-1 font-medium">Smart Inventory & Demand Suite</p>
        </div>

        {/* Auth Card */}
        <div className="card-elevated p-8">
          {/* Tab Switcher */}
          <div className="flex mb-6 bg-warm-100 rounded-lg p-1">
            <button
              type="button"
              onClick={() => { if (isRegister) toggleMode(); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all duration-200 ${
                !isRegister
                  ? 'bg-white text-navy-900 shadow-warm-sm'
                  : 'text-navy-400 hover:text-navy-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { if (!isRegister) toggleMode(); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all duration-200 ${
                isRegister
                  ? 'bg-white text-navy-900 shadow-warm-sm'
                  : 'text-navy-400 hover:text-navy-600'
              }`}
            >
              Sign Up
            </button>
          </div>

          <div className="mb-5">
            <h2 className="text-lg font-semibold text-navy-900">
              {isRegister ? 'Create an account' : 'Welcome back'}
            </h2>
            <p className="text-sm text-navy-400 mt-0.5">
              {isRegister ? 'Register to access the operations dashboard' : 'Sign in to your operations dashboard'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="auth-username" className="label-text">Username</label>
              <input
                id="auth-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                placeholder="Enter your username"
                required
                autoComplete="username"
                autoFocus
                minLength={3}
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="label-text">Password</label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder={isRegister ? 'Create a password (min 6 chars)' : 'Enter your password'}
                required
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                minLength={6}
              />
            </div>

            {isRegister && (
              <>
                <div className="animate-fade-in">
                  <label htmlFor="auth-confirm-password" className="label-text">Confirm Password</label>
                  <input
                    id="auth-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="input-field"
                    placeholder="Re-enter your password"
                    required
                    autoComplete="new-password"
                    minLength={6}
                  />
                </div>

                <div className="animate-fade-in">
                  <label htmlFor="auth-role" className="label-text">Role</label>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="input-field"
                  >
                    <option value="Staff">Staff</option>
                    <option value="Manager">Manager</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>
              </>
            )}

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 animate-fade-in">
                <svg className="w-4 h-4 text-rose-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
                <p className="text-sm text-rose-700 font-medium">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {isRegister ? 'Creating Account...' : 'Authenticating...'}
                </span>
              ) : (
                isRegister ? 'Create Account' : 'Sign In'
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-warm-100">
            <p className="text-[11px] text-navy-300 text-center font-medium uppercase tracking-wider">
              {isRegister ? 'Already have an account?' : 'Need an account?'}{' '}
              <button
                type="button"
                onClick={toggleMode}
                className="text-navy-600 hover:text-navy-800 underline underline-offset-2 transition-colors"
              >
                {isRegister ? 'Sign In' : 'Sign Up'}
              </button>
            </p>
          </div>
        </div>

        <p className="text-center text-[11px] text-navy-300 mt-6">
          RetailMart ERP v1.0 — Enterprise Operations Platform
        </p>
      </div>
    </div>
  );
}

export default Login;
