import { useState } from 'react';
import { Shield, Lock, User } from 'lucide-react';
import { apiRequest } from '../api';

export default function AdminLogin({ onLoginSuccess }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/admin-login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      localStorage.setItem('ynd_admin_token', data.token);
      onLoginSuccess(data.admin);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F5F0E3]">
      <div className="w-full max-w-md ynd-card rounded-3xl p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#173D59] text-[#B69A68] mb-3 shadow-md">
            <Shield className="w-7 h-7" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#173D59]">
            YnD Tours & Travels
          </h1>
          <p className="text-xs uppercase tracking-[0.2em] text-[#B69A68] font-semibold mt-1">
            Admin Control Dashboard
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#173D59] mb-1.5">
              Admin Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#B69A68] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-[#B69A68]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#173D59] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#B69A68] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Default: ynd@2027"
                required
                autoFocus
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-[#B69A68]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
              />
            </div>
          </div>

          {error && (
            <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-[#173D59] text-white font-semibold text-sm hover:bg-[#173D59]/90 transition shadow-md cursor-pointer"
          >
            {loading ? 'Signing In...' : 'Sign In to Admin Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
