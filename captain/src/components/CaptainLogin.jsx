import { useEffect, useState } from 'react';
import { Car, Lock, UserCheck, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api';

export default function CaptainLogin({ onLoginSuccess }) {
  const [captains, setCaptains] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/captains/public')
      .then((list) => {
        setCaptains(list);
        if (list.length > 0) {
          setSelectedId(list[0].captainId);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const selectedCaptain = captains.find((c) => c.captainId === selectedId);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedId || !password) return;
    setError('');
    setSubmitting(true);
    try {
      const data = await apiRequest('/api/auth/captain-login', {
        method: 'POST',
        body: JSON.stringify({ captainId: selectedId, password }),
      });
      localStorage.setItem('ynd_captain_token', data.token);
      localStorage.setItem('ynd_captain_profile', JSON.stringify(data.captain));
      onLoginSuccess(data.captain);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-[#F5F0E3] via-[#FAF7F0] to-[#F5F0E3]">
      <div className="w-full max-w-md ynd-card rounded-3xl p-7 sm:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#173D59] text-[#B69A68] mb-3 shadow-md">
            <Car className="w-7 h-7" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#173D59] tracking-wide">
            YnD Tours & Travels
          </h1>
          <p className="text-xs uppercase tracking-[0.2em] text-[#B69A68] font-semibold mt-1">
            Captain Billing Portal
          </p>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#173D59]/70">
            Fetching Captain IDs...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#173D59] mb-2">
                Select Your Captain ID
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-[#B69A68] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-[#B69A68]/40 bg-[#F5F0E3]/40 text-[#17191C] font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
                >
                  {captains.map((c) => (
                    <option key={c.captainId} value={c.captainId}>
                      {c.captainId} — {c.name} ({c.vehicleNumber})
                    </option>
                  ))}
                </select>
              </div>
              {selectedCaptain && (
                <div className="mt-2.5 px-4 py-2.5 rounded-2xl bg-[#F5F0E3] border border-[#B69A68]/30 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#173D59]">{selectedCaptain.name}</span>
                  <span className="text-[#17191C]/70 font-medium">
                    {selectedCaptain.vehicleModel} • {selectedCaptain.vehicleNumber}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#173D59] mb-2">
                Enter Password / PIN
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#B69A68] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your PIN (default: 1234)"
                  required
                  autoFocus
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-[#B69A68]/40 bg-white text-[#17191C] text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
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
              disabled={submitting || !selectedId}
              className="w-full py-3.5 rounded-full bg-[#173D59] text-white font-semibold text-sm tracking-wide hover:bg-[#173D59]/90 transition shadow-md disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#B69A68]" />
              {submitting ? 'Signing In...' : 'Login to Captain Portal'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
