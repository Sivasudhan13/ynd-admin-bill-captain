import { X, CheckCircle2, Clock } from 'lucide-react';

export default function BillDetailModal({ bill, onClose }) {
  if (!bill) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#17191C]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl ynd-card rounded-3xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#B69A68]/30 pb-3">
          <div>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#173D59] text-[#B69A68]">
              {bill.invoiceNo}
            </span>
            <h2 className="font-display text-2xl font-bold text-[#173D59] mt-1">
              Raw Bill Record
            </h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-[#F5F0E3] cursor-pointer">
            <X className="w-5 h-5 text-[#173D59]" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm bg-[#F5F0E3]/60 p-4 rounded-2xl border border-[#B69A68]/30">
          <div>
            <p className="text-xs text-[#17191C]/60">Customer Name</p>
            <p className="font-semibold text-[#173D59]">{bill.customerName}</p>
          </div>
          <div>
            <p className="text-xs text-[#17191C]/60">Customer Phone</p>
            <p className="font-semibold">{bill.customerPhone}</p>
          </div>
          <div>
            <p className="text-xs text-[#17191C]/60">Bill To</p>
            <p className="font-medium">{bill.billTo || '-'}</p>
          </div>
          <div>
            <p className="text-xs text-[#17191C]/60">Travel Date</p>
            <p className="font-medium">{bill.travelDate}</p>
          </div>
          <div>
            <p className="text-xs text-[#17191C]/60">Captain</p>
            <p className="font-semibold text-[#173D59]">
              {bill.captainName} ({bill.captainId})
            </p>
          </div>
          <div>
            <p className="text-xs text-[#17191C]/60">Vehicle Number</p>
            <p className="font-semibold">{bill.vehicleNumber || '-'}</p>
          </div>
        </div>

        {/* Trip Details */}
        <div className="grid grid-cols-5 gap-2 text-center bg-white p-3 rounded-2xl border border-[#B69A68]/30 text-xs">
          <div>
            <p className="text-[#17191C]/60">Opening KM</p>
            <p className="font-bold text-[#173D59] mt-0.5">{bill.tripDetails?.openingKm ?? 0}</p>
          </div>
          <div>
            <p className="text-[#17191C]/60">Closing KM</p>
            <p className="font-bold text-[#173D59] mt-0.5">{bill.tripDetails?.closingKm ?? 0}</p>
          </div>
          <div>
            <p className="text-[#17191C]/60">Total KM</p>
            <p className="font-bold text-emerald-700 mt-0.5">{bill.tripDetails?.totalKm ?? 0} km</p>
          </div>
          <div>
            <p className="text-[#17191C]/60">Pick Up</p>
            <p className="font-semibold mt-0.5">{bill.tripDetails?.pickUpTime || '-'}</p>
          </div>
          <div>
            <p className="text-[#17191C]/60">Drop Time</p>
            <p className="font-semibold mt-0.5">{bill.tripDetails?.dropTime || '-'}</p>
          </div>
        </div>

        {/* Line Items */}
        <div className="border border-[#B69A68]/30 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[#173D59] text-white text-xs">
              <tr>
                <th className="py-2.5 px-3 text-left">#</th>
                <th className="py-2.5 px-3 text-left">Description</th>
                <th className="py-2.5 px-3 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#B69A68]/20">
              {bill.items?.length > 0 ? (
                bill.items.map((item, i) => (
                  <tr key={i}>
                    <td className="py-2 px-3 text-[#17191C]/60">{i + 1}</td>
                    <td className="py-2 px-3">{item.description}</td>
                    <td className="py-2 px-3 text-right font-semibold">
                      ₹{Number(item.amount).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="py-4 text-center text-xs text-[#17191C]/50">
                    Waiting for Captain to fill charges
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-sm pt-2">
          <div className="flex items-center gap-2">
            {bill.whatsappSent ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" /> WhatsApp Sent
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 px-3 py-1 rounded-full">
                <Clock className="w-3.5 h-3.5" /> Pending Captain Submission
              </span>
            )}
          </div>
          <div className="text-right space-y-0.5">
            <p className="text-xs text-[#17191C]/60">
              Sub Total: ₹{Number(bill.subTotal || 0).toLocaleString('en-IN')} | GST: ₹
              {Number(bill.gstAmount || 0).toLocaleString('en-IN')}
            </p>
            <p className="text-lg font-bold text-[#173D59]">
              Total: ₹{Number(bill.totalAmount || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
