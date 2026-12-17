import Catalog from "./Catalog"
import Storefront from "../components/Storefront";
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, ShieldCheck, Phone, Instagram, MessageSquare, Sparkles, ChevronRight, Eye, Layers, X } from 'lucide-react';
import { BottleMockup } from '../components/BottleMockup';
import { LABEL_THEMES } from '../components/LabelDesign';
import { useStore } from '../store/useStore';
import { guardOrderAction } from '../lib/authGuard';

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
      sizesTitle: 'Custom label examples',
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

  // Active bottle preview modal state
  const [activePreviewBottle, setActivePreviewBottle] = useState<any | null>(null);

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

  return (
    <div className="w-full bg-gradient-to-b from-sky-100/60 via-sky-50 to-blue-50/50">
      
      <Storefront/><Catalog embedded/>

      <section id="sizes-section">
        <div>
          <div className="section-heading">
            <h2>{t.sizesTitle}</h2>
            <Link to="/our-work">{language === 'en' ? 'Our work' : 'ನಮ್ಮ ಕೆಲಸ'} <ArrowRight size={18}/></Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {heroBottles.map((bot, index) => (
              <motion.div 
                key={index}
                initial={{ y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="glass-panel hover:bg-white rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-between transition-all duration-300 shadow-3d-card group hover:border-sky-300"
              >
                <div className="w-full flex flex-col items-center">
                  {/* Bottle Mockup */}
                  <div className="h-[190px] sm:h-[245px] w-auto flex items-center justify-center mb-3 relative">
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
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-slate-700 bg-slate-100/90 hover:bg-slate-200/80 transition-colors cursor-pointer "
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-600" />
                    <span>{t.previewLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCustomizeSizeCard(bot)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-xs cursor-pointer "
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

      <section className="standards">
        <h2>{t.trustTitle}</h2>
        <div>
          {[[t.fssaiLabel,t.fssaiDesc], [t.bisLabel,t.bisDesc], [t.isoLabel,t.isoDesc], [t.bpaLabel,t.bpaDesc]].map(([name, description]) =>
            <details key={name}>
              <summary><ShieldCheck size={22}/>{name}<ChevronRight size={18}/></summary>
              <p>{description}</p>
            </details>
          )}
        </div>
      </section>

      <section id="contact-hub">
        <div>
          <h2>{t.getInTouch}</h2>
          <p>{t.facilityDesc}</p>
          <p>{t.inPersonVisits} · {t.welcomedAppointment}</p>
          <div className="contact-links">
            <a href="tel:+918904528655"><Phone size={18}/>+91 89045 28655</a>
            <a href="https://wa.me/918904528655"><MessageSquare size={18}/>WhatsApp</a>
            <a href="https://instagram.com/m.m_solutions__"><Instagram size={18}/>Instagram</a>
            <Link to="/contact">{t.contactPage}<ArrowRight size={18}/></Link>
          </div>
        </div>
        <div className="relative min-h-64 rounded-3xl overflow-hidden bg-blue-950">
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
      </section>

      {activePreviewBottle && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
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
                    handleCustomizeSizeCard(activePreviewBottle);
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
