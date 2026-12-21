const express = require('express');
const bcrypt = require('bcryptjs');
const Captain = require('../models/Captain');
const { verifyToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Public endpoint so Captain Login page can pre-fetch Captain IDs
router.get('/public', async (req, res) => {
  try {
    const captains = await Captain.find({ isActive: true })
      .select('captainId name vehicleNumber vehicleModel -_id')
      .sort({ captainId: 1 });
    res.json(captains);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: list all captains (without passwords)
router.get('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    const captains = await Captain.find().select('-password').sort({ captainId: 1 });
    res.json(captains);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: create a new captain
router.post('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { captainId, name, phone, vehicleNumber, vehicleModel, password } = req.body;
    if (!captainId || !name || !phone || !vehicleNumber || !password) {
      return res.status(400).json({ message: 'All fields including password are required' });
    }

    const exists = await Captain.findOne({ captainId: captainId.toUpperCase() });
    if (exists) {
      return res.status(409).json({ message: 'Captain ID already exists' });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const captain = await Captain.create({
      captainId: captainId.toUpperCase(),
      name,
      phone,
      vehicleNumber: vehicleNumber.toUpperCase(),
      vehicleModel: vehicleModel || 'Sedan / SUV',
      password: hashedPassword,
    });

    const result = captain.toObject();
    delete result.password;
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: update captain
router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (updateData.password) {
      updateData.password = await bcrypt.hash(String(updateData.password), 10);
    } else {
      delete updateData.password;
    }

    const updated = await Captain.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
    }).select('-password');

    if (!updated) return res.status(404).json({ message: 'Captain not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin: delete captain
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const deleted = await Captain.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Captain not found' });
    res.json({ message: 'Captain deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
