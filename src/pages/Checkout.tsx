import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useStore } from '../store/useStore';
import { db, handleFirestoreError, OperationType, safeFirestoreWrite, isQuotaExceeded } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { MapPin, Navigation, Search, Loader2, Compass, AlertTriangle, CheckCircle2, AlertCircle, WifiOff, Cloud, RefreshCw } from 'lucide-react';
import { generateQuotePDF } from '../lib/pdfGenerator';
import { notifyNewOrder, notifyNewOrderTelegram, ADMIN_NOTIFICATION_EMAILS } from '../lib/notifications';
import { saveOrderWithFallback, syncOfflineOrders, isDuplicateOrderSubmission } from '../lib/orderStorage';
import { saveUserWithFallback, getRealUserEmail, findLocalUserByEmail, isUserBlocked } from '../lib/userStorage';
import { isGuestUser, guardOrderAction } from '../lib/authGuard';
import { getPublicAppUrl } from '../lib/appUrl';
import { safeLocalStorageGet, safeLocalStorageSet } from '../lib/safeStorage';
import { BlockedCustomerNoticeModal } from '../components/BlockedCustomerNoticeModal';
import { sanitizeBottleSize, validateIndianPhone } from '../types';
import { 
  calculateStatementBillAmount, 
  bottlesToBoxes, 
  boxesToBottles,
  STATEMENT_BILL_RATE_PER_BOX, 
  formatINR 
} from '../lib/statementPricing';

export default function Checkout() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { user, language, login } = useStore();
  const isSubmittingRef = useRef(false);
  
  // Auto-fetch user details from sign-up / profile state
  const signUpName = (user?.name && user.name !== 'Customer' && user.name !== 'Guest') ? user.name : '';
  const signUpEmail = getRealUserEmail(user);

  const [name, setName] = useState(state?.orderData?.labelDetails?.name || signUpName || '');
  const [phone, setPhone] = useState(state?.orderData?.labelDetails?.phone || '');
  const [restaurantName, setRestaurantName] = useState(state?.orderData?.labelDetails?.restaurantName || '');
  const [address, setAddress] = useState(state?.orderData?.labelDetails?.address || '');
  const [pincode, setPincode] = useState(state?.orderData?.labelDetails?.pincode || '');
  const [email, setEmail] = useState(signUpEmail || (user?.email && !user.email.endsWith('@mmsolution.in') ? user.email : ''));
  const [isAutoPincode, setIsAutoPincode] = useState(false);

  // Sync email/name if valid user profile exists
  useEffect(() => {
    if (user) {
      if (!name && user.name && user.name !== 'Customer' && user.name !== 'Guest' && user.role !== 'admin') {
        setName(user.name);
      }
      const realEmail = getRealUserEmail(user) || getRealUserEmail(user.phone || '');
      if (realEmail && (!email || email.endsWith('@mmsolution.in'))) {
        setEmail(realEmail);
      }
    }
  }, [user]);

  // Location search and auto-detect states
  const [locSearch, setLocSearch] = useState('');
  const [isSearchingLoc, setIsSearchingLoc] = useState(false);
  const [isDetectingGPS, setIsDetectingGPS] = useState(false);

  const [missingFieldId, setMissingFieldId] = useState<string | null>(null);
  const [missingFieldMsg, setMissingFieldMsg] = useState<string>('');

  const highlightAndScrollTo = (elementId: string, message?: string) => {
    setMissingFieldId(elementId);
    if (message) {
      setMissingFieldMsg(message);
      toast.error(message, { position: 'top-center', duration: 5000 });
    }

    // Delay slightly to allow React state to render the missing option alert banner
    setTimeout(() => {
      const targetEl = document.getElementById(elementId + '-container') || document.getElementById(elementId);
      if (targetEl) {
        // Scroll directly to the middle of the screen
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        
        // Calculate exact vertical offset to ensure the element sits right in the middle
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

  useEffect(() => {
    if (!address) return;
    
    // 1. Check for a 6-digit Indian PIN code in the address string
    const pinMatch = address.match(/\b\d{6}\b/);
    if (pinMatch) {
      setPincode(pinMatch[0]);
      setIsAutoPincode(true);
      return;
    }
    
    // 2. Local Bidar district & Karnataka Area Dictionary
    const BIDAR_PINCODES: { [key: string]: string } = {
      'rakshal': '585436',
      'rakshal b': '585436',
      'rakshal (b)': '585436',
      'rakshyal': '585436',
      'halburga': '585413',
      'bhatambra': '585411',
      'lakhangaon': '585411',
      'mehkar': '585413',
      'kongli': '585413',
      'saigaon': '585413',
      'gandhi gunj': '585403',
      'chidri': '585403',
      'haroorgeri': '585403',
      'naubad': '585402',
      'mailoor': '585403',
      'shahpur': '585401',
      'hyderabad road': '585401',
      'udgir road': '585401',
      'manhalli road': '585401',
      'station road': '585401',
      'fort road': '585401',
      'gumpa': '585403',
      'janwada': '585402',
      'ashtur': '585403',
      'chambol': '585403',
      'kamalnagar': '585417',
      'aurad': '585326',
      'bhalki': '585328',
      'basavakalyan': '585327',
      'humnabad': '585330',
      'chitguppa': '585412',
      'hallikhed': '585414',
      'mannakheli': '585227',
      'dubalgundi': '585330',
      'mankhal': '585227',
      'hulsoor': '585416',
      'chincholi': '585307',
      'bidar': '585401'
    };

    const addrLower = address.toLowerCase();
    for (const [key, value] of Object.entries(BIDAR_PINCODES)) {
      if (addrLower.includes(key)) {
        setPincode(value);
        setIsAutoPincode(true);
        return;
      }
    }
  }, [address]);
  
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'COD'>('COD');
  const [showSuccessAnim, setShowSuccessAnim] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState('');

  const defaultOrderData = {
    size: '500ml',
    quantity: 12,
    boxes: 1,
    brandingType: 'Custom Printed Label',
    requireApproval: true,
    requiredDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    labelDetails: {
      restaurantName: restaurantName || '',
      logoText: 'MM SOLUTION',
      tagline: 'Pure Drinking Water',
      phone: phone || '',
      address: address || '',
      pincode: pincode || '',
      capColor: 'Standard Blue'
    }
  };

  const rawOrderData = state?.orderData || (() => {
    try {
      const cached = safeLocalStorageGet('mm_pending_checkout_order');
      if (cached) return JSON.parse(cached);
    } catch (_) {}
    return defaultOrderData;
  })();

  const safeBottleSize = sanitizeBottleSize(rawOrderData.size);
  const orderBoxes = Math.max(1, Number(rawOrderData.boxes) || bottlesToBoxes(rawOrderData.quantity || 12));
  const safeQuantity = Math.max(12, Number(rawOrderData.quantity) || boxesToBottles(orderBoxes));
  const totalBillAmount = Number(rawOrderData.totalAmount) || calculateStatementBillAmount(orderBoxes);

  const orderData = {
    ...rawOrderData,
    size: safeBottleSize,
    boxes: orderBoxes,
    quantity: safeQuantity,
    totalAmount: totalBillAmount,
  };

  const validateKarnatakaPincode = (pin: string) => {
    if (!pin) return '';
    const digits = pin.trim().replace(/\D/g, '');
    if (digits.length !== 6) {
      return language === 'en' ? 'Pincode must be a 6-digit number.' : 'ಪಿನ್‌ಕೋಡ್ 6 ಅಂಕಿಗಳ ಸಂಖ್ಯೆಯಾಗಿರಬೇಕು.';
    }
    const start = digits.slice(0, 2);
    const validStarts = ['56', '57', '58', '59'];
    if (!validStarts.includes(start)) {
      return language === 'en' ? 'Deliveries are only in Karnataka State (Pincodes starting with 56-59).' : 'ವಿತರಣೆಯು ಕರ್ನಾಟಕ ರಾಜ್ಯದಲ್ಲಿ ಮಾತ್ರ ಲಭ್ಯವಿದೆ (ಪಿನ್‌ಕೋಡ್‌ಗಳು 56-59 ರಿಂದ ಪ್ರಾರಂಭವಾಗಬೇಕು).';
    }
    return '';
  };

  const handleGPSDetect = () => {
    if (!navigator.geolocation) {
      toast.error(language === 'en' ? 'Geolocation is not supported by your browser.' : 'ನಿಮ್ಮ ಬ್ರೌಸರ್ ಜಿಯೋಲೋಕಲೈಸೇಶನ್ ಅನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ.');
      return;
    }
    
    setIsDetectingGPS(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`);
          if (!response.ok) throw new Error('Failed to reverse geocode');
          const data = await response.json();
          
          const addrData = data.address || {};
          const stateName = addrData.state || '';
          let pin = addrData.postcode || '';
          
          const isKarn = stateName.toLowerCase().includes('karnataka') || pin.startsWith('56') || pin.startsWith('57') || pin.startsWith('58') || pin.startsWith('59');
          
          if (!isKarn) {
            toast.error(language === 'en' ? 'Detected location is outside Karnataka State.' : 'ಪತ್ತೆಯಾದ ಸ್ಥಳವು ಕರ್ನಾಟಕ ರಾಜ್ಯದ ಹೊರಗಿದೆ.');
            setIsDetectingGPS(false);
            return;
          }

          const road = addrData.road || addrData.suburb || addrData.neighbourhood || '';
          const city = addrData.city || addrData.town || addrData.village || addrData.county || '';
          const fullAddr = [road, city, stateName].filter(Boolean).join(', ');
          
          // Cascading pincode lookup for GPS: Check neighborhood, suburb, village, town, city, etc.
          if (!pin) {
            const placeKeys = [
              addrData.neighbourhood,
              addrData.suburb,
              addrData.village,
              addrData.hamlet,
              addrData.town,
              addrData.city,
              addrData.municipality,
              addrData.county
            ].filter((val): val is string => !!val && val.trim().length >= 3);

            for (const placeName of placeKeys) {
              try {
                const subResponse = await fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(placeName.trim())}`);
                if (subResponse.ok) {
                  const subData = await subResponse.json();
                  if (Array.isArray(subData) && subData[0]?.Status === 'Success' && Array.isArray(subData[0]?.PostOffice)) {
                    const subKarnOffices = subData[0].PostOffice.filter(
                      (po: any) => po?.State && po.State.toLowerCase() === 'karnataka'
                    );
                    if (subKarnOffices.length > 0 && subKarnOffices[0]?.Pincode) {
                      pin = subKarnOffices[0].Pincode;
                      break; // Found matching Karnataka pincode!
                    }
                  }
                }
              } catch (subErr) {
                console.warn(`GPS fallback postal search for [${placeName}] failed:`, subErr);
              }
            }
          }

          setAddress(fullAddr || data.display_name);
          if (pin) {
            setPincode(pin);
            setIsAutoPincode(true);
          }
          toast.success(language === 'en' ? 'Location auto-detected!' : 'ಸ್ಥಳವನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪತ್ತೆಹಚ್ಚಲಾಗಿದೆ!');
        } catch (err) {
          console.error('GPS Geocoding error:', err);
          toast.error(language === 'en' ? 'Could not resolve address. Please type manually.' : 'ವಿಳಾಸವನ್ನು ಪತ್ತೆಹಚ್ಚಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಹಸ್ತಚಾಲಿತವಾಗಿ ನಮೂದಿಸಿ.');
        } finally {
          setIsDetectingGPS(false);
        }
      },
      (error) => {
        console.warn('Geolocation permission error:', error);
        toast.error(language === 'en' ? 'Location access denied or timed out. Please search manually below.' : 'ಸ್ಥಳದ ಅನುಮತಿಯನ್ನು ನಿರಾಕರಿಸಲಾಗಿದೆ ಅಥವಾ ಕಾಲಾವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಹುಡುಕಿ.');
        setIsDetectingGPS(false);
      },
      { timeout: 8000 }
    );
  };

  const handleLocationSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locSearch.trim()) return;
    
    setIsSearchingLoc(true);
    try {
      const trimmedQuery = locSearch.trim();

      // Check if user entered a 6-digit pincode directly (e.g. 585436)
      const isSixDigit = /^\d{6}$/.test(trimmedQuery);
      if (isSixDigit) {
        try {
          const pinRes = await fetch(`https://api.postalpincode.in/pincode/${trimmedQuery}`);
          if (pinRes.ok) {
            const pinData = await pinRes.json();
            if (Array.isArray(pinData) && pinData[0]?.Status === 'Success' && Array.isArray(pinData[0]?.PostOffice) && pinData[0].PostOffice.length > 0) {
              const po = pinData[0].PostOffice[0] || {};
              const placeName = po.Name || 'Area';
              const district = po.District ? `${po.District} District` : 'Bidar District';
              const stateName = po.State || 'Karnataka';
              setAddress(`${placeName}, ${district}, ${stateName}`);
              setPincode(trimmedQuery);
              setIsAutoPincode(true);
              toast.success(
                language === 'en'
                  ? `Found Pincode ${trimmedQuery}: ${placeName}, ${district}!`
                  : `ಪಿನ್‌ಕೋಡ್ ${trimmedQuery} ಪತ್ತೆಯಾಗಿದೆ: ${placeName}!`
              );
              setIsSearchingLoc(false);
              return;
            }
          }
        } catch (pinErr) {
          console.warn('Pincode API lookup failed:', pinErr);
        }
      }

      // Check local village dictionary first (e.g. Rakshal (B) -> 585436)
      const queryLower = trimmedQuery.toLowerCase();
      const BIDAR_PINCODES: { [key: string]: string } = {
        'rakshal': '585436',
        'rakshal b': '585436',
        'rakshal (b)': '585436',
        'rakshyal': '585436',
        'halburga': '585413',
        'bhatambra': '585411',
        'lakhangaon': '585411',
        'mehkar': '585413',
        'kongli': '585413',
        'saigaon': '585413',
        'gandhi gunj': '585403',
        'chidri': '585403',
        'haroorgeri': '585403',
        'naubad': '585402',
        'mailoor': '585403',
        'shahpur': '585401',
        'gumpa': '585403',
        'janwada': '585402',
        'ashtur': '585403',
        'chambol': '585403',
        'kamalnagar': '585417',
        'aurad': '585326',
        'bhalki': '585328',
        'basavakalyan': '585327',
        'humnabad': '585330',
        'chitguppa': '585412',
        'hallikhed': '585414',
        'mannakheli': '585227',
        'dubalgundi': '585330',
        'mankhal': '585227',
        'hulsoor': '585416',
        'chincholi': '585307',
        'bidar': '585401'
      };

      for (const [key, value] of Object.entries(BIDAR_PINCODES)) {
        if (queryLower.includes(key) || key.includes(queryLower)) {
          setPincode(value);
          setIsAutoPincode(true);
          setAddress(`${trimmedQuery.toUpperCase()}, Karnataka`);
          toast.success(
            language === 'en'
              ? `Detected ${trimmedQuery} -> Pincode: ${value}`
              : `${trimmedQuery} ಪತ್ತೆಯಾಗಿದೆ -> ಪಿನ್‌ಕೋಡ್: ${value}`
          );
          setIsSearchingLoc(false);
          return;
        }
      }

      // Clean search query for Post Office API (strip brackets and filler words)
      const sanitizedSearch = trimmedQuery
        .replace(/\([^)]*\)/g, '')
        .replace(/village|taluk|district|dist|karnataka|india/gi, '')
        .trim();

      let foundViaPostOffice = false;
      if (sanitizedSearch.length >= 3) {
        try {
          const postResponse = await fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(sanitizedSearch)}`);
          if (postResponse.ok) {
            const postData = await postResponse.json();
            if (Array.isArray(postData) && postData[0]?.Status === 'Success' && Array.isArray(postData[0]?.PostOffice)) {
              const karnatakaOffices = postData[0].PostOffice.filter(
                (po: any) => po?.State && po.State.toLowerCase() === 'karnataka'
              );
              
              if (karnatakaOffices.length > 0) {
                const match = karnatakaOffices.find(
                  (po: any) => po?.Name?.toLowerCase().includes(sanitizedSearch.toLowerCase())
                ) || karnatakaOffices[0];
                
                const block = match.Block && match.Block !== 'NA' ? `, ${match.Block}` : '';
                const district = match.District ? `, ${match.District} District` : '';
                const fullAddress = `${match.Name}${block}${district}, Karnataka`;
                
                setAddress(fullAddress);
                if (match.Pincode) {
                  setPincode(match.Pincode);
                  setIsAutoPincode(true);
                  foundViaPostOffice = true;
                  toast.success(
                    language === 'en' 
                      ? `Found Location: ${match.Name}, Pincode: ${match.Pincode}!` 
                      : `ಸ್ಥಳ ಪತ್ತೆಯಾಗಿದೆ: ${match.Name}, ಪಿನ್‌ಕೋಡ್: ${match.Pincode}!`
                  );
                }
              }
            }
          }
        } catch (err) {
          console.warn('Karnataka Postal API lookup failed, falling back to Nominatim:', err);
        }
      }

      if (!foundViaPostOffice) {
        // Fallback to OSM Nominatim
        const queryStr = `${sanitizedSearch || trimmedQuery}, Karnataka, India`;
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(queryStr)}&addressdetails=1&limit=5`);
        if (!response.ok) throw new Error('Search failed');
        const results = await response.json();
        
        if (results && results.length > 0) {
          const match = results.find((r: any) => {
            const s = (r.address?.state || '').toLowerCase();
            const p = r.address?.postcode || '';
            return s.includes('karnataka') || p.startsWith('56') || p.startsWith('57') || p.startsWith('58') || p.startsWith('59');
          }) || results[0];
          
          const addrData = match.address || {};
          let pin = addrData.postcode || '';
          const stateName = addrData.state || 'Karnataka';
          
          const road = addrData.road || addrData.suburb || addrData.neighbourhood || addrData.amenity || '';
          const city = addrData.city || addrData.town || addrData.village || addrData.county || '';
          const displayAddress = [road, city, stateName].filter(Boolean).join(', ') || match.display_name;
          
          setAddress(displayAddress);
          if (pin) {
            setPincode(pin);
            setIsAutoPincode(true);
            toast.success(language === 'en' ? `Location and Pincode set to ${pin}!` : `ಸ್ಥಳ ಮತ್ತು ಪಿನ್‌ಕೋಡ್ ${pin} ಗೆ ಹೊಂದಿಸಲಾಗಿದೆ!`);
          } else {
            toast.success(language === 'en' ? 'Address set! Please enter the pincode manually.' : 'ವಿಳಾಸವನ್ನು ಹೊಂದಿಸಲಾಗಿದೆ! ದಯವಿಟ್ಟು ಪಿನ್‌ಕೋಡ್ ಅನ್ನು ಹಸ್ತಚಾಲಿತವಾಗಿ ನಮೂದಿಸಿ.');
          }
        } else {
          toast.error(language === 'en' ? 'No locations found in Karnataka. Try a different query.' : 'ಕರ್ನಾಟಕದಲ್ಲಿ ಯಾವುದೇ ಸ್ಥಳ ಕಂಡುಬಂದಿಲ್ಲ. ಬೇರೆ ಹೆಸರನ್ನು ಪ್ರಯತ್ನಿಸಿ.');
        }
      }
    } catch (err) {
      console.error('Location search error:', err);
      toast.error(language === 'en' ? 'Search failed. Please try again.' : 'ಹುಡುಕಾಟ ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ.');
    } finally {
      setIsSearchingLoc(false);
    }
  };

  const t = {
    en: {
      title: 'Checkout',
      haveAccount: 'Have an account?',
      loginDesc: 'Log in for faster checkout and to track your orders.',
      loginBtn: 'Log In',
      delivDetails: 'Delivery Details',
      contactName: 'Contact Name',
      phone: 'Phone Number',
      gmailLabel: 'Gmail / Email (Optional)',
      bizName: 'Restaurant / Business Name',
      delivAddress: 'Delivery Address',
      pincode: 'Pincode (Karnataka Only)',
      orderSummary: 'Order Summary',
      product: 'Product',
      qty: 'Quantity',
      branding: 'Branding',
      reqBy: 'Required By',
      payMethod: 'Payment Method',
      cod: 'Cash / Pay on Delivery',
      placeOrder: 'Place Order',
      processing: 'Processing...',
      terms: 'By placing this order, you agree to our terms and conditions.',
      bottles: 'Bottles',
      packagedWater: 'Packaged Water',
      toastSuccess: 'Order placed successfully!'
    },
    kn: {
      title: 'ಚೆಕ್‌ಔಟ್',
      haveAccount: 'ಖಾತೆಯನ್ನು ಹೊಂದಿದ್ದೀರಾ?',
      loginDesc: 'ವೇಗದ ಚೆಕ್‌ಔಟ್‌ಗಾಗಿ ಮತ್ತು ನಿಮ್ಮ ಆರ್ಡರ್‌ಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಲಾಗ್ ಇನ್ ಮಾಡಿ.',
      loginBtn: 'ಲಾಗಿನ್',
      delivDetails: 'ವಿತರಣಾ ವಿವರಗಳು',
      contactName: 'ಸಂಪರ್ಕ ಹೆಸರು',
      phone: 'ಫೋನ್ ಸಂಖ್ಯೆ',
      gmailLabel: 'ಜಿಮೇಲ್ / ಇಮೇಲ್ (ಐಚ್ಛಿಕ)',
      bizName: 'ರೆಸ್ಟೋರೆಂಟ್ / ವ್ಯವಹಾರದ ಹೆಸರು',
      delivAddress: 'ವಿತರಣಾ ವಿಳಾಸ',
      pincode: 'ಪಿನ್‌ಕೋಡ್ (ಕರ್ನಾಟಕ ಮಾತ್ರ)',
      orderSummary: 'ಆರ್ಡರ್ ಸಾರಾಂಶ',
      product: 'ಉತ್ಪನ್ನ',
      qty: 'ಪ್ರಮಾಣ',
      branding: 'ಬ್ರ್ಯಾಂಡಿಂಗ್',
      reqBy: 'ಅಗತ್ಯವಿರುವ ದಿನಾಂಕ',
      payMethod: 'ಪಾವತಿ ವಿಧಾನ',
      cod: 'ನಗದು / ಡೆಲಿವರಿ ನಂತರ ಪಾವತಿ',
      placeOrder: 'ಆರ್ಡರ್ ಮಾಡಿ',
      processing: 'ಪ್ರಕ್ರಿಯೆಯಲ್ಲಿದೆ...',
      terms: 'ಈ ಆರ್ಡರ್ ಮಾಡುವ ಮೂಲಕ, ನೀವು ನಮ್ಮ ನಿಯಮಗಳು ಮತ್ತು ನಿಬಂಧನೆಗಳನ್ನು ಒಪ್ಪುತ್ತೀರಿ.',
      bottles: 'ಬಾಟಲಿಗಳು',
      packagedWater: 'ಪ್ಯಾಕೇಜ್ಡ್ ನೀರು',
      toastSuccess: 'ಆರ್ಡರ್ ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಕೆಯಾಗಿದೆ!'
    }
  }[language];

  useEffect(() => {
    if (isGuestUser(user)) {
      guardOrderAction(user, navigate, language);
      return;
    }
    if (!orderData) {
      navigate('/order');
    }
  }, [user, orderData, navigate, language]);

  if (!orderData) return null;

  const handleDownloadQuotePDF = () => {
    if (!name || !name.trim()) {
      highlightAndScrollTo('checkout-name-input', language === 'en' ? 'Please enter your contact name.' : 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.');
      return;
    }
    if (!phone || !phone.trim() || !validateIndianPhone(phone)) {
      highlightAndScrollTo('checkout-phone-input', language === 'en' ? 'Please enter a valid 10-digit mobile number.' : 'ದಯವಿಟ್ಟು ಸರಿಯಾದ 10 ಅಂಕಿಗಳ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.');
      return;
    }
    if (!restaurantName || !restaurantName.trim()) {
      highlightAndScrollTo('checkout-restaurant-input', language === 'en' ? 'Please enter business or restaurant name.' : 'ದಯವಿಟ್ಟು ವ್ಯವಹಾರದ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.');
      return;
    }
    if (!address || !address.trim()) {
      highlightAndScrollTo('checkout-address-input', language === 'en' ? 'Please enter delivery address.' : 'ದಯವಿಟ್ಟು ವಿತರಣಾ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.');
      return;
    }
    if (!pincode || !pincode.trim()) {
      highlightAndScrollTo('checkout-pincode-input', language === 'en' ? 'Please enter 6-digit Karnataka pincode.' : 'ದಯವಿಟ್ಟು 6 ಅಂಕಿಗಳ ಪಿನ್‌ಕೋಡ್ ನಮೂದಿಸಿ.');
      return;
    }
    
    const pinErr = validateKarnatakaPincode(pincode);
    if (pinErr) {
      highlightAndScrollTo('checkout-pincode-input', pinErr);
      return;
    }

    try {
      const realSignUpGmail = getRealUserEmail(user) || getRealUserEmail(phone) || (email && !email.endsWith('@mmsolution.in') ? email : undefined);
      generateQuotePDF({
        customerName: name,
        customerPhone: phone,
        customerEmail: (email && !email.endsWith('@mmsolution.in')) ? email : undefined,
        restaurantName: restaurantName,
        deliveryAddress: address,
        pincode: pincode,
        bottleSize: safeBottleSize,
        quantity: safeQuantity,
        boxes: orderBoxes,
        ratePerBox: STATEMENT_BILL_RATE_PER_BOX,
        totalAmount: totalBillAmount,
        brandingType: orderData.brandingType,
        requiredDate: orderData.requiredDate,
        capColor: orderData.labelDetails?.capColor || 'Standard Blue',
        loginEmail: realSignUpGmail || undefined,
        loginPhone: user?.phone || phone || undefined
      });
      toast.success(language === 'en' ? 'Quotation PDF downloaded successfully!' : 'ಕೊಟೇಶನ್ ಪಿಡಿಎಫ್ ಯಶಸ್ವಿಯಾಗಿ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ!');
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      toast.error(language === 'en' ? 'Error generating quote PDF.' : 'ಕೋಟ್ ಪಿಡಿಎಫ್ ರಚಿಸುವಲ್ಲಿ ದೋಷ ಉಂಟಾಗಿದೆ.');
    }
  };

  const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmittingRef.current || loading || showSuccessAnim) {
      return;
    }
    
    // Check if customer or identifier is blocked from ordering
    if (isUserBlocked(user) || isUserBlocked(phone) || (email && isUserBlocked(email))) {
      setIsBlockedModalOpen(true);
      return;
    }

    if (!name || !name.trim()) {
      highlightAndScrollTo('checkout-name-input', language === 'en' ? 'Please enter your contact name.' : 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.');
      return;
    }
    if (!phone || !phone.trim() || !validateIndianPhone(phone)) {
      highlightAndScrollTo('checkout-phone-input', language === 'en' ? 'Please enter a valid 10-digit mobile number.' : 'ದಯವಿಟ್ಟು ಸರಿಯಾದ 10 ಅಂಕಿಗಳ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.');
      return;
    }
    if (!restaurantName || !restaurantName.trim()) {
      highlightAndScrollTo('checkout-restaurant-input', language === 'en' ? 'Please enter business or restaurant name.' : 'ದಯವಿಟ್ಟು ವ್ಯವಹಾರದ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.');
      return;
    }
    if (!address || !address.trim()) {
      highlightAndScrollTo('checkout-address-input', language === 'en' ? 'Please enter delivery address.' : 'ದಯವಿಟ್ಟು ವಿತರಣಾ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.');
      return;
    }
    if (!pincode || !pincode.trim()) {
      highlightAndScrollTo('checkout-pincode-input', language === 'en' ? 'Please enter 6-digit Karnataka pincode.' : 'ದಯವಿಟ್ಟು 6 ಅಂಕಿಗಳ ಪಿನ್‌ಕೋಡ್ ನಮೂದಿಸಿ.');
      return;
    }

    const pinErr = validateKarnatakaPincode(pincode);
    if (pinErr) {
      highlightAndScrollTo('checkout-pincode-input', pinErr);
      return;
    }

    const candidatePayload = {
      boxes: orderBoxes,
      size: safeBottleSize,
      items: [{ bottle_size: safeBottleSize, quantity: safeQuantity, boxes: orderBoxes }],
      customer_details: {
        name: name.trim(),
        phone: phone.trim(),
        restaurant_name: restaurantName.trim(),
      }
    };

    const existingDuplicate = isDuplicateOrderSubmission(candidatePayload, 60000);
    if (existingDuplicate) {
      toast.success(
        language === 'en'
          ? `Order #${existingDuplicate.order_id} was already submitted moments ago! Redirecting to My Orders...`
          : `ಆರ್ಡರ್ #${existingDuplicate.order_id} ಈಗಾಗಲೇ ಸಲ್ಲಿಕೆಯಾಗಿದೆ!`,
        { duration: 4000 }
      );
      navigate('/my-orders');
      return;
    }

    isSubmittingRef.current = true;
    setLoading(true);

    try {
      const orderId = `MM-${Math.floor(100000 + Math.random() * 900000)}`;
      
      let activeUserId = user?.id;
      const realSignUpGmail = getRealUserEmail(user) || getRealUserEmail(phone) || (email && !email.endsWith('@mmsolution.in') ? email : '');
      let loginEmail = realSignUpGmail;
      let loginPhone = user?.phone || phone || '';

      if (!activeUserId) {
        const guestId = `guest_${Math.floor(100000 + Math.random() * 900000)}`;
        const guestUser = {
          id: guestId,
          role: 'customer' as const,
          name: name.trim(),
          phone: phone.trim(),
          restaurant_name: restaurantName.trim(),
          address_line: address.trim(),
          pincode: pincode.trim(),
          created_at: new Date().toISOString()
        };
        login(guestUser);
        activeUserId = guestId;
        loginEmail = realSignUpGmail || 'Guest / Not Registered';
        loginPhone = phone.trim() || 'Guest / Not Registered';
      }

      const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

      const newOrder = {
        id: orderId,
        order_id: orderId,
        user_id: activeUserId,
        status: 'Pending',
        syncedToCloud: isOnline,
        total_amount: totalBillAmount,
        boxes: orderBoxes,
        payment_method: paymentMethod,
        payment_status: 'Pending',
        required_date: orderData.requiredDate,
        items: [{
          bottle_size: safeBottleSize,
          quantity: safeQuantity,
          boxes: orderBoxes
        }],
        branding: {
          type: orderData.brandingType,
          require_approval: orderData.requireApproval,
          approval_status: 'Pending'
        },
        label_details: orderData.labelDetails || null,
        customer_details: {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          restaurant_name: restaurantName.trim(),
          address: address.trim(),
          pincode: pincode.trim(),
          login_email: loginEmail,
          login_phone: loginPhone
        },
        created_at: new Date().toISOString()
      };

      // Save order locally and attempt idempotent Firestore save
      await saveOrderWithFallback(newOrder);

      // Clear draft states
      safeLocalStorageSet('mm_order_studio_draft', '');
      safeLocalStorageSet('mm_pending_checkout_order', '');

      // If offline, register an auto-sync callback when network is re-established
      if (!isOnline && typeof window !== 'undefined') {
        const handleAutoSync = () => {
          syncOfflineOrders().then(() => {
            toast.success(
              language === 'en'
                ? 'Connection restored: Offline order synchronized to cloud!'
                : 'ಸಂಪರ್ಕ ಮರಳಿ ಬಂದಿದೆ: ಆಫ್‌ಲೈನ್ ಆರ್ಡರ್ ಕ್ಲೌಡ್‌ಗೆ ಸಿಂಕ್ ಆಗಿದೆ!'
            );
          }).catch(err => console.warn('Offline sync attempt:', err));
          window.removeEventListener('online', handleAutoSync);
        };
        window.addEventListener('online', handleAutoSync);
      }

      // Save customer profile into user storage for Admin Control Room & Users Directory
      const primaryEmail = email.trim() || (loginEmail !== 'Guest / Not Registered' ? loginEmail : undefined);
      const customerProfile = {
        id: (primaryEmail && primaryEmail.includes('@')) ? primaryEmail.trim().toLowerCase() : (phone.trim() || activeUserId || `user_${Date.now()}`),
        name: name.trim(),
        phone: phone.trim(),
        email: primaryEmail,
        restaurant_name: restaurantName.trim(),
        address_line: address.trim(),
        pincode: pincode.trim(),
        role: 'customer' as const,
        created_at: new Date().toISOString()
      };
      await saveUserWithFallback(customerProfile).catch(err => console.warn('User profile save notice:', err));

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('mm_orders_updated'));
        window.dispatchEvent(new Event('mm_users_updated'));
      }

      // Non-blocking real-time notification for admin
      if (!isQuotaExceeded()) {
        safeFirestoreWrite(async () => {
          await addDoc(collection(db, 'notifications'), {
            order_id: orderId,
            customer_name: name.trim(),
            restaurant_name: restaurantName.trim(),
            phone: phone.trim(),
            email: email.trim() || '',
            amount: totalBillAmount,
            boxes: orderBoxes,
            admin_number: '9632644181',
            admin_email: ADMIN_NOTIFICATION_EMAILS.join(', '),
            status: 'unread',
            created_at: serverTimestamp()
          });
        }).catch(err => console.warn("Firestore notification notice:", err));
      }

      // Non-blocking Direct SMTP Gmail & Customer notifications from client API proxy
      notifyNewOrder(orderId, newOrder).catch(emailTriggerErr => {
        console.warn("Non-blocking email notice:", emailTriggerErr);
      });

      // Non-blocking centralized Telegram Push notification via server API proxy
      notifyNewOrderTelegram(orderId, newOrder).catch(tgErr => {
        console.warn("Non-blocking Telegram notice:", tgErr);
      });

      setPlacedOrderId(orderId);
      setShowSuccessAnim(true);
      
      // Delay navigation for 4.2 seconds to display the 3D flying bottle transition
      setTimeout(() => {
        navigate('/my-orders');
      }, 4200);

    } catch (error: any) {
      isSubmittingRef.current = false;
      toast.error('Failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-4 sm:mb-8">{t.title}</h1>
      
      <div className="grid md:grid-cols-3 gap-4 sm:gap-8">
        <div className="md:col-span-2">
          {!user && (
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6 flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-blue-900">{t.haveAccount}</h3>
                <p className="text-blue-700 text-xs sm:text-sm">{t.loginDesc}</p>
              </div>
              <Link to="/auth" className="bg-blue-600 text-white px-3 sm:px-4 py-2 rounded-xl font-medium text-xs sm:text-sm hover:bg-blue-700">{t.loginBtn}</Link>
            </div>
          )}

          <form id="checkout-form" noValidate onSubmit={handlePlaceOrder} className="bg-white p-4 sm:p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100 space-y-4 sm:space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 pb-3 gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">{t.delivDetails}</h2>
              {/* Karnataka State Service Banner */}
              <div className="flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-semibold animate-pulse shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>{language === 'en' ? 'Serving All Over Karnataka' : 'ಕರ್ನಾಟಕದಾದ್ಯಂತ ಸೇವೆ ಲಭ್ಯವಿದೆ'}</span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div id="checkout-name-input" className="relative">
                {missingFieldId === 'checkout-name-input' && (
                  <div className="mb-2 p-2 bg-rose-600 text-white font-black text-xs rounded-xl flex items-center gap-1.5 animate-bounce shadow-md">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-300 animate-pulse" />
                    <span>{missingFieldMsg || (language === 'en' ? 'Please enter contact name' : 'ದಯವಿಟ್ಟು ಹೆಸರು ನಮೂದಿಸಿ')}</span>
                  </div>
                )}
                <label className="block text-xs sm:text-sm font-medium text-slate-700 mb-1">{t.contactName}</label>
                <input 
                  required 
                  type="text" 
                  value={name} 
                  onChange={e => {
                    setName(e.target.value);
                    if (missingFieldId === 'checkout-name-input') setMissingFieldId(null);
                  }} 
                  className="w-full px-3 sm:px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none text-xs sm:text-sm font-medium" 
                  placeholder={language === 'en' ? 'Contact person name' : 'ಸಂಪರ್ಕ ವ್ಯಕ್ತಿಯ ಹೆಸರು'}
                />
              </div>
              <div id="checkout-phone-input" className="relative">
                {missingFieldId === 'checkout-phone-input' && (
                  <div className="mb-2 p-2 bg-rose-600 text-white font-black text-xs rounded-xl flex items-center gap-1.5 animate-bounce shadow-md">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-300 animate-pulse" />
                    <span>{missingFieldMsg || (language === 'en' ? 'Please enter 10-digit mobile number' : '10 ಅಂಕಿಗಳ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ')}</span>
                  </div>
                )}
                <label className="block text-xs sm:text-sm font-medium text-slate-700 mb-1">{t.phone}</label>
                <input 
                  required 
                  type="text" 
                  value={phone} 
                  onChange={e => {
                    const val = e.target.value;
                    const cleaned = val.replace(/[^0-9,\/\s\-+]/g, '');
                    setPhone(cleaned);
                    if (missingFieldId === 'checkout-phone-input') setMissingFieldId(null);
                  }} 
                  className="w-full px-3 sm:px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none text-xs sm:text-sm font-medium" 
                  placeholder={language === 'en' ? 'Enter 10-digit mobile number' : '10 ಅಂಕಿಗಳ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ'}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-slate-700 mb-1">{t.gmailLabel}</label>
                <input 
                  type="email" 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                  placeholder={language === 'en' ? 'Your email (optional)' : 'ನಿಮ್ಮ ಇಮೇಲ್ (ಐಚ್ಛಿಕ)'}
                  className="w-full px-3 sm:px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none text-slate-800 font-medium text-xs sm:text-sm" 
                />
              </div>
              <div id="checkout-restaurant-input" className="relative">
                {missingFieldId === 'checkout-restaurant-input' && (
                  <div className="mb-2 p-2 bg-rose-600 text-white font-black text-xs rounded-xl flex items-center gap-1.5 animate-bounce shadow-md">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-300 animate-pulse" />
                    <span>{missingFieldMsg || (language === 'en' ? 'Please enter restaurant / business name' : 'ದಯವಿಟ್ಟು ವ್ಯವಹಾರದ ಹೆಸರು ನಮೂದಿಸಿ')}</span>
                  </div>
                )}
                <label className="block text-xs sm:text-sm font-medium text-slate-700 mb-1">{t.bizName}</label>
                <input 
                  required 
                  type="text" 
                  value={restaurantName} 
                  onChange={e => {
                    setRestaurantName(e.target.value);
                    if (missingFieldId === 'checkout-restaurant-input') setMissingFieldId(null);
                  }} 
                  placeholder={language === 'en' ? 'Enter restaurant / business name' : 'ರೆಸ್ಟೋರೆಂಟ್ / ವ್ಯವಹಾರದ ಹೆಸರು'}
                  className="w-full px-3 sm:px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none text-xs sm:text-sm font-medium" 
                />
              </div>
            </div>

            {/* Smart Location Assistant Widget */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 sm:p-4 md:p-5 space-y-3 sm:space-y-4 shadow-inner">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-2.5 gap-2">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 animate-[spin_6s_linear_infinite]" />
                  <div>
                    <h3 className="font-bold text-slate-800 text-xs sm:text-sm">
                      {language === 'en' ? 'Smart Location Assistant' : 'ಸ್ಮಾರ್ಟ್ ವಿಳಾಸದ ಸಹಾಯಕ'}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] text-slate-500">
                      {language === 'en' ? 'Auto-detect GPS or search village/town for pincode' : 'ಜಿಪಿಎಸ್ ಅಥವಾ ಗ್ರಾಮ/ನಗರದ ಹೆಸರಿನಿಂದ ಪಿನ್‌ಕೋಡ್ ಕಂಡುಕೊಳ್ಳಿ'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleGPSDetect}
                  disabled={isDetectingGPS}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold text-xs rounded-xl shadow-sm transition-colors shrink-0"
                >
                  {isDetectingGPS ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Navigation className="w-3.5 h-3.5" />
                  )}
                  <span>{language === 'en' ? 'Use GPS' : 'ಜಿಪಿಎಸ್ ಬಳಸಿ'}</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'en' ? 'Search Village, Town or Area Name' : 'ಗ್ರಾಮ ಅಥವಾ ನಗರವನ್ನು ನಮೂದಿಸಿ'}
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={locSearch}
                      onChange={e => setLocSearch(e.target.value)}
                      placeholder={language === 'en' ? 'Village / Town / Area name' : 'ಗ್ರಾಮ / ನಗರ / ಪ್ರದೇಶದ ಹೆಸರು'}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none font-medium"
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleLocationSearch(e);
                        }
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleLocationSearch}
                    disabled={isSearchingLoc || !locSearch.trim()}
                    className="px-3 sm:px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs rounded-xl transition-colors shrink-0 flex items-center justify-center"
                  >
                    {isSearchingLoc ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      language === 'en' ? 'Fetch Pincode' : 'ಪಡೆಯಿರಿ'
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div id="checkout-address-input" className="relative">
              {missingFieldId === 'checkout-address-input' && (
                <div className="mb-2 p-2 bg-rose-600 text-white font-black text-xs rounded-xl flex items-center gap-1.5 animate-bounce shadow-md">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-300 animate-pulse" />
                  <span>{missingFieldMsg || (language === 'en' ? 'Please enter delivery address' : 'ದಯವಿಟ್ಟು ವಿತರಣಾ ವಿಳಾಸ ನಮೂದಿಸಿ')}</span>
                </div>
              )}
              <label className="block text-xs sm:text-sm font-medium text-slate-700 mb-1">{t.delivAddress}</label>
              <textarea 
                required 
                value={address} 
                onChange={e => {
                  setAddress(e.target.value);
                  if (missingFieldId === 'checkout-address-input') setMissingFieldId(null);
                }} 
                placeholder={language === 'en' ? 'Enter delivery address' : 'ವಿತರಣಾ ವಿಳಾಸ'}
                rows={3} 
                className="w-full px-3 sm:px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none text-xs sm:text-sm font-medium"
              ></textarea>
            </div>

            <div id="checkout-pincode-input" className="relative">
              {missingFieldId === 'checkout-pincode-input' && (
                <div className="mb-2 p-2 bg-rose-600 text-white font-black text-xs rounded-xl flex items-center gap-1.5 animate-bounce shadow-md">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-300 animate-pulse" />
                  <span>{missingFieldMsg || (language === 'en' ? 'Please enter 6-digit Karnataka pincode' : 'ದಯವಿಟ್ಟು 6 ಅಂಕಿಗಳ ಪಿನ್‌ಕೋಡ್ ನಮೂದಿಸಿ')}</span>
                </div>
              )}
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs sm:text-sm font-medium text-slate-700">{t.pincode}</label>
                {isAutoPincode && (
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded-full border border-emerald-200">
                    {language === 'en' ? '✓ Auto-fetched' : '✓ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪಡೆಯಲಾಗಿದೆ'}
                  </span>
                )}
              </div>
              <input 
                required 
                type="text" 
                maxLength={6}
                value={pincode} 
                onChange={e => {
                  setPincode(e.target.value);
                  setIsAutoPincode(false);
                  if (missingFieldId === 'checkout-pincode-input') setMissingFieldId(null);
                }} 
                placeholder={language === 'en' ? '6-digit pincode' : '6 ಅಂಕಿಗಳ ಪಿನ್‌ಕೋಡ್'}
                className={`w-full md:w-1/2 px-3 sm:px-4 py-2 border rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none font-semibold text-xs sm:text-sm ${
                  validateKarnatakaPincode(pincode) ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200'
                }`}
              />
              {/* Real-time pincode validation display */}
              {pincode && (
                <div className="mt-1.5">
                  {validateKarnatakaPincode(pincode) ? (
                    <div className="flex items-center gap-1.5 text-xs text-amber-700 font-medium">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                      <span>{validateKarnatakaPincode(pincode)}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>{language === 'en' ? 'Valid Karnataka State Pincode' : 'ಮಾನ್ಯ ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪಿನ್‌ಕೋಡ್'}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </form>
        </div>

        <div className="md:col-span-1">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 sticky top-24">
            <h2 className="text-lg font-bold text-slate-900 mb-4">{t.orderSummary}</h2>
            
            <div className="space-y-3 text-sm text-slate-600 border-b border-slate-100 pb-4 mb-4">
              <div className="flex justify-between">
                <span>{t.product}</span>
                <span className="font-medium text-slate-900">{orderData.size} {t.packagedWater}</span>
              </div>
              <div className="flex justify-between">
                <span>{language === 'en' ? 'Packaging' : 'ಪ್ಯಾಕೇಜಿಂಗ್'}</span>
                <span className="font-bold text-slate-900">
                  {orderBoxes} {orderBoxes > 1 ? (language === 'en' ? 'Boxes' : 'ಬಾಕ್ಸ್‌ಗಳು') : (language === 'en' ? 'Box' : 'ಬಾಕ್ಸ್')}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{t.qty}</span>
                <span className="font-medium text-slate-900">{orderData.quantity} {t.bottles}</span>
              </div>
              <div className="flex justify-between">
                <span>{language === 'en' ? 'Official Rate' : 'ಅಧಿಕೃತ ದರ'}</span>
                <span className="font-bold text-emerald-700">₹{STATEMENT_BILL_RATE_PER_BOX} / Box</span>
              </div>
              <div className="flex justify-between">
                <span>{t.branding}</span>
                <span className="font-medium text-slate-900">{orderData.brandingType}</span>
              </div>
              <div className="flex justify-between">
                <span>{t.reqBy}</span>
                <span className="font-medium text-slate-900">{orderData.requiredDate}</span>
              </div>

              {/* Total Payable Row */}
              <div className="mt-3 pt-3 border-t border-dashed border-slate-200 bg-slate-50 -mx-3 px-3 py-2.5 rounded-xl flex items-center justify-between">
                <div>
                  <div className="text-xs font-black text-slate-900">
                    {language === 'en' ? 'Total Payable Amount' : 'ಒಟ್ಟು ಪಾವತಿಸಬೇಕಾದ ಮೊತ್ತ'}
                  </div>
                  <div className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                    <span>✓</span>
                    <span>{language === 'en' ? 'As per statement bill rate' : 'ಸ್ಟೇಟ್‌ಮೆಂಟ್ ಬಿಲ್ ದರದ ಪ್ರಕಾರ'}</span>
                  </div>
                </div>
                <div className="text-lg font-black text-blue-700">
                  {formatINR(totalBillAmount)}
                </div>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <h3 className="font-semibold text-slate-900">{t.payMethod}</h3>
              <label className="flex items-center gap-3 p-3 border border-blue-600 bg-blue-50 rounded-xl cursor-pointer">
                <input type="radio" checked readOnly className="text-blue-600" />
                <span className="font-medium text-slate-900">{t.cod}</span>
              </label>
            </div>

            <button 
              type="submit" 
              form="checkout-form"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold text-lg hover:bg-blue-700 transition-colors disabled:opacity-70"
            >
              {loading ? t.processing : t.placeOrder}
            </button>

            <button
              type="button"
              onClick={handleDownloadQuotePDF}
              className="w-full mt-3 bg-amber-500 hover:bg-amber-600 text-white py-3 rounded-xl font-bold text-base transition-colors flex items-center justify-center gap-2 shadow-sm border border-amber-600/20 active:scale-[0.98]"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current stroke-2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {language === 'en' ? 'Download Instant Quote' : 'ತ್ವರಿತ ಕೋಟ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ'}
            </button>
            <p className="text-xs text-center text-slate-500 mt-4">{t.terms}</p>
          </div>
        </div>
      </div>

      {showSuccessAnim && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 flex flex-col items-center justify-center p-4 select-none overflow-hidden" id="success-anim-overlay">
          {/* Ambient Glowing background grids */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.08),transparent_50%)]" />
          
          <div className="relative max-w-lg w-full flex flex-col items-center text-center space-y-8" id="success-anim-container">
            
            {/* Target Queue Indicator: My Orders section */}
            <div className="absolute top-[-80px] flex flex-col items-center" id="my-orders-target-queue">
              <motion.div 
                animate={{ 
                  scale: [1, 1.15, 1],
                  borderColor: ['rgba(59, 130, 246, 0.2)', 'rgba(59, 130, 246, 0.8)', 'rgba(59, 130, 246, 0.2)']
                }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-16 h-16 rounded-full bg-slate-900 border-2 border-blue-500/20 flex items-center justify-center shadow-lg shadow-blue-500/10"
              >
                <svg className="w-7 h-7 text-blue-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
              </motion.div>
              <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mt-2">MY ORDERS QUEUE</span>
            </div>

            {/* Flying Bottle Representation */}
            <div className="relative w-48 h-72 flex items-center justify-center" id="flying-bottle-stage">
              {/* Bottle Shadow Glow */}
              <div className="absolute inset-0 bg-blue-500/10 blur-3xl rounded-full animate-pulse" />

              <motion.div
                initial={{ scale: 0.1, y: 150, rotate: -45, opacity: 0 }}
                animate={{ 
                  scale: [0.1, 1, 1, 0.2, 0],
                  y: [150, 0, 0, -220, -240],
                  rotate: [-45, 0, 15, -15, 0],
                  opacity: [0, 1, 1, 0.8, 0]
                }}
                transition={{ 
                  duration: 4,
                  times: [0, 0.25, 0.6, 0.9, 1],
                  ease: "easeInOut"
                }}
                className="relative z-10 w-36 h-64 flex items-center justify-center"
              >
                {/* SVG Mockup preview style */}
                <svg viewBox="0 0 100 200" className="w-full h-full drop-shadow-[0_10px_20px_rgba(59,130,246,0.3)]">
                  {/* Cap */}
                  <rect x="38" y="10" width="24" height="15" rx="3" fill="#3b82f6" />
                  <rect x="36" y="22" width="28" height="5" fill="#2563eb" />
                  
                  {/* Neck */}
                  <path d="M 38 25 L 38 45 L 30 65 L 30 180 C 30 190, 70 190, 70 180 L 70 65 L 62 45 L 62 25 Z" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                  
                  {/* Gloss / Fluid */}
                  <path d="M 32 75 L 32 175 C 32 182, 68 182, 68 175 L 68 75 Z" fill="rgba(147,197,253,0.3)" />
                  <path d="M 30 65 L 70 65" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
                  
                  {/* Label */}
                  <rect x="31" y="85" width="38" height="60" rx="2" fill="#1e293b" stroke="#f59e0b" strokeWidth="0.5" />
                  <text x="50" y="115" fill="#ffffff" fontSize="6" fontWeight="bold" textAnchor="middle">{restaurantName ? restaurantName.slice(0, 12) : 'MM WATER'}</text>
                  <text x="50" y="125" fill="#fbbf24" fontSize="4.5" textAnchor="middle">APPROVED</text>
                  <text x="50" y="135" fill="#94a3b8" fontSize="3" textAnchor="middle">{orderData.size}</text>
                  
                  {/* Reflections */}
                  <path d="M 35 45 Q 38 60 38 180" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" fill="none" />
                </svg>
              </motion.div>

              {/* Success Ring Ring Burst */}
              <motion.div 
                initial={{ scale: 0, opacity: 0.8 }}
                animate={{ scale: 3, opacity: 0 }}
                transition={{ delay: 0.8, duration: 1.5, ease: "easeOut" }}
                className="absolute w-24 h-24 border-4 border-blue-500 rounded-full"
              />
            </div>

            {/* Narrative text block */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1 }}
              className="space-y-3"
            >
              <h2 className="text-2xl font-black text-white tracking-tight flex items-center justify-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs">✓</span>
                {language === 'en' ? 'ORDER TRANSMITTED' : 'ಆರ್ಡರ್ ಯಶಸ್ವಿಯಾಗಿದೆ'}
              </h2>
              <p className="text-sm text-slate-400 font-medium">
                {language === 'en' 
                  ? `Order #${placedOrderId} is packed & flying into your orders queue!` 
                  : `ಆರ್ಡರ್ #${placedOrderId} ನಿಮ್ಮ ಆರ್ಡರ್‌ಗಳ ಪಟ್ಟಿಗೆ ಸೇರುತ್ತಿದೆ!`}
              </p>
              
              {/* Progress Trail Bar */}
              <div className="w-48 h-1 bg-slate-800 rounded-full mx-auto overflow-hidden mt-6">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 3.5, ease: "linear" }}
                  className="h-full bg-blue-500 shadow-md shadow-blue-500/50"
                />
              </div>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Focus redirecting to My Orders...</p>
            </motion.div>

          </div>
        </div>
      )}
      {/* Blocked Customer Modal */}
      <BlockedCustomerNoticeModal
        isOpen={isBlockedModalOpen}
        onClose={() => setIsBlockedModalOpen(false)}
      />
    </div>
  );
}
