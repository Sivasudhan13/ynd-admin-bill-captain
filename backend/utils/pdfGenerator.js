const PDFDocument = require('pdfkit');

const COLORS = {
  navy: '#173D59',
  gold: '#B69A68',
  ivory: '#F5F0E3',
  white: '#FFFFFF',
  charcoal: '#17191C',
  muted: '#5A6570',
  lightBlue: '#DCE8F5',
};

function formatCurrency(val) {
  const num = Number(val) || 0;
  return `Rs. ${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function generateInvoicePDF(bill, res) {
  const doc = new PDFDocument({ size: 'A4', margin: 36 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${(bill.invoiceNo || 'YND-INVOICE').replace(/[^a-zA-Z0-9-_]/g, '_')}.pdf"`
  );

  doc.pipe(res);

  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const left = 36;
  const contentWidth = pageWidth - 72;

  // Soft ivory background tint
  doc.rect(0, 0, pageWidth, pageHeight).fill('#FAF8F3');

  // Header Brand
  doc
    .fillColor(COLORS.navy)
    .font('Times-Bold')
    .fontSize(32)
    .text('YnD', left, 32, { width: contentWidth, align: 'center' });

  doc
    .fillColor(COLORS.navy)
    .font('Helvetica-Bold')
    .fontSize(15)
    .text('TOURS AND TRAVELS', left, 66, {
      width: contentWidth,
      align: 'center',
      characterSpacing: 2,
    });

  // Gold divider lines
  doc.moveTo(left + 30, 88).lineTo(pageWidth / 2 - 90, 88).lineWidth(1.5).stroke(COLORS.gold);
  doc.moveTo(pageWidth / 2 + 90, 88).lineTo(pageWidth - left - 30, 88).lineWidth(1.5).stroke(COLORS.gold);

  doc
    .fillColor(COLORS.navy)
    .font('Times-Italic')
    .fontSize(13)
    .text('Explore  •  Travel  •  Experience', left, 92, {
      width: contentWidth,
      align: 'center',
    });

  // INVOICE pill
  const pillW = 160;
  const pillX = (pageWidth - pillW) / 2;
  doc.roundedRect(pillX, 114, pillW, 28, 14).fill(COLORS.navy);
  doc
    .fillColor(COLORS.white)
    .font('Helvetica-Bold')
    .fontSize(14)
    .text('INVOICE', pillX, 121, { width: pillW, align: 'center', characterSpacing: 1.5 });

  // Info Cards Row
  const cardTop = 156;
  const cardH = 68;
  const gap = 14;
  const leftCardW = contentWidth * 0.48;
  const rightCardW = contentWidth - leftCardW - gap;

  // Left card: Invoice No & Travel Date
  doc.roundedRect(left, cardTop, leftCardW, cardH, 10).fillAndStroke(COLORS.white, COLORS.gold);
  doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(10);
  doc.text('Invoice No   :', left + 12, cardTop + 14);
  doc.text('Travel Date :', left + 12, cardTop + 36);

  doc.fillColor(COLORS.charcoal).font('Helvetica-Bold').fontSize(10.5);
  doc.text(bill.invoiceNo || 'YND/2027/', left + 92, cardTop + 14, { width: leftCardW - 102 });
  doc.font('Helvetica').text(bill.travelDate || '-', left + 92, cardTop + 36, { width: leftCardW - 102 });

  // Right card: Bill To
  const rightCardX = left + leftCardW + gap;
  doc.roundedRect(rightCardX, cardTop, rightCardW, cardH, 10).fillAndStroke(COLORS.white, COLORS.gold);
  doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(10).text('Bill To,', rightCardX + 12, cardTop + 10);
  doc.fillColor(COLORS.charcoal).font('Helvetica-Bold').fontSize(10.5).text(bill.customerName || '-', rightCardX + 12, cardTop + 25, { width: rightCardW - 24 });
  doc.fillColor(COLORS.muted).font('Helvetica').fontSize(9.5).text(
    [bill.customerPhone, bill.billTo].filter(Boolean).join(' • '),
    rightCardX + 12,
    cardTop + 40,
    { width: rightCardW - 24, height: 24 }
  );

  // Table Header
  const tableTop = 240;
  const colWidths = [36, 110, contentWidth - 256, 110]; // No, Invoice No, Description, Amount
  const rowH = 26;

  doc.roundedRect(left, tableTop, contentWidth, rowH, 4).fill(COLORS.navy);
  doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(10);

  let cx = left;
  doc.text('No.', cx, tableTop + 8, { width: colWidths[0], align: 'center' });
  cx += colWidths[0];
  doc.text('Invoice No', cx + 6, tableTop + 8, { width: colWidths[1] - 12 });
  cx += colWidths[1];
  doc.text('Description', cx + 6, tableTop + 8, { width: colWidths[2] - 12 });
  cx += colWidths[2];
  doc.text('Amount (INR)', cx + 6, tableTop + 8, { width: colWidths[3] - 14, align: 'right' });

  // Table Rows (minimum 4 rows to match template)
  const items = Array.isArray(bill.items) ? bill.items : [];
  const totalRows = Math.max(4, items.length);
  let y = tableTop + rowH;

  for (let i = 0; i < totalRows; i++) {
    const item = items[i];
    doc.rect(left, y, contentWidth, rowH).fillAndStroke(COLORS.white, '#D6DCE5');

    // Vertical dividers
    let vx = left;
    for (let c = 0; c < colWidths.length - 1; c++) {
      vx += colWidths[c];
      doc.moveTo(vx, y).lineTo(vx, y + rowH).lineWidth(0.5).stroke('#D6DCE5');
    }

    doc.fillColor(COLORS.charcoal).font('Helvetica-Bold').fontSize(9.5);
    doc.text(String(i + 1), left, y + 8, { width: colWidths[0], align: 'center' });

    if (item) {
      doc.font('Helvetica').fontSize(9.5);
      doc.text(i === 0 ? bill.invoiceNo || '' : '', left + colWidths[0] + 6, y + 8, {
        width: colWidths[1] - 12,
      });
      doc.text(item.description || '-', left + colWidths[0] + colWidths[1] + 6, y + 8, {
        width: colWidths[2] - 12,
      });
      doc.font('Helvetica-Bold').text(
        formatCurrency(item.amount),
        left + colWidths[0] + colWidths[1] + colWidths[2] + 6,
        y + 8,
        { width: colWidths[3] - 14, align: 'right' }
      );
    }

    y += rowH;
  }

  // Trip Details & Totals section
  const midTop = y + 20;
  const tripW = contentWidth * 0.50;
  const totW = contentWidth - tripW - 18;
  const totX = left + tripW + 18;

  // Trip Details box
  doc.roundedRect(left, midTop + 10, tripW, 118, 10).fillAndStroke(COLORS.white, COLORS.navy);
  doc.roundedRect(left + 26, midTop, 130, 20, 10).fill(COLORS.navy);
  doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(10).text('Trip Details', left + 26, midTop + 5, {
    width: 130,
    align: 'center',
  });

  const td = bill.tripDetails || {};
  const tripRows = [
    ['Opening KM', `${td.openingKm ?? 0} km`],
    ['Closing KM', `${td.closingKm ?? 0} km`],
    ['Total KM', `${td.totalKm ?? Math.max(0, (td.closingKm || 0) - (td.openingKm || 0))} km`],
    ['Pick Up Time', td.pickUpTime || '-'],
    ['Drop Time', td.dropTime || '-'],
  ];

  let ty = midTop + 28;
  tripRows.forEach(([label, value]) => {
    doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(9.5).text(`${label}`, left + 16, ty, { width: 95 });
    doc.fillColor(COLORS.charcoal).font('Helvetica').fontSize(9.5).text(`:  ${value}`, left + 110, ty, { width: tripW - 124 });
    ty += 18;
  });

  // Totals pills on right
  const summaryItems = [
    { label: 'Sub Total', value: formatCurrency(bill.subTotal), bg: COLORS.lightBlue, fg: COLORS.navy },
    { label: 'GST (if any)', value: formatCurrency(bill.gstAmount), bg: COLORS.lightBlue, fg: COLORS.navy },
    { label: 'Total Amount', value: formatCurrency(bill.totalAmount), bg: COLORS.navy, fg: COLORS.white },
  ];

  let sy = midTop + 14;
  summaryItems.forEach((row) => {
    doc.roundedRect(totX, sy, totW, 28, 12).fill(row.bg);
    doc.fillColor(row.fg).font('Helvetica-Bold').fontSize(10.5);
    doc.text(`${row.label} :`, totX + 14, sy + 8, { width: 105 });
    doc.text(row.value, totX + 115, sy + 8, { width: totW - 129, align: 'right' });
    sy += 36;
  });

  // Vehicle & Captain line
  doc.fillColor(COLORS.muted).font('Helvetica').fontSize(9).text(
    `Captain: ${bill.captainName || '-'} (${bill.captainId || '-'})   |   Vehicle: ${bill.vehicleNumber || '-'}`,
    totX,
    sy + 4,
    { width: totW, align: 'right' }
  );

  // Terms & Conditions + Signatory
  const termsTop = midTop + 150;
  doc.roundedRect(left, termsTop, 165, 22, 11).fill(COLORS.navy);
  doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(10).text('Terms & Conditions:', left, termsTop + 6, {
    width: 165,
    align: 'center',
  });

  const terms = [
    'Booking is subject to availability.',
    'Changes / cancellations are as per policy.',
    'Please carry a valid ID proof for travel.',
    'Thank you for choosing YnD Tours and Travels.',
  ];
  let termY = termsTop + 30;
  terms.forEach((t) => {
    doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(9.5).text('✓', left + 4, termY);
    doc.fillColor(COLORS.charcoal).font('Helvetica').fontSize(9.5).text(t, left + 20, termY);
    termY += 17;
  });

  // Signatory
  const sigX = pageWidth - left - 180;
  doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(10).text('For YnD Tours and Travels', sigX, termsTop + 12, {
    width: 180,
    align: 'center',
  });
  doc.fillColor(COLORS.navy).font('Times-BoldItalic').fontSize(24).text('Deepak', sigX, termsTop + 34, {
    width: 180,
    align: 'center',
  });
  doc.moveTo(sigX + 18, termsTop + 64).lineTo(sigX + 162, termsTop + 64).lineWidth(1).stroke(COLORS.navy);
  doc.fillColor(COLORS.navy).font('Helvetica-Bold').fontSize(9.5).text('Authorized Signatory', sigX, termsTop + 70, {
    width: 180,
    align: 'center',
  });

  // Footer
  const footerH = 48;
  const footerY = pageHeight - footerH;
  doc.rect(0, footerY - 4, pageWidth, 4).fill(COLORS.gold);
  doc.rect(0, footerY, pageWidth, footerH).fill(COLORS.navy);

  doc.fillColor(COLORS.white).font('Helvetica-Bold').fontSize(13).text(
    '8682046354, 9843996354',
    left,
    footerY + 15,
    { width: contentWidth / 2 }
  );
  doc.fillColor(COLORS.gold).font('Times-BoldItalic').fontSize(17).text(
    'Happy Journey...!',
    left + contentWidth / 2,
    footerY + 13,
    { width: contentWidth / 2, align: 'right' }
  );

  doc.end();
}

module.exports = { generateInvoicePDF };
