import { useState } from 'react';
import { UserPlus, Trash2, Car, Phone } from 'lucide-react';
import { apiRequest } from '../api';

export default function CaptainsPanel({ captains, onRefresh }) {
  const [captainId, setCaptainId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await apiRequest('/api/captains', {
        method: 'POST',
        body: JSON.stringify({
          captainId,
          name,
          phone,
          vehicleNumber,
          vehicleModel,
          password,
        }),
      });
      setCaptainId('');
      setName('');
      setPhone('');
      setVehicleNumber('');
      setVehicleModel('');
      setPassword('');
      onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Remove this captain?')) return;
    await apiRequest(`/api/captains/${id}`, { method: 'DELETE' });
    onRefresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Add Captain Form */}
      <div className="ynd-card rounded-3xl p-6 h-fit">
        <h3 className="font-display text-2xl font-bold text-[#173D59] mb-4 flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-[#B69A68]" /> Add New Captain
        </h3>
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            type="text"
            placeholder="Captain ID (e.g. CAPT-005)"
            value={captainId}
            onChange={(e) => setCaptainId(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm uppercase"
          />
          <input
            type="text"
            placeholder="Driver Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm"
          />
          <input
            type="tel"
            placeholder="Mobile Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm"
          />
          <input
            type="text"
            placeholder="Vehicle Number (e.g. TN 38 AA 1234)"
            value={vehicleNumber}
            onChange={(e) => setVehicleNumber(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm uppercase"
          />
          <input
            type="text"
            placeholder="Vehicle Model (e.g. Innova Crysta)"
            value={vehicleModel}
            onChange={(e) => setVehicleModel(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm"
          />
          <input
            type="password"
            placeholder="Login PIN / Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm"
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-full bg-[#173D59] text-white font-semibold text-sm hover:bg-[#173D59]/90 cursor-pointer"
          >
            {saving ? 'Adding...' : 'Save Captain'}
          </button>
        </form>
      </div>

      {/* Captains List */}
      <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
        {captains.map((c) => (
          <div key={c._id} className="ynd-card rounded-2xl p-5 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#173D59] text-[#B69A68]">
                  {c.captainId}
                </span>
                <h4 className="font-bold text-lg text-[#173D59] mt-2">{c.name}</h4>
              </div>
              <button
                onClick={() => handleDelete(c._id)}
                className="p-2 text-red-500 hover:bg-red-50 rounded-full cursor-pointer"
                title="Remove Captain"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-[#17191C]/75 space-y-1 pt-2 border-t border-[#B69A68]/25">
              <p className="flex items-center gap-1.5">
                <Car className="w-3.5 h-3.5 text-[#B69A68]" />
                <span className="font-semibold">{c.vehicleNumber}</span> • {c.vehicleModel}
              </p>
              <p className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#B69A68]" />
                {c.phone}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
