import React, { useState } from 'react';
import {
  Sparkles, ShieldCheck, Wallet, BarChart3, Camera, Lock, PhoneCall,
  ChevronRight, ChevronLeft, X, Compass
} from 'lucide-react';

const TOUR_STEPS = [
  {
    title: 'Welcome to TripCraft Pro (Glassmorphism Edition)',
    badge: 'Step 1 of 7 • Overview',
    icon: Compass,
    tab: 'home',
    desc: 'Your all-in-one animated group trip studio. Switch between Dark Aurora & Sunset Glass themes anytime from the top bar, and enjoy full offline PWA support.'
  },
  {
    title: 'Gemini AI & PDF-to-Animated Converter',
    badge: 'Step 2 of 7 • AI Studio',
    icon: Sparkles,
    tab: 'home',
    desc: 'Group Admins can paste a Gemini API key to auto-generate itineraries, timings, notes, packing lists, and cover artwork—or upload any trip PDF to convert it into an animated plan.'
  },
  {
    title: 'Passcode Lock, Join RSVP & Admin vs Member Roles',
    badge: 'Step 3 of 7 • Squad Control',
    icon: ShieldCheck,
    tab: 'home',
    desc: 'Shared links stay protected with your Trip Passcode. Friends unlock and pick Confirmed / Maybe / Pending, add friends, and chat—while Admin PIN (default 9999) protects core trip edits.'
  },
  {
    title: 'Smart Itinerary, Maps & Live Meetup Check-In',
    badge: 'Step 4 of 7 • Plan & Route',
    icon: Compass,
    tab: 'plan',
    desc: 'Track "Now / Next Up" live activities, open Google Maps navigation for any stop in 1 tap, and drop Meetup Pins so nobody gets lost at the station or fort.'
  },
  {
    title: 'Expense Splitter + Direct UPI Pay',
    badge: 'Step 5 of 7 • Split & Settle',
    icon: Wallet,
    tab: 'split',
    desc: 'Log every group expense and let the app compute minimal settlements automatically. Tap "Pay via UPI" to open GPay/PhonePe/Paytm directly, mark Settled, or share dues on WhatsApp.'
  },
  {
    title: 'Group Polls, Live Chat & Memory Slideshow',
    badge: 'Step 6 of 7 • Social Hub',
    icon: BarChart3,
    tab: 'chat',
    desc: 'End WhatsApp debates with live Group Polls, chat inside the trip (with optional free Firebase Realtime DB sync across phones), and play an animated Photo & Reel Memory Slideshow.'
  },
  {
    title: 'PIN-Protected Ticket Vault, Smart Packing & SOS',
    badge: 'Step 7 of 7 • Safety & Vault',
    icon: Lock,
    tab: 'more',
    desc: 'Store train tickets, hotel vouchers, and IDs inside the PIN-protected offline Vault, check off AI weather-based packing items, and access 1-tap SOS numbers (112, 139, Hotel).'
  }
];

export default function TourOverlay({ open, onClose, onNavigateTab }) {
  const [step, setStep] = useState(0);

  if (!open) return null;

  const current = TOUR_STEPS[step];
  const IconComp = current.icon || Sparkles;
  const isLast = step === TOUR_STEPS.length - 1;

  const goTo = (nextIdx) => {
    setStep(nextIdx);
    if (onNavigateTab && TOUR_STEPS[nextIdx]?.tab) {
      onNavigateTab(TOUR_STEPS[nextIdx].tab);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-enter">
      <div className="glass-panel rounded-3xl max-w-lg w-full p-6 sm:p-7 relative overflow-hidden">
        <div className="flex items-center justify-between gap-2 mb-4">
          <span className="glass-pill px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider text-amber-300">
            {current.badge}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-slate-200 hover:bg-white/20 transition"
            aria-label="Close tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-start gap-4 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400/30 to-teal-400/30 border border-white/25 flex items-center justify-center flex-shrink-0">
            <IconComp className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-white leading-snug">{current.title}</h3>
            <p className="text-sm text-slate-200/90 mt-2 leading-relaxed">{current.desc}</p>
          </div>
        </div>

        {/* Step dots */}
        <div className="flex items-center gap-1.5 mb-6">
          {TOUR_STEPS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => goTo(idx)}
              className={`h-2 rounded-full transition-all ${
                idx === step ? 'w-8 bg-amber-400' : 'w-2 bg-white/25 hover:bg-white/45'
              }`}
              aria-label={`Step ${idx + 1}`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-300 hover:text-white px-2 py-1"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => goTo(step - 1)}
                className="px-4 py-2 rounded-xl glass-pill text-xs font-bold text-white hover:bg-white/20 flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? onClose() : goTo(step + 1))}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-extrabold shadow-lg hover:brightness-110 flex items-center gap-1"
            >
              {isLast ? 'Start Exploring' : 'Next'} {!isLast && <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
