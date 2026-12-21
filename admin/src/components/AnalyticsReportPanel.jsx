import { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  BarChart3,
  FileSpreadsheet,
  Download,
  CheckSquare,
  Square,
  Car,
  IndianRupee,
  Gauge,
  TrendingUp,
  Filter,
} from 'lucide-react';

const EXPORT_COLUMNS = [
  { key: 'invoiceNo', label: 'Invoice No', group: 'core', get: (b) => b.invoiceNo },
  { key: 'travelDate', label: 'Travel Date', group: 'core', get: (b) => b.travelDate },
  { key: 'customerName', label: 'Customer Name', group: 'core', get: (b) => b.customerName },
  { key: 'customerPhone', label: 'Customer Phone', group: 'core', get: (b) => b.customerPhone },
  { key: 'billTo', label: 'Bill To / Address', group: 'core', get: (b) => b.billTo || '' },
  { key: 'captainId', label: 'Captain ID', group: 'fleet', get: (b) => b.captainId },
  { key: 'captainName', label: 'Captain Name', group: 'fleet', get: (b) => b.captainName },
  { key: 'vehicleNumber', label: 'Vehicle Number', group: 'fleet', get: (b) => b.vehicleNumber || '' },
  { key: 'openingKm', label: 'Opening KM', group: 'trip', get: (b) => b.tripDetails?.openingKm ?? 0 },
  { key: 'closingKm', label: 'Closing KM', group: 'trip', get: (b) => b.tripDetails?.closingKm ?? 0 },
  { key: 'totalKm', label: 'Total KM', group: 'trip', get: (b) => b.tripDetails?.totalKm ?? 0 },
  { key: 'pickUpTime', label: 'Pick Up Time', group: 'trip', get: (b) => b.tripDetails?.pickUpTime || '' },
  { key: 'dropTime', label: 'Drop Time', group: 'trip', get: (b) => b.tripDetails?.dropTime || '' },
  {
    key: 'charges',
    label: 'Charges Description',
    group: 'finance',
    get: (b) => (b.items || []).map((i) => `${i.description} (₹${i.amount})`).join('; '),
  },
  { key: 'subTotal', label: 'Sub Total (₹)', group: 'finance', get: (b) => b.subTotal ?? 0 },
  { key: 'gstAmount', label: 'GST (₹)', group: 'finance', get: (b) => b.gstAmount ?? 0 },
  { key: 'totalAmount', label: 'Total Amount (₹)', group: 'finance', get: (b) => b.totalAmount ?? 0 },
  { key: 'status', label: 'Status', group: 'core', get: (b) => b.status },
  {
    key: 'whatsappSent',
    label: 'WhatsApp Sent',
    group: 'core',
    get: (b) => (b.whatsappSent ? 'Yes' : 'No'),
  },
];

export default function AnalyticsReportPanel({ allBills, captains }) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [captainFilter, setCaptainFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedCols, setSelectedCols] = useState(() =>
    EXPORT_COLUMNS.map((c) => c.key)
  );
  const [selectedBillIds, setSelectedBillIds] = useState(null); // null = all filtered

  const filteredBills = useMemo(() => {
    return allBills.filter((b) => {
      if (fromDate && b.travelDate < fromDate) return false;
      if (toDate && b.travelDate > toDate) return false;
      if (captainFilter && b.captainId !== captainFilter) return false;
      if (statusFilter && b.status !== statusFilter) return false;
      return true;
    });
  }, [allBills, fromDate, toDate, captainFilter, statusFilter]);

  const metrics = useMemo(() => {
    const completed = filteredBills.filter((b) => b.status === 'completed');
    const totalRevenue = completed.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
    const totalKm = completed.reduce((s, b) => s + (Number(b.tripDetails?.totalKm) || 0), 0);
    const uniqueCars = new Set(filteredBills.map((b) => b.vehicleNumber).filter(Boolean)).size;
    const whatsappCount = filteredBills.filter((b) => b.whatsappSent).length;
    const avgRevenue = completed.length > 0 ? Math.round(totalRevenue / completed.length) : 0;

    // Daily breakdown
    const dailyMap = {};
    filteredBills.forEach((b) => {
      const d = b.travelDate || 'Unknown';
      if (!dailyMap[d]) dailyMap[d] = { date: d, trips: 0, revenue: 0, km: 0 };
      dailyMap[d].trips += 1;
      if (b.status === 'completed') {
        dailyMap[d].revenue += Number(b.totalAmount) || 0;
        dailyMap[d].km += Number(b.tripDetails?.totalKm) || 0;
      }
    });
    const daily = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));
    const maxDailyRev = Math.max(...daily.map((d) => d.revenue), 1);

    // Captain breakdown
    const capMap = {};
    filteredBills.forEach((b) => {
      const cid = b.captainId || 'UNASSIGNED';
      if (!capMap[cid]) {
        capMap[cid] = {
          captainId: cid,
          captainName: b.captainName || cid,
          vehicleNumber: b.vehicleNumber || '-',
          trips: 0,
          completed: 0,
          km: 0,
          revenue: 0,
        };
      }
      capMap[cid].trips += 1;
      if (b.status === 'completed') {
        capMap[cid].completed += 1;
        capMap[cid].km += Number(b.tripDetails?.totalKm) || 0;
        capMap[cid].revenue += Number(b.totalAmount) || 0;
      }
    });
    const captainStats = Object.values(capMap).sort((a, b) => b.revenue - a.revenue);

    return {
      totalTrips: filteredBills.length,
      completedCount: completed.length,
      totalRevenue,
      totalKm,
      uniqueCars,
      whatsappCount,
      avgRevenue,
      daily,
      maxDailyRev,
      captainStats,
    };
  }, [filteredBills]);

  function toggleCol(key) {
    setSelectedCols((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function applyPreset(preset) {
    if (preset === 'all') setSelectedCols(EXPORT_COLUMNS.map((c) => c.key));
    if (preset === 'none') setSelectedCols([]);
    if (preset === 'finance') {
      setSelectedCols([
        'invoiceNo',
        'travelDate',
        'customerName',
        'captainName',
        'charges',
        'subTotal',
        'gstAmount',
        'totalAmount',
      ]);
    }
    if (preset === 'trip') {
      setSelectedCols([
        'invoiceNo',
        'travelDate',
        'customerName',
        'captainId',
        'captainName',
        'vehicleNumber',
        'openingKm',
        'closingKm',
        'totalKm',
        'pickUpTime',
        'dropTime',
      ]);
    }
  }

  function toggleBillRow(id) {
    const currentSet = new Set(
      selectedBillIds === null ? filteredBills.map((b) => b._id) : selectedBillIds
    );
    if (currentSet.has(id)) currentSet.delete(id);
    else currentSet.add(id);
    setSelectedBillIds(Array.from(currentSet));
  }

  function getRowsForExport() {
    const activeCols = EXPORT_COLUMNS.filter((c) => selectedCols.includes(c.key));
    if (activeCols.length === 0) {
      alert('Please select at least one column to export.');
      return null;
    }
    const targetBills =
      selectedBillIds === null
        ? filteredBills
        : filteredBills.filter((b) => selectedBillIds.includes(b._id));

    if (targetBills.length === 0) {
      alert('No rows selected for export.');
      return null;
    }

    const headers = activeCols.map((c) => c.label);
    const rows = targetBills.map((b) => activeCols.map((c) => c.get(b)));
    return { headers, rows };
  }

  function handleExportExcel() {
    const data = getRowsForExport();
    if (!data) return;
    const ws = XLSX.utils.aoa_to_sheet([data.headers, ...data.rows]);
    ws['!cols'] = data.headers.map((h, i) => ({
      wch: Math.max(h.length + 2, ...data.rows.map((r) => String(r[i] ?? '').length + 2), 12),
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'YnD Analytics Report');
    XLSX.writeFile(wb, `YnD_Custom_Report_${fromDate || 'All'}_to_${toDate || 'Today'}.xlsx`);
  }

  function handleExportCsv() {
    const data = getRowsForExport();
    if (!data) return;
    const csv = [data.headers, ...data.rows]
      .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `YnD_Custom_Report_${fromDate || 'All'}_to_${toDate || 'Today'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const effectiveSelectedCount =
    selectedBillIds === null
      ? filteredBills.length
      : filteredBills.filter((b) => selectedBillIds.includes(b._id)).length;

  return (
    <div className="space-y-6">
      {/* Report Filter Bar */}
      <div className="ynd-card rounded-3xl p-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setSelectedBillIds(null);
              }}
              className="px-3 py-2 rounded-xl border border-[#B69A68]/40 text-xs font-medium"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setSelectedBillIds(null);
              }}
              className="px-3 py-2 rounded-xl border border-[#B69A68]/40 text-xs font-medium"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">Captain</label>
            <select
              value={captainFilter}
              onChange={(e) => {
                setCaptainFilter(e.target.value);
                setSelectedBillIds(null);
              }}
              className="px-3 py-2 rounded-xl border border-[#B69A68]/40 text-xs font-medium bg-white"
            >
              <option value="">All Captains</option>
              {captains.map((c) => (
                <option key={c.captainId} value={c.captainId}>
                  {c.captainId} — {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setSelectedBillIds(null);
              }}
              className="px-3 py-2 rounded-xl border border-[#B69A68]/40 text-xs font-medium bg-white"
            >
              <option value="">All Status</option>
              <option value="completed">Completed</option>
              <option value="assigned">Assigned</option>
            </select>
          </div>
          {(fromDate || toDate || captainFilter || statusFilter) && (
            <button
              onClick={() => {
                setFromDate('');
                setToDate('');
                setCaptainFilter('');
                setStatusFilter('');
                setSelectedBillIds(null);
              }}
              className="px-3.5 py-2 rounded-full text-xs font-semibold bg-[#F5F0E3] text-[#173D59] border border-[#B69A68]/40 cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>

        <div className="text-xs font-semibold text-[#173D59] flex items-center gap-1.5">
          <Filter className="w-4 h-4 text-[#B69A68]" />
          Showing {filteredBills.length} records
        </div>
      </div>

      {/* Period Analytics KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ynd-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#17191C]/60 uppercase">
            <span>Period Revenue</span>
            <IndianRupee className="w-4 h-4 text-[#B69A68]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#173D59] mt-1">
            ₹{metrics.totalRevenue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#17191C]/60 mt-1">
            Avg ₹{metrics.avgRevenue.toLocaleString('en-IN')} / completed trip
          </p>
        </div>

        <div className="ynd-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#17191C]/60 uppercase">
            <span>Total Trips / Cars</span>
            <Car className="w-4 h-4 text-[#B69A68]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#173D59] mt-1">
            {metrics.totalTrips} trips
          </p>
          <p className="text-xs text-[#17191C]/60 mt-1">
            {metrics.uniqueCars} unique vehicles • {metrics.completedCount} billed
          </p>
        </div>

        <div className="ynd-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#17191C]/60 uppercase">
            <span>Total Distance</span>
            <Gauge className="w-4 h-4 text-[#B69A68]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#173D59] mt-1">
            {metrics.totalKm.toLocaleString('en-IN')} km
          </p>
          <p className="text-xs text-[#17191C]/60 mt-1">Logged across completed trips</p>
        </div>

        <div className="ynd-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#17191C]/60 uppercase">
            <span>WhatsApp Bills Sent</span>
            <TrendingUp className="w-4 h-4 text-[#B69A68]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#173D59] mt-1">
            {metrics.whatsappCount} / {metrics.totalTrips}
          </p>
          <p className="text-xs text-emerald-700 font-medium mt-1">
            {metrics.totalTrips > 0
              ? Math.round((metrics.whatsappCount / metrics.totalTrips) * 100)
              : 0}
            % delivery rate
          </p>
        </div>
      </div>

      {/* Charts & Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Revenue Bar Chart */}
        <div className="ynd-card rounded-3xl p-6 space-y-4">
          <h3 className="font-display text-2xl font-bold text-[#173D59] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#B69A68]" />
            Daily Revenue & Trips Trend
          </h3>

          {metrics.daily.length === 0 ? (
            <p className="text-sm text-[#17191C]/50 py-8 text-center">No data in this range.</p>
          ) : (
            <div className="space-y-3">
              {metrics.daily.map((d) => {
                const pct = Math.max(6, Math.round((d.revenue / metrics.maxDailyRev) * 100));
                return (
                  <div key={d.date} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-[#173D59]">{d.date}</span>
                      <span className="text-[#17191C]/75">
                        {d.trips} trips • {d.km} km •{' '}
                        <span className="text-[#173D59] font-bold">
                          ₹{d.revenue.toLocaleString('en-IN')}
                        </span>
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-[#F5F0E3] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#173D59] to-[#B69A68]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Captain-wise Performance */}
        <div className="ynd-card rounded-3xl p-6 space-y-4">
          <h3 className="font-display text-2xl font-bold text-[#173D59]">
            Captain-Wise Performance
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead className="border-b border-[#B69A68]/30 text-[#173D59] font-bold">
                <tr>
                  <th className="py-2 pr-3">Captain</th>
                  <th className="py-2 px-2 text-center">Trips</th>
                  <th className="py-2 px-2 text-right">Total KM</th>
                  <th className="py-2 pl-2 text-right">Revenue (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B69A68]/20">
                {metrics.captainStats.map((c) => (
                  <tr key={c.captainId}>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-[#173D59]">{c.captainName}</div>
                      <div className="text-xs text-[#17191C]/60">
                        {c.captainId} • {c.vehicleNumber}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-center font-semibold">{c.trips}</td>
                    <td className="py-2.5 px-2 text-right">{c.km.toLocaleString('en-IN')} km</td>
                    <td className="py-2.5 pl-2 text-right font-bold text-[#173D59]">
                      ₹{c.revenue.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Custom Export Builder: Select Details to Export */}
      <div className="ynd-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#B69A68]/30 pb-4">
          <div>
            <h3 className="font-display text-2xl font-bold text-[#173D59]">
              Select Details to Export
            </h3>
            <p className="text-xs text-[#17191C]/65">
              Choose the exact columns and trips you want to download as Excel (.xlsx) or CSV.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F5F0E3] text-[#173D59] border border-[#B69A68]/40 cursor-pointer"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() => applyPreset('finance')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F5F0E3] text-[#173D59] border border-[#B69A68]/40 cursor-pointer"
            >
              Finance Only
            </button>
            <button
              type="button"
              onClick={() => applyPreset('trip')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F5F0E3] text-[#173D59] border border-[#B69A68]/40 cursor-pointer"
            >
              Trip & KM Only
            </button>
            <button
              type="button"
              onClick={() => applyPreset('none')}
              className="px-3 py-1.5 rounded-full text-xs font-semibold text-red-700 bg-red-50 border border-red-200 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Column Checkboxes */}
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#173D59] mb-2.5">
            1. Choose Columns ({selectedCols.length} of {EXPORT_COLUMNS.length} selected)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {EXPORT_COLUMNS.map((col) => {
              const checked = selectedCols.includes(col.key);
              return (
                <button
                  key={col.key}
                  type="button"
                  onClick={() => toggleCol(col.key)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium text-left transition cursor-pointer ${
                    checked
                      ? 'bg-[#173D59] text-white border-[#173D59]'
                      : 'bg-white text-[#17191C]/80 border-[#B69A68]/35 hover:bg-[#F5F0E3]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-[#B69A68] shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-[#B69A68] shrink-0" />
                  )}
                  <span className="truncate">{col.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row Selector */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#173D59]">
              2. Select Trips to Include ({effectiveSelectedCount} of {filteredBills.length} selected)
            </p>
            <div className="flex gap-3 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSelectedBillIds(null)}
                className="text-[#173D59] underline cursor-pointer"
              >
                Select All Rows
              </button>
              <button
                type="button"
                onClick={() => setSelectedBillIds([])}
                className="text-red-600 underline cursor-pointer"
              >
                Deselect All Rows
              </button>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto rounded-2xl border border-[#B69A68]/30 divide-y divide-[#B69A68]/20">
            {filteredBills.map((b) => {
              const isSelected =
                selectedBillIds === null || selectedBillIds.includes(b._id);
              return (
                <label
                  key={b._id}
                  className="flex items-center justify-between px-4 py-2.5 text-xs hover:bg-[#F5F0E3]/50 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleBillRow(b._id)}
                      className="accent-[#173D59] w-4 h-4"
                    />
                    <span className="font-bold text-[#173D59]">{b.invoiceNo}</span>
                    <span className="text-[#17191C]/70">{b.travelDate}</span>
                    <span className="font-semibold">{b.customerName}</span>
                    <span className="text-[#17191C]/60">({b.captainName})</span>
                  </div>
                  <span className="font-bold text-[#173D59]">
                    ₹{Number(b.totalAmount || 0).toLocaleString('en-IN')}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Export Action Buttons */}
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-6 py-3 rounded-full bg-[#B69A68] text-[#17191C] text-xs font-bold flex items-center gap-2 hover:opacity-90 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export Selected to CSV
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-6 py-3 rounded-full bg-[#173D59] text-white text-xs font-bold flex items-center gap-2 hover:bg-[#173D59]/90 shadow-md cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#B69A68]" /> Export Selected to Excel (.xlsx)
          </button>
        </div>
      </div>
    </div>
  );
}
