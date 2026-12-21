const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Captain = require('../models/Captain');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// Captain login: Captain ID is already fetched/selected on UI, only password is typed
router.post('/captain-login', async (req, res) => {
  try {
    const { captainId, password } = req.body;
    if (!captainId || !password) {
      return res.status(400).json({ message: 'Captain ID and password are required' });
    }

    const captain = await Captain.findOne({ captainId: captainId.toUpperCase(), isActive: true });
    if (!captain) {
      return res.status(404).json({ message: 'Captain not found or inactive' });
    }

    const isMatch = await bcrypt.compare(String(password), captain.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Incorrect password' });
    }

    const token = jwt.sign(
      { role: 'captain', captainId: captain.captainId, name: captain.name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      captain: {
        captainId: captain.captainId,
        name: captain.name,
        phone: captain.phone,
        vehicleNumber: captain.vehicleNumber,
        vehicleModel: captain.vehicleModel,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin login
router.post('/admin-login', (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '').trim();
  const adminUser = (process.env.ADMIN_USERNAME || 'admin').trim();
  const adminPass = (process.env.ADMIN_PASSWORD || 'ynd@2027').trim();

  if (username !== adminUser || password !== adminPass) {
    return res.status(401).json({ message: 'Invalid admin credentials' });
  }

  const token = jwt.sign({ role: 'admin', username: adminUser }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, admin: { username: adminUser } });
});

module.exports = router;
