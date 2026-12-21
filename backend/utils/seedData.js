const bcrypt = require('bcryptjs');
const Captain = require('../models/Captain');
const Bill = require('../models/Bill');

function getTodayDateString() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

async function seedDatabaseIfEmpty() {
  const captainCount = await Captain.countDocuments();
  if (captainCount === 0) {
    const hashedPassword = await bcrypt.hash('1234', 10);
    await Captain.insertMany([
      {
        captainId: 'CAPT-001',
        name: 'Karthik Raja',
        phone: '9843011223',
        vehicleNumber: 'TN 38 CY 4501',
        vehicleModel: 'Toyota Innova Crysta',
        password: hashedPassword,
      },
      {
        captainId: 'CAPT-002',
        name: 'Senthil Kumar',
        phone: '9843022334',
        vehicleNumber: 'TN 38 BX 7890',
        vehicleModel: 'Swift Dzire',
        password: hashedPassword,
      },
      {
        captainId: 'CAPT-003',
        name: 'Murugan S',
        phone: '9843033445',
        vehicleNumber: 'TN 37 DA 1122',
        vehicleModel: 'Tempo Traveller 12-Seater',
        password: hashedPassword,
      },
      {
        captainId: 'CAPT-004',
        name: 'Vigneshwaran',
        phone: '9843044556',
        vehicleNumber: 'TN 66 AB 9009',
        vehicleModel: 'Toyota Etios',
        password: hashedPassword,
      },
    ]);
    console.log('Seeded 4 default Captains (PIN: 1234)');
  }

  const billCount = await Bill.countDocuments();
  if (billCount === 0) {
    const today = getTodayDateString();
    await Bill.insertMany([
      {
        invoiceNo: 'YND/2027/1001',
        travelDate: today,
        customerName: 'Aravind Krishnan',
        customerPhone: '9876543210',
        billTo: 'RS Puram, Coimbatore',
        vehicleNumber: 'TN 38 CY 4501',
        captainId: 'CAPT-001',
        captainName: 'Karthik Raja',
        items: [
          { description: 'Coimbatore to Ooty Round Trip (Innova Crysta)', amount: 4800 },
          { description: 'Toll & Hill Parking Charges', amount: 450 },
        ],
        tripDetails: {
          openingKm: 45210,
          closingKm: 45395,
          totalKm: 185,
          pickUpTime: '06:30 AM',
          dropTime: '08:15 PM',
        },
        subTotal: 5250,
        gstAmount: 0,
        totalAmount: 5250,
        status: 'completed',
        whatsappSent: true,
        whatsappSentAt: new Date(),
      },
      {
        invoiceNo: 'YND/2027/1002',
        travelDate: today,
        customerName: 'Priya Dharshini',
        customerPhone: '9123456789',
        billTo: 'Peelamedu, Coimbatore',
        vehicleNumber: 'TN 38 BX 7890',
        captainId: 'CAPT-002',
        captainName: 'Senthil Kumar',
        items: [
          { description: 'Airport Drop & Local 8Hr/80Km Package', amount: 2400 },
        ],
        tripDetails: {
          openingKm: 82100,
          closingKm: 82174,
          totalKm: 74,
          pickUpTime: '09:00 AM',
          dropTime: '04:30 PM',
        },
        subTotal: 2400,
        gstAmount: 120,
        totalAmount: 2520,
        status: 'completed',
        whatsappSent: true,
        whatsappSentAt: new Date(),
      },
      {
        invoiceNo: 'YND/2027/1003',
        travelDate: today,
        customerName: 'Ramesh Babu',
        customerPhone: '9988776655',
        billTo: 'Gandhipuram, Coimbatore',
        vehicleNumber: 'TN 37 DA 1122',
        captainId: 'CAPT-003',
        captainName: 'Murugan S',
        items: [],
        tripDetails: {
          openingKm: 0,
          closingKm: 0,
          totalKm: 0,
          pickUpTime: '10:00 AM',
          dropTime: '',
        },
        subTotal: 0,
        gstAmount: 0,
        totalAmount: 0,
        status: 'assigned',
        whatsappSent: false,
      },
    ]);
    console.log('Seeded 3 sample Bills for today');
  }
}

module.exports = { seedDatabaseIfEmpty, getTodayDateString };
