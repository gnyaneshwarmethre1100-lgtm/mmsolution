import {getFunctions,httpsCallable} from "firebase/functions"
import toast from "react-hot-toast"
import {Link} from "react-router-dom"
import { MapPin, Phone, Instagram, MessageSquare } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../store/useStore';

export default function Contact() {
  const { language,user } = useStore();

  const t = {
    en: {
      title: 'Contact us',
      subtitle: 'Call us, message on WhatsApp, or follow us on Instagram.',
      call: 'Call',
      whatsapp: 'WhatsApp',
      instagram: 'Instagram',
      location: 'Location',
      address: 'Near Government First Grade College, Bhalki (opposite to first grade college)'
    },
    kn: {
      title: 'ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ',
      subtitle: 'ನಮಗೆ ಕರೆ ಮಾಡಿ, ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಸಂದೇಶ ಕಳುಹಿಸಿ ಅಥವಾ ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್‌ನಲ್ಲಿ ನಮ್ಮನ್ನು ಫಾಲೋ ಮಾಡಿ.',
      call: 'ಕರೆ ಮಾಡಿ',
      whatsapp: 'ವಾಟ್ಸಾಪ್',
      instagram: 'ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್',
      location: 'ಸ್ಥಳ',
      address: 'ಸರ್ಕಾರಿ ಪ್ರಥಮ ದರ್ಜೆ ಕಾಲೇಜು ಹತ್ತಿರ, ಭಾಲ್ಕಿ (ಕಾಲೇಜಿನ ಎದುರುಗಡೆ)'
    }
  }[language];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6">
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mb-3 sm:mb-5"
      >
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-1 tracking-tight">{t.title}</h1>
        <p className="text-xs sm:text-sm text-slate-500 font-medium">{t.subtitle}</p>
      </motion.div>

      {user?<form className="grid gap-3 max-w-xl mb-6" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget;try{await httpsCallable(getFunctions(),"contactSupport")({message:new FormData(form).get("message")});form.reset();toast.success("Message sent")}catch{toast.error("Could not send. Please wait a minute or call us.")}}}><textarea className="p-4 bg-white rounded-xl" required maxLength={1500} name="message" placeholder="How can we help?"/><button className="water-button">Send message</button></form>:<Link className="block mb-6 underline" to="/auth?next=contact">Sign in to send a message</Link>}
      {/* Grid of clean contact detail cards */}
      <div className="grid sm:grid-cols-2 gap-3 sm:gap-4 max-w-4xl">
        {/* 1. Phone Card - Entire Card is Clickable */}
        <motion.a 
          whileHover={{ y: -3, scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          href="tel:+918904528655" 
          className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-blue-300 transition-all cursor-pointer group block text-left"
        >
          <div className="w-10 h-10 bg-[#0284c7] rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm shadow-blue-100 group-hover:scale-105 transition-transform">
            <Phone className="w-5 h-5" />
          </div>
          <div className="mt-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">{t.call}</span>
            <div className="text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">
              +91 89045 28655
            </div>
          </div>
        </motion.a>

        {/* 2. WhatsApp Card - Entire Card is Clickable */}
        <motion.a 
          whileHover={{ y: -3, scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          href="https://wa.me/918904528655?text=Hello%20MM%20Solution,%20I%20have%20an%20inquiry." 
          target="_blank" 
          rel="noopener noreferrer" 
          className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-green-300 transition-all cursor-pointer group block text-left"
        >
          <div className="w-10 h-10 bg-[#22c55e] rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm shadow-green-100 group-hover:scale-105 transition-transform">
            <MessageSquare className="w-5 h-5 fill-green-50" />
          </div>
          <div className="mt-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">{t.whatsapp}</span>
            <div className="text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-green-600 transition-colors">
              +91 89045 28655
            </div>
          </div>
        </motion.a>

        {/* 3. Instagram Card - Entire Card is Clickable */}
        <motion.a 
          whileHover={{ y: -3, scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          href="https://instagram.com/m.m_solutions__" 
          target="_blank" 
          rel="noopener noreferrer" 
          className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-pink-300 transition-all cursor-pointer group block text-left"
        >
          <div className="w-10 h-10 bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm shadow-pink-100 group-hover:scale-105 transition-transform">
            <Instagram className="w-5 h-5" />
          </div>
          <div className="mt-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">{t.instagram}</span>
            <div className="text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-pink-600 transition-colors">
              @m.m_solutions__
            </div>
          </div>
        </motion.a>

        {/* 4. Location Card - Static / Non-functional display */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="w-10 h-10 bg-[#e0f2fe] rounded-xl flex items-center justify-center text-sky-600 shrink-0">
            <MapPin className="w-5 h-5 fill-sky-100" />
          </div>
          <div className="mt-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">{t.location}</span>
            <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
              {t.address}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

