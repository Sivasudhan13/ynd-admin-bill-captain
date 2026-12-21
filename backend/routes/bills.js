const express = require('express');
const Bill = require('../models/Bill');
const { verifyToken, requireAdmin } = require('../middleware/auth');
const { generateInvoicePDF } = require('../utils/pdfGenerator');
const { getTodayDateString } = require('../utils/seedData');

const router = express.Router();

async function generateNextInvoiceNo() {
  const count = await Bill.countDocuments();
  return `YND/2027/${1001 + count}`;
}

function computeTotals(body) {
  const items = Array.isArray(body.items) ? body.items : [];
  const subTotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const gstAmount = Number(body.gstAmount) || 0;
  const totalAmount = subTotal + gstAmount;

  const openingKm = Number(body.tripDetails?.openingKm) || 0;
  const closingKm = Number(body.tripDetails?.closingKm) || 0;
  const totalKm = closingKm >= openingKm ? closingKm - openingKm : 0;

  return {
    items: items.map((i) => ({
      description: String(i.description || '').trim(),
      amount: Number(i.amount) || 0,
    })),
    subTotal,
    gstAmount,
    totalAmount,
    tripDetails: {
      openingKm,
      closingKm,
      totalKm,
      pickUpTime: body.tripDetails?.pickUpTime || '',
      dropTime: body.tripDetails?.dropTime || '',
    },
  };
}

// Admin: Today's live stats (cars gone out today, revenue, km, active captains)
router.get('/stats/today', verifyToken, requireAdmin, async (req, res) => {
  try {
    const today = req.query.date || getTodayDateString();
    const todaysBills = await Bill.find({ travelDate: today }).sort({ createdAt: -1 });

    const completedBills = todaysBills.filter((b) => b.status === 'completed');
    const assignedBills = todaysBills.filter((b) => b.status === 'assigned');

    const distinctVehicles = new Set(
      todaysBills.map((b) => (b.vehicleNumber || '').trim()).filter(Boolean)
    );
    const activeCaptains = new Set(
      todaysBills.map((b) => (b.captainId || '').trim()).filter(Boolean)
    );

    const totalRevenue = completedBills.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const totalKm = completedBills.reduce((sum, b) => sum + (b.tripDetails?.totalKm || 0), 0);

    res.json({
      date: today,
      carsGoneOutToday: distinctVehicles.size || todaysBills.length,
      totalTripsToday: todaysBills.length,
      completedTripsToday: completedBills.length,
      pendingTripsToday: assignedBills.length,
      totalRevenueToday: totalRevenue,
      totalKmToday: totalKm,
      activeCaptainsToday: activeCaptains.size,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get next invoice number suggestion
router.get('/next-invoice-no', verifyToken, async (req, res) => {
  try {
    const invoiceNo = await generateNextInvoiceNo();
    res.json({ invoiceNo });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// List raw bills with filters (Admin dashboard fetches raw MongoDB data here)
router.get('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { date, today, captainId, status, search } = req.query;
    const filter = {};

    if (today === 'true') {
      filter.travelDate = getTodayDateString();
    } else if (date) {
      filter.travelDate = date;
    }

    if (captainId) filter.captainId = captainId.toUpperCase();
    if (status) filter.status = status;

    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { invoiceNo: regex },
        { customerName: regex },
        { customerPhone: regex },
        { vehicleNumber: regex },
        { captainName: regex },
        { captainId: regex },
      ];
    }

    const bills = await Bill.find(filter).sort({ travelDate: -1, createdAt: -1 });
    res.json(bills);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Captain: get assigned & completed bills for a captain
router.get('/captain/:captainId', verifyToken, async (req, res) => {
  try {
    const bills = await Bill.find({ captainId: req.params.captainId.toUpperCase() }).sort({
      status: 1, // 'assigned' first, then 'completed'
      createdAt: -1,
    });
    res.json(bills);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create a new bill (or assign a customer trip from Admin)
router.post('/', verifyToken, async (req, res) => {
  try {
    const invoiceNo = req.body.invoiceNo?.trim() || (await generateNextInvoiceNo());
    const computed = computeTotals(req.body);

    const bill = await Bill.create({
      invoiceNo,
      travelDate: req.body.travelDate || getTodayDateString(),
      customerName: req.body.customerName,
      customerPhone: req.body.customerPhone,
      billTo: req.body.billTo || '',
      vehicleNumber: (req.body.vehicleNumber || '').toUpperCase(),
      captainId: (req.body.captainId || req.user?.captainId || '').toUpperCase(),
      captainName: req.body.captainName || req.user?.name || '',
      ...computed,
      status: req.body.status || 'completed',
      whatsappSent: Boolean(req.body.whatsappSent),
      whatsappSentAt: req.body.whatsappSent ? new Date() : null,
      notes: req.body.notes || '',
    });

    res.status(201).json(bill);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update / complete an existing bill
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const existing = await Bill.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Bill not found' });

    const computed = computeTotals({
      items: req.body.items ?? existing.items,
      gstAmount: req.body.gstAmount ?? existing.gstAmount,
      tripDetails: req.body.tripDetails ?? existing.tripDetails,
    });

    Object.assign(existing, {
      travelDate: req.body.travelDate ?? existing.travelDate,
      customerName: req.body.customerName ?? existing.customerName,
      customerPhone: req.body.customerPhone ?? existing.customerPhone,
      billTo: req.body.billTo ?? existing.billTo,
      vehicleNumber: (req.body.vehicleNumber ?? existing.vehicleNumber).toUpperCase(),
      status: req.body.status ?? 'completed',
      whatsappSent: req.body.whatsappSent ?? existing.whatsappSent,
      whatsappSentAt:
        req.body.whatsappSent && !existing.whatsappSentAt
          ? new Date()
          : existing.whatsappSentAt,
      notes: req.body.notes ?? existing.notes,
      ...computed,
    });

    await existing.save();
    res.json(existing);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Public/Token-friendly PDF endpoint for WhatsApp sharing & download
router.get('/:id/pdf', async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });
    generateInvoicePDF(bill, res);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: delete bill
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const deleted = await Bill.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Bill not found' });
    res.json({ message: 'Bill deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
