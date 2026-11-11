import { jsPDF } from 'jspdf';
import { getRealUserEmail, findLocalUserByEmail } from './userStorage';
import { calculateStatementBillAmount, bottlesToBoxes, STATEMENT_BILL_RATE_PER_BOX } from './statementPricing';

export interface QuoteData {
  orderId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  restaurantName: string;
  deliveryAddress: string;
  pincode: string;
  bottleSize: string;
  quantity: number;
  boxes?: number;
  ratePerBox?: number;
  totalAmount?: number;
  brandingType: string;
  requiredDate: string;
  capColor?: string;
  loginEmail?: string;
  loginPhone?: string;
  isAdmin?: boolean;
}

const formatMultiplePhones = (phoneStr: string): string => {
  if (!phoneStr) return '';
  
  // Clean up duplicate spaces and common separators
  let normalized = phoneStr.replace(/[,/;]+/g, ',');
  
  // If no comma/slash/semicolon exists, but we have multiple 10-digit sequences separated by spaces:
  // e.g. "9632644181 8904528655 7019123456"
  if (!normalized.includes(',')) {
    const matches = normalized.match(/(?:\+91[\s-]?)?\d{10}/g);
    if (matches && matches.length > 1) {
      normalized = matches.join(',');
    }
  }

  const parts = normalized.split(',').map(p => p.trim()).filter(Boolean);
  const formatted = parts.map(part => {
    const digits = part.replace(/\D/g, '');
    // If it's a 10-digit number, format with +91
    if (digits.length === 10) {
      return `+91 ${digits}`;
    }
    // If it's already an 11 or 12 digit number starting with 91, format it nicely
    if (digits.length === 12 && digits.startsWith('91')) {
      return `+91 ${digits.slice(2)}`;
    }
    // For other cases, return the part trimmed
    return part;
  });
  return formatted.join(', ');
};

export const generateQuotePDF = (data: QuoteData) => {
  const doc = new jsPDF('p', 'mm', 'a4');
  
  // Format Date and Time (with seconds as requested)
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const formattedDateTime = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  
  const quoteId = data.orderId || `MM-QT-${year}${month}${day}-${Math.floor(1000 + Math.random() * 9000)}`;

  const startX = 15;
  let currentY = 15;

  // 1. HEADER BAND (Deep Navy Blue #0f172a)
  doc.setFillColor(15, 23, 42); 
  doc.rect(startX, currentY, 180, 24, 'F');
  
  // Header text
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('MM SOLUTIONS', startX + 7, currentY + 9);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(245, 158, 11); // Amber / Gold color text (#f59e0b)
  doc.text('PREMIUM PACKAGED DRINKING WATER & CUSTOM BRANDING', startX + 7, currentY + 16);
  
  // Header Right side
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('OFFICIAL QUOTATION', 190, currentY + 9, { align: 'right' });
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(226, 232, 240); // Light slate grey
  doc.text(`Generated: ${formattedDateTime}`, 190, currentY + 16, { align: 'right' });

  currentY += 24;

  // 2. COMPANY & OWNER DETAILS (Side by side)
  currentY += 8;
  
  // Left: Company Info
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59); // Slate-800
  doc.text('Service Provider:', startX, currentY);
  
  let providerY = currentY + 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105); // Slate-600
  doc.text('Veerabhadreshwar Beverages,', startX, providerY);
  
  providerY += 4.5;
  doc.text('Chintaki, Tq Aurad, Dist Bidar.', startX, providerY);
  
  // Highlighted MM Solutions line
  providerY += 4.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42); // Deep bold dark text
  doc.text('Mkt by M.M Solutions', startX, providerY);
  
  // Return to normal font for remaining details
  providerY += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('8904528655-9082015024', startX, providerY);
  
  providerY += 4.5;
  doc.text('FSSAI License No:11223306000035', startX, providerY);
  
  providerY += 4.5;
  doc.text('BIS / ISI Standard: IS 14543', startX, providerY);

  // Right: Owner Details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('Proprietor & Contact:', 115, currentY);
  
  let ownerY = currentY + 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42); // Deep bold text for MM Solutions
  doc.text('MM Solutions', 115, ownerY);

  ownerY += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Owner: Dattatri Methre', 115, ownerY);

  ownerY += 4.5;
  doc.text('Phone: +91 89045 28655', 115, ownerY);

  ownerY += 4.5;
  doc.text('Email: gnyaneshwarmethre1100@gmail.com', 115, ownerY);

  ownerY += 4.5;
  doc.text(`Quote Reference: ${quoteId}`, 115, ownerY);

  ownerY += 4.5;
  doc.text('Status: Ready to Manufacture', 115, ownerY);

  currentY += 34;

  // Divider Line
  doc.setDrawColor(226, 232, 240); // Slate-200
  doc.setLineWidth(0.5);
  doc.line(startX, currentY, 195, currentY);

  // 3. CUSTOMER / CLIENT CARD (Elegant panel background with dynamic size)
  currentY += 5;
  
  const col1Width = 85;
  const col2Width = 80;
  
  // Left Column (Quotation Details)
  const companyName = data.restaurantName ? data.restaurantName.trim() : 'jb';
  const restaurantLines = doc.splitTextToSize(`Restaurant / Company Name: ${companyName}`, col1Width);
  
  const repName = `Contact Representative: ${data.customerName}`;
  const representativeLines = doc.splitTextToSize(repName, col1Width);
  
  const formattedPhone = formatMultiplePhones(data.customerPhone);
  const orderedPhone = `Phone Number: ${formattedPhone}`;
  const orderedPhoneLines = doc.splitTextToSize(orderedPhone, col1Width);
  
  const pincodeArea = `Pincode Area: ${data.pincode} (Karnataka)`;
  const pincodeLines = doc.splitTextToSize(pincodeArea, col1Width);

  // Right Column (Registered Account Login Credentials - ONLY for Admin PDF)
  const showLoginDetails = !!data.isAdmin;

  let loginGmailLines: string[] = [];
  let loginNumLines: string[] = [];
  
  if (showLoginDetails) {
    let logGmail = data.loginEmail ? data.loginEmail.trim() : (data.customerEmail ? data.customerEmail.trim() : '');
    
    // If empty or a generated placeholder, look up the genuine registered Gmail using the phone number
    if (!logGmail || logGmail.endsWith('@mmsolution.in') || !logGmail.includes('@')) {
      const searchPhone = data.loginPhone || data.customerPhone || '';
      const resolved = getRealUserEmail(searchPhone);
      if (resolved) {
        logGmail = resolved;
      } else if (data.customerEmail && data.customerEmail.includes('@') && !data.customerEmail.endsWith('@mmsolution.in')) {
        logGmail = data.customerEmail.trim();
      } else {
        logGmail = 'Not Provided';
      }
    }

    loginGmailLines = doc.splitTextToSize(`Login Gmail: ${logGmail}`, col2Width);
    
    const logNum = data.loginPhone ? data.loginPhone.trim() : (data.customerPhone ? data.customerPhone.trim() : 'Guest / Not Registered');
    const formattedLogNum = logNum !== 'Guest / Not Registered' ? formatMultiplePhones(logNum) : logNum;
    loginNumLines = doc.splitTextToSize(`Login Number: ${formattedLogNum}`, col2Width);
  }
  
  const dAddr = data.deliveryAddress ? data.deliveryAddress.trim() : 'Not Provided';
  const addressLines = doc.splitTextToSize(`Delivery Address: ${dAddr}`, col2Width);

  // Dynamic Height calculation to avoid overlapping
  const col1Height = (restaurantLines.length + representativeLines.length + orderedPhoneLines.length + pincodeLines.length) * 4.5 + 16;
  const col2Height = (loginGmailLines.length + loginNumLines.length + addressLines.length) * 4.5 + 16;
  
  const detailsHeight = Math.max(col1Height, col2Height, 35);
  const cardHeight = detailsHeight + 8;

  // Draw card background
  doc.setFillColor(248, 250, 252); // Slate-50 background
  doc.rect(startX, currentY, 180, cardHeight, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.rect(startX, currentY, 180, cardHeight, 'S');
  
  // Header labels inside card
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42); // Slate-900
  doc.text('QUOTATION ISSUED TO:', startX + 5, currentY + 6);
  doc.text(showLoginDetails ? 'ACCOUNT & DELIVERY INFO:' : 'DELIVERY INFO:', 110, currentY + 6);
  
  // Content left side (Quotation Issued To)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85); // Slate-700
  
  let col1Y = currentY + 12;
  doc.text(restaurantLines, startX + 5, col1Y);
  col1Y += restaurantLines.length * 4.5 + 1.5;
  
  doc.text(representativeLines, startX + 5, col1Y);
  col1Y += representativeLines.length * 4.5 + 1.5;
  
  doc.text(orderedPhoneLines, startX + 5, col1Y);
  col1Y += orderedPhoneLines.length * 4.5 + 1.5;
  
  doc.text(pincodeLines, startX + 5, col1Y);

  // Content right side (Account Login Credentials and Delivery Address)
  let col2Y = currentY + 12;
  if (showLoginDetails) {
    doc.text(loginGmailLines, 110, col2Y);
    col2Y += loginGmailLines.length * 4.5 + 1.5;
    
    doc.text(loginNumLines, 110, col2Y);
    col2Y += loginNumLines.length * 4.5 + 1.5;
  }
  
  doc.text(addressLines, 110, col2Y);

  currentY += cardHeight;

  // 4. TECHNICAL SPECIFICATIONS
  currentY += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 58, 138); // Deep Navy
  doc.text('TECHNICAL & DESIGN SPECIFICATIONS', startX, currentY);
  
  currentY += 5;
  // Specs table columns
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  
  doc.text(`Bottle Size / Volume: ${data.bottleSize}`, startX, currentY);
  doc.text(`Branding Style: ${data.brandingType}`, startX, currentY + 5);
  doc.text(`Cap Thread Color: ${data.capColor ? data.capColor.toUpperCase() : 'STANDARD BLUE'}`, startX, currentY + 10);
  
  doc.text(`Label Material: Waterproof Gloss (Premium High-Strength)`, 110, currentY);
  doc.text(`Required Date: ${data.requiredDate}`, 110, currentY + 5);
  doc.text(`Quality Check: Passed Multi-Stage Mineral Filtration`, 110, currentY + 10);

  currentY += 16;

  // 5. ITEMIZED BILLING TABLE (Statement Bill Rate Model)
  const calcBoxes = data.boxes || bottlesToBoxes(data.quantity);
  const rateBox = data.ratePerBox || STATEMENT_BILL_RATE_PER_BOX;
  const quoteTotal = data.totalAmount || calculateStatementBillAmount(calcBoxes);

  doc.setFillColor(30, 58, 138); // Deep Navy table header background
  doc.rect(startX, currentY, 180, 8, 'F');
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text('Item Description & Specs', startX + 3, currentY + 5.5);
  doc.text('Packaging', 105, currentY + 5.5, { align: 'center' });
  doc.text('Bottles', 135, currentY + 5.5, { align: 'center' });
  doc.text('Rate / Box', 160, currentY + 5.5, { align: 'center' });
  doc.text('Amount (Rs)', 185, currentY + 5.5, { align: 'center' });

  currentY += 8;
  doc.setDrawColor(241, 245, 249); // Slate-100 grid line
  doc.line(startX, currentY, 195, currentY);
  
  // Table row content
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  
  // Word wrapping on description to prevent overlapping
  const descLines = doc.splitTextToSize(`Custom Packaged Drinking Water (${data.bottleSize}) - ${data.brandingType}`, 75);
  doc.text(descLines, startX + 3, currentY + 5);
  
  doc.text(`${calcBoxes} Box${calcBoxes > 1 ? 'es' : ''}`, 105, currentY + 5, { align: 'center' });
  doc.text(`${data.quantity}`, 135, currentY + 5, { align: 'center' });
  doc.text(`Rs. ${rateBox.toFixed(2)}`, 160, currentY + 5, { align: 'center' });
  
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`Rs. ${quoteTotal.toFixed(2)}`, 185, currentY + 5, { align: 'center' });

  const rowHeight = Math.max(descLines.length * 4.5 + 3, 10);
  currentY += rowHeight;

  // Bottom table line
  doc.setDrawColor(203, 213, 225); // Slate-300
  doc.line(startX, currentY, 195, currentY);

  // Total Summary Highlight Row
  currentY += 2;
  doc.setFillColor(248, 250, 252); // Slate-50 background
  doc.roundedRect(startX, currentY, 180, 10, 1.5, 1.5, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(startX, currentY, 180, 10, 1.5, 1.5, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 58, 138);
  doc.text('TOTAL PAYABLE AMOUNT:', startX + 5, currentY + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('(Official Statement Bill Rate: Rs. 99.99 / Box • All Inclusive)', startX + 55, currentY + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Rs. ${quoteTotal.toFixed(2)}`, 190, currentY + 6.5, { align: 'right' });

  currentY += 16;

  // 6. TERMS AND CONDITIONS
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Terms and Conditions / Guidelines:', startX, currentY);
  
  currentY += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); // Slate-500
  const terms = [
    '1. Orders can be placed for any number of boxes (min 1 Box / 12 bottles) billed at official statement rate of Rs. 99.99 per box.',
    '2. High-grade 100% waterproof high-gloss printed labels with premium adhesive are used.',
    '3. Label design layout and regulatory specifications will be approved by MM Solutions before mass production.',
    '4. Estimated Lead Time: 3 to 7 working days from artwork confirmation.',
    '5. This quote is digitally generated and valid for 30 days from the date of issuance.',
    '6. All mineral water processed strictly follows IS 14543 standards and contains vital minerals.'
  ];
  doc.text(terms, startX, currentY);

  currentY += 32;

  // 7. SIGNATURES & PROOFS
  doc.setDrawColor(226, 232, 240);
  doc.line(startX, currentY, 195, currentY);

  currentY += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text('Prepared & Approved By:', startX, currentY);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text([
    'MM Solutions Design Team',
    'Proprietor: Dattatri Methre',
    'Bidar District, Karnataka'
  ], startX, currentY + 5);

  // Signature Block Right Side
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Authorized Signatory:', 145, currentY);
  
  doc.setFont('italic', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 58, 138);
  doc.text('Dattatri Methre', 145, currentY + 8); // Elegant placeholder font style representation
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('_________________________', 145, currentY + 10);
  doc.text('For MM Solutions (Prop.)', 145, currentY + 14);

  // Footer visual accent line
  doc.setFillColor(245, 158, 11); // Amber Accent Bar
  doc.rect(startX, 278, 180, 1, 'F');
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Thank you for choosing MM Solutions - Your Premium Customized Water Brand Partner!', 100, 283, { align: 'center' });

  // Save the PDF using the exact dynamic file name pattern
  const restNameClean = data.restaurantName ? data.restaurantName.trim() : 'Individual';
  const contactNameClean = data.customerName ? data.customerName.trim() : 'Customer';
  const fileName = `mm solution (${restNameClean}, ${contactNameClean}).pdf`;
  
  doc.save(fileName);
};
