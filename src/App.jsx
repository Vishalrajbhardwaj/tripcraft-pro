import React, { useState, useEffect, useRef, useMemo } from 'react';
import confetti from 'canvas-confetti';
import {
  Sparkles, Lock, Unlock, ShieldCheck, Share2, Download, Compass, Calendar,
  Wallet, MessageSquare, Grid, Sun, Moon, HelpCircle, Users, Plus, Trash2,
  Send, MapPin, Navigation, Train, CheckCircle2, Edit3, FolderKanban, X,
  Upload, ExternalLink, Clock, Radio
} from 'lucide-react';
import { getDefaultOrchhaTrip, createBlankTrip } from './data/defaultTrip';
import {
  generateTripWithGemini,
  generateCoverImageWithGemini,
  generatePackingAndWeatherWithGemini
} from './utils/geminiApi';
import { calculateSettlements, buildWhatsAppReminderText } from './utils/settlement';
import { buildStandaloneHtml } from './utils/exportHtml';
import { PLATFORM_CONFIG } from './config/platform';
import TourOverlay from './components/TourOverlay';
import {
  ExpenseSplitterPanel,
  GroupPollsPanel,
  PhotoMemoryVaultPanel,
  TicketIdVaultPanel,
  SmartPackingWeatherPanel,
  SosEmergencyPanel,
  RouteMeetupPanel
} from './components/ProModules';

const STORAGE_TRIPS_KEY = 'tripcraft_pro_v3_trips';
const STORAGE_ACTIVE_KEY = 'tripcraft_pro_v3_active';
const STORAGE_GEMINI_KEY = 'tripcraft_gemini_api_key';
const STORAGE_TOUR_SEEN = 'tripcraft_pro_v3_tour_seen';

function encodeTripHash(trip) {
  try {
    const slim = { ...trip, coverImg: trip.coverImg?.startsWith('data:') ? '' : trip.coverImg };
    const json = JSON.stringify(slim);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

function decodeTripHash(hashStr) {
  try {
    const match = hashStr.match(/trip=([A-Za-z0-9\-_]+)/);
    if (!match) return null;
    let b64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function getLiveActivity(trip) {
  const days = trip.days || [];
  if (days.length === 0) return null;
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const matchingDay = days.find((d) => d.dateIso === todayIso) || days[0];
  const items = matchingDay?.items || [];
  if (items.length === 0) return null;

  let current = null;
  let nextUp = items[0];

  for (let i = 0; i < items.length; i++) {
    const m = String(items[i].time || '').match(/(\d{1,2}):(\d{2})/);
    if (m) {
      const startMins = Number(m[1]) * 60 + Number(m[2]);
      if (matchingDay.dateIso === todayIso && startMins <= nowMins) {
        current = items[i];
        nextUp = items[i + 1] || null;
      }
    }
  }

  return {
    dayTitle: matchingDay.title,
    isTripDay: matchingDay.dateIso === todayIso,
    current: current || items[0],
    nextUp: current ? nextUp : items[1] || null
  };
}

export default function App() {
  const [trips, setTrips] = useState(() => {
    try {
      const shared = decodeTripHash(window.location.hash || '');
      const saved = JSON.parse(localStorage.getItem(STORAGE_TRIPS_KEY) || 'null');
      const baseList = Array.isArray(saved) && saved.length > 0 ? saved : [getDefaultOrchhaTrip()];
      if (shared && shared.id) {
        const exists = baseList.some((t) => t.id === shared.id);
        return exists ? baseList.map((t) => (t.id === shared.id ? { ...t, ...shared } : t)) : [shared, ...baseList];
      }
      return baseList;
    } catch {
      return [getDefaultOrchhaTrip()];
    }
  });

  const [activeId, setActiveId] = useState(() => {
    const shared = decodeTripHash(window.location.hash || '');
    if (shared?.id) return shared.id;
    try {
      return localStorage.getItem(STORAGE_ACTIVE_KEY) || 'trip-orchha-2026';
    } catch {
      return 'trip-orchha-2026';
    }
  });

  const isSharedEntry = useMemo(() => Boolean(decodeTripHash(window.location.hash || '')), []);
  const trip = useMemo(() => trips.find((t) => t.id === activeId) || trips[0], [trips, activeId]);

  const [unlocked, setUnlocked] = useState(() => !(isSharedEntry && trip?.lockEnabled));
  const [passEntry, setPassEntry] = useState('');
  const [role, setRole] = useState(() => (isSharedEntry ? 'member' : 'admin'));
  const [currentUser, setCurrentUser] = useState(() => (isSharedEntry ? '' : 'You'));
  const [activeTab, setActiveTab] = useState('home');
  const [activeStopIdx, setActiveStopIdx] = useState(0);
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [budgetMode, setBudgetMode] = useState('mid');

  // Modals
  const [tourOpen, setTourOpen] = useState(() => {
    try { return !localStorage.getItem(STORAGE_TOUR_SEEN) && !isSharedEntry; } catch { return false; }
  });
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [tripsModalOpen, setTripsModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  // Join / Add Friend state
  const [joinName, setJoinName] = useState('');
  const [joinStatus, setJoinStatus] = useState('Confirmed');
  const [newFriendName, setNewFriendName] = useState('');
  const [newFriendStatus, setNewFriendStatus] = useState('Pending');

  // Chat state
  const [chatText, setChatText] = useState('');
  const [chatSyncStatus, setChatSyncStatus] = useState('Local');

  // Gemini AI state
  const [geminiKey, setGeminiKey] = useState(() => {
    try { return localStorage.getItem(STORAGE_GEMINI_KEY) || ''; } catch { return ''; }
  });
  const [aiPrompt, setAiPrompt] = useState('');
  const [pdfBase64, setPdfBase64] = useState('');
  const [pdfFileName, setPdfFileName] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPackingLoading, setAiPackingLoading] = useState(false);

  // Toast & Countdown
  const [toast, setToast] = useState('');
  const [countdown, setCountdown] = useState({ d: '--', h: '--', m: '--', s: '--' });
  const canvasRef = useRef(null);

  const isAdmin = role === 'admin';
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 3200);
  };

  // Persist trips & activeId
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TRIPS_KEY, JSON.stringify(trips));
      localStorage.setItem(STORAGE_ACTIVE_KEY, activeId);
    } catch {}
  }, [trips, activeId]);

  const updateTrip = (updated) => {
    setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    if (updated.firebaseDbUrl && updated.firebaseDbUrl.startsWith('https://')) {
      const base = updated.firebaseDbUrl.replace(/\/$/, '');
      fetch(`${base}/tripcraft/${encodeURIComponent(updated.id)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat: updated.chat || [],
          friends: updated.friends || [],
          polls: updated.polls || [],
          expenses: updated.expenses || [],
          settledKeys: updated.settledKeys || [],
          meetupPins: updated.meetupPins || []
        })
      }).then(() => setChatSyncStatus('Firebase Live')).catch(() => setChatSyncStatus('Sync Error'));
    }
  };

  // Optional Firebase Realtime DB polling for live multi-device sync
  useEffect(() => {
    if (!trip?.firebaseDbUrl || !trip.firebaseDbUrl.startsWith('https://')) {
      setChatSyncStatus('Local');
      return;
    }
    const base = trip.firebaseDbUrl.replace(/\/$/, '');
    const poll = () => {
      fetch(`${base}/tripcraft/${encodeURIComponent(trip.id)}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((remote) => {
          if (!remote) return;
          setChatSyncStatus('Firebase Live');
          setTrips((prev) =>
            prev.map((t) =>
              t.id === trip.id
                ? {
                    ...t,
                    chat: remote.chat || t.chat,
                    friends: remote.friends || t.friends,
                    polls: remote.polls || t.polls,
                    expenses: remote.expenses || t.expenses,
                    settledKeys: remote.settledKeys || t.settledKeys,
                    meetupPins: remote.meetupPins || t.meetupPins
                  }
                : t
            )
          );
        })
        .catch(() => setChatSyncStatus('Offline'));
    };
    poll();
    const id = setInterval(poll, 7000);
    return () => clearInterval(id);
  }, [trip?.id, trip?.firebaseDbUrl]);

  // Countdown timer
  useEffect(() => {
    const tick = () => {
      const target = new Date(trip?.countdownIso || '2026-12-31T20:00').getTime();
      const diff = target - Date.now();
      if (isNaN(diff) || diff <= 0) {
        setCountdown({ d: '00', h: '00', m: '00', s: '00' });
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdown({
        d: String(d).padStart(2, '0'),
        h: String(h).padStart(2, '0'),
        m: String(m).padStart(2, '0'),
        s: String(s).padStart(2, '0')
      });
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [trip?.countdownIso]);

  // Firefly hero animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let rafId;
    const particles = Array.from({ length: 28 }, () => ({
      x: Math.random() * 800,
      y: Math.random() * 340,
      r: Math.random() * 2.2 + 0.8,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.35,
      a: Math.random() * 0.6 + 0.25
    }));
    const draw = () => {
      const w = (canvas.width = canvas.offsetWidth || 800);
      const h = (canvas.height = canvas.offsetHeight || 320);
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.x = (p.x + p.vx + w) % w;
        p.y = (p.y + p.vy + h) % h;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(253, 224, 71, ${p.a})`;
        ctx.fill();
      });
      rafId = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(rafId);
  }, [unlocked, activeTab]);

  const closeTour = () => {
    setTourOpen(false);
    try { localStorage.setItem(STORAGE_TOUR_SEEN, '1'); } catch {}
  };

  const handleUnlock = (e) => {
    e.preventDefault();
    const entered = passEntry.trim().toUpperCase();
    const expected = (trip.passcode || 'ORCHHA27').trim().toUpperCase();
    if (entered === expected) {
      setUnlocked(true);
      setPassEntry('');
      confetti({ particleCount: 55, spread: 60, origin: { y: 0.6 } });
      if (isSharedEntry) setJoinModalOpen(true);
    } else {
      showToast('Wrong passcode! Ask your Group Admin.');
    }
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    const name = joinName.trim();
    if (!name) return;
    const exists = (trip.friends || []).some((f) => f.name.toLowerCase() === name.toLowerCase());
    const updatedFriends = exists
      ? (trip.friends || []).map((f) => (f.name.toLowerCase() === name.toLowerCase() ? { ...f, status: joinStatus } : f))
      : [...(trip.friends || []), { name, role: 'Member', status: joinStatus, upi: '' }];

    const msg = {
      id: 'm-' + Date.now(),
      sender: name,
      role: 'Member',
      text: `Joined the trip with RSVP: ${joinStatus}!`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    updateTrip({ ...trip, friends: updatedFriends, chat: [...(trip.chat || []), msg] });
    setCurrentUser(name);
    setJoinModalOpen(false);
    showToast(`Welcome ${name}! RSVP saved as ${joinStatus}.`);
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminPinInput.trim() === String(trip.adminPin || '9999').trim()) {
      setRole('admin');
      setAdminLoginOpen(false);
      setAdminPinInput('');
      showToast('Group Admin access unlocked!');
    } else {
      showToast('Wrong Admin PIN.');
    }
  };

  const addFriend = (e) => {
    e.preventDefault();
    if (!newFriendName.trim()) return;
    const updated = [...(trip.friends || []), { name: newFriendName.trim(), role: 'Member', status: newFriendStatus, upi: '' }];
    updateTrip({ ...trip, friends: updated });
    setNewFriendName('');
    showToast('Friend added to squad!');
  };

  const cycleFriendStatus = (idx) => {
    const order = ['Confirmed', 'Maybe', 'Pending'];
    const updated = (trip.friends || []).map((f, i) => {
      if (i !== idx) return f;
      const next = order[(order.indexOf(f.status) + 1) % order.length];
      return { ...f, status: next };
    });
    updateTrip({ ...trip, friends: updated });
  };

  const sendChat = (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const sender = currentUser || (isAdmin ? 'Admin' : 'Member');
    const msg = {
      id: 'm-' + Date.now(),
      sender,
      role: isAdmin ? 'Admin' : 'Member',
      text: chatText.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    updateTrip({ ...trip, chat: [...(trip.chat || []), msg] });
    setChatText('');
  };

  const handlePdfSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      setPdfBase64(res.includes(',') ? res.split(',')[1] : res);
    };
    reader.readAsDataURL(file);
  };

  const handleRunGemini = async () => {
    if (!geminiKey.trim()) {
      showToast('Please paste your Gemini API key first.');
      return;
    }
    try { localStorage.setItem(STORAGE_GEMINI_KEY, geminiKey.trim()); } catch {}
    setAiLoading(true);
    try {
      const generated = await generateTripWithGemini({
        apiKey: geminiKey,
        promptText: aiPrompt,
        pdfBase64
      });
      updateTrip({
        ...trip,
        ...generated,
        id: trip.id,
        passcode: trip.passcode,
        adminPin: trip.adminPin,
        firebaseDbUrl: trip.firebaseDbUrl,
        friends: trip.friends,
        chat: trip.chat,
        expenses: trip.expenses,
        polls: trip.polls,
        vaultDocs: trip.vaultDocs,
        emergencyContacts: trip.emergencyContacts
      });
      setAiModalOpen(false);
      setPdfBase64('');
      setPdfFileName('');
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
      showToast('Gemini AI updated your animated trip!');
    } catch (err) {
      showToast(err.message || 'Gemini request failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateCover = async () => {
    if (!geminiKey.trim()) {
      showToast('Enter Gemini API key first.');
      return;
    }
    setAiLoading(true);
    try {
      const img = await generateCoverImageWithGemini({
        apiKey: geminiKey,
        destinationPrompt: aiPrompt || trip.title
      });
      updateTrip({ ...trip, coverImg: img });
      showToast('AI cover artwork generated!');
    } catch (err) {
      showToast(err.message || 'Cover generation failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAiPacking = async () => {
    if (!geminiKey.trim()) {
      setAiModalOpen(true);
      showToast('Enter your Gemini API key to generate AI Weather & Packing.');
      return;
    }
    setAiPackingLoading(true);
    try {
      const res = await generatePackingAndWeatherWithGemini({
        apiKey: geminiKey,
        tripTitle: trip.title,
        route: trip.route,
        kicker: trip.kicker
      });
      updateTrip({
        ...trip,
        weatherSummary: res.weatherSummary || trip.weatherSummary,
        packingList: Array.isArray(res.packingList) && res.packingList.length > 0 ? res.packingList : trip.packingList
      });
      showToast('Gemini AI Weather & Smart Packing updated!');
    } catch (err) {
      showToast(err.message || 'Could not generate packing list.');
    } finally {
      setAiPackingLoading(false);
    }
  };

  const shareUrl = useMemo(() => {
    const base = window.location.href.split('#')[0];
    return `${base}#trip=${encodeTripHash(trip)}`;
  }, [trip]);

  const settlementSummary = useMemo(
    () => calculateSettlements(trip.expenses, trip.friends),
    [trip.expenses, trip.friends]
  );

  const openWhatsAppReminder = () => {
    const text = buildWhatsAppReminderText(trip, settlementSummary, shareUrl);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Passcode-protected trip link copied!');
    } catch {
      showToast('Copy failed — copy link from Share box.');
    }
  };

  const downloadReportHtml = () => {
    const html = buildStandaloneHtml(trip);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(trip.title || 'trip').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-report.html`;
    a.click();
    showToast('Printable Trip + Settlement Report downloaded!');
  };

  const toggleTheme = () => {
    updateTrip({ ...trip, theme: trip.theme === 'theme-sunset' ? 'theme-aurora' : 'theme-sunset' });
  };

  const liveActivity = useMemo(() => getLiveActivity(trip), [trip]);

  const budgetTotals = useMemo(() => {
    const rows = trip.budget || [];
    const low = rows.reduce((s, r) => s + (Number(r.low) || 0), 0);
    const high = rows.reduce((s, r) => s + (Number(r.high) || 0), 0);
    const mid = Math.round((low + high) / 2);
    const current = budgetMode === 'low' ? low : budgetMode === 'high' ? high : mid;
    return { low, mid, high, current, perPerson: Math.round(current / Math.max(1, Number(trip.travelers) || 4)) };
  }, [trip.budget, trip.travelers, budgetMode]);

  const navItems = [
    { id: 'home', label: 'Home', icon: Compass },
    { id: 'plan', label: 'Plan', icon: Calendar },
    { id: 'split', label: 'Split', icon: Wallet },
    { id: 'chat', label: 'Social', icon: MessageSquare },
    { id: 'more', label: 'Vault & SOS', icon: Grid }
  ];

  /* ---------------- PASSCODE LOCK SCREEN ---------------- */
  if (!unlocked) {
    return (
      <div className={`min-h-screen ${trip.theme || 'theme-aurora'} flex items-center justify-center p-4 safe-top safe-bottom`}>
        <form onSubmit={handleUnlock} className="glass-panel rounded-3xl max-w-md w-full p-7 text-center animate-enter">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400/30 to-teal-400/30 border border-white/25 flex items-center justify-center mx-auto mb-4 pulse-glow">
            <Lock className="w-8 h-8 text-amber-300" />
          </div>
          <span className="glass-pill px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest text-teal-200">
            Private Friends Trip
          </span>
          <h1 className="text-2xl font-extrabold text-white mt-3">{trip.title}</h1>
          <p className="text-xs text-slate-300 mt-1 mb-5">{trip.kicker}</p>
          <input
            type="password"
            value={passEntry}
            onChange={(e) => setPassEntry(e.target.value)}
            placeholder="Enter Trip Passcode"
            className="glass-input w-full rounded-2xl px-4 py-3 text-center text-base font-bold tracking-widest uppercase mb-3"
          />
          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-sm shadow-lg hover:brightness-110"
          >
            Unlock Animated Trip
          </button>
          <p className="text-[11px] text-slate-400 mt-4">Unlock to confirm your RSVP (Join / Maybe / Pending) and enter Group Chat.</p>
        </form>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${trip.theme || 'theme-aurora'} text-slate-100 pb-24 md:pb-12`}>
      {/* TOP GLASS HEADER */}
      <header className="sticky top-0 z-40 glass-nav border-b safe-top no-print">
        <div className="max-w-6xl mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-teal-400 text-slate-950 font-black text-xs flex items-center justify-center flex-shrink-0 shadow">
              TC
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-white text-sm leading-tight truncate">{PLATFORM_CONFIG.appName}</div>
              <div className="text-[10px] text-amber-300 font-semibold uppercase tracking-wider">
                {isAdmin ? 'Admin Studio' : `Member • ${currentUser || 'Guest'}`}
              </div>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          {!PLATFORM_CONFIG.preferBottomNavOnDesktop && (
            <nav className="hidden lg:flex items-center gap-1 glass-pill p-1 rounded-full">
              {navItems.map((n) => {
                const Icon = n.icon;
                const active = activeTab === n.id;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setActiveTab(n.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition ${
                      active ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {n.label}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setTourOpen(true)}
              className="px-2.5 py-1.5 rounded-full glass-pill text-xs font-bold text-amber-200 hover:bg-white/20 flex items-center gap-1"
              title="Take a Tour"
            >
              <HelpCircle className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Tour</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-full glass-pill text-slate-100 hover:bg-white/20"
              title="Switch Aurora / Sunset Glass Theme"
            >
              {trip.theme === 'theme-sunset' ? <Moon className="w-3.5 h-3.5 text-teal-300" /> : <Sun className="w-3.5 h-3.5 text-amber-300" />}
            </button>

            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => setAiModalOpen(true)}
                  className="px-2.5 py-1.5 rounded-full bg-gradient-to-r from-indigo-400 to-teal-300 text-slate-950 font-extrabold text-xs flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" /> <span className="hidden sm:inline">AI / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  className="p-2 rounded-full glass-pill text-white hover:bg-white/20"
                  title="Admin Edit Trip"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setTripsModalOpen(true)}
                  className="p-2 rounded-full glass-pill text-white hover:bg-white/20"
                  title="Switch / Create Trips"
                >
                  <FolderKanban className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAdminLoginOpen(true)}
                className="px-2.5 py-1.5 rounded-full glass-pill text-xs font-bold text-amber-300 hover:bg-white/20 flex items-center gap-1"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Admin
              </button>
            )}

            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="px-3 py-1.5 rounded-full bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1 shadow"
            >
              <Share2 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT CONTAINER */}
      <main className="max-w-6xl mx-auto px-3 sm:px-5 pt-6 sm:pt-8 space-y-6 sm:space-y-7">
        {/* ================= TAB 1: HOME ================= */}
        {activeTab === 'home' && (
          <div className="space-y-6 animate-enter">
            {/* Hero Glass Card */}
            <section className="glass-card hero-card rounded-3xl overflow-hidden relative">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none opacity-80" />
              <div className="hero-content relative z-10 p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
                <div className="hero-copy lg:col-span-7 space-y-4">
                  <div className="hero-kicker inline-flex items-center gap-2 glass-pill px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-bold tracking-widest uppercase text-amber-300">
                    {trip.kicker}
                  </div>
                  <h1 className="hero-title font-black text-white">{trip.title}</h1>
                  <p className="hero-route text-sm sm:text-base font-bold text-teal-200">{trip.route}</p>
                  <p className="max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed">{trip.meta}</p>

                  {/* Countdown */}
                  <div className="hero-countdown inline-flex flex-wrap items-center glass-pill rounded-2xl">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 px-1.5">Departure</span>
                    {[
                      { v: countdown.d, l: 'Days' },
                      { v: countdown.h, l: 'Hrs' },
                      { v: countdown.m, l: 'Min' },
                      { v: countdown.s, l: 'Sec' }
                    ].map((c) => (
                      <div key={c.l} className="hero-countdown-cell border rounded-xl text-center">
                        <div className="text-base font-extrabold text-white leading-none">{c.v}</div>
                        <div className="text-[9px] text-teal-200 uppercase mt-0.5">{c.l}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cover / Highlights */}
                <div className="lg:col-span-5 space-y-3">
                  {trip.coverImg ? (
                    <div className="rounded-2xl overflow-hidden border border-white/25 aspect-video shadow-2xl float-slow">
                      <img src={trip.coverImg} alt={trip.title} className="w-full h-full object-cover ken-burns" />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      {(trip.highlights || []).map((h, i) => (
                        <div key={i} className="hero-highlight glass-pill rounded-2xl p-4">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-teal-300">{h.label}</div>
                          <div className="text-xl font-extrabold text-white mt-1">{h.main}</div>
                          <div className="text-[11px] text-slate-300">{h.sub}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* LIVE "NOW / NEXT UP" TRIP MODE */}
            {liveActivity && (
              <section className="glass-card rounded-2xl p-4 sm:p-5 border-amber-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center flex-shrink-0">
                    <Radio className="w-5 h-5 text-amber-300" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      {liveActivity.isTripDay ? 'Live Now Happening' : `Up Next • ${liveActivity.dayTitle}`}
                    </div>
                    <div className="text-sm font-bold text-white mt-0.5">
                      <span className="text-teal-300">{liveActivity.current.time}</span> — {liveActivity.current.text}
                    </div>
                    {liveActivity.nextUp && (
                      <div className="text-xs text-slate-300 mt-1">
                        Next up ({liveActivity.nextUp.time}): {liveActivity.nextUp.text}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('plan')}
                  className="px-4 py-2 rounded-xl glass-pill text-xs font-bold text-amber-200 hover:bg-white/20 flex-shrink-0"
                >
                  Open Full Plan
                </button>
              </section>
            )}

            {/* ANIMATED ROUTE TRACK */}
            <section className="glass-card rounded-3xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                  <Train className="w-5 h-5 text-amber-300" /> Interactive Route Track
                </h2>
                <span className="text-[11px] text-teal-200 font-semibold">Tap any stop for details &amp; Maps</span>
              </div>
              <div className="relative py-4">
                <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 track-dash rounded-full" />
                <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(trip.routeStops || []).map((stop, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveStopIdx(idx)}
                      className={`p-3 rounded-2xl text-left transition border ${
                        activeStopIdx === idx
                          ? 'bg-amber-400/20 border-amber-300 shadow-lg'
                          : 'bg-slate-900/60 border-white/15 hover:bg-white/10'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase text-amber-300">{stop.badge}</div>
                      <div className="font-extrabold text-white text-sm mt-0.5">{stop.title}</div>
                      <div className="text-[11px] text-slate-300">{stop.sub}</div>
                    </button>
                  ))}
                </div>
              </div>
              {trip.routeStops?.[activeStopIdx] && (
                <div className="mt-3 p-3.5 rounded-2xl bg-slate-950/45 border border-white/15 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs sm:text-sm text-slate-200">{trip.routeStops[activeStopIdx].note}</p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trip.routeStops[activeStopIdx].mapQuery || trip.routeStops[activeStopIdx].title)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 rounded-xl bg-teal-400 text-slate-950 font-extrabold text-xs flex items-center gap-1"
                  >
                    <Navigation className="w-3.5 h-3.5" /> Directions
                  </a>
                </div>
              )}
            </section>

            {/* SQUAD RSVP + BUDGET ESTIMATE */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Squad RSVP */}
              <section className="lg:col-span-6 glass-card rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-amber-300" /> Squad RSVP &amp; Roles
                  </h2>
                  <span className="text-xs font-bold text-emerald-300">
                    {(trip.friends || []).filter((f) => f.status === 'Confirmed').length}/{(trip.friends || []).length} Confirmed
                  </span>
                </div>
                <div className="space-y-2">
                  {(trip.friends || []).map((f, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-sm text-white truncate">{f.name}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${f.role === 'Admin' ? 'bg-amber-400/25 text-amber-200' : 'bg-white/10 text-slate-300'}`}>
                          {f.role || 'Member'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => cycleFriendStatus(idx)}
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            f.status === 'Confirmed'
                              ? 'bg-emerald-400/25 text-emerald-200 border border-emerald-400/40'
                              : f.status === 'Maybe'
                              ? 'bg-amber-400/25 text-amber-200 border border-amber-400/40'
                              : 'bg-slate-500/30 text-slate-200 border border-white/15'
                          }`}
                        >
                          {f.status}
                        </button>
                        {isAdmin && idx > 0 && (
                          <button
                            type="button"
                            onClick={() => updateTrip({ ...trip, friends: trip.friends.filter((_, i) => i !== idx) })}
                            className="text-rose-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={addFriend} className="flex flex-wrap sm:flex-nowrap gap-2">
                  <input value={newFriendName} onChange={(e) => setNewFriendName(e.target.value)} placeholder="Add friend name..." className="glass-input min-w-0 rounded-xl px-3 py-2 text-xs flex-1" />
                  <select value={newFriendStatus} onChange={(e) => setNewFriendStatus(e.target.value)} className="glass-input shrink-0 rounded-xl px-2.5 py-2 text-xs">
                    <option value="Confirmed" className="bg-slate-900">Confirmed</option>
                    <option value="Maybe" className="bg-slate-900">Maybe</option>
                    <option value="Pending" className="bg-slate-900">Pending</option>
                  </select>
                  <button type="submit" className="shrink-0 px-3.5 py-2 rounded-xl bg-teal-400 text-slate-950 font-extrabold text-xs">
                    <Plus className="w-4 h-4" />
                  </button>
                </form>
              </section>

              {/* Budget Estimate */}
              <section className="lg:col-span-6 glass-card rounded-3xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-white">Estimated Budget</h2>
                  <div className="flex glass-pill rounded-full p-0.5 text-[11px] font-bold">
                    {['low', 'mid', 'high'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setBudgetMode(m)}
                        className={`px-2.5 py-1 rounded-full uppercase ${budgetMode === m ? 'bg-amber-400 text-slate-950' : 'text-slate-200'}`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-baseline justify-between bg-slate-950/40 rounded-2xl p-3.5 border border-white/10">
                  <div>
                    <div className="text-[11px] text-slate-300 uppercase font-bold">Group Total ({trip.travelers} Pax)</div>
                    <div className="text-2xl font-black text-amber-300">₹{budgetTotals.current.toLocaleString('en-IN')}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-300 uppercase font-bold">Per Person</div>
                    <div className="text-xl font-extrabold text-teal-300">₹{budgetTotals.perPerson.toLocaleString('en-IN')}</div>
                  </div>
                </div>
                <div className="space-y-2">
                  {(trip.budget || []).map((b, idx) => {
                    const val = budgetMode === 'low' ? b.low : budgetMode === 'high' ? b.high : Math.round((b.low + b.high) / 2);
                    const pct = budgetTotals.current > 0 ? Math.round((val / budgetTotals.current) * 100) : 0;
                    return (
                      <div key={idx}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-200">{b.label}</span>
                          <span className="font-bold text-white">₹{val.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-teal-400 to-amber-400 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-300 bg-white/5 rounded-xl p-2.5 border border-white/10">{trip.budgetTip}</p>
              </section>
            </div>

            {/* OFFICIAL LINKS */}
            <section className="glass-card rounded-2xl p-4 sm:p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-teal-300 mb-2.5">Official Links &amp; Timetables</div>
              <div className="flex flex-wrap gap-2">
                {(trip.links || []).map((l, idx) => (
                  <a
                    key={idx}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl glass-pill text-xs font-bold text-amber-200 hover:bg-white/20 flex items-center gap-1.5"
                  >
                    {l.label} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ================= TAB 2: PLAN (ITINERARY, TRANSPORT, CHECKLIST, MEETUP) ================= */}
        {activeTab === 'plan' && (
          <div className="space-y-6 animate-enter">
            {/* Transport Legs */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(trip.transports || []).map((tr, i) => (
                <div key={i} className="glass-card rounded-2xl p-4 sm:p-5">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-200">
                    {tr.tag}
                  </span>
                  <h3 className="font-extrabold text-white text-base mt-2">{tr.name}</h3>
                  <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
                    <div className="p-2.5 rounded-xl bg-white/5">
                      <div className="text-slate-400">From</div>
                      <div className="font-bold text-white mt-0.5">{tr.from}</div>
                      <div className="text-teal-300 font-semibold">{tr.dep}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/5">
                      <div className="text-slate-400">To</div>
                      <div className="font-bold text-white mt-0.5">{tr.to}</div>
                      <div className="text-amber-300 font-semibold">{tr.arr}</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-2">{tr.cls}</div>
                </div>
              ))}
            </section>

            {/* Day-by-Day Itinerary */}
            <section className="glass-card rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-300" /> Day-by-Day Itinerary
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {(trip.days || []).map((d, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveDayIdx(i)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                        activeDayIdx === i ? 'bg-amber-400 text-slate-950' : 'glass-pill text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      Day {i + 1}
                    </button>
                  ))}
                </div>
              </div>
              {trip.days?.[activeDayIdx] && (
                <div className="space-y-2.5">
                  <div className="text-sm font-bold text-teal-300 mb-2">{trip.days[activeDayIdx].title}</div>
                  {(trip.days[activeDayIdx].items || []).map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 transition ${
                        item.done ? 'bg-emerald-500/15 border-emerald-400/35 opacity-80' : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const nextDays = trip.days.map((d, di) =>
                            di !== activeDayIdx
                              ? d
                              : { ...d, items: d.items.map((it, ii) => (ii === idx ? { ...it, done: !it.done } : it)) }
                          );
                          updateTrip({ ...trip, days: nextDays });
                        }}
                        className="flex items-start gap-3 text-left flex-1 min-w-[200px]"
                      >
                        <CheckCircle2 className={`w-5 h-5 flex-shrink-0 mt-0.5 ${item.done ? 'text-emerald-400' : 'text-slate-400'}`} />
                        <div>
                          <div className="text-xs font-extrabold text-amber-300">{item.time}</div>
                          <div className={`text-sm ${item.done ? 'line-through text-slate-300' : 'text-white'}`}>{item.text}</div>
                        </div>
                      </button>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.mapQuery || item.text)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl glass-pill text-xs font-bold text-teal-200 hover:bg-white/20 flex items-center gap-1"
                      >
                        <MapPin className="w-3.5 h-3.5" /> Map
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Live Meetup Check-in */}
            <RouteMeetupPanel trip={trip} currentUser={currentUser || 'You'} onUpdateTrip={updateTrip} onToast={showToast} />

            {/* Pre-Trip Checklist */}
            <section className="glass-card rounded-3xl p-5">
              <h2 className="text-base font-extrabold text-white mb-3">Booking &amp; Departure Checklist</h2>
              <div className="space-y-2">
                {(trip.checklist || []).map((c, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const next = trip.checklist.map((x, i) => (i === idx ? { ...x, done: !x.done } : x));
                      updateTrip({ ...trip, checklist: next });
                      if (next.every((x) => x.done)) confetti({ particleCount: 60, spread: 60 });
                    }}
                    className={`w-full text-left p-3 rounded-xl border flex items-center gap-3 transition ${
                      c.done ? 'bg-emerald-500/15 border-emerald-400/35 line-through text-slate-300' : 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                    }`}
                  >
                    <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${c.done ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <span className="text-sm">{c.text}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ================= TAB 3: SPLIT (EXPENSE SPLITTER + UPI) ================= */}
        {activeTab === 'split' && (
          <div className="animate-enter">
            <ExpenseSplitterPanel
              trip={trip}
              isAdmin={isAdmin}
              currentUser={currentUser || 'You'}
              onUpdateTrip={updateTrip}
              onShareWhatsAppDues={openWhatsAppReminder}
              onToast={showToast}
            />
          </div>
        )}

        {/* ================= TAB 4: SOCIAL (GROUP CHAT + POLLS + PHOTO VAULT) ================= */}
        {activeTab === 'chat' && (
          <div className="space-y-6 animate-enter">
            {/* Group Chat */}
            <section className="glass-card rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-amber-300" /> Group Chat
                </h2>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full glass-pill text-teal-200">
                  Sync: {chatSyncStatus}
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1 mb-3">
                {(trip.chat || []).map((m) => (
                  <div key={m.id} className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-amber-300">{m.sender}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-slate-200">{m.role}</span>
                      </div>
                      <span className="text-[10px] text-slate-400">{m.time}</span>
                    </div>
                    <p className="text-sm text-slate-100">{m.text}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={sendChat} className="flex gap-2">
                <input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Write a message to the squad..."
                  className="glass-input rounded-xl px-3.5 py-2.5 text-sm flex-1"
                />
                <button type="submit" className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1">
                  <Send className="w-4 h-4" /> Send
                </button>
              </form>
            </section>

            {/* Group Polls */}
            <GroupPollsPanel trip={trip} isAdmin={isAdmin} currentUser={currentUser || 'You'} onUpdateTrip={updateTrip} onToast={showToast} />

            {/* Photo & Reel Memory Vault */}
            <PhotoMemoryVaultPanel trip={trip} isAdmin={isAdmin} currentUser={currentUser || 'You'} onUpdateTrip={updateTrip} onToast={showToast} />
          </div>
        )}

        {/* ================= TAB 5: VAULT, PACKING, SOS & EXPORTS ================= */}
        {activeTab === 'more' && (
          <div className="space-y-6 animate-enter">
            <TicketIdVaultPanel trip={trip} isAdmin={isAdmin} onUpdateTrip={updateTrip} onToast={showToast} />
            <SmartPackingWeatherPanel
              trip={trip}
              isAdmin={isAdmin}
              onUpdateTrip={updateTrip}
              onGenerateAiPacking={handleAiPacking}
              aiPackingLoading={aiPackingLoading}
            />
            <SosEmergencyPanel trip={trip} isAdmin={isAdmin} onUpdateTrip={updateTrip} onToast={showToast} />

            {/* Quick Export & WhatsApp Reminder Card */}
            <section className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-white text-sm sm:text-base">Export Final Trip &amp; Settlement Report</h3>
                <p className="text-xs text-slate-300 mt-0.5">Download a printable PDF-ready HTML report or send instant WhatsApp reminders.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={downloadReportHtml} className="px-4 py-2 rounded-xl glass-pill text-xs font-bold text-amber-200 hover:bg-white/20 flex items-center gap-1.5">
                  <Download className="w-4 h-4" /> Printable Report
                </button>
                <button type="button" onClick={openWhatsAppReminder} className="px-4 py-2 rounded-xl bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5">
                  <Send className="w-4 h-4" /> WhatsApp Reminder
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* NATIVE-STYLE FLOATING GLASS BOTTOM NAVIGATION BAR (Mobile & Android App) */}
      <nav
        className={`fixed bottom-0 inset-x-0 z-40 glass-nav border-t safe-bottom no-print ${
          PLATFORM_CONFIG.preferBottomNavOnDesktop ? 'block' : 'md:hidden'
        }`}
      >
        <div className="max-w-lg mx-auto grid grid-cols-5 px-2 pt-2 pb-1">
          {navItems.map((n) => {
            const Icon = n.icon;
            const active = activeTab === n.id;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => setActiveTab(n.id)}
                className={`flex flex-col items-center justify-center py-1 rounded-xl transition ${
                  active ? 'text-amber-300 font-extrabold' : 'text-slate-300'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'scale-110' : ''} transition-transform`} />
                <span className="text-[10px] mt-0.5">{n.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ================= INTERACTIVE TOUR MODAL ================= */}
      <TourOverlay open={tourOpen} onClose={closeTour} onNavigateTab={setActiveTab} />

      {/* ================= POST-UNLOCK JOIN MODAL ================= */}
      {joinModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <form onSubmit={handleJoinSubmit} className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-xl font-extrabold text-white">Join {trip.title}</h3>
            <p className="text-xs text-slate-300">Enter your name and RSVP status so your friends see you in the Squad &amp; Group Chat.</p>
            <input value={joinName} onChange={(e) => setJoinName(e.target.value)} placeholder="Your Name" required className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm" />
            <div className="grid grid-cols-3 gap-2">
              {['Confirmed', 'Maybe', 'Pending'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setJoinStatus(st)}
                  className={`py-2 rounded-xl text-xs font-bold border ${
                    joinStatus === st ? 'bg-amber-400 text-slate-950 border-amber-300' : 'glass-pill text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-r from-teal-400 to-amber-400 text-slate-950 font-extrabold text-sm">
              Enter Trip Space
            </button>
          </form>
        </div>
      )}

      {/* ================= ADMIN PIN LOGIN MODAL ================= */}
      {adminLoginOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <form onSubmit={handleAdminLogin} className="glass-panel rounded-3xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-white">Group Admin Login</h3>
              <button type="button" onClick={() => setAdminLoginOpen(false)}><X className="w-5 h-5 text-slate-300" /></button>
            </div>
            <input type="password" value={adminPinInput} onChange={(e) => setAdminPinInput(e.target.value)} placeholder="Enter Admin PIN (default 9999)" className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm text-center tracking-widest" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-sm">Unlock Admin Controls</button>
          </form>
        </div>
      )}

      {/* ================= GEMINI AI & PDF IMPORT MODAL (ADMIN) ================= */}
      {aiModalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-300" /> Gemini AI &amp; PDF-to-Animated
              </h3>
              <button type="button" onClick={() => setAiModalOpen(false)}><X className="w-5 h-5 text-slate-300" /></button>
            </div>
            <div>
              <label className="text-xs font-bold text-teal-200 block mb-1">Gemini API Key (saved only in your browser)</label>
              <input type="password" value={geminiKey} onChange={(e) => setGeminiKey(e.target.value)} placeholder="AIza..." className="glass-input w-full rounded-xl px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-teal-200 block mb-1">Destination Prompt (or extra instructions for PDF)</label>
              <textarea rows={3} value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="e.g. 3-day Kasol & Kheerganga trip for 5 friends from Delhi in March, budget sleeper/Volvo..." className="glass-input w-full rounded-xl px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="glass-pill rounded-xl px-4 py-2.5 text-xs font-bold text-amber-200 flex items-center justify-center gap-2 cursor-pointer hover:bg-white/20">
                <Upload className="w-4 h-4" /> {pdfFileName || 'Upload Any Trip PDF to Auto-Animate'}
                <input type="file" accept="application/pdf" onChange={handlePdfSelect} className="hidden" />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button type="button" disabled={aiLoading} onClick={handleRunGemini} className="py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-xs disabled:opacity-50">
                {aiLoading ? 'Generating...' : 'Auto-Generate Animated Trip'}
              </button>
              <button type="button" disabled={aiLoading} onClick={handleGenerateCover} className="py-2.5 rounded-xl glass-pill text-teal-200 font-bold text-xs hover:bg-white/20 disabled:opacity-50">
                Generate AI Cover Art
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= ADMIN EDIT TRIP MODAL ================= */}
      {editModalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-lg w-full p-6 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white">Admin Trip Settings</h3>
              <button type="button" onClick={() => setEditModalOpen(false)}><X className="w-5 h-5 text-slate-300" /></button>
            </div>
            <input value={trip.title} onChange={(e) => updateTrip({ ...trip, title: e.target.value })} placeholder="Trip Title" className="glass-input w-full rounded-xl px-3 py-2 text-sm" />
            <input value={trip.kicker} onChange={(e) => updateTrip({ ...trip, kicker: e.target.value })} placeholder="Dates & Kicker" className="glass-input w-full rounded-xl px-3 py-2 text-xs" />
            <input value={trip.route} onChange={(e) => updateTrip({ ...trip, route: e.target.value })} placeholder="Route summary" className="glass-input w-full rounded-xl px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] text-slate-300">Trip Passcode</label>
                <input value={trip.passcode} onChange={(e) => updateTrip({ ...trip, passcode: e.target.value })} className="glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="text-[11px] text-slate-300">Admin PIN</label>
                <input value={trip.adminPin} onChange={(e) => updateTrip({ ...trip, adminPin: e.target.value })} className="glass-input w-full rounded-xl px-3 py-2 text-xs" />
              </div>
            </div>
            <div>
              <label className="text-[11px] text-teal-200">Firebase Realtime Database URL (optional for Live Multi-Phone Chat &amp; Polls)</label>
              <input value={trip.firebaseDbUrl || ''} onChange={(e) => updateTrip({ ...trip, firebaseDbUrl: e.target.value })} placeholder="https://your-project-default-rtdb.firebaseio.com" className="glass-input w-full rounded-xl px-3 py-2 text-xs mt-0.5" />
            </div>
            <div className="flex items-center justify-between pt-2">
              <button type="button" onClick={() => setRole('member')} className="text-xs text-amber-300 underline">Preview as Member</button>
              <button type="button" onClick={() => { setEditModalOpen(false); showToast('Trip settings saved!'); }} className="px-5 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs">Done</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MY TRIPS MODAL ================= */}
      {tripsModalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-white">My Saved Trips</h3>
              <button type="button" onClick={() => setTripsModalOpen(false)}><X className="w-5 h-5 text-slate-300" /></button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {trips.map((t) => (
                <div key={t.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${t.id === trip.id ? 'bg-amber-400/20 border-amber-300' : 'bg-white/5 border-white/10'}`}>
                  <button type="button" onClick={() => { setActiveId(t.id); setTripsModalOpen(false); }} className="text-left flex-1 min-w-0">
                    <div className="text-sm font-bold text-white truncate">{t.title}</div>
                    <div className="text-[11px] text-slate-300 truncate">{t.kicker}</div>
                  </button>
                  {trips.length > 1 && (
                    <button type="button" onClick={() => setTrips((prev) => prev.filter((x) => x.id !== t.id))} className="text-rose-300">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                const nt = createBlankTrip();
                setTrips((prev) => [nt, ...prev]);
                setActiveId(nt.id);
                setTripsModalOpen(false);
                showToast('New blank trip created!');
              }}
              className="w-full py-2.5 rounded-xl bg-teal-400 text-slate-950 font-extrabold text-xs"
            >
              + Create New Trip
            </button>
          </div>
        </div>
      )}

      {/* ================= SHARE & EXPORT MODAL ================= */}
      {shareModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-white">Share &amp; Export Trip</h3>
              <button type="button" onClick={() => setShareModalOpen(false)}><X className="w-5 h-5 text-slate-300" /></button>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-200 space-y-1">
              <div>Passcode: <strong className="text-amber-300">{trip.passcode}</strong></div>
              <div>Friends open the link → enter Passcode → pick Join / Maybe / Pending!</div>
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              <button type="button" onClick={copyShareLink} className="py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs">
                Copy Passcode-Protected Animated Link
              </button>
              <button type="button" onClick={openWhatsAppReminder} className="py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-extrabold text-xs">
                Share Invite &amp; Dues on WhatsApp
              </button>
              <button type="button" onClick={downloadReportHtml} className="py-2.5 rounded-xl glass-pill text-white font-bold text-xs hover:bg-white/20">
                Download Printable Report + Settlement Sheet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className="fixed top-16 right-4 z-50 glass-panel px-4 py-2.5 rounded-2xl text-xs font-bold text-amber-200 border-amber-400/40 shadow-2xl animate-enter">
          {toast}
        </div>
      )}
    </div>
  );
}
