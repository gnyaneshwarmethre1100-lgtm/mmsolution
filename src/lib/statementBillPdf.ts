import { jsPDF } from 'jspdf';
import { StatementBill } from '../types';

// Convert number to Indian currency words
function numberToWordsINR(amount: number): string {
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
  ];

  const num = Math.floor(amount);
  const paise = Math.round((amount - num) * 100);

  const convertTwoDigits = (n: number): string => {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '');
  };

  const convertThreeDigits = (n: number): string => {
    const hundred = Math.floor(n / 100);
    const remainder = n % 100;
    let str = '';
    if (hundred > 0) {
      str += ones[hundred] + ' Hundred';
      if (remainder > 0) str += ' and ';
    }
    if (remainder > 0) {
      str += convertTwoDigits(remainder);
    }
    return str;
  };

  if (num === 0 && paise === 0) return 'Zero Rupees Only';

  let words = '';
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const remaining = num % 1000;

  if (crore > 0) words += convertThreeDigits(crore) + ' Crore ';
  if (lakh > 0) words += convertThreeDigits(lakh) + ' Lakh ';
  if (thousand > 0) words += convertThreeDigits(thousand) + ' Thousand ';
  if (remaining > 0) words += convertThreeDigits(remaining) + ' ';

  words = words.trim();
  if (words.length > 0) words += ' Rupees';

  if (paise > 0) {
    const paiseWords = convertTwoDigits(paise);
    words += (words.length > 0 ? ' and ' : '') + paiseWords + ' Paise';
  }

  return words + ' Only';
}

/**
 * Generates an official Tax Invoice / Bill PDF for a statement credited transaction.
 * STRICT PRIVACY REQUIREMENT: Absolutely NO phone numbers, NO email/gmail addresses.
 */
export function generateStatementBillPDF(bill: StatementBill): void {
  const doc = new jsPDF('p', 'mm', 'a4');
  const startX = 14;
  let currentY = 14;

  // 1. TOP HEADER BRANDING BANNER (Deep Navy #0f172a)
  doc.setFillColor(15, 23, 42);
  doc.rect(startX, currentY, 182, 26, 'F');

  // Brand Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text('MM SOLUTIONS', startX + 8, currentY + 10);

  // Brand Tagline
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(245, 158, 11); // Amber / Gold #f59e0b
  doc.text('PREMIUM PACKAGED DRINKING WATER & CUSTOM BOTTLING', startX + 8, currentY + 17);

  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184); // Slate-400
  doc.text('FSSAI Lic. No: 11223306000035  |  BIS / ISI Standard: IS 14543', startX + 8, currentY + 22);

  // Header Right: Bill Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text('TAX INVOICE / CASH BILL', 190, currentY + 11, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(52, 211, 153); // Emerald text
  doc.text('ORIGINAL FOR RECIPIENT', 190, currentY + 18, { align: 'right' });

  currentY += 26;

  // 2. SUPPLIER / MANUFACTURER SECTION
  currentY += 6;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(startX, currentY, 182, 18, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Supplier & Bottling Unit:', startX + 5, currentY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Veerabhadreshwar Beverages (Mkt by MM Solutions)', startX + 5, currentY + 11);
  doc.text('Chintaki, Tq Aurad, Dist Bidar, Karnataka - 585417', startX + 5, currentY + 15);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('Place of Supply: Bidar, Karnataka', 190, currentY + 11, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('HSN / SAC Code: 22019090', 190, currentY + 15, { align: 'right' });

  currentY += 18;

  // 3. INVOICE META & CUSTOMER DETAILS (Two Side-by-Side Cards)
  currentY += 6;
  const colWidth = 89;

  // Left Card: Customer Details
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(startX, currentY, colWidth, 34, 2, 2, 'FD');

  doc.setFillColor(241, 245, 249);
  doc.rect(startX, currentY, colWidth, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text('BILLED TO (CUSTOMER):', startX + 4, currentY + 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(bill.customerName.toUpperCase(), startX + 4, currentY + 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Category: Commercial Supply / Bulk Water Distribution', startX + 4, currentY + 20);
  doc.text('Status: Verified Customer Account', startX + 4, currentY + 25);
  doc.text('Delivery: Handover & Supply Completed', startX + 4, currentY + 30);

  // Right Card: Invoice Details
  const rightX = startX + colWidth + 4;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(rightX, currentY, colWidth, 34, 2, 2, 'FD');

  doc.setFillColor(241, 245, 249);
  doc.rect(rightX, currentY, colWidth, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text('INVOICE / SETTLEMENT INFO:', rightX + 4, currentY + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Invoice No:', rightX + 4, currentY + 13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(bill.invoiceNumber, rightX + 35, currentY + 13);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Invoice Date:', rightX + 4, currentY + 18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(bill.date, rightX + 35, currentY + 18);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Payment Mode:', rightX + 4, currentY + 23);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(bill.paymentMethod, rightX + 35, currentY + 23);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Payment Status:', rightX + 4, currentY + 28);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 185, 129); // Green Paid
  doc.text('PAID (CREDITED)', rightX + 35, currentY + 28);

  currentY += 34;

  // 4. ITEMS TABLE
  currentY += 8;
  const tableX = startX;
  const tableWidth = 182;

  // Table Header
  doc.setFillColor(15, 23, 42);
  doc.rect(tableX, currentY, tableWidth, 9, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('#', tableX + 3, currentY + 6);
  doc.text('Description of Goods / Packaging', tableX + 12, currentY + 6);
  doc.text('HSN', tableX + 90, currentY + 6);
  doc.text('Qty (Boxes)', tableX + 110, currentY + 6, { align: 'center' });
  doc.text('Rate / Box', tableX + 145, currentY + 6, { align: 'right' });
  doc.text('Amount (INR)', tableX + 178, currentY + 6, { align: 'right' });

  currentY += 9;

  // Table Row 1
  const rowHeight = 22;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.rect(tableX, currentY, tableWidth, rowHeight, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('1', tableX + 3, currentY + 7);

  const mainItemText = bill.amount >= 50
    ? 'Packaged Drinking Water Bottles (Standard Corrugated Boxes)'
    : 'Packaged Drinking Water (Sample / Promotional Supply Pack)';
  doc.text(mainItemText, tableX + 12, currentY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Sealed tamper-evident packaged drinking water conforming to IS 14543', tableX + 12, currentY + 12);
  doc.text(`Official statement settlement matching credited transaction`, tableX + 12, currentY + 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('22019090', tableX + 90, currentY + 7);

  doc.setFont('helvetica', 'bold');
  doc.text(`${bill.boxes} Box${bill.boxes > 1 ? 'es' : ''}`, tableX + 110, currentY + 7, { align: 'center' });

  const unitRate = (bill.amount / bill.boxes).toFixed(2);
  doc.setFont('helvetica', 'normal');
  doc.text(`Rs. ${unitRate}`, tableX + 145, currentY + 7, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.text(`Rs. ${bill.amount.toFixed(2)}`, tableX + 178, currentY + 7, { align: 'right' });

  currentY += rowHeight;

  // 5. TOTALS & SUMMARY SECTION
  currentY += 4;
  const summaryWidth = 75;
  const summaryX = tableX + tableWidth - summaryWidth;

  // Left Note block
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(tableX, currentY, 102, 32, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('AMOUNT IN WORDS:', tableX + 4, currentY + 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  const words = numberToWordsINR(bill.amount);
  const splitWords = doc.splitTextToSize(words, 94);
  doc.text(splitWords, tableX + 4, currentY + 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Payment Settlement: 100% Credited via UPI Transfer', tableX + 4, currentY + 22);
  doc.text('Bank / Statement Reference: Verified & Reconciled', tableX + 4, currentY + 27);

  // Right Summary block
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(summaryX, currentY, summaryWidth, 32, 2, 2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Subtotal:', summaryX + 4, currentY + 7);
  doc.text(`Rs. ${bill.amount.toFixed(2)}`, summaryX + summaryWidth - 4, currentY + 7, { align: 'right' });

  doc.text('Applicable Taxes (GST):', summaryX + 4, currentY + 14);
  doc.text('Inclusive', summaryX + summaryWidth - 4, currentY + 14, { align: 'right' });

  // Total Bar
  doc.setFillColor(15, 23, 42);
  doc.rect(summaryX, currentY + 19, summaryWidth, 13, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('TOTAL AMOUNT:', summaryX + 4, currentY + 27);
  doc.setFontSize(11);
  doc.setTextColor(245, 158, 11); // Amber
  doc.text(`Rs. ${bill.amount.toFixed(2)}`, summaryX + summaryWidth - 4, currentY + 27, { align: 'right' });

  currentY += 36;

  // 6. DECLARATION & TERMS
  currentY += 6;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(startX, currentY, 182, 28, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('Terms & Declarations:', startX + 5, currentY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('1. Certified that the particulars given above are true and complete as per statement credit transaction.', startX + 5, currentY + 11);
  doc.text('2. Packaged drinking water supplied is tested and sealed adhering to BIS / FSSAI quality parameters.', startX + 5, currentY + 16);
  doc.text('3. This is an electronically generated Tax Invoice / Cash Memo. No physical signature is required.', startX + 5, currentY + 21);

  // Signatory box on bottom right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('For MM SOLUTIONS', 190, currentY + 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(16, 185, 129);
  doc.text('[Digitally Verified & Settled]', 190, currentY + 18, { align: 'right' });
  doc.setTextColor(100, 116, 139);
  doc.text('Authorized Signatory', 190, currentY + 23, { align: 'right' });

  // 7. FOOTER NOTE
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('MM SOLUTIONS  •  Veerabhadreshwar Beverages  •  Packaged Drinking Water Supply Unit', 105, 287, { align: 'center' });

  // Save the PDF
  const sanitizedName = bill.customerName.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 25);
  doc.save(`${bill.invoiceNumber}_${sanitizedName}.pdf`);
}
