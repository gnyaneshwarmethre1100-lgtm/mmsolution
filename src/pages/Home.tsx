import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowRight, Droplets, ShieldCheck, Truck, Phone, Instagram, 
  MessageSquare, Sparkles, Award, MapPin, QrCode, Check, 
  ChevronRight, UploadCloud, Info, Eye, Layers, Heart, X
} from 'lucide-react';
import { BottleMockup } from '../components/BottleMockup';
import { TransparentBottlesPhoto } from '../components/TransparentBottlesPhoto';
import { LABEL_THEMES, LabelDesign, LabelTheme } from '../components/LabelDesign';
import { SampleRestaurantLabel } from '../components/SampleRestaurantLabel';
import { useStore } from '../store/useStore';
import { isGuestUser, guardOrderAction } from '../lib/authGuard';

export default function Home() {
  const navigate = useNavigate();
  const { language, user } = useStore();

  const t = {
    en: {
      heroHeading: 'Your Brand On Your Water Bottle',
      heroSubheading: 'Bulk orders. Your own label. Simple ordering. Delivered all over Karnataka.',
      startOrder: 'Start an Order',
      talkWhatsApp: 'Talk to us on WhatsApp',
      delivery: 'Delivery',
      deliveryDetail: 'All over Karnataka',
      minOrder: 'Min order',
      minOrderDetail: '12 bottles',
      sizes: 'Sizes',
      sizesDetail: '500ml & 1L',
      bottleShapeAndSize: 'Bottle Shape & Size',
      customWhiteLabel: 'Sample Restaurant Label',
      labelFeatureDesc: 'Print-ready sample label showing how your restaurant name and logo will appear.',
      sizesTitle: 'Our Premium Bottle Sizes',
      sizesSubtitle: 'Select the perfect volume that fits your commercial service, dining table size, or special events. Each comes with premium PET transparency and a personalized label.',
      min50Bottles: 'Min. 12 Bottles',
      customizeLabel: 'Customize Label',
      previewLabel: 'Preview Label',
      requestQuote: 'Request Quote',
      contactInquiries: 'Contact & Inquiries',
      getInTouch: 'Find Us',
      contactDesc: '',
      directChannels: 'Direct Communication Channels',
      directChannelsDesc: 'Connect with our brand experts for custom queries, design reviews, or immediate billing.',
      whatsAppChat: 'WhatsApp',
      whatsAppChatDesc: 'Ideal for rapid responses, sharing high-res logos, or quick order confirmations. Available 24/7.',
      messageWhatsApp: 'Message on WhatsApp',
      callHotline: 'Call',
      callHotlineDesc: 'Talk directly to our operations head for custom enterprise or bulk distribution contracts.',
      callNow: 'Call Now',
      instaPortfolio: 'Instagram',
      instaPortfolioDesc: 'Browse real-world photos of our premium custom bottles and client setups.',
      followInsta: 'Follow @m.m_solutions__',
      preferEmails: 'Prefer structured emails or custom forms? Visit our detailed ',
      contactPage: 'Contact Page',
      facilityTitle: 'Manufacturing & Office Facility',
      facilityDesc: 'Near Government First Grade College, Bhalki, Bidar district, Karnataka.',
      stateJurisdiction: 'State Jurisdiction',
      karnatakaIndia: 'Karnataka, India',
      inPersonVisits: 'In-person visits',
      welcomedAppointment: 'Welcomed by Appointment',
      renderPreview: '3D Render Preview',
      bottleShowcase: 'Bottle Showcase',
      tryCapColor: 'Try Cap Color',
      tryBottleVolume: 'Try Bottle Volume',
      productSpecs: 'Premium Product Specification',
      waterVolume: 'Water Volume:',
      bpaStatus: 'BPA Status:',
      bpaFree: '100% BPA Free',
      plasticGrade: 'Plastic Grade:',
      petGloss: 'Premium PET High-Gloss',
      labelType: 'Label Type:',
      waterproofVinyl: 'High-Gloss Waterproof Vinyl',
      themeSelected: 'Theme Selected:',
      moq: 'Minimum Order (MOQ):',
      only50Bottles: 'Only 12 Bottles',
      printedSpecs: 'Printed Copy Specifications',
      logoTextLabel: 'Logo Text:',
      instaLabel: 'Instagram:',
      phoneLabel: 'Contact Phone:',
      addressLabel: 'Address:',
      startCustomOrder: 'Start Custom Order',
      proceedQuote: 'Proceed to Instant Quote',
      goBack: 'Go Back',
      closePreview: 'Close Preview',
      trustTitle: 'Certified Safety & Quality Standards',
      trustSubtitle: 'Our water sourcing, filtration, packaging, and label printing adhere strictly to national health regulations and industrial standards.',
      fssaiLabel: 'FSSAI Certified',
      fssaiDesc: 'Food Safety and Standards Authority of India compliant processing, licensing, and packaging hygiene.',
      bisLabel: 'BIS / ISI Certified',
      bisDesc: 'Bureau of Indian Standards (IS 14543) conformity for pure, balanced, and safe packaged drinking water.',
      isoLabel: 'ISO 9001:2015 QMS',
      isoDesc: 'Certified quality management systems ensuring consistent premium custom label and bottle manufacturing.',
      bpaLabel: 'Food-Grade & BPA Free',
      bpaDesc: '100% recyclable, non-toxic, high-gloss premium PET plastic approved for fresh drinking beverages.',
      faqSectionTitle: 'Frequently Asked Questions',
      faqSectionSubtitle: 'Everything you need to know about our custom label designs, delivery across Karnataka, and ordering options.',
      faqDeliveryQ: 'Where do you deliver, and what is the delivery timeline?',
      faqDeliveryA: 'We deliver all over Karnataka! Orders for local areas (like Bhalki and Bidar) are usually delivered within 2-3 business days. For major cities like Bengaluru, Hubli, Mangaluru, and Mysuru, delivery takes about 4-6 business days. Express delivery is available for urgent events upon request.',
      faqDesignQ: 'How does the custom label design process work?',
      faqDesignA: 'It’s extremely simple! You can use our real-time 3D Customizer to select a layout theme, add your brand name, phone number, address, Instagram handle, and cap color. Once you submit an order, our professional design team reviews your details and coordinates with you via WhatsApp or Email. We send a final high-resolution digital proof for your approval before printing.',
      faqBulkQ: 'Do you offer bulk discounts or corporate pricing?',
      faqBulkA: 'Yes, we specialize in bulk and corporate ordering! While our minimum order quantity starts at just 12 bottles (perfect for small celebrations and boutique cafes), we offer highly competitive tiered pricing for larger monthly subscriptions or heavy-volume orders (such as 1,000+ bottles). Contact our sales hotline to request an enterprise-grade contract.',
      faqWaterQ: 'Is the water safe and certified?',
      faqWaterA: 'Absolutely. Safety and quality are our highest priorities. Our water is ISI and BIS (IS 14543) certified, and processed in an FSSAI-compliant, ISO 9001:2015 quality-managed facility. We use multi-stage filtration (including reverse osmosis, UV disinfection, and ozonation) to ensure the purest, most refreshing taste.',
      faqModifyQ: 'Can I change my label details or cancel an order?',
      faqModifyA: 'Since every bottle is custom-printed, modifications or cancellations are only permitted within 2 hours of placing your order. After this window, our printing queue begins production, and no further changes can be made. However, we always send a proof on WhatsApp for your peace of mind before the physical print starts.'
    },
    kn: {
      heroHeading: 'ಪ್ರತಿಯೊಂದು ನೀರಿನ ಬಾಟಲಿಯ ಮೇಲೂ ನಿಮ್ಮದೇ ಬ್ರ್ಯಾಂಡ್',
      heroSubheading: 'ಬಲ್ಕ್ ಆರ್ಡರ್‌ಗಳು. ನಿಮ್ಮದೇ ಲೇಬಲ್. ಸರಳ ಆರ್ಡರಿಂಗ್. ಕರ್ನಾಟಕದಾದ್ಯಂತ ವಿತರಣೆ.',
      startOrder: 'ಆರ್ಡರ್ ಪ್ರಾರಂಭಿಸಿ',
      talkWhatsApp: 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ನಮ್ಮೊಂದಿಗೆ ಮಾತನಾಡಿ',
      delivery: 'ವಿತರಣೆ',
      deliveryDetail: 'ಕರ್ನಾಟಕದಾದ್ಯಂತ',
      minOrder: 'ಕನಿಷ್ಠ ಆರ್ಡರ್',
      minOrderDetail: '12 ಬಾಟಲಿಗಳು',
      sizes: 'ಗಾತ್ರಗಳು',
      sizesDetail: '500ಮಿಲಿ ಮತ್ತು 1ಲೀ',
      bottleShapeAndSize: 'ಬಾಟಲ್ ಆಕಾರ ಮತ್ತು ಗಾತ್ರ',
      customWhiteLabel: 'ಮಾದರಿ ರೆಸ್ಟೋರೆಂಟ್ ಲೇಬಲ್',
      labelFeatureDesc: 'ನಿಮ್ಮ ರೆಸ್ಟೋರೆಂಟ್ ಹೆಸರು ಮತ್ತು ಲೋಗೋ ಹೇಗೆ ಕಾಣಿಸುತ್ತದೆ ಎಂಬುದನ್ನು ತೋರಿಸುವ ಮಾದರಿ ಲೇಬಲ್.',
      sizesTitle: 'ನಮ್ಮ ಪ್ರೀಮಿಯಂ ಬಾಟಲ್ ಗಾತ್ರಗಳು',
      sizesSubtitle: 'ನಿಮ್ಮ ವ್ಯಾಪಾರ ಸೇವೆ, ಡೈನಿಂಗ್ ಟೇಬಲ್ ಗಾತ್ರ ಅಥವಾ ವಿಶೇಷ ಕಾರ್ಯಕ್ರಮಗಳಿಗೆ ಸೂಕ್ತವಾದ ಗಾತ್ರವನ್ನು ಆರಿಸಿ. ಪ್ರತಿಯೊಂದೂ ಪ್ರೀಮಿಯಂ ಪಿಇಟಿ ಪಾರದರ್ಶಕತೆ ಮತ್ತು ವೈಯಕ್ತಿಕಗೊಳಿಸಿದ ಲೇಬಲ್‌ನೊಂದಿಗೆ ಬರುತ್ತದೆ.',
      min50Bottles: 'ಕನಿಷ್ಠ ೧೨ ಬಾಟಲಿಗಳು',
      customizeLabel: 'ಲೇಬಲ್ ಕಸ್ಟಮೈಸ್ ಮಾಡಿ',
      previewLabel: 'ಲೇಬಲ್ ಪ್ರಿವ್ಯೂ',
      requestQuote: 'ದರಪಟ್ಟಿ ವಿನಂತಿಸಿ',
      contactInquiries: 'ಸಂಪರ್ಕ ಮತ್ತು ವಿಚಾರಣೆಗಳು',
      getInTouch: 'ನಮ್ಮನ್ನು ಹುಡುಕಿ (Find Us)',
      contactDesc: '',
      directChannels: 'ನೇರ ಸಂಪರ್ಕ ಚಾನಲ್‌ಗಳು',
      directChannelsDesc: 'ಕಸ್ಟಮ್ ಪ್ರಶ್ನೆಗಳು, ವಿನ್ಯಾಸ ವಿಮರ್ಶೆಗಳು ಅಥವಾ ತಕ್ಷಣದ ಬಿಲ್ಲಿಂಗ್‌ಗಾಗಿ ನಮ್ಮ ಬ್ರ್ಯಾಂಡ್ ತಜ್ಞರೊಂದಿಗೆ ಸಂಪರ್ಕ ಸಾಧಿಸಿ.',
      whatsAppChat: 'ವಾಟ್ಸಾಪ್',
      whatsAppChatDesc: 'ತ್ವರಿತ ಪ್ರತಿಕ್ರಿಯೆಗಳು, ಹೈ-ರೆಸ್ ಲೋಗೋಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳುವುದು ಅಥವಾ ತ್ವರಿತ ಆರ್ಡರ್ ದೃಢೀಕರಣಗಳಿಗೆ ಸೂಕ್ತವಾಗಿದೆ. ದಿನದ 24 ಗಂಟೆಯೂ ಲಭ್ಯವಿದೆ.',
      messageWhatsApp: 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಸಂದೇಶ ಕಳುಹಿಸಿ',
      callHotline: 'ಕರೆ ಮಾಡಿ',
      callHotlineDesc: 'ಕಸ್ಟಮ್ ಎಂಟರ್‌ಪ್ರೈಸ್ ಅಥವಾ ಬೃಹತ್ ವಿತರಣಾ ಒಪ್ಪಂದಗಳಿಗಾಗಿ ನಮ್ಮ ಕಾರ್ಯಾಚರಣೆಯ ಮುಖ್ಯಸ್ಥರೊಂದಿಗೆ ನೇರವಾಗಿ ಮಾತನಾಡಿ.',
      callNow: 'ಈಗಲೇ ಕರೆ ಮಾಡಿ',
      instaPortfolio: 'ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್',
      instaPortfolioDesc: 'ನಮ್ಮ ಪ್ರೀಮಿಯಂ ಕಸ್ಟಮ್ ಬಾಟಲಿಗಳು ಮತ್ತು ಕ್ಲೈಂಟ್ ಸೆಟಪ್‌ಗಳ ನೈಜ ಫೋಟೋಗಳನ್ನು ಬ್ರೌಸ್ ಮಾಡಿ.',
      followInsta: 'ಫಾಲೋ ಮಾಡಿ @m.m_solutions__',
      preferEmails: 'ವಿವರವಾದ ಫಾರ್ಮ್ ಅಥವಾ ಇಮೇಲ್ ಇಷ್ಟಪಡುತ್ತೀರಾ? ನಮ್ಮ ವಿವರವಾದ ',
      contactPage: 'ಸಂಪರ್ಕ ಪುಟಕ್ಕೆ ಭೇಟಿ ನೀಡಿ.',
      facilityTitle: 'ಉತ್ಪಾದನಾ ಮತ್ತು ಕಚೇರಿ ಸೌಲಭ್ಯ',
      facilityDesc: 'ಸರ್ಕಾರಿ ಪ್ರಥಮ ದರ್ಜೆ ಕಾಲೇಜು ಹತ್ತಿರ, ಭಾಲ್ಕಿ, ಬೀದರ್ ಜಿಲ್ಲೆ, ಕರ್ನಾಟಕ.',
      stateJurisdiction: 'ರಾಜ್ಯ ನ್ಯಾಯವ್ಯಾಪ್ತಿ',
      karnatakaIndia: 'ಕರ್ನಾಟಕ, ಭಾರತ',
      inPersonVisits: 'ಖುದ್ದಾಗಿ ಭೇಟಿ',
      welcomedAppointment: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಮೂಲಕ ಸ್ವಾಗತಾರ್ಹ',
      renderPreview: '೩ಡಿ ರೆಂಡರ್ ಪ್ರಿವ್ಯೂ',
      bottleShowcase: 'ಬಾಟಲ್ ಪ್ರದರ್ಶನ',
      tryCapColor: 'ಕ್ಯಾಪ್ ಬಣ್ಣ ಪ್ರಯತ್ನಿಸಿ',
      tryBottleVolume: 'ಬಾಟಲ್ ಗಾತ್ರ ಪ್ರಯತ್ನಿಸಿ',
      productSpecs: 'ಪ್ರೀಮಿಯಂ ಉತ್ಪನ್ನದ ವಿವರಣೆ',
      waterVolume: 'ನೀರಿನ ಪ್ರಮಾಣ:',
      bpaStatus: 'ಬಿಪಿಎ ಸ್ಥಿತಿ:',
      bpaFree: '೧೦೦% ಬಿಪಿಎ ಮುಕ್ತ',
      plasticGrade: 'ಪ್ಲಾಸ್ಟಿಕ್ ಗ್ರೇಡ್:',
      petGloss: 'ಪ್ರೀಮಿಯಂ ಪಿಇಟಿ ಹೈ-ಗ್ಲೋಸ್',
      labelType: 'ಲೇಬಲ್ ಪ್ರಕಾರ:',
      waterproofVinyl: 'ಹೈ-ಗ್ಲೋಸ್ ಜಲನಿರೋಧಕ ವಿನೈಲ್',
      themeSelected: 'ಆಯ್ದ ಥೀಮ್:',
      moq: 'ಕನಿಷ್ಠ ಆರ್ಡರ್ (MOQ):',
      only50Bottles: 'ಕೇವಲ ೧೨ ಬಾಟಲಿಗಳು',
      printedSpecs: 'ಮುದ್ರಿತ ಪ್ರತಿಯ ವಿವರಣೆಗಳು',
      logoTextLabel: 'ಲೋಗೋ ಪಠ್ಯ:',
      instaLabel: 'ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್:',
      phoneLabel: 'ಸಂಪರ್ಕ ಫೋನ್:',
      addressLabel: 'ವಿಳಾಸ:',
      startCustomOrder: 'ಕಸ್ಟಮ್ ಆರ್ಡರ್ ಪ್ರಾರಂಭಿಸಿ',
      proceedQuote: 'ತಕ್ಷಣದ ದರಪಟ್ಟಿಗೆ ಮುಂದುವರಿಯಿರಿ',
      goBack: 'ಹಿಂದಕ್ಕೆ ಹೋಗಿ',
      closePreview: 'ಪ್ರಿವ್ಯೂ ಮುಚ್ಚಿ',
      trustTitle: 'ಪ್ರಮಾಣೀಕೃತ ಗುಣಮಟ್ಟ ಮತ್ತು ಸುರಕ್ಷತಾ ಮಾನದಂಡಗಳು',
      trustSubtitle: 'ನಮ್ಮ ನೀರಿನ ಮೂಲ, ಶೋಧನೆ, ಪ್ಯಾಕೇಜಿಂಗ್ ಮತ್ತು ಲೇಬಲ್ ಮುದ್ರಣವು ರಾಷ್ಟ್ರೀಯ ನಿಯಮಗಳು ಮತ್ತು ಕೈಗಾರಿಕಾ ಮಾನದಂಡಗಳಿಗೆ ಕಟ್ಟುನಿಟ್ಟಾಗಿ ಬದ್ಧವಾಗಿದೆ.',
      fssaiLabel: 'FSSAI ಪರವಾನಗಿ',
      fssaiDesc: 'ಭಾರತೀಯ ಆಹಾರ ಸುರಕ್ಷತೆ ಮತ್ತು ಗುಣಮಟ್ಟ ಪ್ರಾಧಿಕಾರದ ಅನುಸರಣೆ ಹಾಗೂ ಪ್ಯಾಕೇಜಿಂಗ್ ನೈರ್ಮಲ್ಯ ಮಾನದಂಡಗಳು.',
      bisLabel: 'BIS / ISI ಪ್ರಮಾಣೀಕರಣ',
      bisDesc: 'ಶುದ್ಧ, ಸಮತೋಲಿತ ಮತ್ತು ಸುರಕ್ಷಿತ ಪ್ಯಾಕೇಜ್ ಮಾಡಿದ ಕುಡಿಯುವ ನೀರಿಗಾಗಿ ಬ್ಯೂರೋ ಆಫ್ ಇಂಡಿಯನ್ ಸ್ಟ್ಯಾಂಡರ್ಡ್ಸ್ (IS 14543) ಅನುಸರಣೆ.',
      isoLabel: 'ISO 9001:2015 QMS',
      isoDesc: 'ಸ್ಥಿರ ಗುಣಮಟ್ಟದ ಕಸ್ಟಮ್ ಲೇಬಲ್ ಮತ್ತು ಬಾಟಲ್ ತಯಾರಿಕೆಯನ್ನು ಖಚಿತಪಡಿಸುವ ಪ್ರಮಾಣೀಕೃತ ಗುಣಮಟ್ಟ ನಿರ್ವಹಣಾ ವ್ಯವಸ್ಥೆ.',
      bpaLabel: 'ಫುಡ್-ಗ್ರೇಡ್ ಮತ್ತು ಬಿಪಿಎ ಮುಕ್ತ',
      bpaDesc: 'ಕುಡಿಯುವ ಪಾನೀಯಗಳಿಗಾಗಿ ಅನುಮೋದಿಸಲಾದ 100% ಮರುಬಳಕೆ ಮಾಡಬಹುದಾದ, ಪ್ರೀಮಿಯಂ ಪಿಇಟಿ ಪ್ಲಾಸ್ಟಿಕ್.',
      testimonialsTitle: 'ಗ್ರಾಹಕರ ಯಶೋಗಾಥೆಗಳು',
      testimonialsSubtitle: 'ಕರ್ನಾಟಕದಾದ್ಯಂತ ಇರುವ ಪ್ರಮುಖ ರೆಸ್ಟೋರೆಂಟ್‌ಗಳು, ಹೋಟೆಲ್‌ಗಳು ಮತ್ತು ಇವೆಂಟ್ ಸಂಘಟಕರು ನಮ್ಮ ಕಸ್ಟಮ್ ಲೇಬಲ್ ಬಾಟಲಿಗಳ ಮೂಲಕ ತಮ್ಮ ಬ್ರ್ಯಾಂಡ್ ಅನ್ನು ಹೇಗೆ ಯಶಸ್ವಿಯಾಗಿಸಿದ್ದಾರೆ ಎಂದು ನೋಡಿ.',
      testimonialName1: 'ಶರಣಪ್ಪ ಕೆ.',
      testimonialRole1: 'ಜನರಲ್ ಮ್ಯಾನೇಜರ್, ದಿ ಗ್ರ್ಯಾಂಡ್ ಬೀದರ್ ಹೋಟೆಲ್',
      testimonialLoc1: 'ಬೀದರ್',
      testimonialText1: 'ನಮ್ಮ ಪ್ರೀಮಿಯಂ ಸೂಟ್‌ಗಳು ಮತ್ತು ಪ್ರಮುಖ ಔತಣಕೂಟಗಳಿಗೆ ಈ ಕಸ್ಟಮ್ ಲೇಬಲ್ ಬಾಟಲಿಗಳನ್ನು ನೀಡಲು ಪ್ರಾರಂಭಿಸಿದ್ದೇವೆ. ನಮ್ಮ ಚಿನ್ನದ ಬಣ್ಣದ ಲೋಗೋದೊಂದಿಗೆ ಬಾಟಲಿಯು ನಮ್ಮ ಬ್ರ್ಯಾಂಡ್ ಗೌರವವನ್ನು ಹೆಚ್ಚಿಸಿದೆ. ಗ್ರಾಹಕರು ಇದನ್ನು ನೋಡಿ ಬಹಳ ಇಷ್ಟಪಡುತ್ತಾರೆ!',
      testimonialName2: 'ಹರಿಪ್ರಸಾದ್ ಭಟ್',
      testimonialRole2: 'ಸಂಸ್ಥಾಪಕರು, ಉಡುಪಿ ಗಾರ್ಡನ್ ಕೆಫೆ',
      testimonialLoc2: 'ಬೆಂಗಳೂರು',
      testimonialText2: 'ಬಿಡುವಿಲ್ಲದ ನಮ್ಮ ಕೆಫೆಗೆ ಕೇವಲ ೧೨ ಬಾಟಲಿಗಳ ಕನಿಷ್ಠ ಆರ್ಡರ್ ಸೌಲಭ್ಯವು ವರದಾನವಾಗಿದೆ. ಬೆಂಗಳೂರಿಗೆ ಡೆಲಿವರಿ ಅತ್ಯಂತ ವೇಗವಾಗಿದೆ. ಪ್ರತಿಯೊಬ್ಬ ಗ್ರಾಹಕರು ಲೇಬಲ್ ಮೇಲಿರುವ ನಮ್ಮ ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್ ಐಡಿಯನ್ನು ಗಮನಿಸುತ್ತಾರೆ!',
      testimonialName3: 'ಮೊಹಮ್ಮದ್ ಅಲಿ',
      testimonialRole3: 'ಸಹ-ಮಾಲೀಕರು, ರಾಯಲ್ ಬಿರಿಯಾನಿ ಹೌಸ್',
      testimonialLoc3: 'ಕಲಬುರಗಿ',
      testimonialText3: 'ಅತ್ಯುತ್ತಮ ನೀರಿನ ಗುಣಮಟ್ಟ ಮತ್ತು ಅದ್ಭುತವಾದ ಕಸ್ಟಮ್ ಲೇಬಲ್‌ಗಳ ಸಂಯೋಜನೆ. ನಾವು ೨೫೦ಮಿಲಿ ಬಾಟಲಿಗಳ ಮೇಲೆ ಕಾರ್ಪೊರೇಟ್ ನೀಲಿ ಬಣ್ಣದ ಥೀಮ್ ಬಳಸುತ್ತೇವೆ. ಇದು ಕಾರ್ಪೊರೇಟ್ ಆರ್ಡರ್‌ಗಳಿಗೆ ಬಹಳ ಜನಪ್ರಿಯವಾಗಿದೆ.',
      testimonialName4: 'ಅನನ್ಯಾ ಹೆಗ್ಡೆ',
      testimonialRole4: 'ಕಾರ್ಯಾಚರಣೆ ನಿರ್ದೇಶಕರು, ಮಲ್ನಾಡ್ ಹೆರಿಟೇಜ್ ರೆಸಾರ್ಟ್',
      testimonialLoc4: 'ಚಿಕ್ಕಮಗಳೂರು',
      testimonialText4: 'ನಮ್ಮ ಪರಿಸರ ಸ್ನೇಹಿ ರೆಸಾರ್ಟ್‌ಗಾಗಿ ಹಸಿರು ಲೇಬಲ್ ವಿನ್ಯಾಸ ಬಯಸಿದ್ದೆವು. ಹಸಿರು ಎಲೆಗಳ ಥೀಮ್ ನಮ್ಮ ರೆಸಾರ್ಟ್‌ಗೆ ಸೂಕ್ತವಾಗಿ ಹೊಂದಿಕೊಳ್ಳುತ್ತದೆ. ಪ್ರತಿ ಬಾರಿಯೂ ಚಿಕ್ಕಮಗಳೂರಿಗೆ ಸರಿಯಾದ ಸಮಯಕ್ಕೆ ಡೆಲಿವರಿ ತಲುಪುತ್ತದೆ.',
      faqSectionTitle: 'ಪದೇ ಪದೇ ಕೇಳಲಾಗುವ ಪ್ರಶ್ನೆಗಳು',
      faqSectionSubtitle: 'ನಮ್ಮ ಕಸ್ಟಮ್ ಲೇಬಲ್ ವಿನ್ಯಾಸಗಳು, ಕರ್ನಾಟಕದಾದ್ಯಂತ ವಿತರಣೆ ಮತ್ತು ಆರ್ಡರ್ ಮಾಡುವ ಆಯ್ಕೆಗಳ ಬಗ್ಗೆ ನೀವು ತಿಳಿದುಕೊಳ್ಳಬೇಕಾದ ಪ್ರತಿಯೊಂದು ಮಾಹಿತಿ ಇಲ್ಲಿದೆ.',
      faqDeliveryQ: 'ನೀವು ಎಲ್ಲೆಲ್ಲಿ ವಿತರಣೆ (ಡೆಲಿವರಿ) ಮಾಡುತ್ತೀರಿ ಮತ್ತು ಅದಕ್ಕೆ ಎಷ್ಟು ಸಮಯ ತೆಗೆದುಕೊಳ್ಳುತ್ತದೆ?',
      faqDeliveryA: 'ನಾವು ಕರ್ನಾಟಕದಾದ್ಯಂತ ವಿತರಣೆ ಮಾಡುತ್ತೇವೆ! ಸ್ಥಳೀಯ ಪ್ರದೇಶಗಳಿಗೆ (ಭಾಲ್ಕಿ ಮತ್ತು ಬೀದರ್‌ನಂತಹ) ಆರ್ಡರ್‌ಗಳು ಸಾಮಾನ್ಯವಾಗಿ ೨-೩ ವ್ಯವಹಾರ ದಿನಗಳಲ್ಲಿ ತಲುಪುತ್ತವೆ. ಬೆಂಗಳೂರು, ಹುಬ್ಬಳ್ಳಿ, ಮಂಗಳೂರು ಮತ್ತು ಮೈಸೂರಿನಂತಹ ಪ್ರಮುಖ ನಗರಗಳಿಗೆ ತಲುಪಲು ೪-೬ ವ್ಯವಹಾರ ದಿನಗಳು ಬೇಕಾಗುತ್ತವೆ. ತುರ್ತು ಕಾರ್ಯಕ್ರಮಗಳಿಗಾಗಿ ವಿನಂತಿಯ ಮೇರೆಗೆ ಎಕ್ಸ್‌ಪ್ರೆಸ್ ಡೆಲಿವರಿ ಲಭ್ಯವಿರುತ್ತದೆ.',
      faqDesignQ: 'ಕಸ್ಟಮ್ ಲೇಬಲ್ ವಿನ್ಯಾಸ ಪ್ರಕ್ರಿಯೆಯು ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ?',
      faqDesignA: 'ಇದು ಅತ್ಯಂತ ಸರಳವಾಗಿದೆ! ನಮ್ಮ ರಿಯಲ್-ಟೈಮ್ ೩ಡಿ ಕಸ್ಟಮೈಜರ್ ಬಳಸಿ ನೀವು ಲೇಬಲ್ ಥೀಮ್ ಆಯ್ಕೆ ಮಾಡಬಹುದು, ನಿಮ್ಮ ಬ್ರ್ಯಾಂಡ್ ಹೆಸರು, ಫೋನ್ ಸಂಖ್ಯೆ, ವಿಳಾಸ, ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್ ಐಡಿ ಮತ್ತು ಮುಚ್ಚಳದ (ಕ್ಯಾಪ್) ಬಣ್ಣವನ್ನು ಸೇರಿಸಬಹುದು. ನೀವು ಆರ್ಡರ್ ಸಲ್ಲಿಸಿದ ನಂತರ, ನಮ್ಮ ವೃತ್ತಿಪರ ವಿನ್ಯಾಸಕರ ತಂಡವು ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ ಮತ್ತು ವಾಟ್ಸಾಪ್ ಅಥವಾ ಇಮೇಲ್ ಮೂಲಕ ನಿಮ್ಮೊಂದಿಗೆ ಸಮನ್ವಯಗೊಳಿಸುತ್ತದೆ. ಪ್ರಿಂಟಿಂಗ್ ಪ್ರಾರಂಭಿಸುವ ಮೊದಲು ಅಂತಿಮ ಅನುಮೋದನೆಗಾಗಿ ನಿಮಗೆ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.',
      faqBulkQ: 'ನೀವು ಬೃಹತ್ (ಬಲ್ಕ್) ಆರ್ಡರ್‌ಗಳಿಗೆ ರಿಯಾಯಿತಿ ಅಥವಾ ಕಾರ್ಪೊರೇಟ್ ಬೆಲೆಯನ್ನು ನೀಡುತ್ತೀರಾ?',
      faqBulkA: 'ಹೌದು, ನಾವು ಬೃಹತ್ ಮತ್ತು ಕಾರ್ಪೊರೇಟ್ ಆರ್ಡರ್‌ಗಳಲ್ಲಿ ಪರಿಣತಿ ಹೊಂದಿದ್ದೇವೆ! ನಮ್ಮ ಕನಿಷ್ಠ ಆರ್ಡರ್ ಪ್ರಮಾಣವು ಕೇವಲ ೧೨ ಬಾಟಲಿಗಳಿಂದ ಪ್ರಾರಂಭವಾಗುತ್ತದೆ (ಚಿಕ್ಕ ಸಮಾರಂಭಗಳು ಮತ್ತು ಕೆಫೆಗಳಿಗೆ ಇದು ಸೂಕ್ತವಾಗಿದೆ). ಆದರೆ ೧,೦೦೦ ಕ್ಕಿಂತ ಹೆಚ್ಚು ಬಾಟಲಿಗಳ ದೊಡ್ಡ ಮಾಸಿಕ ಆರ್ಡರ್‌ಗಳಿಗೆ ನಾವು ಅತ್ಯುತ್ತಮ ರಿಯಾಯಿತಿ ದರಗಳನ್ನು ನೀಡುತ್ತೇವೆ. ವಿವರಗಳಿಗಾಗಿ ನಮ್ಮ ಹಾಟ್‌ಲೈನ್ ಸಂಖ್ಯೆಗೆ ಕರೆ ಮಾಡಿ.',
      faqWaterQ: 'ನಿಮ್ಮ ನೀರು ಸುರಕ್ಷಿತ ಮತ್ತು ಪ್ರಮಾಣೀಕೃತವಾಗಿದೆಯೇ?',
      faqWaterA: 'ಖಂಡಿತವಾಗಿಯೂ. ಸುರಕ್ಷತೆ ಮತ್ತು ಗುಣಮಟ್ಟಕ್ಕೆ ನಮ್ಮ ಪ್ರಮುಖ ಆದ್ಯತೆ. ನಮ್ಮ ನೀರು ISI ಮತ್ತು BIS (IS 14543) ಪ್ರಮಾಣೀಕೃತವಾಗಿದ್ದು, FSSAI-ಅನುಸರಣೆಯ ಮತ್ತು ISO 9001:2015 ಗುಣಮಟ್ಟದ ಸೌಲಭ್ಯದಲ್ಲಿ ಸಂಸ್ಕರಿಸಲ್ಪಡುತ್ತದೆ. ಅತ್ಯಂತ ಶುದ್ಧವಾದ ಮತ್ತು ಉಲ್ಲಾಸದಾಯಕ ರುಚಿಯನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಲು ನಾವು ರಿವರ್ಸ್ ಆಸ್ಮೋಸಿಸ್ (RO), ಯುವಿ ಸೋಂಕುಗಳೆತ (UV) ಮತ್ತು ಓಝೋನೈಸೇಶನ್ ಸೇರಿದಂತೆ ಬಹು-ಹಂತದ ಶೋಧನೆಯನ್ನು ಬಳಸುತ್ತೇವೆ.',
      faqModifyQ: 'ಆರ್ಡರ್ ಮಾಡಿದ ನಂತರ ಲೇಬಲ್ ವಿವರಗಳನ್ನು ಬದಲಾಯಿಸಲು ಅಥವಾ ಆರ್ಡರ್ ರದ್ದುಗೊಳಿಸಲು ಸಾಧ್ಯವೇ?',
      faqModifyA: 'ಪ್ರತಿಯೊಂದು ಬಾಟಲಿಯನ್ನು ಪ್ರತ್ಯೇಕವಾಗಿ ಮುದ್ರಿಸುವುದರಿಂದ, ಆರ್ಡರ್ ಮಾಡಿದ ೨ ಗಂಟೆಗಳ ಒಳಗೆ ಮಾತ್ರ ಬದಲಾವಣೆ ಅಥವಾ ರದ್ದುಗೊಳಿಸಲು ಅವಕಾಶವಿರುತ್ತದೆ. ಆನಂತರ ಪ್ರಿಂಟಿಂಗ್ ಪ್ರಕ್ರಿಯೆಯು ಪ್ರಾರಂಭವಾಗುವುದರಿಂದ ಯಾವುದೇ ಬದಲಾವಣೆ ಸಾಧ್ಯವಿಲ್ಲ. ಆದರೆ ಮುದ್ರಣ ಪ್ರಾರಂಭಿಸುವ ಮೊದಲು ನಾವು ಯಾವಾಗಲೂ ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಒಮ್ಮೆ ಪ್ರಿವ್ಯೂ ಕಳುಹಿಸಿ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳುತ್ತೇವೆ.'
    }
  }[language];

  // Interactive Live Designer State
  const [designerName, setDesignerName] = useState('YOUR RESTAURANT NAME');
  const [designerLogo, setDesignerLogo] = useState('Your Logo Here');
  const [designerTagline, setDesignerTagline] = useState('Your Restaurant • Your Brand • Your Identity');
  const [designerPhone, setDesignerPhone] = useState('+91 89045 28655');
  const [designerAddress, setDesignerAddress] = useState('Your Address Here, Bidar');
  const [designerInstagram, setDesignerInstagram] = useState('@yourbrand_');
  const [designerTheme, setDesignerTheme] = useState<LabelTheme>(LABEL_THEMES[0]); // Luxury Blue
  const [designerCap, setDesignerCap] = useState<'blue' | 'green' | 'red' | 'pink' | 'black' | 'gold' | 'cyan'>('blue');
  const [designerSize, setDesignerSize] = useState<'500ml' | '1L'>('500ml');

  // Floating notification toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Active bottle preview modal state
  const [activePreviewBottle, setActivePreviewBottle] = useState<any | null>(null);

  // Gallery Filter State
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'restaurant' | 'hotel' | 'cafe' | 'bar' | 'corporate'>('all');

  // Predefined Sample Data for Hero bottles (Available in-stock sizes)
  const heroBottles = [
    {
      size: '500ml' as const,
      cap: 'gold' as const,
      theme: LABEL_THEMES[1], // Black & Gold
      data: {
        name: 'The Grind Cafe & Bistro',
        tagline: 'Freshly Brewed Happiness',
        phone: '+91 89045 28655',
        address: 'Gumpa Road, Bidar',
        instagram: '@thegrindcafe_co',
        logoText: 'Coffee Cup',
        hasQr: true,
        qrValue: 'GrindCafe'
      },
      tagline: 'Most Popular for Cafes, Bistros & Daily Dining'
    },
    {
      size: '1L' as const,
      cap: 'blue' as const,
      theme: LABEL_THEMES[0], // Luxury Blue
      data: {
        name: 'Royal Orchid Grand',
        tagline: 'Stay in Serenity & Comfort',
        phone: '+91 89045 28655',
        address: 'Station Road, Bidar',
        instagram: '@royalorchid_hotel',
        logoText: 'Orchid Crest',
        hasQr: true,
        qrValue: 'RoyalOrchid'
      },
      tagline: 'Best for Family Dining, Banquets & Executive Tables'
    }
  ];

  // Helper to pre-populate customizer with sample theme presets
  const handleApplyPreset = (preset: typeof heroBottles[0]) => {
    setDesignerName(preset.data.name);
    setDesignerLogo(preset.data.logoText);
    setDesignerTagline(preset.data.tagline);
    setDesignerPhone(preset.data.phone);
    setDesignerAddress(preset.data.address);
    setDesignerInstagram(preset.data.instagram);
    setDesignerTheme(preset.theme);
    setDesignerCap(preset.cap);
    setDesignerSize(preset.size);
  };

  // Filtered gallery items
  const galleryItems = [
    { id: 1, size: '500ml' as const, cap: 'gold' as const, theme: LABEL_THEMES[1], category: 'restaurant', name: 'Golden Spoon Restaurant', tagline: 'A Taste of Tradition', logo: 'Spoon Crest', phone: '+91 84561 23091', address: 'Udgir Rd, Bidar' },
    { id: 2, size: '300ml' as const, cap: 'green' as const, theme: LABEL_THEMES[6], category: 'hotel', name: 'Paradise Grand Inn', tagline: 'Stay in Serenity & Comfort', logo: 'Grand Crest', phone: '+91 93425 61782', address: 'Near Fort, Bidar' },
    { id: 3, size: '250ml' as const, cap: 'cyan' as const, theme: LABEL_THEMES[2], category: 'cafe', name: 'Brew & Bubble Cafe', tagline: 'Bites, Bubbles & Coffee', logo: 'Cup Icon', phone: '+91 76543 21098', address: 'College Road, Bidar' },
    { id: 4, size: '1L' as const, cap: 'pink' as const, theme: LABEL_THEMES[5], category: 'bar', name: 'Tavern Social Club', tagline: 'Drafts, Eats & Music Beats', logo: 'Glass Crest', phone: '+91 89045 28111', address: 'Sandalwood Rd, Bidar' },
    { id: 5, size: '500ml' as const, cap: 'black' as const, theme: LABEL_THEMES[9], category: 'corporate', name: 'Innovate Digital Tech', tagline: 'Empowering Businesses Daily', logo: 'Digital Star', phone: '+91 90123 45678', address: 'Industrial Area, Bidar' },
    { id: 6, size: '250ml' as const, cap: 'blue' as const, theme: LABEL_THEMES[0], category: 'luxury', name: 'The Sapphire Banquet', tagline: 'Exquisite Wedding Venues', logo: 'Gem Emblem', phone: '+91 98877 66554', address: 'Ring Road, Bidar' },
    { id: 7, size: '300ml' as const, cap: 'gold' as const, theme: LABEL_THEMES[11], category: 'luxury', name: 'Viceroy Palace Suites', tagline: 'Royal Heritage Stays', logo: 'Crest Gold', phone: '+91 81234 56789', address: 'Nandi Hills, Bidar' },
    { id: 8, size: '500ml' as const, cap: 'black' as const, theme: LABEL_THEMES[10], category: 'corporate', name: 'Elite Advisory Partners', tagline: 'Trust • Integrity • Growth', logo: 'Shield Badge', phone: '+91 88990 01122', address: 'New Market, Bidar' },
    { id: 9, size: '2L' as const, cap: 'red' as const, theme: LABEL_THEMES[8], category: 'restaurant', name: 'Spice Route Buffet', tagline: 'Unlimited Flavours, One Roof', logo: 'Chili Crest', phone: '+91 95544 33221', address: 'Gumpa Road, Bidar' }
  ];

  const filteredGallery = galleryFilter === 'all' 
    ? galleryItems 
    : galleryItems.filter(item => item.category === galleryFilter);

  // Quick navigation to order page with customizer values
  const handleLaunchOrder = () => {
    if (guardOrderAction(user, navigate, language)) return;
    const customLabelData = {
      name: designerName,
      logoText: designerLogo,
      tagline: designerTagline,
      phone: designerPhone,
      address: designerAddress,
      instagram: designerInstagram,
      themeId: designerTheme.id,
      capColor: designerCap,
      size: designerSize
    };
    navigate('/order', { state: { prefilledLabel: customLabelData } });
  };

  const handleCustomizeSizeCard = (bot: typeof heroBottles[0]) => {
    if (guardOrderAction(user, navigate, language)) return;
    const customLabelData = {
      themeId: bot.theme.id,
      capColor: bot.cap,
      size: bot.size
    };
    navigate('/order', { state: { prefilledLabel: customLabelData } });
  };

  const handlePreviewSizeCard = (bot: typeof heroBottles[0]) => {
    setActivePreviewBottle(bot);
  };

  const handleRequestQuote = (bot: typeof heroBottles[0]) => {
    if (guardOrderAction(user, navigate, language)) return;
    const customLabelData = {
      themeId: bot.theme.id,
      capColor: bot.cap,
      size: bot.size
    };
    navigate('/order', { state: { prefilledLabel: customLabelData } });
  };

  const handleScrollToCustomizer = () => {
    if (guardOrderAction(user, navigate, language)) return;
    navigate('/order');
  };

  const handleMMSolutionOrder = () => {
    if (guardOrderAction(user, navigate, language)) return;
    navigate('/order', { state: { brandingType: 'Any', fromMMSolution: true } });
  };

  const handleScrollToTemplates = () => {
    if (guardOrderAction(user, navigate, language)) return;
    navigate('/order', { state: { brandingType: 'Any' } });
  };

  return (
    <div className="w-full bg-gradient-to-b from-sky-100/60 via-sky-50 to-blue-50/50">
      
      {/* ========================================================
          1. HERO SECTION: Side-by-Side Brand Headline & Symmetric Bottle Showcase
          ======================================================== */}
      <section className="relative overflow-hidden bg-mesh-water pt-6 sm:pt-10 lg:pt-12 pb-8 sm:pb-14 border-b border-sky-100/90">
        {/* Animated Creative Ambient Water Particles & Globs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-sky-200/35 rounded-full blur-3xl animate-pulse-glow pointer-events-none"></div>
        <div className="absolute top-1/3 -right-24 w-96 h-96 bg-blue-200/30 rounded-full blur-3xl animate-float-reverse pointer-events-none"></div>

        {/* Floating Water Bubble Particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <div className="water-particle w-3 h-3 left-[10%] bottom-0 animate-bubble-1"></div>
          <div className="water-particle w-2 h-2 left-[25%] bottom-0 animate-bubble-2"></div>
          <div className="water-particle w-4 h-4 left-[60%] bottom-0 animate-bubble-3"></div>
          <div className="water-particle w-2.5 h-2.5 left-[85%] bottom-0 animate-bubble-1" style={{ animationDelay: '1.5s' }}></div>
          <div className="water-particle w-3.5 h-3.5 left-[45%] bottom-0 animate-bubble-2" style={{ animationDelay: '3s' }}></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 xl:gap-10 items-center">
            
            {/* Left Column: Brand Kicker, Headline, Subheading & Twin CTA Buttons */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="w-full space-y-4 sm:space-y-5 text-left"
            >
              <div className="inline-flex items-center gap-2 text-xs font-bold text-sky-800 bg-white/80 border border-sky-200/80 px-3.5 py-1.5 rounded-full shadow-2xs">
                <Droplets className="w-3.5 h-3.5 text-sky-600" />
                <span>{language === 'en' ? 'Custom B2B Water Bottles • ₹99.99 / Box' : 'ಕಸ್ಟಮ್ ಬಿ2ಬಿ ನೀರಿನ ಬಾಟಲಿಗಳು • ₹99.99 / ಬಾಕ್ಸ್'}</span>
              </div>

              <h1 className="font-display text-[2.15rem] sm:text-[2.6rem] lg:text-[2.85rem] xl:text-[3.25rem] font-black tracking-tight text-slate-950 leading-[1.1] [text-wrap:balance]">
                {language === 'en' ? (
                  <>
                    Your Brand On{' '}
                    <span className="text-gradient-sky underline decoration-sky-300/70 decoration-wavy decoration-2 underline-offset-4">
                      Your Water Bottle
                    </span>
                  </>
                ) : (
                  t.heroHeading
                )}
              </h1>
              
              <p className="text-sm sm:text-base lg:text-[17px] text-slate-600 font-medium leading-relaxed max-w-xl">
                {t.heroSubheading}
              </p>
              
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleScrollToCustomizer}
                  id="hero-start-order-btn" 
                  className="btn-creative-primary group text-white h-12 px-6 rounded-2xl font-display font-bold text-sm sm:text-[15px] tracking-tight transition-all cursor-pointer inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0"
                >
                  <span>{t.startOrder}</span>
                  <ArrowRight className="w-4 h-4 text-white transition-transform duration-200 group-hover:translate-x-1" />
                </motion.button>

                <motion.a 
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  href="https://wa.me/918904528655?text=Hello%20MM%20Solution,%20I%20want%20to%20inquire%20about%20custom%20water%20bottles."
                  target="_blank"
                  rel="noopener noreferrer"
                  id="hero-whatsapp-btn"
                  className="inline-flex items-center justify-center gap-2.5 bg-white/95 text-[#ea580c] border border-white/90 hover:border-orange-200 h-12 px-5 rounded-2xl font-display font-bold text-sm hover:bg-white transition-all shadow-sm hover:shadow-md cursor-pointer whitespace-nowrap shrink-0"
                >
                  <MessageSquare className="w-4 h-4 text-[#ea580c] fill-orange-50 shrink-0" />
                  <span>{t.talkWhatsApp}</span>
                </motion.a>
              </div>
            </motion.div>

            {/* Right Column: Balanced Dual Showcase Card + 3-Column Bottom Quick-Spec Strip */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="w-full flex justify-center"
            >
              <div className="glass-showcase-premium rounded-[34px] sm:rounded-[38px] p-4 sm:p-5 lg:p-6 w-full relative overflow-hidden transition-all duration-300">
                {/* Soft ambient top highlight for seamless edge blending */}
                <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-4/5 h-44 bg-gradient-to-b from-white/75 to-transparent blur-2xl pointer-events-none"></div>
                
                {/* Top Row: Symmetric 2-Column Showcase (Bottle Shape & Size | Sample Restaurant Label) */}
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-5 lg:gap-6 items-stretch relative z-10">
                  
                  {/* 1. Bottle Shape & Size Column */}
                  <div className="flex flex-col items-center justify-between h-full">
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] lg:text-[11px] font-display font-extrabold uppercase tracking-wider bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-600 text-white shadow-sm shadow-blue-500/20 mb-3 select-none whitespace-nowrap">
                      <Sparkles className="w-3 h-3 text-sky-200 shrink-0" />
                      <span>{t.bottleShapeAndSize}</span>
                    </div>
                    <div className="w-full flex-1 flex flex-col justify-between">
                      <TransparentBottlesPhoto className="w-full h-full" />
                    </div>
                  </div>

                  {/* Soft Vertical Gradient Hairline Divider */}
                  <div className="hidden sm:block w-px self-stretch bg-gradient-to-b from-transparent via-sky-200/60 to-transparent my-2" />

                  {/* 2. Sample Restaurant Label Column (Matched 1:1 Height & Smooth Rounded-[22px] Frame) */}
                  <div className="flex flex-col items-center justify-between h-full group/label">
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] lg:text-[11px] font-display font-extrabold uppercase tracking-wider bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-sm shadow-emerald-500/20 mb-3 select-none whitespace-nowrap">
                      <Sparkles className="w-3 h-3 text-emerald-200 shrink-0" />
                      <span>{t.customWhiteLabel}</span>
                    </div>

                    <div className="w-full flex-1 flex flex-col items-center justify-between gap-2.5">
                      <div className="relative w-full h-[142px] sm:h-[152px] rounded-[22px] bg-[#060c18] p-2 flex items-center justify-center overflow-hidden shadow-[0_12px_28px_-8px_rgba(15,23,42,0.35)] ring-1 ring-white/15">
                        <div className="w-full transition-transform duration-500 ease-out group-hover/label:scale-[1.03]">
                          <SampleRestaurantLabel className="w-full" />
                        </div>
                        <div className="absolute inset-0 rounded-[22px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] pointer-events-none"></div>
                      </div>

                      <div className="w-full flex items-center justify-between px-1.5 pt-0.5 text-[10.5px] font-bold text-slate-600">
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-extrabold">
                          <Check className="w-3 h-3 text-emerald-600 stroke-[2.5]" />
                          Waterproof Vinyl
                        </span>
                        <span className="text-slate-400">Free Digital Proof</span>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Bottom Row: Horizontal 3-Column Quick-Spec Strip (Full text, no truncation) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 mt-5 pt-4 border-t border-sky-200/45 relative z-10">
                  <motion.div 
                    whileHover={{ y: -2 }}
                    className="bg-white/80 hover:bg-white/95 backdrop-blur-md border border-white/90 flex items-center gap-2.5 px-3 py-2.5 rounded-2xl shadow-2xs transition-all text-left"
                  >
                    <div className="w-7 h-7 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                      <Truck className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-[9px] uppercase font-black tracking-wider text-slate-400 leading-none">{t.delivery}</div>
                      <div className="font-display text-[11px] lg:text-xs font-extrabold text-slate-900 leading-tight mt-0.5">{t.deliveryDetail}</div>
                    </div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ y: -2 }}
                    className="bg-white/80 hover:bg-white/95 backdrop-blur-md border border-white/90 flex items-center gap-2.5 px-3 py-2.5 rounded-2xl shadow-2xs transition-all text-left"
                  >
                    <div className="w-7 h-7 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-[9px] uppercase font-black tracking-wider text-slate-400 leading-none">{t.minOrder}</div>
                      <div className="font-display text-[11px] lg:text-xs font-extrabold text-slate-900 leading-tight mt-0.5">{t.minOrderDetail}</div>
                    </div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ y: -2 }}
                    className="bg-white/80 hover:bg-white/95 backdrop-blur-md border border-white/90 flex items-center gap-2.5 px-3 py-2.5 rounded-2xl shadow-2xs transition-all text-left"
                  >
                    <div className="w-7 h-7 rounded-xl bg-cyan-500/10 text-cyan-600 flex items-center justify-center shrink-0">
                      <Droplets className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-[9px] uppercase font-black tracking-wider text-slate-400 leading-none">{t.sizes}</div>
                      <div className="font-display text-[11px] lg:text-xs font-extrabold text-slate-900 leading-tight mt-0.5">{t.sizesDetail}</div>
                    </div>
                  </motion.div>
                </div>

              </div>
            </motion.div>

          </div>
        </div>
      </section>

      {/* ========================================================
          2. OUR BOTTLE SIZES SECTION (Realistic Bottle size cards)
          ======================================================== */}
      <section id="sizes-section" className="bg-white/70 backdrop-blur-sm py-8 sm:py-12 border-b border-sky-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
            <span className="text-blue-600 text-[11px] font-black uppercase tracking-widest bg-blue-50/90 border border-blue-200/80 px-3.5 py-1 rounded-full shadow-2xs">
              {language === 'en' ? 'Select Volume' : 'ಗಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ'}
            </span>
            <h2 className="font-display text-2xl sm:text-[28px] font-black text-slate-900 tracking-tight mt-3">
              {t.sizesTitle}
            </h2>
            <div className="mt-2.5 flex items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 bg-amber-50/90 border border-amber-200 px-3.5 py-1 rounded-full shadow-2xs">
                {language === 'en' ? 'Notice: 250ml, 300ml & 2L currently out of stock • 500ml & 1L ready for dispatch' : 'ಸೂಚನೆ: 250ಮಿಲಿ, 300ಮಿಲಿ ಮತ್ತು 2ಲೀ ಸ್ಟಾಕ್ ಮುಗಿದಿದೆ • 500ಮಿಲಿ ಮತ್ತು 1ಲೀ ಆರ್ಡರ್‌ಗೆ ಸಿದ್ಧವಿದೆ'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto gap-5 sm:gap-6">
            {heroBottles.map((bot, index) => (
              <motion.div 
                key={index}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="glass-panel hover:bg-white rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-between transition-all duration-300 shadow-3d-card group hover:border-sky-300"
              >
                <div className="w-full flex flex-col items-center">
                  {/* Bottle Mockup */}
                  <div className="h-[115px] sm:h-[165px] w-auto flex items-center justify-center mb-3 relative">
                    <div className="absolute inset-0 bg-sky-200/20 rounded-full blur-xl group-hover:bg-sky-300/30 transition-all pointer-events-none"></div>
                    <BottleMockup 
                      size={bot.size}
                      theme={bot.theme}
                      data={bot.data}
                      capColor={bot.cap}
                      hideZoom={true}
                      className="h-full aspect-[4/5] group-hover:scale-105 transition-transform duration-300 relative z-10"
                    />
                  </div>
                  
                  {/* Details */}
                  <div className="text-center w-full">
                    <div className="inline-flex items-center gap-2 mb-1.5">
                      <span className="inline-block bg-gradient-to-r from-blue-600 to-sky-500 text-white text-[11px] font-black px-3 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                        {bot.size}
                      </span>
                      <span className="text-[11px] font-extrabold text-slate-600 tabular-nums">
                        ₹99.99 / Box (12 Bottles)
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight line-clamp-1">
                      {bot.data.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5 min-h-[24px] line-clamp-2 leading-snug">
                      {bot.tagline}
                    </p>
                  </div>
                </div>

                {/* Interactive Actions on Size Card */}
                <div className="w-full grid grid-cols-2 gap-2.5 mt-4 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handlePreviewSizeCard(bot)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-slate-700 bg-slate-100/90 hover:bg-slate-200/80 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-600" />
                    <span>{t.previewLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCustomizeSizeCard(bot)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-xs cursor-pointer whitespace-nowrap"
                  >
                    <span>{t.customizeLabel}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>

        </div>
      </section>

      {/* ========================================================
          3. TRUST & CERTIFICATIONS
          ======================================================== */}
      <section className="bg-mesh-water py-5 sm:py-8 border-b border-sky-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-4 sm:mb-6">
            <span className="text-blue-600 text-[10px] sm:text-xs font-black uppercase tracking-widest bg-white/90 border border-sky-200 px-3 py-0.5 rounded-full shadow-2xs">
              {language === 'en' ? 'Trust & Certification' : 'ವಿಶ್ವಾಸ ಮತ್ತು ಪ್ರಮಾಣೀಕರಣ'}
            </span>
            <h2 className="text-[22px] font-black text-slate-900 tracking-tight mt-2 mb-1">
              {t.trustTitle}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed max-w-xl mx-auto font-medium">
              {t.trustSubtitle}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            
            {/* FSSAI License */}
            <div className="glass-panel p-3.5 sm:p-4 rounded-2xl shadow-3d-card hover:border-blue-300 transition-all duration-300 group flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 bg-blue-500/10 rounded-full flex items-center justify-center mb-2 border border-blue-200/80 text-blue-600 group-hover:scale-105 transition-transform duration-300">
                  <Award className="w-4.5 h-4.5" />
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-950 tracking-tight mb-0.5">
                  {t.fssaiLabel}
                </h3>
                <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                  {t.fssaiDesc}
                </p>
              </div>
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold">
                <span className="text-slate-400 uppercase tracking-wider">
                  {language === 'en' ? 'License Registered' : 'ಪರವಾನಗಿ ನೋಂದಾಯಿತ'}
                </span>
                <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200 text-[9.5px]">
                  {language === 'en' ? 'Compliant' : 'ಅನುಸರಣೆ'}
                </span>
              </div>
            </div>

            {/* BIS / ISI Certification */}
            <div className="glass-panel p-3.5 sm:p-4 rounded-2xl shadow-3d-card hover:border-emerald-300 transition-all duration-300 group flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 bg-emerald-500/10 rounded-full flex items-center justify-center mb-2 border border-emerald-200/80 text-emerald-600 group-hover:scale-105 transition-transform duration-300">
                  <ShieldCheck className="w-4.5 h-4.5" />
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-950 tracking-tight mb-0.5">
                  {t.bisLabel}
                </h3>
                <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                  {t.bisDesc}
                </p>
              </div>
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold">
                <span className="text-slate-400 uppercase tracking-wider">
                  {language === 'en' ? 'ISI Certified' : 'ಐಎಸ್‌ಐ ಪ್ರಮಾಣೀಕೃತ'}
                </span>
                <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200 text-[9.5px]">
                  IS 14543
                </span>
              </div>
            </div>

            {/* ISO 9001:2015 QMS */}
            <div className="glass-panel p-3.5 sm:p-4 rounded-2xl shadow-3d-card hover:border-indigo-300 transition-all duration-300 group flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 bg-indigo-500/10 rounded-full flex items-center justify-center mb-2 border border-indigo-200/80 text-indigo-600 group-hover:scale-105 transition-transform duration-300">
                  <Award className="w-4.5 h-4.5" />
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-950 tracking-tight mb-0.5">
                  {t.isoLabel}
                </h3>
                <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                  {t.isoDesc}
                </p>
              </div>
              <div className="mt-2.5 pt-2 border-t border-slate-50 flex items-center justify-between text-[10px] font-bold">
                <span className="text-slate-400 uppercase tracking-wider">
                  {language === 'en' ? 'QMS Registered' : 'QMS ನೋಂದಾಯಿತ'}
                </span>
                <span className="text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded-md border border-indigo-100 text-[9.5px]">
                  {language === 'en' ? 'Active' : 'ಸಕ್ರಿಯ'}
                </span>
              </div>
            </div>

            {/* Food Grade / BPA Free PET */}
            <div className="glass-panel p-3.5 sm:p-4 rounded-2xl shadow-3d-card hover:border-emerald-300 transition-all duration-300 group flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 bg-emerald-500/10 rounded-full flex items-center justify-center mb-2 border border-emerald-200/80 text-emerald-600 group-hover:scale-105 transition-transform duration-300">
                  <Droplets className="w-4.5 h-4.5" />
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-950 tracking-tight mb-0.5">
                  {t.bpaLabel}
                </h3>
                <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                  {t.bpaDesc}
                </p>
              </div>
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold">
                <span className="text-slate-400 uppercase tracking-wider">
                  {language === 'en' ? 'PET 1 Recyclable' : 'PET 1 ರಿಸೈಕಲ್'}
                </span>
                <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200 text-[9.5px]">
                  {language === 'en' ? '100% Safe' : '೧೦೦% ಸುರಕ್ಷಿತ'}
                </span>
              </div>
            </div>

          </div>

          {/* Bottom Trust Quote */}
          <div className="mt-4 sm:mt-5 bg-white/70 p-2.5 sm:p-3 rounded-2xl border border-slate-200/40 flex flex-col sm:flex-row items-center gap-2.5 text-center sm:text-left justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {language === 'en' ? 'State Government Approved Water Source' : 'ರಾಜ್ಯ ಸರ್ಕಾರ ಅನುಮೋದಿಸಿದ ನೀರಿನ ಮೂಲ'}
                </p>
                <p className="text-[10.5px] text-slate-500 mt-0.5 font-medium">
                  {language === 'en' 
                    ? 'Bottled under stringent multi-stage RO, UV, and Ozone sterilization standards at Bidar, Karnataka.' 
                    : 'ಬೀದರ್, ಕರ್ನಾಟಕದಲ್ಲಿ ಕಟ್ಟುನಿಟ್ಟಾದ ಬಹು-ಹಂತದ ಆರ್ ಒ, ಯುವಿ ಮತ್ತು ಓಝೋನ್ ಕ್ರಿಮಿನಾಶಕ ಮಾನದಂಡಗಳ ಅಡಿಯಲ್ಲಿ ಬಾಟಲ್ ಮಾಡಲಾಗಿದೆ.'}
                </p>
              </div>
            </div>
            <div className="text-[10px] font-bold text-slate-400 bg-slate-100/50 px-3 py-1 rounded-lg border border-slate-200/40 shrink-0 uppercase tracking-wider">
              {language === 'en' ? 'Bidar Unit' : 'ಬೀದರ್ ಘಟಕ'}
            </div>
          </div>

        </div>
      </section>


      {/* ========================================================
          3. CONTACT & LOCATION HUB
          ======================================================== */}
      <section id="contact-hub" className="bg-slate-900 text-white py-8 sm:py-12 relative overflow-hidden">
        {/* Decorative ambient blobs */}
        <div className="absolute top-1/4 left-10 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-10 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              {t.getInTouch}
            </h2>
            {t.contactDesc && (
              <p className="text-slate-400 mt-1.5 text-xs sm:text-sm">
                {t.contactDesc}
              </p>
            )}
          </div>

          <div className="bg-slate-950 rounded-3xl border border-slate-800 p-4 sm:p-6 md:p-8 shadow-2xl">
            <div className="grid lg:grid-cols-12 gap-5 md:gap-8 items-stretch">
              
              {/* Left Column: Interactive Contact Channels */}
              <div className="lg:col-span-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  {/* Direct Phone Support */}
                  <a 
                    href="tel:+918904528655" 
                    className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800/80 hover:border-blue-500/80 hover:bg-slate-900/80 transition-all flex items-start gap-3.5 group cursor-pointer block text-left"
                  >
                    <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center shrink-0 border border-blue-500/20 text-blue-400 group-hover:scale-105 transition-transform">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-extrabold text-white group-hover:text-blue-400 transition-colors">{t.callHotline}</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5 mb-2">
                        {t.callHotlineDesc}
                      </p>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-200">+91 89045 28655</span>
                        <span 
                          className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-white bg-blue-600 group-hover:bg-blue-500 px-3 py-1.5 rounded-xl transition-all shadow-md shadow-blue-950/50 w-[178px]"
                        >
                          {t.callNow} <Phone className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </a>

                  {/* WhatsApp Support */}
                  <a 
                    href="https://wa.me/918904528655?text=Hello%20MM%20Solution,%20I%20have%20an%20inquiry%20regarding%20custom%20printed%20water%20bottles." 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800/80 hover:border-green-500/80 hover:bg-slate-900/80 transition-all flex items-start gap-3.5 group cursor-pointer block text-left"
                  >
                    <div className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center shrink-0 border border-green-500/20 text-green-400 group-hover:scale-105 transition-transform">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-extrabold text-white group-hover:text-green-400 transition-colors">{t.whatsAppChat}</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5 mb-2">
                        {t.whatsAppChatDesc}
                      </p>
                      <span 
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-green-600 group-hover:bg-green-500 px-3 py-1.5 rounded-xl transition-all shadow-md shadow-green-950/50"
                      >
                        {t.messageWhatsApp} <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </a>

                  {/* Instagram Portfolio */}
                  <a 
                    href="https://instagram.com/m.m_solutions__" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="bg-slate-900/50 p-4 rounded-2xl border border-slate-800/80 hover:border-pink-500/80 hover:bg-slate-900/80 transition-all flex items-start gap-3.5 group cursor-pointer block text-left"
                  >
                    <div className="w-10 h-10 bg-pink-500/10 rounded-xl flex items-center justify-center shrink-0 border border-pink-500/20 text-pink-400 group-hover:scale-105 transition-transform">
                      <Instagram className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-extrabold text-white group-hover:text-pink-400 transition-colors">{t.instaPortfolio}</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5 mb-2">
                        {t.instaPortfolioDesc}
                      </p>
                      <span 
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-pink-600 group-hover:bg-pink-500 px-3 py-1.5 rounded-xl transition-all shadow-md shadow-pink-950/50"
                      >
                        {t.followInsta} <Instagram className="w-3 h-3" />
                      </span>
                    </div>
                  </a>
                </div>

                <div className="pt-3 border-t border-slate-800/60 text-center lg:text-left">
                  <p className="text-xs text-slate-500">
                    {t.preferEmails}<Link to="/contact" className="text-blue-400 hover:underline font-bold">{t.contactPage}</Link>.
                  </p>
                </div>
              </div>

              {/* Right Column: Embedded Google Map & Corporate Coordinates */}
              <div className="lg:col-span-6 bg-slate-900/30 border border-slate-800/80 p-4 sm:p-5 rounded-3xl flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-red-400" /> {t.facilityTitle}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {t.facilityDesc}
                  </p>
                </div>

                {/* Google Maps iFrame */}
                <div className="flex-1 min-h-[300px] bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 relative">
                  <iframe 
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15214.35925348821!2d77.20231999999999!3d18.040292!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bce5b66d40b92eb%3A0xe96cfcd6a570c99a!2sGovt.%20First%20Grade%20Degree%20College%20Bhalki!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin" 
                    width="100%" 
                    height="100%" 
                    style={{ border: 0 }} 
                    allowFullScreen 
                    loading="lazy" 
                    referrerPolicy="no-referrer-when-downgrade"
                    className="absolute inset-0 w-full h-full"
                    title="MM Solutions Location Map"
                  ></iframe>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div className="text-left">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">{t.stateJurisdiction}</span>
                    <span className="text-xs font-bold text-slate-300">{t.karnatakaIndia}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">{t.inPersonVisits}</span>
                    <span className="text-xs font-bold text-emerald-400">{t.welcomedAppointment}</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md w-full px-4 pointer-events-none">
          <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-slate-800 flex items-center justify-between gap-3 pointer-events-auto animate-in fade-in slide-in-from-bottom-5 duration-300">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Live Design Studio</p>
                <p className="text-[11px] text-slate-300 mt-0.5">{toastMessage}</p>
              </div>
            </div>
            <button 
              onClick={() => setToastMessage(null)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {activePreviewBottle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="relative bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-slate-100 flex flex-col md:flex-row my-8 animate-in zoom-in-95 duration-300">
            
            {/* Close Button */}
            <button 
              onClick={() => setActivePreviewBottle(null)}
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-slate-100/80 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-all cursor-pointer shadow-sm"
              title={t.closePreview}
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left Column: Realistic Interactive Canvas Mockup */}
            <div className="md:w-1/2 bg-gradient-to-br from-slate-50 via-blue-50/20 to-slate-100 p-8 flex flex-col justify-between items-center border-b md:border-b-0 md:border-r border-slate-100 min-h-[420px]">
              
              <div className="w-full text-center">
                <span className="text-[10px] font-bold tracking-wider text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full uppercase">
                  {t.renderPreview}
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-2">
                  {activePreviewBottle.size} {t.bottleShowcase}
                </h3>
              </div>

              {/* Central Bottle Display */}
              <div className="relative w-full max-w-[220px] aspect-[4/5] my-6 flex items-center justify-center">
                <div className="absolute inset-0 bg-blue-400/5 rounded-full blur-3xl pointer-events-none"></div>
                <div className="w-full h-full transform hover:scale-105 transition-transform duration-500">
                  <BottleMockup 
                    size={activePreviewBottle.size} 
                    theme={activePreviewBottle.theme} 
                    data={activePreviewBottle.data} 
                    capColor={activePreviewBottle.cap} 
                  />
                </div>
              </div>

              {/* Interactive Modifiers in the Preview Modal itself! */}
              <div className="w-full bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                {/* Cap color test */}
                <div>
                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    <span>{t.tryCapColor}</span>
                    <span className="text-slate-800 capitalize">{activePreviewBottle.cap}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['blue', 'green', 'red', 'pink', 'black', 'gold', 'cyan'] as const).map((color) => (
                      <button
                        key={color}
                        onClick={() => setActivePreviewBottle({ ...activePreviewBottle, cap: color })}
                        className={`w-6 h-6 rounded-full border-2 transition-all cursor-pointer ${
                          activePreviewBottle.cap === color ? 'scale-110 shadow-sm border-slate-900' : 'border-transparent hover:scale-105'
                        }`}
                        style={{
                          backgroundColor: 
                            color === 'blue' ? '#2563eb' :
                            color === 'green' ? '#059669' :
                            color === 'red' ? '#dc2626' :
                            color === 'pink' ? '#db2777' :
                            color === 'black' ? '#1e293b' :
                            color === 'gold' ? '#ca8a04' : '#0891b2'
                        }}
                        title={`Switch cap to ${color}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Size test */}
                <div>
                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    <span>{t.tryBottleVolume}</span>
                    <span className="text-blue-600 font-extrabold">{activePreviewBottle.size}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['500ml', '1L'] as const).map((sz) => (
                      <button
                        key={sz}
                        onClick={() => setActivePreviewBottle({ ...activePreviewBottle, size: sz })}
                        className={`py-1.5 text-xs font-bold rounded-xl border transition-all cursor-pointer text-center ${
                          activePreviewBottle.size === sz 
                            ? 'bg-blue-600 border-blue-600 text-white shadow-sm' 
                            : 'bg-slate-50 border-slate-100 hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

            </div>

            {/* Right Column: Specifications & Checkout Actions */}
            <div className="md:w-1/2 p-8 flex flex-col justify-between">
              
              <div>
                <div className="flex items-center gap-1 text-slate-500 text-xs font-semibold mb-1">
                  <span>{t.productSpecs}</span>
                </div>
                
                <h4 className="text-2xl font-black text-slate-900 leading-tight">
                  {activePreviewBottle.data.name}
                </h4>
                <p className="text-sm text-slate-500 mt-1 italic">
                  "{activePreviewBottle.data.tagline}"
                </p>

                <div className="h-px bg-slate-100 my-4" />

                {/* Specs Sheet */}
                <div className="space-y-3.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">{t.waterVolume}</span>
                    <span className="font-extrabold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg">
                      {activePreviewBottle.size}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">{t.bpaStatus}</span>
                    <span className="font-extrabold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded">
                      {t.bpaFree}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">{t.plasticGrade}</span>
                    <span className="font-bold text-slate-700">{t.petGloss}</span>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">{t.labelType}</span>
                    <span className="font-bold text-slate-700">{t.waterproofVinyl}</span>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">{t.themeSelected}</span>
                    <span className="font-bold text-blue-600 bg-blue-50/50 border border-blue-100/50 px-2 py-0.5 rounded">
                      {activePreviewBottle.theme.name}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">{t.moq}</span>
                    <span className="font-bold text-slate-800">{t.only50Bottles}</span>
                  </div>
                </div>

                <div className="h-px bg-slate-100 my-4" />

                {/* Printed Copy Details */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">
                    {t.printedSpecs}
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                    <div>
                      <span className="font-semibold block text-slate-400 text-[9px]">{t.logoTextLabel}</span>
                      <span className="font-bold text-slate-800 truncate block">{activePreviewBottle.data.logoText || (language === 'en' ? 'None' : 'ಯಾವುದೂ ಇಲ್ಲ')}</span>
                    </div>
                    <div>
                      <span className="font-semibold block text-slate-400 text-[9px]">{t.instaLabel}</span>
                      <span className="font-bold text-slate-800 truncate block">{activePreviewBottle.data.instagram || (language === 'en' ? 'None' : 'ಯಾವುದೂ ಇಲ್ಲ')}</span>
                    </div>
                    <div>
                      <span className="font-semibold block text-slate-400 text-[9px]">{t.phoneLabel}</span>
                      <span className="font-bold text-slate-800 truncate block">{activePreviewBottle.data.phone || (language === 'en' ? 'None' : 'ಯಾವುದೂ ಇಲ್ಲ')}</span>
                    </div>
                    <div>
                      <span className="font-semibold block text-slate-400 text-[9px]">{t.addressLabel}</span>
                      <span className="font-bold text-slate-800 truncate block">{activePreviewBottle.data.address || (language === 'en' ? 'None' : 'ಯಾವುದೂ ಇಲ್ಲ')}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions inside preview */}
              <div className="space-y-2.5 mt-6">
                <button
                  onClick={() => {
                    handleCustomizeSizeCard(activePreviewBottle);
                    setActivePreviewBottle(null);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 text-white py-3 rounded-2xl text-xs font-bold hover:bg-slate-800 transition-all active:scale-98 cursor-pointer"
                >
                  <Layers className="w-4 h-4 text-blue-400" /> {t.startCustomOrder}
                </button>

                <button
                  onClick={() => {
                    handleRequestQuote(activePreviewBottle);
                    setActivePreviewBottle(null);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-2xl text-xs font-bold hover:bg-blue-700 transition-all active:scale-98 shadow-md shadow-blue-100 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-blue-200" /> {t.proceedQuote}
                </button>

                <button 
                  onClick={() => setActivePreviewBottle(null)}
                  className="w-full py-2 text-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  {t.goBack}
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
