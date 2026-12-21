const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { seedDatabaseIfEmpty } = require('./utils/seedData');

const authRoutes = require('./routes/auth');
const captainRoutes = require('./routes/captains');
const billRoutes = require('./routes/bills');

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: allowedOrigins && allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'YnD Tours & Travels Billing API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/captains', captainRoutes);
app.use('/api/bills', billRoutes);

async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ynd_billing';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    console.log('Connected to MongoDB:', uri);
  } catch (err) {
    if (process.env.USE_MEMORY_DB_FALLBACK === 'true') {
      console.warn('Local MongoDB not reachable, starting in-memory MongoDB for dev...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      const memUri = mongod.getUri();
      await mongoose.connect(memUri);
      console.log('Connected to in-memory MongoDB:', memUri);
    } else {
      throw err;
    }
  }
  await seedDatabaseIfEmpty();
}

connectDatabase()
  .then(() => {
    const server = app.listen(PORT, () => {
      console.log(`YnD Billing Backend running on http://localhost:${PORT}`);
    });
    const shutdown = () => {
      server.close(() => {
        mongoose.connection.close(false).then(() => process.exit(0));
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  })
  .catch((err) => {
    console.error('Failed to start backend:', err);
    process.exit(1);
  });
