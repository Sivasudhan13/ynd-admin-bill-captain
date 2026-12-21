import { useEffect, useState } from 'react';
import {
  Car,
  LogOut,
  PlusCircle,
  ClipboardList,
  CheckCircle2,
  Clock,
  FileDown,
  Phone,
} from 'lucide-react';
import { apiRequest, getPdfUrl } from './api';
import CaptainLogin from './components/CaptainLogin';
import BillForm from './components/BillForm';

export default function App() {
  const [captain, setCaptain] = useState(() => {
    const saved = localStorage.getItem('ynd_captain_profile');
    return saved ? JSON.parse(saved) : null;
  });
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeBill, setActiveBill] = useState(null); // null = list, {} = new, {...} = edit

  async function fetchMyBills(captainId) {
    setLoading(true);
    try {
      const data = await apiRequest(`/api/bills/captain/${captainId}`);
      setBills(data);
    } catch {
      // If token expired, logout
      handleLogout();
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (captain?.captainId) {
      fetchMyBills(captain.captainId);
    }
  }, [captain?.captainId]);

  function handleLogout() {
    localStorage.removeItem('ynd_captain_token');
    localStorage.removeItem('ynd_captain_profile');
    setCaptain(null);
    setBills([]);
    setActiveBill(null);
  }

  if (!captain) {
    return <CaptainLogin onLoginSuccess={(c) => setCaptain(c)} />;
  }

  const assignedTrips = bills.filter((b) => b.status === 'assigned');
  const completedTrips = bills.filter((b) => b.status === 'completed');

  return (
    <div className="min-h-screen bg-[#F5F0E3] pb-10">
      {/* Top Navy Header */}
      <header className="bg-[#173D59] text-white px-4 py-4 shadow-md sticky top-0 z-20 border-b-2 border-[#B69A68]">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-wide leading-none">
              YnD Tours & Travels
            </h1>
            <p className="text-xs text-[#B69A68] font-medium mt-1 flex items-center gap-1.5">
              <Car className="w-3.5 h-3.5" />
              {captain.captainId} • {captain.name} ({captain.vehicleNumber})
            </p>
          </div>
          <button
            onClick={handleLogout}
            title="Logout"
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-5">
        {activeBill !== null ? (
          <BillForm
            captain={captain}
            initialBill={activeBill._id ? activeBill : null}
            onBack={() => {
              setActiveBill(null);
              fetchMyBills(captain.captainId);
            }}
          />
        ) : (
          <div className="space-y-6">
            {/* Primary CTA */}
            <button
              onClick={() => setActiveBill({})}
              className="w-full py-4 px-6 rounded-full bg-[#173D59] text-white font-bold text-sm shadow-lg hover:bg-[#173D59]/95 transition flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <PlusCircle className="w-5 h-5 text-[#B69A68]" />
              Create New Customer Bill & Send PDF
            </button>

            {/* Assigned Customer Trips */}
            <section className="space-y-3">
              <h2 className="font-display text-2xl font-bold text-[#173D59] flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#B69A68]" />
                Assigned Customer Trips ({assignedTrips.length})
              </h2>

              {loading ? (
                <div className="ynd-card rounded-2xl p-6 text-center text-sm text-[#17191C]/60">
                  Loading your trips...
                </div>
              ) : assignedTrips.length === 0 ? (
                <div className="ynd-card rounded-2xl p-5 text-center text-sm text-[#17191C]/60">
                  No pending assigned trips right now. Tap &ldquo;Create New Customer Bill&rdquo; above anytime.
                </div>
              ) : (
                assignedTrips.map((trip) => (
                  <div
                    key={trip._id}
                    className="ynd-card rounded-2xl p-4 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#B69A68]/20 text-[#173D59]">
                          {trip.invoiceNo}
                        </span>
                        <span className="text-xs text-[#17191C]/60">{trip.travelDate}</span>
                      </div>
                      <h3 className="font-bold text-base text-[#173D59]">{trip.customerName}</h3>
                      <p className="text-xs text-[#17191C]/70 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-[#B69A68]" /> {trip.customerPhone}
                        {trip.billTo ? ` • ${trip.billTo}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveBill(trip)}
                      className="shrink-0 px-4 py-2.5 rounded-full bg-[#B69A68] text-[#17191C] font-bold text-xs shadow-sm hover:opacity-90 cursor-pointer"
                    >
                      Fill Bill →
                    </button>
                  </div>
                ))
              )}
            </section>

            {/* Completed Bills */}
            <section className="space-y-3">
              <h2 className="font-display text-2xl font-bold text-[#173D59] flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[#B69A68]" />
                Recent Completed Bills ({completedTrips.length})
              </h2>

              {completedTrips.map((bill) => (
                <div key={bill._id} className="ynd-card rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#173D59]">{bill.invoiceNo}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" /> ₹{Number(bill.totalAmount).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-semibold text-[#17191C]">{bill.customerName}</p>
                      <p className="text-xs text-[#17191C]/60">
                        {bill.travelDate} • {bill.tripDetails?.totalKm || 0} km
                      </p>
                    </div>
                    <a
                      href={getPdfUrl(bill._id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full border border-[#173D59]/30 text-[#173D59] hover:bg-[#173D59]/5"
                    >
                      <FileDown className="w-3.5 h-3.5" /> PDF
                    </a>
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
