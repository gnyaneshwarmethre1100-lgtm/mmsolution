import {useProducts} from "../lib/products";
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { 
  UploadCloud, ArrowRight, Sparkles, Layers, CheckCircle2, 
  HelpCircle, ShieldCheck, Eye, Check, AlertCircle, Info,
  Building2, Phone, MapPin, Instagram, Package, Calendar, Activity, Tag,
  ChevronDown, ChevronRight, Compass, Loader2, Wifi, WifiOff, HardDrive
} from 'lucide-react';
import { BottleSize, IN_STOCK_BOTTLE_SIZES, sanitizeBottleSize, validateIndianPhone } from '../types';
import { BottleMockup } from '../components/BottleMockup';
import { LABEL_THEMES, LabelDesign, LabelTheme } from '../components/LabelDesign';
import toast from 'react-hot-toast';
import { useStore } from '../store/useStore';
import { isGuestUser, guardOrderAction } from '../lib/authGuard';
import { safeLocalStorageGet, safeLocalStorageSet } from '../lib/safeStorage';
import { idbSaveItem } from '../lib/idbStorage';
import { isUserBlocked } from '../lib/userStorage';
import { BlockedCustomerNoticeModal } from '../components/BlockedCustomerNoticeModal';
import { 
  calculateStatementBillAmount, 
  bottlesToBoxes, 
  boxesToBottles, 
  STATEMENT_BILL_RATE_PER_BOX, 
  formatINR 
} from '../lib/statementPricing';

export default function Order() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, language } = useStore();

  const t = {
    en: {
      studioTitle: 'Water Bottle Order Studio',
      studioSubtitle: 'Configure your bottle size, quantity, and branding. All label designs are professionally crafted by MM Solutions to prevent errors.',
      sizeQtyTitle: 'Bottle Size & Quantity',
      qtyLabel: 'Boxes & Total Quantity (Official Bill Statement Rate: ₹99.99 / Box)',
      requiredDateLabel: 'Required Date',
      brandingTypeTitle: 'Branding Type Selection',
      
      mmSolutionLabel: 'MM Solution Bottles',
      mmSolutionDesc: 'Pre-approved signature MM Solution premium water bottle design. Takes owner details.',
      
      customLabel: 'Custom Bottle and Label',
      customDesc: 'Fully custom label designed by our team with your restaurant name, contact phone, and delivery address details.',
      
      barelyLabel: 'Barely Bottles',
      barelyDesc: 'Ultra-clean, sleek, lightly branded presentation for minimalist aesthetic appeal.',
      
      otherBrandLabel: 'Other Brand Bottles',
      otherBrandDesc: 'Custom-branded bottles for non-restaurant corporate businesses, schools, public events, or brands.',
      
      businessDetailsTitle: 'Order Details & Business Info',
      restNameLabel: 'Restaurant / Hotel / Brand Name',
      phoneLabel: 'Contact Phone Number',
      addressLabel: 'Delivery Address Info',
      instagramLabel: 'Instagram Handle (Optional)',

      designCoordinationTitle: 'Professional Design Service',
      designCoordinationDesc: 'To ensure perfect layout alignment, regulatory compliance, and stunning print quality, ALL bottle and label designs are professionally designed and finalized directly by our internal design team. No self-service design tools are provided.',
      designBtnWhatsApp: 'Discuss Design on WhatsApp',
      designBtnCall: 'Call Design Desk (8904528655)',

      btnContinue: 'Continue to Checkout',
      mockupTitle: '3D Transparent Realistic Mockup',
      mockupSubtitle: 'Live water bottle design style reference',
      specTitle: 'Specification',
      specVal: 'Value',
      specVol: 'Bottle Volume:',
      specMat: 'Label Material:',
      specMatVal: '100% Waterproof Gloss',
      specTheme: 'Theme Style:',
      specCap: 'Cap Color Thread:',
      specOrdVol: 'Order Volume:',
      specStatus: 'Design Status:',
      statusApproved: '✓ DESIGNED BY US',
      statusWaiting: '✓ READY TO FINALIZE',
      infoNote: 'All water bottles manufactured use 100% medical-grade BPA-free transparent PET plastic, pre-filled with high-grade multi-stage micro-filtered mineral water.',
      minMOQError: 'Please order at least 1 box (12 bottles)',
      approveError: "Please make sure to fill in all the required restaurant details.",
      
      otherBrandsTitle: 'Choose Brand Style',
      otherBrandsSubtitle: 'Select any bottle type brand pattern for your order:',
      extraDetailsTitle: 'Additional Restaurant/Hotel Details (Optional)',
      gstinLabel: 'GSTIN (Optional)',
      fssaiLabel: 'FSSAI License No. (Optional)',
      colorPrefLabel: 'Preferred Theme / Accent Colors (Optional)',
      dailyUsageLabel: 'Estimated Daily Bottle Consumption (Optional)',
      mandatoryCheckboxLabel: 'I acknowledge that I must discuss the label design with MM Solutions (Mandatory to proceed)',
      mandatoryWarning: 'Mandatory: Please check the box to confirm you will discuss or have discussed the label design via WhatsApp or Call!',
      activeDiscussionRequired: 'Mandatory Design Discussion',
      activeDiscussionDesc: 'Since you selected MM Solution or Custom Bottle, you must discuss the design with MM Solutions. Please click the button below to contact us or acknowledge via the checkbox.'
    },
    kn: {
      studioTitle: 'ನೀರಿನ ಬಾಟಲಿ ಆರ್ಡರ್ ಸ್ಟುಡಿಯೋ',
      studioSubtitle: 'ನಿಮ್ಮ ಬಾಟಲ್ ಗಾತ್ರ, ಪ್ರಮಾಣ ಮತ್ತು ಬ್ರ್ಯಾಂಡಿಂಗ್ ಪ್ರಕಾರವನ್ನು ಆರಿಸಿ. ಎಲ್ಲಾ ವಿನ್ಯಾಸಗಳನ್ನು ನಮ್ಮ ತಂಡವು ವೃತ್ತಿಪರವಾಗಿ ಸಿದ್ಧಪಡಿಸುತ್ತದೆ.',
      sizeQtyTitle: 'ಬಾಟಲ್ ಗಾತ್ರ ಮತ್ತು ಪ್ರಮಾಣ',
      qtyLabel: 'ಬಾಕ್ಸ್‌ಗಳು ಮತ್ತು ಒಟ್ಟು ಪ್ರಮಾಣ (ದರ: ₹99.99 / ಬಾಕ್ಸ್)',
      requiredDateLabel: 'ಅಗತ್ಯವಿರುವ ದಿನಾಂಕ',
      brandingTypeTitle: 'ಬ್ರ್ಯಾಂಡಿಂಗ್ ಪ್ರಕಾರದ ಆಯ್ಕೆ',
      
      mmSolutionLabel: 'MM ಸೊಲ್ಯೂಷನ್ ಬಾಟಲಿಗಳು',
      mmSolutionDesc: 'ಸ್ಟ್ಯಾಂಡರ್ಡ್ ರಿಫ್ರೆಶ್ ಮಾಡುವ MM ಸೊಲ್ಯೂಷನ್ ಬ್ರ್ಯಾಂಡಿಂಗ್ ಹೊಂದಿರುವ ಬಾಟಲಿಗಳು. ಮಾಲೀಕರ ವಿವರಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳುತ್ತದೆ.',
      
      customLabel: 'ಕಸ್ಟಮ್ ಬಾಟಲಿ ಮತ್ತು ಲೇಬಲ್',
      customDesc: 'ನಿಮ್ಮ ಸ್ವಂತ ರೆಸ್ಟೋರೆಂಟ್/ಹೋಟೆಲ್ ಹೆಸರು ಮತ್ತು ವಿಳಾಸದೊಂದಿಗೆ ಕಸ್ಟಮೈಸ್ ಮಾಡಿದ ಬಾಟಲಿಗಳು. ಅಂತಿಮ ವಿನ್ಯಾಸವನ್ನು ನಮ್ಮ ತಂಡವು ಮಾಡುತ್ತದೆ.',
      
      barelyLabel: 'ಬೇರ್ಲಿ ಬಾಟಲಿಗಳು',
      barelyDesc: 'ಸರಳ ಮತ್ತು ಅತ್ಯಂತ ಕನಿಷ್ಠ ಬ್ರ್ಯಾಂಡಿಂಗ್ ಹೊಂದಿರುವ ಅಲ್ಟ್ರಾ-ಕ್ಲೀನ್, ಸುಂದರವಾದ ನೀರಿನ ಬಾಟಲಿಗಳು.',
      
      otherBrandLabel: 'ಇತರ ಬ್ರ್ಯಾಂಡ್ ಬಾಟಲಿಗಳು',
      otherBrandDesc: 'ಕಾರ್ಪೊರೇಟ್ ಸಂಸ್ಥೆಗಳು, ಈವೆಂಟ್‌ಗಳು ಅಥವಾ ಇತರ ಬ್ರ್ಯಾಂಡ್‌ಗಳಿಗಾಗಿ ಕಸ್ಟಮೈಸ್ ಮಾಡಿದ ನೀರಿನ ಬಾಟಲಿಗಳು.',
      
      businessDetailsTitle: 'ಆರ್ಡರ್ ವಿವರಗಳು ಮತ್ತು ವ್ಯವಹಾರ ಮಾಹಿತಿ',
      restNameLabel: 'ರೆಸ್ಟೋರೆಂಟ್ / ಹೋಟೆಲ್ / ಬ್ರ್ಯಾಂಡ್ ಹೆಸರು',
      phoneLabel: 'ಸಂಪರ್ಕ ಫೋನ್ ಸಂಖ್ಯೆ',
      addressLabel: 'ವಿತರಣಾ ವಿಳಾಸ ಮಾಹಿತಿ',
      instagramLabel: 'ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್ ಐಡಿ (ಐಚ್ಛಿಕ)',

      designCoordinationTitle: 'ವೃತ್ತಿಪರ ವಿನ್ಯಾಸ ಸೇವೆ',
      designCoordinationDesc: 'ಮುದ್ರಣ ದೋಷಗಳನ್ನು ತಡೆಗಟ್ಟಲು ಮತ್ತು ಅತ್ಯುತ್ತಮ ಮುದ್ರಣ ಗುಣಮಟ್ಟವನ್ನು ಕಾಪಾಡಿಕೊಳ್ಳಲು, ಲೇಬಲ್ ವಿನ್ಯಾಸವನ್ನು ನಮ್ಮ ವೃತ್ತಿಪರ ತಂಡವು ಮಾಡುತ್ತದೆ. ನೀವು ಸ್ವತಃ ವಿನ್ಯಾಸ ಮಾಡುವ ಅಗತ್ಯವಿಲ್ಲ.',
      designBtnWhatsApp: 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ವಿನ್ಯಾಸದ ಬಗ್ಗೆ ಚರ್ಚಿಸಿ',
      designBtnCall: 'ವಿನ್ಯಾಸ ತಂಡಕ್ಕೆ ಕರೆ ಮಾಡಿ (8904528655)',

      btnContinue: 'ಚೆಕ್‌ಔಟ್‌ಗೆ ಮುಂದುವರಿಯಿರಿ',
      mockupTitle: 'ರಿಯಲಿಸ್ಟಿಕ್ 3D ಪಾರದರ್ಶಕ ಮುನ್ನೋಟ',
      mockupSubtitle: 'ಲೈವ್ ನೀರಿನ ಬಾಟಲ್ ಮಾದರಿ ಶೈಲಿ',
      specTitle: 'ವಿವರಣೆ',
      specVal: 'ಮೌಲ್ಯ',
      specVol: 'ಬಾಟಲ್ ಪರಿಮಾಣ:',
      specMat: 'ಲೇಬಲ್ ವಸ್ತು:',
      specMatVal: '100% ಜಲನಿರೋಧಕ ಹೊಳಪು',
      specTheme: 'ಥೀಮ್ ಶೈಲಿ:',
      specCap: 'ಕ್ಯಾಪ್ ಬಣ್ಣ:',
      specOrdVol: 'ಆರ್ಡರ್ ಪ್ರಮಾಣ:',
      specStatus: 'ವಿನ್ಯಾಸ ಸ್ಥಿತಿ:',
      statusApproved: '✓ ನಮ್ಮ ತಂಡದ ವಿನ್ಯಾಸ',
      statusWaiting: '✓ ಸಿದ್ಧಪಡಿಸಲಾಗಿದೆ',
      infoNote: 'ತಯಾರಿಸಿದ ಎಲ್ಲಾ ನೀರಿನ ಬಾಟಲಿಗಳು 100% ವೈದ್ಯಕೀಯ ದರ್ಜೆಯ ಬಿಪಿಎ-ಮುಕ್ತ ಪಾರದರ್ಶಕ ಪಿಇಟಿ ಪ್ಲಾಸ್ಟಿಕ್ ಅನ್ನು ಬಳಸುತ್ತವೆ, ಜೊತೆಗೆ ಉತ್ತಮ ಗುಣಮಟ್ಟದ ಖನಿಜಯುಕ್ತ ನೀರನ್ನು ಬಳಸುತ್ತವೆ.',
      minMOQError: 'ದಯವಿಟ್ಟು ಕನಿಷ್ಠ 1 ಬಾಕ್ಸ್ (12 ಬಾಟಲಿಗಳು) ಆರ್ಡರ್ ಮಾಡಿ',
      approveError: "ದಯವಿಟ್ಟು ನಿಮ್ಮ ವ್ಯವಹಾರದ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ.",

      otherBrandsTitle: 'ಬ್ರಾಂಡ್ ಶೈಲಿಯನ್ನು ಆರಿಸಿ',
      otherBrandsSubtitle: 'ನಿಮ್ಮ ಆರ್ಡರ್‌ಗಾಗಿ ಯಾವುದೇ ಬಾಟಲಿ ಪ್ರಕಾರದ ಬ್ರ್ಯಾಂಡ್ ಪ್ಯಾಟರ್ನ್ ಆಯ್ಕೆಮಾಡಿ:',
      extraDetailsTitle: 'ಹೆಚ್ಚುವರಿ ರೆಸ್ಟೋರೆಂಟ್/ಹೋಟೆಲ್ ವಿವರಗಳು (ಐಚ್ಛಿಕ)',
      gstinLabel: 'ಜಿಎಸ್‌ಟಿಐಎನ್ (ಐಚ್ಛಿಕ)',
      fssaiLabel: 'ಎಫ್‌ಎಸ್‌ಎಸ್‌ಎಐ ಲೈಸೆನ್ಸ್ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ)',
      colorPrefLabel: 'ಆದ್ಯತೆಯ ಬಣ್ಣಗಳು / ಅಕ್ಸೆಂಟ್‌ಗಳು (ಐಚ್ಛಿಕ)',
      dailyUsageLabel: 'ದೈನಂದಿನ ಅಂದಾಜು ಬಾಟಲ್ ಬಳಕೆ (ಐಚ್ಛಿಕ)',
      mandatoryCheckboxLabel: 'ನಾನು ವಿನ್ಯಾಸದ ಬಗ್ಗೆ ಎಂಎಂ ಸೊಲ್ಯೂಷನ್ಸ್ ಜೊತೆಗೆ ಚರ್ಚಿಸಬೇಕು ಎಂದು ಒಪ್ಪಿಕೊಳ್ಳುತ್ತೇನೆ (ಮುಂದುವರಿಯಲು ಕಡ್ಡಾಯ)',
      mandatoryWarning: 'ಕಡ್ಡಾಯ: ವಿನ್ಯಾಸದ ಬಗ್ಗೆ ವಾಟ್ಸಾಪ್ ಅಥವಾ ಕರೆ ಮೂಲಕ ಚರ್ಚಿಸಲು ದಯವಿಟ್ಟು ಬಾಕ್ಸ್ ಅನ್ನು ಪರಿಶೀಲಿಸಿ!',
      activeDiscussionRequired: 'ಕಡ್ಡಾಯ ವಿನ್ಯಾಸ ಚರ್ಚೆ',
      activeDiscussionDesc: 'ನೀವು ಎಂಎಂ ಸೊಲ್ಯೂಷನ್ ಅಥವಾ ಕಸ್ಟಮ್ ಬಾಟಲಿಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿರುವುದರಿಂದ, ನೀವು ಎಂಎಂ ಸೊಲ್ಯೂಷನ್ಸ್‌ನೊಂದಿಗೆ ವಿನ್ಯಾಸದ ಬಗ್ಗೆ ಚರ್ಚಿಸಬೇಕು. ದಯವಿಟ್ಟು ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಲು ಕೆಳಗಿನ ಬಟನ್ ಕ್ಲಿಕ್ ಮಾಡಿ ಅಥವಾ ಚೆಕ್‌ಬಾಕ್ಸ್ ಮೂಲಕ ಒಪ್ಪಿಕೊಳ್ಳಿ.'
    }
  }[language];

  // Initial values from query parameter or passed location state
  const prefilled = location.state?.prefilledLabel;
  const passedOrder = location.state?.orderData;
  const stock = useProducts()
  const fromMMSolution = location.state?.fromMMSolution === true;
  const rawSize = (searchParams.get('size') || passedOrder?.size || prefilled?.size || '500ml') as string;
  const sizeFromQuery: BottleSize = sanitizeBottleSize(rawSize);

  // Form states
  const [activeStep, setActiveStep] = useState<number>(1);
  const [size, setSize] = useState<BottleSize>(sizeFromQuery);
  const initialBoxes = passedOrder?.boxes || (passedOrder?.quantity ? bottlesToBoxes(passedOrder.quantity) : 1);
  const [boxes, setBoxes] = useState<number>(initialBoxes);
  const [quantity, setQuantity] = useState<number>(passedOrder?.quantity || boxesToBottles(initialBoxes));
  const [requiredDate, setRequiredDate] = useState<string>('');

  const handleBoxesChange = (newBoxes: number) => {
    const validBoxes = Math.max(1, Math.round(Number(newBoxes) || 1));
    setBoxes(validBoxes);
    setQuantity(boxesToBottles(validBoxes));
  };

  const handleBottlesChange = (newBottles: number) => {
    const val = Math.max(1, Number(newBottles) || 1);
    setQuantity(val);
    setBoxes(bottlesToBoxes(val));
  };
  
  // Set up brandingType states - Supporting MM Solution, Custom, Barely, and Other Brand
  const [brandingType, setBrandingType] = useState<'MM Solution' | 'Custom' | 'Barely' | 'Other Brand'>(() => {
    if (fromMMSolution) return 'MM Solution';
    const bType = location.state?.brandingType || passedOrder?.brandingType;
    if (bType) {
      if (bType === 'Any' || bType === 'Standard' || bType === 'MM Solution') return 'MM Solution';
      if (bType === 'Custom') return 'Custom';
      if (bType === 'Barely') return 'Barely';
      if (bType.startsWith('Other Brand')) return 'Other Brand';
    }
    return prefilled ? 'Custom' : 'MM Solution';
  });

  // Mandatory design discussion states
  const [hasDiscussed, setHasDiscussed] = useState<boolean>(false);
  
  // Extra details from restaurant/hotel/business
  const [gstin, setGstin] = useState<string>(passedOrder?.labelDetails?.gstin || '');
  const [fssai, setFssai] = useState<string>(passedOrder?.labelDetails?.fssai || '');
  const [preferredAccentColor, setPreferredAccentColor] = useState<string>(passedOrder?.labelDetails?.preferredAccentColor || '');
  const [dailyConsumption, setDailyConsumption] = useState<string>(passedOrder?.labelDetails?.dailyConsumption || '');

  // Other brand selections
  const [selectedOtherBrand, setSelectedOtherBrand] = useState<string>(passedOrder?.labelDetails?.selectedOtherBrand || 'bisleri');

  // Client input details - prefill from reorder state if provided
  const [restaurantName, setRestaurantName] = useState<string>(passedOrder?.labelDetails?.restaurantName || prefilled?.restaurantName || '');
  const [phone, setPhone] = useState<string>(passedOrder?.labelDetails?.phone || prefilled?.phone || '');
  const [address, setAddress] = useState<string>(passedOrder?.labelDetails?.address || prefilled?.address || '');
  const [instagram, setInstagram] = useState<string>(passedOrder?.labelDetails?.instagram || prefilled?.instagram || '');
  const [isDetecting, setIsDetecting] = useState<boolean>(false);

  // Network connection state detection
  const [isOnline, setIsOnline] = useState<boolean>(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  const [missingFieldId, setMissingFieldId] = useState<string | null>(null);
  const [missingFieldMsg, setMissingFieldMsg] = useState<string>('');

  const OTHER_BRANDS = [
    { id: 'bisleri', name: 'Bisleri Style', icon: '🟢', desc: 'Classic green ribbed bottle presentation' },
    { id: 'sanrich', name: 'Sanrich Style', icon: '💧', desc: 'Premium custom design with deep elegant wave contours' },
    { id: 'kinley', name: 'Kinley Style', icon: '🔵', desc: 'Deep blue sleek premium wave pattern' },
    { id: 'aquafina', name: 'Aquafina Style', icon: '💎', desc: 'Hexagonal transparent ice style bottle' },
    { id: 'bailey', name: 'Bailley Style', icon: '🟤', desc: 'Sturdy travel-friendly premium grip' },
    { id: 'himalayan', name: 'Himalayan Style', icon: '🏔️', desc: 'Ultra-clear high-end square glass-like contour' },
    { id: 'evian', name: 'Evian Style', icon: '⚜️', desc: 'Luxury mountain-cut alpine glass-like aesthetic' },
    { id: 'tata_copper', name: 'Tata Copper Style', icon: '🔶', desc: 'Elegant copper-infused healthy therapeutic design' },
    { id: 'kingfisher', name: 'Kingfisher Style', icon: '🔴', desc: 'Sporty active-grip premium lifestyle look' },
    { id: 'rail_neer', name: 'Rail Neer Style', icon: '🚆', desc: 'Official high-strength double-ribbed sturdy shape' },
    { id: 'fiji', name: 'Fiji Style', icon: '🌺', desc: 'Aesthetic square luxury tropical water look' },
    { id: 'vedica', name: 'Vedica Style', icon: '🌿', desc: 'Slender clear organic mountain spring pattern' },
    { id: 'custom_corporate', name: 'Custom Corporate Brand', icon: '🏢', desc: 'Any other custom school/corporate style bottle' },
  ];

  // Guest user protection guard - prevent guest users from placing orders
  useEffect(() => {
    if (isGuestUser(user)) {
      guardOrderAction(user, navigate, language);
    }
  }, [user, navigate, language]);

  // Auto reset discussion status when branding type changes
  useEffect(() => {
    setHasDiscussed(false);
  }, [brandingType]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Auto-save draft order configuration locally to guarantee no loss during network interrupts
  useEffect(() => {
    const draftPayload = {
      size,
      quantity,
      requiredDate,
      brandingType,
      selectedOtherBrand,
      restaurantName,
      phone,
      address,
      instagram,
      gstin,
      fssai,
      preferredAccentColor,
      dailyConsumption,
      updatedAt: new Date().toISOString()
    };
    safeLocalStorageSet('mm_order_studio_draft:'+user.id, JSON.stringify(draftPayload));
    idbSaveItem('orders', { id: 'draft_active_order', ...draftPayload }).catch(() => {});
  }, [
    size, quantity, requiredDate, brandingType, selectedOtherBrand,
    restaurantName, phone, address, instagram, gstin, fssai, preferredAccentColor, dailyConsumption
  ]);

  const highlightAndScrollTo = (elementId: string, message?: string) => {
    setMissingFieldId(elementId);
    if (message) {
      setMissingFieldMsg(message);
      toast.error(message, { position: 'top-center', duration: 5000 });
    }

    // Delay slightly to allow React to render the missing option alert banner
    setTimeout(() => {
      const targetEl = document.getElementById(elementId + '-container') || document.getElementById(elementId);
      if (targetEl) {
        // Scroll directly to the middle of the screen
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        
        // Calculate offset to ensure full visibility in screen middle
        const rect = targetEl.getBoundingClientRect();
        const absoluteTop = rect.top + window.pageYOffset;
        const middleY = absoluteTop - (window.innerHeight / 2) + (rect.height / 2);
        window.scrollTo({ top: Math.max(0, middleY), behavior: 'smooth' });

        const inputEl = (targetEl.tagName === 'INPUT' || targetEl.tagName === 'TEXTAREA' || targetEl.tagName === 'SELECT') 
          ? (targetEl as HTMLElement) 
          : (targetEl.querySelector('input, textarea, select') as HTMLElement);
        if (inputEl) {
          setTimeout(() => inputEl.focus({ preventScroll: true }), 400);
        }
        
        targetEl.classList.add('ring-8', 'ring-rose-500', 'border-4', 'border-rose-600', 'animate-pulse', 'bg-rose-100/90', 'shadow-2xl', 'scale-[1.02]');
        setTimeout(() => {
          targetEl.classList.remove('ring-8', 'ring-rose-500', 'border-4', 'border-rose-600', 'animate-pulse', 'bg-rose-100/90', 'shadow-2xl', 'scale-[1.02]');
        }, 5000);
      }
    }, 80);
  };

  const handleDetectLocation = async () => {
    if (!navigator.geolocation) {
      toast.error(language === 'en' ? 'Geolocation is not supported by your browser.' : 'ಭೂಸ್ಥಳ ಪತ್ತೆ ವ್ಯವಸ್ಥೆ ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ.');
      return;
    }
    
    setIsDetecting(true);
    const loadingToast = toast.loading(
      language === 'en' ? 'Detecting your Karnataka pincode & location...' : 'ಕರ್ನಾಟಕದ ಪಿನ್‌ಕೋಡ್ ಮತ್ತು ಸ್ಥಳವನ್ನು ಪತ್ತೆ ಮಾಡಲಾಗುತ್ತಿದೆ...'
    );
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=en`
          );
          
          if (!response.ok) throw new Error('API failed');
          
          const data = await response.json();
          if (data && data.address) {
            const postcode = data.address.postcode || '';
            const state = data.address.state || '';
            const city = data.address.city || data.address.town || data.address.village || data.address.suburb || data.address.county || '';
            const neighbourhood = data.address.neighbourhood || data.address.road || '';
            
            let detectedParts: string[] = [];
            if (neighbourhood) detectedParts.push(neighbourhood);
            if (city) detectedParts.push(city);
            
            let detectedAddress = detectedParts.join(', ');
            const isKarnataka = state.toLowerCase().includes('karnataka');
            
            if (postcode) {
              detectedAddress += detectedAddress ? ` - ${postcode}` : postcode;
            }
            detectedAddress += detectedAddress ? `, Karnataka` : `Karnataka`;
            
            setAddress(detectedAddress);
            toast.dismiss(loadingToast);
            
            if (isKarnataka) {
              toast.success(
                language === 'en' 
                  ? `Karnataka location detected! Pincode: ${postcode}` 
                  : `ಕರ್ನಾಟಕದ ಸ್ಥಳ ಪತ್ತೆಯಾಗಿದೆ! ಪಿನ್‌ಕೋಡ್: ${postcode}`
              );
            } else {
              toast.success(
                language === 'en' 
                  ? `Location detected! Pincode: ${postcode}. Please verify if outside Karnataka.` 
                  : `ಸ್ಥಳ ಪತ್ತೆಯಾಗಿದೆ! ಪಿನ್‌ಕೋಡ್: ${postcode}. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ.`
              );
            }
          } else {
            throw new Error('No address found');
          }
        } catch (error) {
          console.error('Error reverse geocoding:', error);
          toast.dismiss(loadingToast);
          toast.error(
            language === 'en' ? 'Could not retrieve address details. Please input manually.' : 'ಸ್ಥಳದ ವಿವರಗಳನ್ನು ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಹಸ್ತಚಾಲಿತವಾಗಿ ನಮೂದಿಸಿ.'
          );
        } finally {
          setIsDetecting(false);
        }
      },
      (error) => {
        console.warn('Geolocation notice:', error?.message || 'Access unavailable or timed out');
        toast.dismiss(loadingToast);
        let errorMsg = language === 'en' ? 'Location access was not available. Please type your address manually.' : 'ಸ್ಥಳ ಪತ್ತೆ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ವಿಳಾಸವನ್ನು ಹಸ್ತಚಾಲಿತವಾಗಿ ನಮೂದಿಸಿ.';
        if (error.code === error.PERMISSION_DENIED) {
          errorMsg = language === 'en' ? 'Location permission was denied. You can enter your delivery address manually below.' : 'ಸ್ಥಳದ ಅನುಮತಿಯನ್ನು ನಿರಾಕರಿಸಲಾಗಿದೆ. ನೀವು ಕೆಳಗೆ ನಿಮ್ಮ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಬಹುದು.';
        } else if (error.code === error.TIMEOUT) {
          errorMsg = language === 'en' ? 'Location request timed out. Please enter your address manually.' : 'ಸ್ಥಳ ಪತ್ತೆ ಮಾಡಲು ಕಾಲಾವಧಿ ಮೀರಿದೆ. ದಯವಿಟ್ಟು ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.';
        }
        toast.error(errorMsg);
        setIsDetecting(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  const today = new Date().toISOString().split('T')[0];

  // Dynamic design presets for the live mockup depending on chosen type
  const mockupTheme = (() => {
    switch (brandingType) {
      case 'MM Solution':
        return LABEL_THEMES.find(t => t.id === 'sky-blue') || LABEL_THEMES[0];
      case 'Custom':
        return LABEL_THEMES.find(t => t.id === 'black-gold') || LABEL_THEMES[1];
      case 'Barely':
        return LABEL_THEMES.find(t => t.id === 'minimal-white') || LABEL_THEMES[3] || LABEL_THEMES[0];
      case 'Other Brand':
        switch (selectedOtherBrand) {
          case 'bisleri':
          case 'vedica':
            return LABEL_THEMES.find(t => t.id === 'green-leaves') || LABEL_THEMES[6];
          case 'sanrich':
          case 'aquafina':
          case 'fiji':
            return LABEL_THEMES.find(t => t.id === 'sky-blue') || LABEL_THEMES[2];
          case 'kinley':
            return LABEL_THEMES.find(t => t.id === 'luxury-blue') || LABEL_THEMES[0];
          case 'bailey':
            return LABEL_THEMES.find(t => t.id === 'cafe-brown') || LABEL_THEMES[4];
          case 'himalayan':
          case 'evian':
            return LABEL_THEMES.find(t => t.id === 'minimal-white') || LABEL_THEMES[3];
          case 'tata_copper':
            return LABEL_THEMES.find(t => t.id === 'black-gold') || LABEL_THEMES[1];
          case 'kingfisher':
            return LABEL_THEMES.find(t => t.id === 'restaurant-red') || LABEL_THEMES[8];
          case 'rail_neer':
          case 'custom_corporate':
          default:
            return LABEL_THEMES.find(t => t.id === 'corporate-teal') || LABEL_THEMES[9];
        }
      default:
        return LABEL_THEMES[0];
    }
  })();

  const mockupCapColor = (() => {
    switch (brandingType) {
      case 'MM Solution':
        return 'blue';
      case 'Custom':
        return 'gold';
      case 'Barely':
        return 'black';
      case 'Other Brand':
        switch (selectedOtherBrand) {
          case 'bisleri':
          case 'vedica':
            return 'green';
          case 'sanrich':
            return 'cyan';
          case 'kinley':
          case 'aquafina':
          case 'fiji':
          case 'rail_neer':
            return 'blue';
          case 'bailey':
          case 'tata_copper':
            return 'gold';
          case 'himalayan':
          case 'evian':
            return 'pink';
          case 'kingfisher':
            return 'red';
          case 'custom_corporate':
          default:
            return 'cyan';
        }
      default:
        return 'blue';
    }
  })();

  const mockupData = {
    name: (brandingType === 'MM Solution') ? 'MM SOLUTION' : (restaurantName || 'YOUR RESTAURANT'),
    tagline: (() => {
      switch (brandingType) {
        case 'MM Solution':
          return 'Pure Multi-Stage Filtered Water';
        case 'Custom':
          return 'Custom Brand • Styled by MM Solutions';
        case 'Barely':
          return 'Ultra-Minimal Clean Water';
        case 'Other Brand':
          return 'Event & Partner Co-Branded Water';
        default:
          return 'Premium Packaged Drinking Water';
      }
    })(),
    phone: phone || '',
    address: address || 'Bengaluru, Karnataka',
    instagram: instagram || '@m.m_solutions__',
    logoText: (() => {
      switch (brandingType) {
        case 'MM Solution':
          return 'MM Solution';
        case 'Custom':
          return 'Your Logo';
        case 'Barely':
          return 'Minimalist';
        case 'Other Brand':
          return 'Co-Brand';
        default:
          return 'Water';
      }
    })(),
    hasQr: brandingType !== 'Barely',
    qrValue: (brandingType === 'MM Solution') ? 'MMSolution' : (restaurantName || 'MM_Solutions')
  };

  const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
  const isCustomerBlocked = isUserBlocked(user);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();

    // Check if customer is blocked from placing orders
    if (isCustomerBlocked || isUserBlocked(phone) || (user?.email && isUserBlocked(user.email))) {
      setIsBlockedModalOpen(true);
      return;
    }

    if (quantity < 12 || boxes < 1) {
      setActiveStep(1);
      highlightAndScrollTo('step-bottle-size-container', t.minMOQError);
      return;
    }

    // Auto-mark design discussion as approved so customers can order directly
    if ((brandingType === 'MM Solution' || brandingType === 'Custom') && !hasDiscussed) {
      setHasDiscussed(true);
    }

    if (!restaurantName || restaurantName.trim() === '') {
      setActiveStep(3);
      highlightAndScrollTo('input-biz-name', language === 'en' ? 'Please enter restaurant / business name.' : 'ದಯವಿಟ್ಟು ರೆಸ್ಟೋರೆಂಟ್ ಅಥವಾ ವ್ಯವಹಾರದ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.');
      return;
    }

    if (!phone || phone.trim() === '' || !validateIndianPhone(phone)) {
      setActiveStep(3);
      highlightAndScrollTo(
        'input-phone',
        language === 'en'
          ? 'Please enter a valid 10-digit Indian mobile number.'
          : 'ದಯವಿಟ್ಟು ಸರಿಯಾದ 10 ಅಂಕಿಗಳ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.'
      );
      return;
    }

    if (!address || address.trim() === '') {
      setActiveStep(3);
      highlightAndScrollTo('input-address', language === 'en' ? 'Please enter delivery address.' : 'ದಯವಿಟ್ಟು ವಿತರಣಾ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.');
      return;
    }
    
    // Package data to match Checkout's expected formats with Statement Bill pricing
    const currentBoxes = Math.max(1, boxes || bottlesToBoxes(quantity));
    const totalBillAmount = calculateStatementBillAmount(currentBoxes);

    if(stock[size]===false)return toast.error("This size is sold out")
    const orderData = {
      submissionId: "MM-" + crypto.randomUUID(),
      cartSize: passedOrder?.cartSize,
      size,
      quantity,
      boxes: currentBoxes,
      ratePerBox: STATEMENT_BILL_RATE_PER_BOX,
      totalAmount: totalBillAmount,
      requiredDate: requiredDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      brandingType: brandingType === 'Other Brand' ? `Other Brand - ${OTHER_BRANDS.find(b => b.id === selectedOtherBrand)?.name || selectedOtherBrand}` : brandingType,
      requireApproval: true,
      labelDetails: {
        name: (user?.name && user.name !== 'Customer' && user.name !== 'Guest') ? user.name : '',
        restaurantName,
        logoText: mockupData.logoText,
        tagline: mockupData.tagline,
        phone,
        address,
        instagram,
        themeId: mockupTheme.id,
        themeName: mockupTheme.name,
        capColor: mockupCapColor,
        hasQr: mockupData.hasQr,
        // Additional business details
        gstin: gstin || null,
        fssai: fssai || null,
        preferredAccentColor: preferredAccentColor || null,
        dailyConsumption: dailyConsumption || null,
        selectedOtherBrand: brandingType === 'Other Brand' ? selectedOtherBrand : null
      }
    };

    // Save to durable client storage for safe offline transfer and recovery
    safeLocalStorageSet('mm_pending_checkout_order:'+user.id, JSON.stringify(orderData));
    idbSaveItem('orders', { id: 'pending_checkout_order', ...orderData }).catch(() => {});

    if (!navigator.onLine) {
      toast(
        language === 'en' 
          ? 'Offline Mode: Order configuration saved securely to your device. Proceeding to checkout.' 
          : 'ಆಫ್‌ಲೈನ್ ಮೋಡ್: ಆರ್ಡರ್ ವಿವರಗಳನ್ನು ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಸಲಾಗಿದೆ.',
        { icon: '💾', duration: 3500 }
      );
    }
    
    navigate('/checkout', { state: { orderData } });
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8" id="order-studio-wrapper">
      
      {/* Blocked Customer Order Studio Banner */}
      {isCustomerBlocked && (
        <div className="mb-5 bg-rose-50 border-2 border-rose-300 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-rose-950 shadow-md shadow-rose-500/10">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 flex items-center justify-center text-rose-600 shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-black uppercase tracking-wider text-rose-900">
                {language === 'en' ? 'Account Restricted from Placing Orders' : 'ಖಾತೆಯಿಂದ ಆರ್ಡರ್ ಮಾಡುವುದನ್ನು ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ'}
              </p>
              <p className="text-xs text-rose-700 mt-0.5">
                {language === 'en' 
                  ? 'You are welcome to customize 3D bottles and explore catalog. To submit real orders, request an unblock from the administrator.' 
                  : 'ನೀವು 3D ಬಾಟಲಿಗಳನ್ನು ಕಸ್ಟಮೈಸ್ ಮಾಡಬಹುದು. ಆರ್ಡರ್ ಮಾಡಲು ನಿರ್ವಾಹಕರಿಂದ ಅನುಮತಿ ಕೇಳಿ.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsBlockedModalOpen(true)}
            className="shrink-0 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            {user?.unblock_request_status === 'pending'
              ? (language === 'en' ? '⏳ Request Pending' : '⏳ ವಿನಂತಿ ಬಾಕಿ ಇದೆ')
              : (language === 'en' ? 'Request Unblock' : 'ಅನ್‌ಬ್ಲಾಕ್ ಕೋರಿಕೆ')}
          </button>
        </div>
      )}

      {/* Offline Status Alert Banner if disconnected */}
      {!isOnline && (
        <div className="mb-4 bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3 text-amber-900 shadow-sm animate-fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-600 shrink-0">
              <WifiOff className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-amber-900">Working in Offline Mode</p>
              <p className="text-[11px] text-amber-700">All bottle designs, quantities, and inputs are saved directly to IndexedDB. Re-sync will execute automatically on reconnect.</p>
            </div>
          </div>
          <span className="shrink-0 text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-amber-200 text-amber-800 border border-amber-300">
            Offline Saved
          </span>
        </div>
      )}

      {/* Compact Visual Header */}
      <div className="text-center max-w-3xl mx-auto mb-5 sm:mb-8" id="order-studio-header">
        <h1 className="text-[26px] font-extrabold text-slate-900 tracking-tight" id="order-studio-title">
          {t.studioTitle}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1" id="order-studio-subtitle">
          {t.studioSubtitle}
        </p>
      </div>

      <form noValidate onSubmit={handleNext} className="w-full max-w-7xl mx-auto" id="order-form">
        {/* 2-Column Responsive Grid on Large Screens */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start" id="order-studio-grid">
          
          {/* LEFT COLUMN: Step 1 & Step 2 (Bottle Config & Branding) */}
          <div className="lg:col-span-6 space-y-5">
            
            {/* Step 1: Bottle Size & Quantity */}
            <div className="bg-white rounded-3xl border border-blue-100 p-4 sm:p-5 shadow-sm space-y-3.5" id="step-bottle-size-container">
              <div
                className="w-full text-left flex items-center justify-between p-3.5 rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-blue-50/30 text-blue-950 shadow-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black bg-blue-600 text-white shadow-xs">1</span>
                  <div>
                    <h3 className="font-black text-sm flex items-center gap-1.5 text-blue-900">
                      <Package className="w-4 h-4 text-blue-600 animate-pulse" />
                      {t.sizeQtyTitle}
                    </h3>
                    <p className="text-[10px] sm:text-xs text-blue-700 font-extrabold">
                      {size} • {quantity} {language === 'en' ? 'Bottles' : 'ಬಾಟಲಿಗಳು'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                      {language === 'en' ? 'Select Bottle Size' : 'ಬಾಟಲ್ ಗಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ'}
                    </span>
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                      {language === 'en' ? '250ml, 300ml & 2L Out of Stock' : '250ಮಿಲಿ, 300ಮಿಲಿ, 2ಲೀ ಸ್ಟಾಕ್ ಮುಗಿದಿದೆ'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5" id="size-selector-grid">
                    {IN_STOCK_BOTTLE_SIZES.map((s) => {
                      const isSelected = size === s;
                      return (
                        <motion.button
                          key={s}
                          id={`btn-size-${s}`}
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          disabled={stock[s]===false || (passedOrder?.cartSize && passedOrder.cartSize!==s)} onClick={() => setSize(s)}
                          className={`py-3 px-3 rounded-2xl border text-center transition-all flex flex-col items-center justify-center relative cursor-pointer ${
                            isSelected 
                              ? 'border-slate-900 bg-slate-900 text-white ring-2 ring-slate-900/10 shadow-sm' 
                              : 'border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {isSelected && (
                            <span className="absolute -top-1 -right-0.5 flex h-3 w-3">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-slate-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-slate-900 border border-white items-center justify-center text-[7px] text-white font-black">✓</span>
                            </span>
                          )}
                          <span className="font-black text-sm tracking-tight">{s}</span>
                          <span className={`text-[10px] font-medium mt-0.5 ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                            {s === '500ml' 
                              ? (language === 'en' ? 'Regular • Available' : 'ರೆಗ್ಯುಲರ್ • ಲಭ್ಯವಿದೆ')
                              : (language === 'en' ? 'Large (1 Liter) • Available' : 'ದೊಡ್ಡದು (೧ ಲೀಟರ್) • ಲಭ್ಯವಿದೆ')}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Compact size note */}
                  <div className="mt-2.5 bg-slate-50 border border-slate-200/50 rounded-xl p-2.5 flex items-center gap-2 shadow-2xs">
                    <div className="w-2 h-2 rounded-full bg-blue-600 animate-pulse shrink-0"></div>
                    <p className="text-[11px] text-slate-600 font-semibold leading-tight">
                      <span className="text-slate-400 mr-1 font-bold">
                        {language === 'en' ? 'Best for:' : 'ಸೂಕ್ತವಾದದ್ದು:'}
                      </span>
                      <strong className="text-slate-900">
                        {{
                          '500ml': language === 'kn' ? 'ಕೆಫೆ / ಬಿಸ್ಟ್ರೋ ಮತ್ತು ರೆಸ್ಟೋರೆಂಟ್‌ಗಳು' : 'Cafe, Bistro & Restaurant Dining',
                          '1L': language === 'kn' ? 'ಕುಟುಂಬದ ಊಟ ಮತ್ತು ಎಕ್ಸಿಕ್ಯೂಟಿವ್ ಟೇಬಲ್' : 'Family Dining & Executive Table Service'
                        }[size] || (language === 'kn' ? 'ರೆಸ್ಟೋರೆಂಟ್ ಮತ್ತು ಕೆಫೆ' : 'Restaurant & Dining')}
                      </strong>
                    </p>
                  </div>
                </div>
                
                {/* Box & Bottle Quantity with Statement Pricing */}
                <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs relative space-y-3" id="input-quantity-container">
                  {missingFieldId === 'input-quantity' && (
                    <div className="mb-2 p-1.5 bg-rose-600 text-white font-black text-[11px] rounded-lg flex items-center gap-1.5 animate-bounce shadow-md">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                      <span>{missingFieldMsg || (language === 'en' ? 'At least 1 box required' : 'ಕನಿಷ್ಠ 1 ಬಾಕ್ಸ್ ಅಗತ್ಯವಿದೆ')}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-blue-600" />
                      {t.qtyLabel}
                    </label>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-full">
                      ₹99.99 / Box
                    </span>
                  </div>

                  {/* Quick Select Preset Buttons */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {[
                      { b: 1, label: '1 Box', btls: 12, amt: '₹99.99' },
                      { b: 2, label: '2 Boxes', btls: 24, amt: '₹199.99' },
                      { b: 3, label: '3 Boxes', btls: 36, amt: '₹299.99' },
                      { b: 5, label: '5 Boxes', btls: 60, amt: '₹499.99' },
                      { b: 10, label: '10 Boxes', btls: 120, amt: '₹999.99' },
                      { b: 20, label: '20 Boxes', btls: 240, amt: '₹1999.99' },
                    ].map(preset => {
                      const isSelected = boxes === preset.b;
                      return (
                        <button
                          key={preset.b}
                          type="button"
                          onClick={() => handleBoxesChange(preset.b)}
                          className={`p-2 rounded-lg text-left transition-all border text-xs cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          <div className="font-extrabold text-[11px] leading-tight">{preset.label}</div>
                          <div className={`text-[9px] font-medium leading-tight ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                            {preset.btls} Btls
                          </div>
                          <div className={`text-[10px] font-black mt-0.5 ${isSelected ? 'text-white' : 'text-blue-600'}`}>
                            {preset.amt}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Dual Custom Inputs for Boxes and Bottles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="relative">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1" htmlFor="input-boxes">
                        {language === 'en' ? 'Box Quantity (Any Count)' : 'ಬಾಕ್ಸ್ ಪ್ರಮಾಣ (ಯಾವುದೇ ಸಂಖ್ಯೆ)'}
                      </label>
                      <div className="relative flex items-center">
                        <button
                          type="button"
                          onClick={() => handleBoxesChange(boxes - 1)}
                          disabled={boxes <= 1}
                          className="absolute left-1 z-10 w-7 h-7 rounded bg-slate-200 hover:bg-slate-300 disabled:opacity-40 flex items-center justify-center font-black text-slate-700 text-sm"
                        >
                          -
                        </button>
                        <input
                          id="input-boxes"
                          type="number"
                          min="1"
                          value={boxes}
                          onChange={(e) => handleBoxesChange(Number(e.target.value))}
                          className="w-full text-center px-9 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-black text-slate-900 text-sm focus:bg-white"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => handleBoxesChange(boxes + 1)}
                          className="absolute right-1 z-10 w-7 h-7 rounded bg-slate-200 hover:bg-slate-300 flex items-center justify-center font-black text-slate-700 text-sm"
                        >
                          +
                        </button>
                      </div>
                      <span className="block text-[9.5px] text-slate-400 mt-0.5 text-center">
                        {language === 'en' ? 'Boxes (12 bottles/box)' : 'ಬಾಕ್ಸ್‌ಗಳು (12 ಬಾಟಲಿಗಳು/ಬಾಕ್ಸ್)'}
                      </span>
                    </div>

                    <div className="relative">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1" htmlFor="input-quantity">
                        {language === 'en' ? 'Total Individual Bottles' : 'ಒಟ್ಟು ಬಾಟಲಿಗಳು'}
                      </label>
                      <div className="relative">
                        <input 
                          id="input-quantity"
                          type="number" 
                          min="12" 
                          value={quantity} 
                          onChange={(e) => handleBottlesChange(Number(e.target.value))}
                          className="w-full pl-3 pr-14 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none font-black text-slate-900 text-sm focus:bg-white transition-colors"
                          required
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                          {language === 'en' ? 'Bottles' : 'ಬಾಟಲಿಗಳು'}
                        </span>
                      </div>
                      <span className="block text-[9.5px] text-slate-400 mt-0.5 text-center">
                        ≈ {(quantity / 12).toFixed(1)} {language === 'en' ? 'boxes calculated' : 'ಲೆಕ್ಕಹಾಕಿದ ಬಾಕ್ಸ್‌ಗಳು'}
                      </span>
                    </div>
                  </div>

                  {/* Statement Bill Live Price Summary Card */}
                  <div className="bg-gradient-to-r from-blue-50 via-slate-50 to-blue-50 border border-blue-200/70 rounded-xl p-2.5 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        <p className="text-[11px] font-bold text-slate-800">
                          {language === 'en' ? 'Statement Bill Calculation:' : 'ಬಿಲ್ ಲೆಕ್ಕಾಚಾರ:'}
                        </p>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {boxes} {boxes > 1 ? 'Boxes' : 'Box'} × ₹99.99 = <strong className="text-slate-900">{formatINR(calculateStatementBillAmount(boxes))}</strong>
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
                        {language === 'en' ? 'Total Payable' : 'ಒಟ್ಟು ಪಾವತಿ'}
                      </div>
                      <div className="text-base font-black text-blue-700">
                        {formatINR(calculateStatementBillAmount(boxes))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2: Branding Type Selection */}
            <div className="bg-white rounded-3xl border border-orange-100 p-4 sm:p-5 shadow-sm space-y-3.5" id="step-branding-selection-container">
              <div
                className="w-full text-left flex items-center justify-between p-3.5 rounded-2xl border border-orange-200/80 bg-gradient-to-r from-orange-500/10 via-amber-500/5 to-orange-50/30 text-orange-950 shadow-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black bg-orange-600 text-white shadow-xs">2</span>
                  <div>
                    <h3 className="font-black text-sm flex items-center gap-1.5 text-orange-900">
                      <Tag className="w-4 h-4 text-orange-600 animate-pulse" />
                      {t.brandingTypeTitle}
                    </h3>
                    <p className="text-[10px] sm:text-xs text-orange-700 font-extrabold">
                      {brandingType === 'Other Brand' 
                        ? `${brandingType} - ${OTHER_BRANDS.find(b => b.id === selectedOtherBrand)?.name || selectedOtherBrand}` 
                        : brandingType}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                {/* 2-by-2 Grid for Branding Options */}
                <div className="grid grid-cols-2 gap-2.5" id="branding-options-grid">
                  {/* Option 1: MM Solution Bottles */}
                  <button 
                    id="branding-opt-mmsolution"
                    type="button" 
                    onClick={() => setBrandingType('MM Solution')} 
                    className={`p-3 rounded-xl border text-left transition-all ${brandingType === 'MM Solution' ? 'border-slate-900 bg-slate-50 shadow-sm ring-2 ring-slate-900/10' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'} w-full flex flex-col justify-between cursor-pointer h-full`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <input type="radio" checked={brandingType === 'MM Solution'} readOnly className="text-slate-900 h-3.5 w-3.5 focus:ring-slate-900" />
                        <span className="font-extrabold text-slate-900 text-xs sm:text-sm">{t.mmSolutionLabel}</span>
                      </div>
                      <span className="block text-[11px] text-slate-500 leading-snug">{t.mmSolutionDesc}</span>
                    </div>
                  </button>
                  
                  {/* Option 2: Custom Bottle and Label */}
                  <button 
                    id="branding-opt-custom"
                    type="button" 
                    onClick={() => setBrandingType('Custom')} 
                    className={`p-3 rounded-xl border text-left transition-all ${brandingType === 'Custom' ? 'border-slate-900 bg-slate-50 shadow-sm ring-2 ring-slate-900/10' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'} w-full flex flex-col justify-between cursor-pointer h-full`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <input type="radio" checked={brandingType === 'Custom'} readOnly className="text-slate-900 h-3.5 w-3.5 focus:ring-slate-900" />
                        <span className="font-extrabold text-slate-900 text-xs sm:text-sm">{t.customLabel}</span>
                      </div>
                      <span className="block text-[11px] text-slate-500 leading-snug">{t.customDesc}</span>
                    </div>
                  </button>

                  {/* Option 3: Barely Bottles */}
                  <button 
                    id="branding-opt-barely"
                    type="button" 
                    onClick={() => setBrandingType('Barely')} 
                    className={`p-3 rounded-xl border text-left transition-all ${brandingType === 'Barely' ? 'border-slate-900 bg-slate-50 shadow-sm ring-2 ring-slate-900/10' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'} w-full flex flex-col justify-between cursor-pointer h-full`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <input type="radio" checked={brandingType === 'Barely'} readOnly className="text-slate-900 h-3.5 w-3.5 focus:ring-slate-900" />
                        <span className="font-extrabold text-slate-900 text-xs sm:text-sm">{t.barelyLabel}</span>
                      </div>
                      <span className="block text-[11px] text-slate-500 leading-snug">{t.barelyDesc}</span>
                    </div>
                  </button>

                  {/* Option 4: Other Brand Bottles */}
                  <button 
                    id="branding-opt-otherbrand"
                    type="button" 
                    onClick={() => setBrandingType('Other Brand')} 
                    className={`p-3 rounded-xl border text-left transition-all ${brandingType === 'Other Brand' ? 'border-slate-900 bg-slate-50 shadow-sm ring-2 ring-slate-900/10' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'} w-full flex flex-col justify-between cursor-pointer h-full`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <input type="radio" checked={brandingType === 'Other Brand'} readOnly className="text-slate-900 h-3.5 w-3.5 focus:ring-slate-900" />
                        <span className="font-extrabold text-slate-900 text-xs sm:text-sm">{t.otherBrandLabel}</span>
                      </div>
                      <span className="block text-[11px] text-slate-500 leading-snug">{t.otherBrandDesc}</span>
                    </div>
                  </button>
                </div>

                {/* Other Brands Custom Selection Panel */}
                {brandingType === 'Other Brand' && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-slate-50/50 border border-slate-200 p-3.5 rounded-2xl space-y-2.5 mt-3"
                    id="other-brands-selector-panel"
                  >
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900">{t.otherBrandsTitle}</h4>
                      <p className="text-[10px] text-slate-500">{t.otherBrandsSubtitle}</p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {OTHER_BRANDS.map((brand, bIdx) => (
                        <button
                          key={`brand-${brand.id || bIdx}-${bIdx}`}
                          type="button"
                          onClick={() => setSelectedOtherBrand(brand.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            selectedOtherBrand === brand.id 
                              ? 'bg-white border-slate-900 shadow-xs ring-2 ring-slate-900/10' 
                              : 'bg-white/80 border-slate-200 hover:border-slate-300 hover:bg-white'
                          } flex flex-col justify-between cursor-pointer`}
                        >
                          <div className="flex items-center gap-1 mb-1">
                            <span className="text-sm">{brand.icon}</span>
                            <span className="font-extrabold text-slate-900 text-[11px]">{brand.name}</span>
                          </div>
                          <p className="text-[9.5px] text-slate-500 leading-tight line-clamp-2 font-medium">{brand.desc}</p>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Step 3 (Business & Contact Info, Extras, Checkout) */}
          <div className="lg:col-span-6 space-y-5">
            
            {/* Step 3: Order Details & Business Info */}
            <div className="bg-white rounded-3xl border border-emerald-100 p-4 sm:p-5 shadow-sm space-y-3.5" id="step-business-details-container">
              <div
                className="w-full text-left flex items-center justify-between p-3.5 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-emerald-50/30 text-emerald-950 shadow-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black bg-emerald-600 text-white shadow-xs">3</span>
                  <div>
                    <h3 className="font-black text-sm flex items-center gap-1.5 text-emerald-900">
                      <Building2 className="w-4 h-4 text-emerald-600 animate-pulse" />
                      {t.businessDetailsTitle}
                    </h3>
                    <p className="text-[10px] sm:text-xs text-emerald-700 font-extrabold">
                      {restaurantName ? `${restaurantName} • ${phone || 'No Phone'}` : (language === 'en' ? 'Business & contact info' : 'ವ್ಯವಹಾರ ಮತ್ತು ಸಂಪರ್ಕ ವಿವರಗಳು')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3.5 pt-1">
                {/* 2-Column Fields: Name & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs relative" id="input-biz-name-container">
                    {missingFieldId === 'input-biz-name' && (
                      <div className="mb-2 p-1.5 bg-rose-600 text-white font-black text-[11px] rounded-lg flex items-center gap-1.5 animate-bounce shadow-md">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                        <span>{missingFieldMsg || (language === 'en' ? 'Enter business name' : 'ಹೆಸರು ನಮೂದಿಸಿ')}</span>
                      </div>
                    )}
                    <label className="block text-[11px] font-bold text-slate-900 uppercase tracking-wider mb-1 flex items-center gap-1" htmlFor="input-biz-name">
                      <Building2 className="w-3 h-3 text-slate-900" />
                      {t.restNameLabel}
                    </label>
                    <input 
                      required
                      id="input-biz-name"
                      type="text" 
                      value={restaurantName} 
                      onChange={e => {
                        setRestaurantName(e.target.value.toUpperCase());
                        if (missingFieldId === 'input-biz-name') setMissingFieldId(null);
                      }} 
                      className="w-full bg-slate-50 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 text-xs font-bold text-slate-900 focus:bg-white transition-colors"
                      placeholder={language === 'en' ? 'Restaurant / Brand name' : 'ಬ್ರಾಂಡ್ ಹೆಸರು'}
                    />
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs relative" id="input-phone-container">
                    {missingFieldId === 'input-phone' && (
                      <div className="mb-2 p-1.5 bg-rose-600 text-white font-black text-[11px] rounded-lg flex items-center gap-1.5 animate-bounce shadow-md">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                        <span>{missingFieldMsg || (language === 'en' ? 'Enter 10-digit phone' : 'ಫೋನ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ')}</span>
                      </div>
                    )}
                    <label className="block text-[11px] font-bold text-slate-900 uppercase tracking-wider mb-1 flex items-center gap-1" htmlFor="input-phone">
                      <Phone className="w-3 h-3 text-slate-900" />
                      {t.phoneLabel}
                    </label>
                    <input 
                      required
                      id="input-phone"
                      type="text" 
                      value={phone} 
                      onChange={e => {
                        const val = e.target.value;
                        const cleaned = val.replace(/[^0-9,\/\s\-+]/g, '');
                        setPhone(cleaned);
                        if (missingFieldId === 'input-phone') setMissingFieldId(null);
                      }} 
                      className="w-full bg-slate-50 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 text-xs font-bold text-slate-900 focus:bg-white transition-colors"
                      placeholder={language === 'en' ? '10-digit mobile number' : 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ'}
                    />
                  </div>
                </div>

                {/* 2-Column Fields: Address & Instagram */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs relative" id="input-address-container">
                    {missingFieldId === 'input-address' && (
                      <div className="mb-2 p-1.5 bg-rose-600 text-white font-black text-[11px] rounded-lg flex items-center gap-1.5 animate-bounce shadow-md">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                        <span>{missingFieldMsg || (language === 'en' ? 'Enter address' : 'ವಿಳಾಸ ನಮೂದಿಸಿ')}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center mb-1 gap-1 text-[11px]">
                      <label className="block text-[11px] leading-[14px] font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1" htmlFor="input-address">
                        <MapPin className="w-3 h-3 text-slate-900" />
                        {t.addressLabel}
                      </label>
                      <button
                        type="button"
                        onClick={handleDetectLocation}
                        disabled={isDetecting}
                        className="text-[9.5px] font-bold text-orange-600 hover:text-orange-700 focus:outline-none flex items-center gap-1 bg-orange-50 hover:bg-orange-100 px-2 py-0.5 rounded transition-all border border-orange-100 shadow-2xs active:scale-95 cursor-pointer"
                      >
                        {isDetecting ? (
                          <>
                            <Loader2 className="w-2.5 h-2.5 animate-spin text-orange-600" />
                            <span>{language === 'en' ? 'Detecting...' : 'ಪತ್ತೆ ಮಾಡಲಾಗುತ್ತಿದೆ...'}</span>
                          </>
                        ) : (
                          <>
                            <Compass className="w-2.5 h-2.5 text-orange-600" />
                            <span>{language === 'en' ? 'Auto-Detect' : 'ಪಿನ್‌ಕೋಡ್ ಪತ್ತೆಹಚ್ಚಿ'}</span>
                          </>
                        )}
                      </button>
                    </div>
                    <input 
                      required
                      id="input-address"
                      type="text" 
                      value={address} 
                      onChange={e => {
                        setAddress(e.target.value);
                        if (missingFieldId === 'input-address') setMissingFieldId(null);
                      }} 
                      className="w-full bg-slate-50 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 text-xs font-bold text-slate-900 focus:bg-white transition-colors"
                      placeholder={language === 'en' ? 'Delivery address & pincode' : 'ವಿಳಾಸ ಮತ್ತು ಪಿನ್‌ಕೋಡ್'}
                    />
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                    <label className="block text-[11px] font-bold text-slate-900 uppercase tracking-wider mb-1 flex items-center gap-1" htmlFor="input-instagram">
                      <Instagram className="w-3 h-3 text-slate-900" />
                      {t.instagramLabel}
                    </label>
                    <input 
                      id="input-instagram"
                      type="text" 
                      value={instagram} 
                      onChange={e => setInstagram(e.target.value)} 
                      className="w-full bg-slate-50 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 text-xs font-bold text-slate-900 focus:bg-white transition-colors"
                      placeholder="e.g. @yourbrand_"
                    />
                  </div>
                </div>

                {/* Estimated Daily Bottle Consumption (Optional) */}
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <label className="block text-[11px] font-bold text-slate-900 uppercase tracking-wider mb-1 flex items-center gap-1" htmlFor="input-consumption">
                    <Activity className="w-3 h-3 text-slate-900" />
                    {t.dailyUsageLabel}
                  </label>
                  <input 
                    id="input-consumption"
                    type="text" 
                    value={dailyConsumption} 
                    onChange={e => setDailyConsumption(e.target.value)} 
                    className="w-full bg-slate-50 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 text-xs font-bold text-slate-900 focus:bg-white transition-colors"
                    placeholder="e.g. 100–200 bottles/day"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {[
                      { label: '📦 50–100/day', value: '50-100 bottles/day' },
                      { label: '📦 100–200/day', value: '100-200 bottles/day' },
                      { label: '📦 200+/day', value: '200+ bottles/day' }
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDailyConsumption(opt.value)}
                        className={`px-2 py-1 text-[10px] font-bold rounded-lg border transition-all cursor-pointer ${
                          dailyConsumption === opt.value
                            ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Design Coordination Section & Submit */}
            {(brandingType === 'MM Solution' || brandingType === 'Custom') ? (
              <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-white p-4.5 rounded-3xl border border-slate-800 shadow-xl space-y-3.5" id="design-coordination-block">
                <div className="flex items-center gap-2 text-orange-400">
                  <Sparkles className="w-4 h-4 animate-pulse shrink-0" />
                  <h4 className="font-extrabold text-[13px] uppercase tracking-wider pl-0 text-center">{t.designCoordinationTitle}</h4>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {t.designCoordinationDesc}
                </p>
                
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <a 
                    id="design-coordination-whatsapp-btn"
                    onClick={() => setHasDiscussed(true)}
                    href={`https://wa.me/918904528655?text=Hello%20MM%20Solutions,%20I%20am%20ordering%20${quantity}%20bottles%20of%20size%20${size}%20for%20"${restaurantName || 'My Brand'}".%20Please%20help%20me%20design%20the%20bottle%20labels.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 bg-emerald-600 text-white border border-emerald-700/50 hover:bg-emerald-500 shadow-xs px-3 py-2.5 rounded-xl font-extrabold text-xs active:scale-95 transition-all cursor-pointer w-full text-center"
                  >
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current"><path d="M12.012 2c-5.506 0-9.988 4.482-9.988 9.988 0 1.76.457 3.415 1.258 4.86L2 22l5.344-1.4c1.4.762 2.997 1.188 4.668 1.188 5.506 0 9.988-4.482 9.988-9.988s-4.482-9.988-9.988-9.988zm6.818 14.18c-.28.79-1.6 1.452-2.224 1.5-1.42.112-3.14-.383-4.996-1.157-3.08-1.282-5.06-4.413-5.214-4.62-.153-.207-1.246-1.66-1.246-3.167 0-1.508.79-2.25 1.07-2.553.28-.303.616-.376.817-.376h.582c.18 0 .426-.067.66.494.246.595.84 2.052.913 2.2.073.15.123.325.023.527-.1.2-.152.325-.303.5-.15.174-.316.39-.45.524-.15.15-.308.314-.13.617.177.303.788 1.3 1.69 2.103.9 1.16 2.074 1.5 2.398 1.635.324.135.516.112.707-.1.19-.214.818-.953.94-1.28.125-.324.248-.27.416-.202.168.067 1.066.504 1.246.595.18.09.298.134.343.213.045.078.045.46-.235 1.25z"/></svg>
                    {t.designBtnWhatsApp}
                  </a>
                  <a 
                    id="design-coordination-call-btn"
                    onClick={() => setHasDiscussed(true)}
                    href="tel:+918904528655"
                    className="flex items-center justify-center gap-1.5 bg-slate-800 text-white border border-slate-700 hover:bg-slate-700 shadow-xs px-3 py-2.5 rounded-xl font-extrabold text-xs active:scale-95 transition-all cursor-pointer w-full text-center"
                  >
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-none stroke-current stroke-2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    {language === 'en' ? 'Call Design Desk' : 'ವಿನ್ಯಾಸ ಡೆಸ್ಕ್‌ಗೆ ಕರೆ ಮಾಡಿ'}
                  </a>
                </div>

                {/* Mandatory Checkbox */}
                <div className="pt-2 border-t border-slate-800" id="step-discussion-container">
                  {missingFieldId === 'step-discussion-container' && (
                    <div className="mb-2 p-2 bg-rose-600 text-white font-black text-[11px] rounded-lg flex items-center gap-1.5 animate-bounce shadow-md">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                      <span>{missingFieldMsg || (language === 'en' ? 'Please check this mandatory confirmation box to proceed' : 'ಮುಂದುವರಿಯಲು ದಯವಿಟ್ಟು ಈ ಪೆಟ್ಟಿಗೆಯನ್ನು ಗುರುತಿಸಿ')}</span>
                    </div>
                  )}
                  <label className="flex items-start gap-2.5 p-2.5 bg-slate-950 border border-slate-800 rounded-xl cursor-pointer hover:border-slate-700 transition-colors">
                    <input 
                      type="checkbox" 
                      id="mandatory-checkbox-ack"
                      checked={hasDiscussed} 
                      onChange={(e) => {
                        setHasDiscussed(e.target.checked);
                        if (missingFieldId === 'step-discussion-container') setMissingFieldId(null);
                      }} 
                      className="mt-0.5 h-3.5 w-3.5 rounded text-slate-900 focus:ring-slate-900 bg-white border-slate-300 cursor-pointer"
                    />
                    <span className="text-[11px] text-slate-300 leading-snug font-semibold">
                      {t.mandatoryCheckboxLabel}
                    </span>
                  </label>
                </div>
              </div>
            ) : brandingType === 'Barely' ? (
              <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl flex items-start gap-2.5 text-emerald-800" id="barely-friendly-msg">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-900">No Design Contact Required</p>
                  <p className="text-[11px] mt-0.5 text-emerald-700 leading-snug">
                    Barely Bottles style utilizes our ultra-clean, standardized minimalist layout. You can complete your order directly!
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-blue-50/50 border border-blue-100 p-4 rounded-2xl flex items-start gap-2.5 text-blue-800" id="other-brand-hint-msg">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-blue-900">Standard Co-Branded Guidelines</p>
                  <p className="text-[11px] mt-0.5 text-blue-700 leading-snug">
                    For Other Brand Styles, we will match the layout guidelines of the selected bottle type. You can proceed directly to checkout.
                  </p>
                </div>
              </div>
            )}

            {/* Highly attractive checkout submit button */}
            <div className="pt-2 flex justify-end">
              <motion.button 
                id="order-btn-submit"
                type="submit" 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full bg-orange-600 text-white border-2 border-orange-700/50 hover:bg-orange-500 shadow-lg shadow-orange-950/20 px-6 py-3.5 rounded-2xl font-extrabold text-base transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {t.btnContinue} <ArrowRight className="w-5 h-5" />
              </motion.button>
            </div>

          </div>

        </div>
      </form>

      {/* Blocked Customer Modal */}
      <BlockedCustomerNoticeModal
        isOpen={isBlockedModalOpen}
        onClose={() => setIsBlockedModalOpen(false)}
      />

    </div>
  );
}
