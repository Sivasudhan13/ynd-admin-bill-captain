import { Suspense, lazy, useEffect, useState } from 'react';
import {
  Car,
  IndianRupee,
  Gauge,
  Users,
  Search,
  Plus,
  Download,
  LogOut,
  RefreshCw,
  Eye,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { apiRequest } from './api';
import AdminLogin from './components/AdminLogin';
import AssignTripModal from './components/AssignTripModal';
import CaptainsPanel from './components/CaptainsPanel';
import BillDetailModal from './components/BillDetailModal';
const AnalyticsReportPanel = lazy(() => import('./components/AnalyticsReportPanel'));

function getTodayDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() =>
    Boolean(localStorage.getItem('ynd_admin_token'))
  );
  const [activeTab, setActiveTab] = useState('bills'); // 'bills' | 'analytics' | 'captains'
  const [stats, setStats] = useState(null);
  const [bills, setBills] = useState([]);
  const [allBills, setAllBills] = useState([]);
  const [captains, setCaptains] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [dateFilter, setDateFilter] = useState(getTodayDate());
  const [showAllDates, setShowAllDates] = useState(false);
  const [captainFilter, setCaptainFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  // Modals
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);

  async function fetchDashboardData() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (!showAllDates && dateFilter) params.set('date', dateFilter);
      if (captainFilter) params.set('captainId', captainFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const [todayStats, billsList, allBillsList, captainsList] = await Promise.all([
        apiRequest(`/api/bills/stats/today?date=${getTodayDate()}`),
        apiRequest(`/api/bills?${params.toString()}`),
        apiRequest('/api/bills'),
        apiRequest('/api/captains'),
      ]);

      setStats(todayStats);
      setBills(billsList);
      setAllBills(allBillsList);
      setCaptains(captainsList);
    } catch (err) {
      if (err.message.toLowerCase().includes('token')) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isLoggedIn) {
      fetchDashboardData();
    }
  }, [isLoggedIn, dateFilter, showAllDates, captainFilter, statusFilter]);

  function handleLogout() {
    localStorage.removeItem('ynd_admin_token');
    setIsLoggedIn(false);
  }

  function getExportData() {
    const headers = [
      'Invoice No',
      'Travel Date',
      'Customer Name',
      'Customer Phone',
      'Bill To',
      'Captain ID',
      'Captain Name',
      'Vehicle Number',
      'Opening KM',
      'Closing KM',
      'Total KM',
      'Pick Up Time',
      'Drop Time',
      'Charges Description',
      'Sub Total (₹)',
      'GST (₹)',
      'Total Amount (₹)',
      'Status',
      'WhatsApp Sent',
    ];

    const rows = bills.map((b) => [
      b.invoiceNo,
      b.travelDate,
      b.customerName,
      b.customerPhone,
      b.billTo || '',
      b.captainId,
      b.captainName,
      b.vehicleNumber || '',
      b.tripDetails?.openingKm ?? 0,
      b.tripDetails?.closingKm ?? 0,
      b.tripDetails?.totalKm ?? 0,
      b.tripDetails?.pickUpTime || '',
      b.tripDetails?.dropTime || '',
      (b.items || []).map((i) => `${i.description} (₹${i.amount})`).join('; '),
      b.subTotal ?? 0,
      b.gstAmount ?? 0,
      b.totalAmount ?? 0,
      b.status,
      b.whatsappSent ? 'Yes' : 'No',
    ]);

    return { headers, rows };
  }

  function exportCsv() {
    const { headers, rows } = getExportData();
    const csvContent = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `YnD_Raw_Bills_${showAllDates ? 'All' : dateFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportExcel() {
    const { headers, rows } = getExportData();
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    worksheet['!cols'] = headers.map((h, i) => ({
      wch: Math.max(h.length + 2, ...rows.map((r) => String(r[i] ?? '').length + 2), 12),
    }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'YnD Raw Bills');
    XLSX.writeFile(workbook, `YnD_Raw_Bills_${showAllDates ? 'All' : dateFilter}.xlsx`);
  }

  if (!isLoggedIn) {
    return <AdminLogin onLoginSuccess={() => setIsLoggedIn(true)} />;
  }

  return (
    <div className="min-h-screen bg-[#F5F0E3] pb-12">
      {/* Top Navbar */}
      <header className="bg-[#173D59] text-white border-b-2 border-[#B69A68] sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide leading-none">
              YnD Tours & Travels
            </h1>
            <p className="text-xs text-[#B69A68] uppercase tracking-[0.18em] font-semibold mt-1">
              Admin Raw-Data Billing Dashboard
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveTab('bills')}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                activeTab === 'bills'
                  ? 'bg-[#B69A68] text-[#17191C]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              Raw Billing Data
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-[#B69A68] text-[#17191C]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              Analytics & Reports
            </button>
            <button
              onClick={() => setActiveTab('captains')}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                activeTab === 'captains'
                  ? 'bg-[#B69A68] text-[#17191C]'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              Captains & Fleet ({captains.length})
            </button>
            <button
              onClick={() => setShowAssignModal(true)}
              className="px-4 py-2 rounded-full bg-white text-[#173D59] text-xs font-bold flex items-center gap-1.5 hover:bg-[#F5F0E3] transition cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#B69A68]" />
              Assign Trip
            </button>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Today's Live Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="ynd-card rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#17191C]/60">
                Cars Gone Out Today
              </p>
              <p className="font-display text-4xl font-bold text-[#173D59] mt-1">
                {stats?.carsGoneOutToday ?? 0}
              </p>
              <p className="text-xs text-[#17191C]/60 mt-1">
                {stats?.completedTripsToday ?? 0} billed • {stats?.pendingTripsToday ?? 0} ongoing
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#173D59] text-[#B69A68] flex items-center justify-center">
              <Car className="w-6 h-6" />
            </div>
          </div>

          <div className="ynd-card rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#17191C]/60">
                Today&apos;s Revenue
              </p>
              <p className="font-display text-4xl font-bold text-[#173D59] mt-1">
                ₹{Number(stats?.totalRevenueToday ?? 0).toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-emerald-700 font-medium mt-1">From completed trips</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#B69A68]/20 text-[#173D59] flex items-center justify-center">
              <IndianRupee className="w-6 h-6" />
            </div>
          </div>

          <div className="ynd-card rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#17191C]/60">
                Today&apos;s Total KM
              </p>
              <p className="font-display text-4xl font-bold text-[#173D59] mt-1">
                {Number(stats?.totalKmToday ?? 0).toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-[#17191C]/60 mt-1">Kilometers logged</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#173D59]/10 text-[#173D59] flex items-center justify-center">
              <Gauge className="w-6 h-6" />
            </div>
          </div>

          <div className="ynd-card rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#17191C]/60">
                Active Captains Today
              </p>
              <p className="font-display text-4xl font-bold text-[#173D59] mt-1">
                {stats?.activeCaptainsToday ?? 0}
              </p>
              <p className="text-xs text-[#17191C]/60 mt-1">Out of {captains.length} total</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#B69A68]/20 text-[#173D59] flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </section>

        {activeTab === 'captains' ? (
          <CaptainsPanel captains={captains} onRefresh={fetchDashboardData} />
        ) : activeTab === 'analytics' ? (
          <Suspense
            fallback={
              <div className="ynd-card rounded-3xl p-8 text-center text-sm text-[#173D59]">
                Loading Analytics & Reports...
              </div>
            }
          >
            <AnalyticsReportPanel allBills={allBills} captains={captains} />
          </Suspense>
        ) : (
          <section className="ynd-card rounded-3xl p-5 sm:p-6 space-y-4">
            {/* Toolbar & Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => {
                    setShowAllDates(false);
                    setDateFilter(getTodayDate());
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition ${
                    !showAllDates && dateFilter === getTodayDate()
                      ? 'bg-[#173D59] text-white'
                      : 'bg-[#F5F0E3] text-[#173D59] border border-[#B69A68]/40'
                  }`}
                >
                  Today
                </button>
                <button
                  onClick={() => setShowAllDates(true)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition ${
                    showAllDates
                      ? 'bg-[#173D59] text-white'
                      : 'bg-[#F5F0E3] text-[#173D59] border border-[#B69A68]/40'
                  }`}
                >
                  All Dates
                </button>
                {!showAllDates && (
                  <input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-full border border-[#B69A68]/40 text-xs font-medium text-[#173D59]"
                  />
                )}
                <select
                  value={captainFilter}
                  onChange={(e) => setCaptainFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-full border border-[#B69A68]/40 text-xs font-medium text-[#173D59] bg-white"
                >
                  <option value="">All Captains</option>
                  {captains.map((c) => (
                    <option key={c.captainId} value={c.captainId}>
                      {c.captainId} — {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-full border border-[#B69A68]/40 text-xs font-medium text-[#173D59] bg-white"
                >
                  <option value="">All Status</option>
                  <option value="completed">Completed</option>
                  <option value="assigned">Assigned (Pending)</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    fetchDashboardData();
                  }}
                  className="relative"
                >
                  <Search className="w-3.5 h-3.5 text-[#B69A68] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search invoice, customer, car..."
                    className="pl-8 pr-3 py-1.5 rounded-full border border-[#B69A68]/40 text-xs w-52 focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
                  />
                </form>
                <button
                  onClick={fetchDashboardData}
                  className="p-2 rounded-full border border-[#B69A68]/40 text-[#173D59] hover:bg-[#F5F0E3] cursor-pointer"
                  title="Refresh"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  onClick={exportExcel}
                  className="px-4 py-2 rounded-full bg-[#173D59] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#173D59]/90 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#B69A68]" /> Export Excel
                </button>
                <button
                  onClick={exportCsv}
                  className="px-4 py-2 rounded-full bg-[#B69A68] text-[#17191C] text-xs font-bold flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
            </div>

            {/* Raw Data Table (No PDFs) */}
            <div className="overflow-x-auto rounded-2xl border border-[#B69A68]/30">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="bg-[#173D59] text-white text-xs uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Invoice No</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Customer & Phone</th>
                    <th className="py-3 px-4">Captain & Vehicle</th>
                    <th className="py-3 px-4">KM (Open → Close)</th>
                    <th className="py-3 px-4">Time (In / Out)</th>
                    <th className="py-3 px-4 text-right">Amount (₹)</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Raw View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#B69A68]/20 bg-white">
                  {bills.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-sm text-[#17191C]/50">
                        No billing records found for this filter.
                      </td>
                    </tr>
                  ) : (
                    bills.map((bill) => (
                      <tr
                        key={bill._id}
                        className="hover:bg-[#F5F0E3]/50 transition cursor-pointer"
                        onClick={() => setSelectedBill(bill)}
                      >
                        <td className="py-3 px-4 font-bold text-[#173D59] whitespace-nowrap">
                          {bill.invoiceNo}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-[#17191C]/75">
                          {bill.travelDate}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#17191C]">{bill.customerName}</div>
                          <div className="text-xs text-[#17191C]/60">{bill.customerPhone}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#173D59]">
                            {bill.captainName} ({bill.captainId})
                          </div>
                          <div className="text-xs text-[#17191C]/60">{bill.vehicleNumber || '-'}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div>
                            {bill.tripDetails?.openingKm ?? 0} → {bill.tripDetails?.closingKm ?? 0}
                          </div>
                          <div className="text-xs font-bold text-emerald-700">
                            {bill.tripDetails?.totalKm ?? 0} km
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs text-[#17191C]/75">
                          <div>In: {bill.tripDetails?.pickUpTime || '-'}</div>
                          <div>Out: {bill.tripDetails?.dropTime || '-'}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#173D59] whitespace-nowrap">
                          ₹{Number(bill.totalAmount || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {bill.status === 'completed' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                              <CheckCircle2 className="w-3 h-3" /> Completed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                              <Clock className="w-3 h-3" /> Assigned
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBill(bill);
                            }}
                            className="p-1.5 rounded-full hover:bg-[#173D59]/10 text-[#173D59]"
                            title="Inspect Raw Data"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      {showAssignModal && (
        <AssignTripModal
          captains={captains}
          onClose={() => setShowAssignModal(false)}
          onCreated={fetchDashboardData}
        />
      )}

      {selectedBill && (
        <BillDetailModal bill={selectedBill} onClose={() => setSelectedBill(null)} />
      )}
    </div>
  );
}
