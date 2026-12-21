import { useState } from 'react';
import { X, Send } from 'lucide-react';
import { apiRequest } from '../api';

function getTodayDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

export default function AssignTripModal({ captains, onClose, onCreated }) {
  const [captainId, setCaptainId] = useState(captains[0]?.captainId || '');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [billTo, setBillTo] = useState('');
  const [travelDate, setTravelDate] = useState(getTodayDate());
  const [pickUpTime, setPickUpTime] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const selectedCaptain = captains.find((c) => c.captainId === captainId);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await apiRequest('/api/bills', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerPhone,
          billTo,
          travelDate,
          captainId: selectedCaptain.captainId,
          captainName: selectedCaptain.name,
          vehicleNumber: selectedCaptain.vehicleNumber,
          tripDetails: { pickUpTime },
          items: [],
          status: 'assigned',
          whatsappSent: false,
        }),
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#17191C]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg ynd-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#B69A68]/30 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#173D59]">
              Assign Customer Trip to Captain
            </h2>
            <p className="text-xs text-[#17191C]/60">
              Customer details will appear immediately on the Captain&apos;s mobile portal.
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-[#F5F0E3] cursor-pointer">
            <X className="w-5 h-5 text-[#173D59]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">Select Captain *</label>
            <select
              value={captainId}
              onChange={(e) => setCaptainId(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm bg-[#F5F0E3]/40 font-semibold text-[#173D59]"
            >
              {captains.map((c) => (
                <option key={c.captainId} value={c.captainId}>
                  {c.captainId} — {c.name} ({c.vehicleNumber})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#173D59] mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                placeholder="Customer full name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#173D59] mb-1">
                WhatsApp Phone *
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                required
                placeholder="10-digit number"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">
              Pickup / Bill To Address
            </label>
            <input
              type="text"
              value={billTo}
              onChange={(e) => setBillTo(e.target.value)}
              placeholder="e.g. Gandhipuram, Coimbatore"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#173D59] mb-1">Travel Date</label>
              <input
                type="date"
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#173D59] mb-1">
                Pick Up Time
              </label>
              <input
                type="text"
                value={pickUpTime}
                onChange={(e) => setPickUpTime(e.target.value)}
                placeholder="e.g. 07:30 AM"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm"
              />
            </div>
          </div>

          {error && (
            <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[#173D59]/30 text-sm font-semibold text-[#173D59] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-[#173D59] text-white text-sm font-semibold flex items-center gap-2 hover:bg-[#173D59]/90 cursor-pointer"
            >
              <Send className="w-4 h-4 text-[#B69A68]" />
              {saving ? 'Assigning...' : 'Assign to Captain'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
