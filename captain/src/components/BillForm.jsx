import { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Send,
  FileDown,
  ArrowLeft,
  CheckCircle2,
  Gauge,
  Clock,
  IndianRupee,
  Share2,
} from 'lucide-react';
import { apiRequest, getPdfUrl } from '../api';

function getTodayDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

function formatWhatsAppPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export default function BillForm({ captain, initialBill, onBack, onSaved }) {
  const isEditing = Boolean(initialBill?._id);

  const [invoiceNo, setInvoiceNo] = useState(initialBill?.invoiceNo || '');
  const [travelDate, setTravelDate] = useState(initialBill?.travelDate || getTodayDate());
  const [customerName, setCustomerName] = useState(initialBill?.customerName || '');
  const [customerPhone, setCustomerPhone] = useState(initialBill?.customerPhone || '');
  const [billTo, setBillTo] = useState(initialBill?.billTo || '');
  const [vehicleNumber, setVehicleNumber] = useState(
    initialBill?.vehicleNumber || captain?.vehicleNumber || ''
  );

  const [items, setItems] = useState(
    initialBill?.items?.length > 0
      ? initialBill.items
      : [{ description: 'Trip Package / KM Charges', amount: '' }]
  );

  const [openingKm, setOpeningKm] = useState(initialBill?.tripDetails?.openingKm || '');
  const [closingKm, setClosingKm] = useState(initialBill?.tripDetails?.closingKm || '');
  const [pickUpTime, setPickUpTime] = useState(initialBill?.tripDetails?.pickUpTime || '');
  const [dropTime, setDropTime] = useState(initialBill?.tripDetails?.dropTime || '');
  const [gstAmount, setGstAmount] = useState(initialBill?.gstAmount || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedBill, setSavedBill] = useState(null);

  useEffect(() => {
    if (!isEditing && !invoiceNo) {
      apiRequest('/api/bills/next-invoice-no')
        .then((d) => setInvoiceNo(d.invoiceNo))
        .catch(() => {});
    }
  }, [isEditing, invoiceNo]);

  const subTotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const gst = Number(gstAmount) || 0;
  const totalAmount = subTotal + gst;
  const totalKm =
    Number(closingKm) >= Number(openingKm) && closingKm !== ''
      ? Number(closingKm) - Number(openingKm)
      : 0;

  function updateItem(index, field, value) {
    setItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  function addItemRow() {
    setItems((prev) => [...prev, { description: '', amount: '' }]);
  }

  function removeItemRow(index) {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  function buildWhatsAppUrl(bill) {
    const phone = formatWhatsAppPhone(bill.customerPhone);
    const pdfLink = getPdfUrl(bill._id);
    const lines = [
      `*YnD TOURS AND TRAVELS*`,
      `_Explore • Travel • Experience_`,
      ``,
      `*INVOICE:* ${bill.invoiceNo}`,
      `*Date:* ${bill.travelDate}`,
      `*Customer:* ${bill.customerName}`,
      `*Vehicle:* ${bill.vehicleNumber || '-'}`,
      `*Trip:* ${bill.tripDetails?.openingKm || 0} km → ${bill.tripDetails?.closingKm || 0} km (${bill.tripDetails?.totalKm || 0} km)`,
      `*Time:* ${bill.tripDetails?.pickUpTime || '-'} to ${bill.tripDetails?.dropTime || '-'}`,
      ``,
      `*Total Amount:* ₹${Number(bill.totalAmount || 0).toLocaleString('en-IN')}`,
      ``,
      `Download PDF Invoice:`,
      pdfLink,
      ``,
      `Thank you for choosing YnD Tours and Travels!`,
      `Happy Journey...!`,
    ];
    return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  async function handleSharePdfFile(bill) {
    const pdfUrl = getPdfUrl(bill._id);
    try {
      const response = await fetch(pdfUrl);
      const blob = await response.blob();
      const fileName = `${(bill.invoiceNo || 'YND-Invoice').replace(/[^a-zA-Z0-9-_]/g, '_')}.pdf`;
      const file = new File([blob], fileName, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `YnD Invoice ${bill.invoiceNo}`,
          text: `Invoice ${bill.invoiceNo} for ${bill.customerName}`,
          files: [file],
        });
        return;
      }
      // Fallback: download PDF directly
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      window.open(pdfUrl, '_blank');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const validItems = items
      .filter((i) => i.description.trim() && Number(i.amount) >= 0)
      .map((i) => ({ description: i.description.trim(), amount: Number(i.amount) || 0 }));

    if (validItems.length === 0) {
      setError('Please add at least one charge item with description and amount.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        invoiceNo,
        travelDate,
        customerName,
        customerPhone,
        billTo,
        vehicleNumber,
        captainId: captain.captainId,
        captainName: captain.name,
        items: validItems,
        tripDetails: {
          openingKm: Number(openingKm) || 0,
          closingKm: Number(closingKm) || 0,
          totalKm,
          pickUpTime,
          dropTime,
        },
        gstAmount: gst,
        status: 'completed',
        whatsappSent: true,
      };

      const saved = isEditing
        ? await apiRequest(`/api/bills/${initialBill._id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await apiRequest('/api/bills', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      setSavedBill(saved);
      if (onSaved) onSaved(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (savedBill) {
    const waUrl = buildWhatsAppUrl(savedBill);
    return (
      <div className="ynd-card rounded-3xl p-6 sm:p-8 text-center space-y-5">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold text-[#173D59]">
            Bill Saved & Ready!
          </h2>
          <p className="text-sm text-[#17191C]/70 mt-1">
            Invoice <span className="font-semibold text-[#173D59]">{savedBill.invoiceNo}</span> for{' '}
            <span className="font-semibold">{savedBill.customerName}</span> stored in database.
          </p>
        </div>

        <div className="bg-[#F5F0E3] rounded-2xl p-4 border border-[#B69A68]/30 text-left space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-[#17191C]/70">Customer WhatsApp:</span>
            <span className="font-semibold text-[#173D59]">{savedBill.customerPhone}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#17191C]/70">Distance Covered:</span>
            <span className="font-semibold">{savedBill.tripDetails?.totalKm || 0} km</span>
          </div>
          <div className="flex justify-between text-base pt-1 border-t border-[#B69A68]/30">
            <span className="font-bold text-[#173D59]">Total Amount:</span>
            <span className="font-bold text-[#173D59]">
              ₹{Number(savedBill.totalAmount || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3.5 px-6 rounded-full bg-[#16A34A] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md hover:bg-[#15803D] transition"
          >
            <Send className="w-4 h-4" />
            Send Invoice to Customer on WhatsApp
          </a>

          <button
            type="button"
            onClick={() => handleSharePdfFile(savedBill)}
            className="w-full py-3.5 px-6 rounded-full bg-[#B69A68] text-[#17191C] font-semibold text-sm flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            Share / Download PDF Invoice
          </button>

          <a
            href={getPdfUrl(savedBill._id)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-6 rounded-full border border-[#173D59]/30 text-[#173D59] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#173D59]/5 transition"
          >
            <FileDown className="w-4 h-4" />
            View PDF in Browser
          </a>

          <button
            type="button"
            onClick={onBack}
            className="w-full py-2.5 text-sm font-semibold text-[#173D59]/80 hover:text-[#173D59] cursor-pointer"
          >
            ← Back to Trips List
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#173D59] hover:text-[#B69A68] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#173D59] text-[#B69A68]">
          {isEditing ? 'Complete Assigned Trip' : 'New Customer Bill'}
        </span>
      </div>

      {/* Invoice & Customer Info */}
      <div className="ynd-card rounded-3xl p-5 space-y-4">
        <h3 className="font-display text-xl font-bold text-[#173D59] border-b border-[#B69A68]/30 pb-2">
          Customer & Invoice Details
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">Invoice No</label>
            <input
              type="text"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm font-semibold text-[#173D59] bg-[#F5F0E3]/40 focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">Travel Date</label>
            <input
              type="date"
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#173D59] mb-1">Customer Name *</label>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g. Aravind Krishnan"
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">
              WhatsApp Number *
            </label>
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="10-digit mobile number"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">Vehicle Number</label>
            <input
              type="text"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)}
              placeholder="TN 38 CY 4501"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#173D59] mb-1">
            Bill To / Pickup Address
          </label>
          <input
            type="text"
            value={billTo}
            onChange={(e) => setBillTo(e.target.value)}
            placeholder="City / Address"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
          />
        </div>
      </div>

      {/* Trip Details */}
      <div className="ynd-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#B69A68]/30 pb-2">
          <h3 className="font-display text-xl font-bold text-[#173D59] flex items-center gap-2">
            <Gauge className="w-5 h-5 text-[#B69A68]" /> Trip Details
          </h3>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#F5F0E3] text-[#173D59] border border-[#B69A68]/40">
            Total: {totalKm} KM
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">Opening KM</label>
            <input
              type="number"
              value={openingKm}
              onChange={(e) => setOpeningKm(e.target.value)}
              placeholder="e.g. 45210"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1">Closing KM</label>
            <input
              type="number"
              value={closingKm}
              onChange={(e) => setClosingKm(e.target.value)}
              placeholder="e.g. 45395"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#B69A68]" /> Pick Up Time
            </label>
            <input
              type="text"
              value={pickUpTime}
              onChange={(e) => setPickUpTime(e.target.value)}
              placeholder="06:30 AM"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#173D59] mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#B69A68]" /> Drop Time
            </label>
            <input
              type="text"
              value={dropTime}
              onChange={(e) => setDropTime(e.target.value)}
              placeholder="08:15 PM"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
            />
          </div>
        </div>
      </div>

      {/* Billing Items */}
      <div className="ynd-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#B69A68]/30 pb-2">
          <h3 className="font-display text-xl font-bold text-[#173D59] flex items-center gap-2">
            <IndianRupee className="w-5 h-5 text-[#B69A68]" /> Fare & Charges
          </h3>
          <button
            type="button"
            onClick={addItemRow}
            className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full bg-[#F5F0E3] text-[#173D59] border border-[#B69A68]/40 hover:bg-[#B69A68]/20 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>

        <div className="space-y-2.5">
          {items.map((item, idx) => (
            <div key={idx} className="flex gap-2 items-center">
              <input
                type="text"
                value={item.description}
                onChange={(e) => updateItem(idx, 'description', e.target.value)}
                placeholder="Description (e.g. Ooty Package / Toll)"
                required
                className="flex-1 px-3 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
              />
              <input
                type="number"
                value={item.amount}
                onChange={(e) => updateItem(idx, 'amount', e.target.value)}
                placeholder="₹"
                required
                min="0"
                className="w-24 px-3 py-2.5 rounded-xl border border-[#B69A68]/40 text-sm font-semibold text-right focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
              />
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeItemRow(idx)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-[#B69A68]/30 space-y-2 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-[#17191C]/70 font-medium">Sub Total</span>
            <span className="font-semibold text-[#173D59]">₹{subTotal.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[#17191C]/70 font-medium">GST (if any)</span>
            <input
              type="number"
              value={gstAmount}
              onChange={(e) => setGstAmount(e.target.value)}
              placeholder="0"
              min="0"
              className="w-24 px-3 py-1.5 rounded-xl border border-[#B69A68]/40 text-sm text-right font-semibold focus:outline-none focus:ring-2 focus:ring-[#B69A68]"
            />
          </div>
          <div className="flex justify-between items-center px-4 py-3 rounded-2xl bg-[#173D59] text-white font-bold text-base">
            <span>Total Amount</span>
            <span className="text-[#B69A68]">₹{totalAmount.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full py-4 rounded-full bg-[#173D59] text-white font-bold text-sm tracking-wide shadow-lg hover:bg-[#173D59]/90 transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
      >
        <Send className="w-4 h-4 text-[#B69A68]" />
        {saving ? 'Generating PDF & Saving...' : 'Save Bill & Generate WhatsApp PDF'}
      </button>
    </form>
  );
}
