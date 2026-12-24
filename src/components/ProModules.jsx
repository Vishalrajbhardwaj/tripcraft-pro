import React, { useState, useEffect } from 'react';
import {
  Wallet, Plus, Trash2, CheckCircle2, Send, BarChart3, Camera, Play, Pause,
  ChevronLeft, ChevronRight, X, Lock, Unlock, FileText, Upload, ShieldAlert,
  PhoneCall, CloudSun, Sparkles, MapPin, Navigation, ExternalLink
} from 'lucide-react';
import { calculateSettlements, buildUpiLink } from '../utils/settlement';

/* ---------------- 1. EXPENSE SPLITTER + UPI PAY ---------------- */
export function ExpenseSplitterPanel({ trip, isAdmin, currentUser, onUpdateTrip, onShareWhatsAppDues, onToast }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(currentUser || trip.friends?.[0]?.name || 'You');
  const [category, setCategory] = useState('Food');
  const [upiInput, setUpiInput] = useState(trip.upiId || '');

  const settlement = calculateSettlements(trip.expenses, trip.friends);
  const settledSet = new Set(trip.settledKeys || []);

  const addExpense = (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim() || !num || num <= 0) {
      onToast('Enter a valid expense title and amount.');
      return;
    }
    const next = {
      id: 'exp-' + Date.now(),
      title: title.trim(),
      paidBy: paidBy || 'You',
      amount: Math.round(num),
      category,
      date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
    };
    onUpdateTrip({ ...trip, expenses: [next, ...(trip.expenses || [])] });
    setTitle('');
    setAmount('');
    onToast('Expense added & split updated!');
  };

  const removeExpense = (id) => {
    onUpdateTrip({ ...trip, expenses: (trip.expenses || []).filter((x) => x.id !== id) });
    onToast('Expense removed.');
  };

  const toggleSettled = (key) => {
    const curr = new Set(trip.settledKeys || []);
    if (curr.has(key)) curr.delete(key);
    else curr.add(key);
    onUpdateTrip({ ...trip, settledKeys: Array.from(curr) });
  };

  const saveUpi = () => {
    onUpdateTrip({ ...trip, upiId: upiInput.trim() });
    onToast('Group UPI ID saved for 1-tap payments!');
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-teal-300 font-bold">Total Group Spend</div>
          <div className="text-2xl font-extrabold text-white mt-1">₹{settlement.totalSpent.toLocaleString('en-IN')}</div>
          <div className="text-xs text-slate-300 mt-0.5">{(trip.expenses || []).length} logged entries</div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">Per Person Share</div>
          <div className="text-2xl font-extrabold text-white mt-1">₹{settlement.perPersonShare.toLocaleString('en-IN')}</div>
          <div className="text-xs text-slate-300 mt-0.5">Split equally among {(trip.friends || []).length || 1} members</div>
        </div>
        <div className="glass-card rounded-2xl p-4 flex flex-col justify-between">
          <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-bold">UPI Pay Config</div>
          <div className="flex gap-1.5 mt-1.5">
            <input
              value={upiInput}
              onChange={(e) => setUpiInput(e.target.value)}
              placeholder="name@oksbi / @ybl"
              className="glass-input rounded-xl px-2.5 py-1.5 text-xs flex-1 min-w-0"
            />
            <button type="button" onClick={saveUpi} className="px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-bold text-xs">
              Save
            </button>
          </div>
        </div>
      </div>

      {/* Add Expense Form */}
      <form onSubmit={addExpense} className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-white flex items-center gap-2 text-sm sm:text-base">
            <Wallet className="w-4 h-4 text-amber-300" /> Add Group Expense
          </h3>
          <button
            type="button"
            onClick={onShareWhatsAppDues}
            className="px-3 py-1.5 rounded-full glass-pill text-xs font-bold text-emerald-300 hover:bg-white/20 flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" /> WhatsApp Dues
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Jhansi to Orchha Cab"
            className="glass-input rounded-xl px-3 py-2 text-sm sm:col-span-4"
          />
          <input
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount (₹)"
            className="glass-input rounded-xl px-3 py-2 text-sm sm:col-span-2"
          />
          <select
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            className="glass-input rounded-xl px-3 py-2 text-sm sm:col-span-2"
          >
            {(trip.friends || []).map((f) => (
              <option key={f.name} value={f.name} className="bg-slate-900">{f.name}</option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="glass-input rounded-xl px-3 py-2 text-sm sm:col-span-2"
          >
            {['Transport', 'Stay', 'Food', 'Tickets', 'Misc'].map((c) => (
              <option key={c} value={c} className="bg-slate-900">{c}</option>
            ))}
          </select>
          <button
            type="submit"
            className="sm:col-span-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-sm py-2 px-3 flex items-center justify-center gap-1 hover:brightness-110"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
      </form>

      {/* Auto Settlements + UPI Links */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <h3 className="font-bold text-white text-sm sm:text-base mb-3">Smart Settlement Sheet (Auto-Calculated)</h3>
        {settlement.transfers.length === 0 ? (
          <p className="text-sm text-emerald-300">Everyone is settled up! No pending dues.</p>
        ) : (
          <div className="space-y-2.5">
            {settlement.transfers.map((t) => {
              const isDone = settledSet.has(t.key);
              const payeeObj = (trip.friends || []).find((f) => f.name === t.to);
              const upiLink = buildUpiLink({
                upiId: payeeObj?.upi || trip.upiId,
                payeeName: t.to,
                amount: t.amount,
                note: `${trip.title} Split`
              });
              return (
                <div
                  key={t.key}
                  className={`rounded-2xl p-3.5 border flex flex-wrap items-center justify-between gap-3 transition ${
                    isDone ? 'bg-emerald-500/15 border-emerald-400/35 opacity-80' : 'bg-white/5 border-white/15'
                  }`}
                >
                  <div>
                    <div className="text-sm font-bold text-white">
                      <span className="text-amber-300">{t.from}</span> → <span className="text-teal-300">{t.to}</span>
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      Amount due: <strong className="text-white">₹{t.amount.toLocaleString('en-IN')}</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {upiLink && !isDone ? (
                      <a
                        href={upiLink}
                        className="px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-extrabold text-xs hover:brightness-110"
                      >
                        Pay via UPI ₹{t.amount}
                      </a>
                    ) : !isDone ? (
                      <span className="text-[11px] text-slate-400">Add UPI ID above</span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => toggleSettled(t.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 border ${
                        isDone
                          ? 'bg-emerald-400/25 border-emerald-400 text-emerald-200'
                          : 'glass-pill text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> {isDone ? 'Settled' : 'Mark Paid'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Expense History */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <h3 className="font-bold text-white text-sm sm:text-base mb-3">Expense Log</h3>
        <div className="space-y-2">
          {(trip.expenses || []).map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{e.title}</div>
                <div className="text-xs text-slate-300">Paid by <strong className="text-amber-200">{e.paidBy}</strong> • {e.category} • {e.date}</div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <span className="font-extrabold text-teal-300 text-sm">₹{Number(e.amount).toLocaleString('en-IN')}</span>
                {(isAdmin || e.paidBy === currentUser) && (
                  <button type="button" onClick={() => removeExpense(e.id)} className="text-rose-300 hover:text-rose-200" aria-label="Delete expense">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- 2. GROUP POLLS (VOTING) ---------------- */
export function GroupPollsPanel({ trip, isAdmin, currentUser, onUpdateTrip, onToast }) {
  const [question, setQuestion] = useState('');
  const [optionsRaw, setOptionsRaw] = useState('');

  const createPoll = (e) => {
    e.preventDefault();
    const opts = optionsRaw.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!question.trim() || opts.length < 2) {
      onToast('Enter a question and at least 2 options (one per line).');
      return;
    }
    const next = {
      id: 'poll-' + Date.now(),
      question: question.trim(),
      createdBy: currentUser || 'Admin',
      options: opts.map((text, idx) => ({ id: `opt-${Date.now()}-${idx}`, text, votes: [] }))
    };
    onUpdateTrip({ ...trip, polls: [next, ...(trip.polls || [])] });
    setQuestion('');
    setOptionsRaw('');
    onToast('Group Poll published!');
  };

  const voteOption = (pollId, optionId) => {
    const voter = currentUser || 'Member';
    const updated = (trip.polls || []).map((p) => {
      if (p.id !== pollId) return p;
      return {
        ...p,
        options: p.options.map((opt) => {
          const filtered = (opt.votes || []).filter((v) => v !== voter);
          return opt.id === optionId ? { ...opt, votes: [...filtered, voter] } : { ...opt, votes: filtered };
        })
      };
    });
    onUpdateTrip({ ...trip, polls: updated });
  };

  const deletePoll = (pollId) => {
    onUpdateTrip({ ...trip, polls: (trip.polls || []).filter((p) => p.id !== pollId) });
    onToast('Poll deleted.');
  };

  return (
    <div className="space-y-4">
      {isAdmin && (
        <form onSubmit={createPoll} className="glass-card rounded-2xl p-4 space-y-2.5">
          <div className="text-sm font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-amber-300" /> Create Group Poll (Admin)
          </div>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Poll question (e.g. Which hotel should we book?)"
            className="glass-input w-full rounded-xl px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            value={optionsRaw}
            onChange={(e) => setOptionsRaw(e.target.value)}
            placeholder={'Option 1\nOption 2\nOption 3'}
            className="glass-input w-full rounded-xl px-3 py-2 text-xs"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs">
            Publish Poll
          </button>
        </form>
      )}

      {(trip.polls || []).length === 0 ? (
        <div className="glass-card rounded-2xl p-5 text-sm text-slate-300">No active polls yet. Admin can create one above!</div>
      ) : (
        (trip.polls || []).map((poll) => {
          const totalVotes = poll.options.reduce((s, o) => s + (o.votes?.length || 0), 0);
          return (
            <div key={poll.id} className="glass-card rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-white text-sm sm:text-base">{poll.question}</h4>
                  <div className="text-[11px] text-slate-300 mt-0.5">{totalVotes} total vote{totalVotes === 1 ? '' : 's'} • Tap any option to vote</div>
                </div>
                {isAdmin && (
                  <button type="button" onClick={() => deletePoll(poll.id)} className="text-rose-300 hover:text-rose-200">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {poll.options.map((opt) => {
                  const count = opt.votes?.length || 0;
                  const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                  const votedByMe = (opt.votes || []).includes(currentUser);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => voteOption(poll.id, opt.id)}
                      className={`w-full text-left rounded-xl p-3 border relative overflow-hidden transition ${
                        votedByMe ? 'border-amber-400 bg-amber-400/10' : 'border-white/15 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-teal-400/25 to-amber-400/25 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{opt.text}</span>
                        <span className="text-xs font-extrabold text-amber-300">{pct}% ({count})</span>
                      </div>
                      {count > 0 && (
                        <div className="relative text-[10px] text-slate-300 mt-1">Voted: {opt.votes.join(', ')}</div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

/* ---------------- 3. SHARED PHOTO & REEL VAULT + SLIDESHOW ---------------- */
export function PhotoMemoryVaultPanel({ trip, isAdmin, currentUser, onUpdateTrip, onToast }) {
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [slideshowOpen, setSlideshowOpen] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  const memories = trip.memories || [];

  useEffect(() => {
    if (!slideshowOpen || !playing || memories.length <= 1) return;
    const t = setInterval(() => setSlideIdx((i) => (i + 1) % memories.length), 3500);
    return () => clearInterval(t);
  }, [slideshowOpen, playing, memories.length]);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1500000) {
      onToast('Tip: Use an image under 1.5 MB for fast local save.');
    }
    const reader = new FileReader();
    reader.onload = () => setImageUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const addMemory = (e) => {
    e.preventDefault();
    if (!title.trim() && !imageUrl.trim()) {
      onToast('Add a photo or title first.');
      return;
    }
    const item = {
      id: 'mem-' + Date.now(),
      title: title.trim() || 'Trip Moment',
      caption: caption.trim(),
      by: currentUser || 'Member',
      imageUrl: imageUrl.trim()
    };
    onUpdateTrip({ ...trip, memories: [item, ...memories] });
    setTitle('');
    setCaption('');
    setImageUrl('');
    onToast('Memory added to Trip Vault!');
  };

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="font-bold text-white flex items-center gap-2 text-sm sm:text-base">
            <Camera className="w-4 h-4 text-amber-300" /> Shared Photo &amp; Reel Vault
          </h3>
          {memories.length > 0 && (
            <button
              type="button"
              onClick={() => { setSlideIdx(0); setPlaying(true); setSlideshowOpen(true); }}
              className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-pink-500 text-slate-950 font-extrabold text-xs flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" /> Play Animated Slideshow
            </button>
          )}
        </div>

        <form onSubmit={addMemory} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Moment title (e.g. Betwa Sunset)" className="glass-input rounded-xl px-3 py-2 text-xs sm:col-span-4" />
          <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Short caption or reel note" className="glass-input rounded-xl px-3 py-2 text-xs sm:col-span-4" />
          <label className="glass-pill rounded-xl px-3 py-2 text-xs font-bold text-teal-200 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-white/20 sm:col-span-2">
            <Upload className="w-3.5 h-3.5" /> Photo
            <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
          </label>
          <button type="submit" className="rounded-xl bg-teal-400 text-slate-950 font-extrabold text-xs py-2 sm:col-span-2">
            Add
          </button>
        </form>
        <input
          value={imageUrl.startsWith('data:') ? '' : imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="Or paste an image / Google Photos direct URL (optional)"
          className="glass-input w-full rounded-xl px-3 py-1.5 text-xs mt-2"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {memories.map((m, idx) => (
          <div key={m.id} className="glass-card rounded-2xl overflow-hidden flex flex-col">
            <div
              onClick={() => { setSlideIdx(idx); setSlideshowOpen(true); }}
              className="aspect-video bg-gradient-to-br from-teal-900/70 via-indigo-900/70 to-amber-900/60 relative overflow-hidden cursor-pointer"
            >
              {m.imageUrl ? (
                <img src={m.imageUrl} alt={m.title} className="w-full h-full object-cover ken-burns" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                  <Camera className="w-8 h-8 text-amber-300/70 mb-1" />
                  <span className="text-xs text-slate-200 font-semibold">{m.title}</span>
                </div>
              )}
            </div>
            <div className="p-3.5 flex items-start justify-between gap-2">
              <div>
                <div className="font-bold text-white text-sm">{m.title}</div>
                {m.caption && <p className="text-xs text-slate-300 mt-0.5">{m.caption}</p>}
                <div className="text-[10px] text-teal-300 mt-1">Added by {m.by}</div>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onUpdateTrip({ ...trip, memories: memories.filter((x) => x.id !== m.id) })}
                  className="text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Animated Slideshow Modal */}
      {slideshowOpen && memories[slideIdx] && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl max-w-2xl w-full overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/15">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                Trip Memory Slideshow ({slideIdx + 1}/{memories.length})
              </span>
              <button type="button" onClick={() => setSlideshowOpen(false)} className="text-white hover:text-amber-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video bg-slate-900 relative overflow-hidden">
              {memories[slideIdx].imageUrl ? (
                <img src={memories[slideIdx].imageUrl} alt={memories[slideIdx].title} className="w-full h-full object-cover ken-burns" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-teal-900 via-slate-900 to-amber-900 p-6 text-center">
                  <div>
                    <h4 className="text-2xl font-extrabold text-amber-300">{memories[slideIdx].title}</h4>
                    <p className="text-sm text-slate-200 mt-2">{memories[slideIdx].caption}</p>
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-white">{memories[slideIdx].title}</div>
                <div className="text-xs text-slate-300">{memories[slideIdx].caption} • by {memories[slideIdx].by}</div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setSlideIdx((slideIdx - 1 + memories.length) % memories.length)} className="p-2 rounded-full glass-pill text-white">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => setPlaying(!playing)} className="p-2 rounded-full bg-amber-400 text-slate-950">
                  {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button type="button" onClick={() => setSlideIdx((slideIdx + 1) % memories.length)} className="p-2 rounded-full glass-pill text-white">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- 4. PIN-PROTECTED TICKET & ID VAULT ---------------- */
export function TicketIdVaultPanel({ trip, isAdmin, onUpdateTrip, onToast }) {
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [pinEntry, setPinEntry] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Train Ticket');
  const [refCode, setRefCode] = useState('');
  const [note, setNote] = useState('');
  const [fileData, setFileData] = useState('');
  const [fileName, setFileName] = useState('');

  const unlockVault = (e) => {
    e.preventDefault();
    const entered = pinEntry.trim().toUpperCase();
    const validPass = (trip.passcode || 'ORCHHA27').trim().toUpperCase();
    const validAdmin = (trip.adminPin || '9999').trim().toUpperCase();
    if (entered === validPass || entered === validAdmin) {
      setVaultUnlocked(true);
      setPinEntry('');
      onToast('Ticket & ID Vault unlocked!');
    } else {
      onToast('Invalid Vault PIN. Use Trip Passcode or Admin PIN.');
    }
  };

  const handleUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setFileData(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const addDoc = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const item = {
      id: 'v-' + Date.now(),
      title: title.trim(),
      type,
      refCode: refCode.trim() || 'Saved offline',
      note: note.trim(),
      fileData,
      fileName
    };
    onUpdateTrip({ ...trip, vaultDocs: [item, ...(trip.vaultDocs || [])] });
    setTitle('');
    setRefCode('');
    setNote('');
    setFileData('');
    setFileName('');
    onToast('Document saved securely in Vault!');
  };

  if (!vaultUnlocked) {
    return (
      <form onSubmit={unlockVault} className="glass-card rounded-2xl p-6 text-center max-w-md mx-auto">
        <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center mx-auto mb-3">
          <Lock className="w-6 h-6 text-amber-300" />
        </div>
        <h3 className="text-lg font-extrabold text-white">PIN-Protected Ticket &amp; ID Vault</h3>
        <p className="text-xs text-slate-300 mt-1 mb-4">
          Enter Trip Passcode or Admin PIN to view offline train tickets, hotel vouchers, and ID copies.
        </p>
        <div className="flex gap-2">
          <input
            type="password"
            value={pinEntry}
            onChange={(e) => setPinEntry(e.target.value)}
            placeholder="Enter Passcode / PIN"
            className="glass-input rounded-xl px-3 py-2 text-sm flex-1 text-center tracking-widest"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs">
            Unlock
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
          <Unlock className="w-4 h-4" /> Vault Unlocked (Offline Ready)
        </span>
        <button type="button" onClick={() => setVaultUnlocked(false)} className="text-xs glass-pill px-3 py-1 rounded-full text-slate-200">
          Lock Vault
        </button>
      </div>

      {isAdmin && (
        <form onSubmit={addDoc} className="glass-card rounded-2xl p-4 space-y-2.5">
          <div className="text-sm font-bold text-white">Add Ticket / Voucher / ID (Admin)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (e.g. Train 12448 E-Ticket)" className="glass-input rounded-xl px-3 py-2 text-xs" />
            <select value={type} onChange={(e) => setType(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-xs">
              {['Train Ticket', 'Hotel Voucher', 'Cab Booking', 'ID Copy', 'Other'].map((t) => (
                <option key={t} value={t} className="bg-slate-900">{t}</option>
              ))}
            </select>
            <input value={refCode} onChange={(e) => setRefCode(e.target.value)} placeholder="PNR / Booking ID" className="glass-input rounded-xl px-3 py-2 text-xs" />
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Seat / Check-in note" className="glass-input rounded-xl px-3 py-2 text-xs" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="glass-pill rounded-xl px-3 py-1.5 text-xs font-semibold text-teal-200 cursor-pointer flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" /> {fileName || 'Attach PDF / Image'}
              <input type="file" accept=".pdf,image/*" onChange={handleUpload} className="hidden" />
            </label>
            <button type="submit" className="px-4 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs">
              Save to Vault
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(trip.vaultDocs || []).map((doc) => (
          <div key={doc.id} className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-teal-400/20 text-teal-200">
                  {doc.type}
                </span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onUpdateTrip({ ...trip, vaultDocs: (trip.vaultDocs || []).filter((x) => x.id !== doc.id) })}
                    className="text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="font-bold text-white text-sm mt-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-amber-300" /> {doc.title}
              </div>
              <div className="text-xs text-amber-200 font-mono mt-1">{doc.refCode}</div>
              {doc.note && <div className="text-xs text-slate-300 mt-1">{doc.note}</div>}
            </div>
            {doc.fileData && (
              <a
                href={doc.fileData}
                download={doc.fileName || `${doc.title}.pdf`}
                className="text-xs font-bold text-emerald-300 hover:underline flex items-center gap-1"
              >
                Open / Download Attachment ({doc.fileName || 'File'}) <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- 5. SMART PACKING & AI WEATHER ---------------- */
export function SmartPackingWeatherPanel({ trip, isAdmin, onUpdateTrip, onGenerateAiPacking, aiPackingLoading }) {
  const [newItem, setNewItem] = useState('');
  const packing = trip.packingList || [];
  const doneCount = packing.filter((p) => p.done).length;

  const toggleItem = (id) => {
    onUpdateTrip({
      ...trip,
      packingList: packing.map((p) => (p.id === id ? { ...p, done: !p.done } : p))
    });
  };

  const addItem = (e) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    onUpdateTrip({
      ...trip,
      packingList: [...packing, { id: 'pk-' + Date.now(), text: newItem.trim(), category: 'Custom', done: false }]
    });
    setNewItem('');
  };

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-400/20 flex items-center justify-center flex-shrink-0">
            <CloudSun className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">Weather &amp; Clothing Advisory</div>
            <p className="text-sm text-slate-100 mt-1">{trip.weatherSummary}</p>
          </div>
        </div>
        {isAdmin && (
          <button
            type="button"
            disabled={aiPackingLoading}
            onClick={onGenerateAiPacking}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-400 to-teal-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 flex-shrink-0 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" /> {aiPackingLoading ? 'Generating...' : 'AI Weather & Packing'}
          </button>
        )}
      </div>

      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-white text-sm sm:text-base">Smart Packing List</h3>
          <span className="text-xs font-bold text-teal-300">{doneCount}/{packing.length} Packed</span>
        </div>
        <div className="space-y-2 mb-3">
          {packing.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleItem(item.id)}
              className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 transition ${
                item.done ? 'bg-emerald-500/15 border-emerald-400/35 line-through text-slate-300' : 'bg-white/5 border-white/10 text-white hover:bg-white/10'
              }`}
            >
              <span className="text-sm">{item.text}</span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full glass-pill text-amber-200 flex-shrink-0">
                {item.category}
              </span>
            </button>
          ))}
        </div>
        <form onSubmit={addItem} className="flex gap-2">
          <input value={newItem} onChange={(e) => setNewItem(e.target.value)} placeholder="Add packing item..." className="glass-input rounded-xl px-3 py-2 text-xs flex-1" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs">Add</button>
        </form>
      </div>
    </div>
  );
}

/* ---------------- 6. SOS & EMERGENCY QUICK CARD ---------------- */
export function SosEmergencyPanel({ trip, isAdmin, onUpdateTrip, onToast }) {
  const [label, setLabel] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');

  const addContact = (e) => {
    e.preventDefault();
    if (!label.trim() || !phone.trim()) return;
    const next = { id: 'em-' + Date.now(), label: label.trim(), phone: phone.trim(), note: note.trim() };
    onUpdateTrip({ ...trip, emergencyContacts: [...(trip.emergencyContacts || []), next] });
    setLabel('');
    setPhone('');
    setNote('');
    onToast('Emergency contact added.');
  };

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-2xl p-4 sm:p-5 border-rose-400/30">
        <div className="flex items-center gap-2 text-rose-300 font-extrabold text-sm sm:text-base mb-3">
          <ShieldAlert className="w-5 h-5" /> SOS &amp; Emergency Quick Dial
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(trip.emergencyContacts || []).map((c) => (
            <div key={c.id} className="rounded-xl p-3.5 bg-rose-950/30 border border-rose-400/25 flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-white text-sm">{c.label}</div>
                <div className="text-xs text-slate-300">{c.note}</div>
                <div className="text-xs font-mono text-amber-300 mt-0.5">{c.phone || 'Not set'}</div>
              </div>
              <div className="flex items-center gap-2">
                {c.phone && (
                  <a
                    href={`tel:${c.phone}`}
                    className="px-3 py-2 rounded-xl bg-rose-500 text-white font-bold text-xs flex items-center gap-1 hover:bg-rose-400"
                  >
                    <PhoneCall className="w-3.5 h-3.5" /> Call
                  </a>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onUpdateTrip({ ...trip, emergencyContacts: (trip.emergencyContacts || []).filter((x) => x.id !== c.id) })}
                    className="text-rose-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {isAdmin && (
          <form onSubmit={addContact} className="grid grid-cols-1 sm:grid-cols-12 gap-2 mt-4 pt-4 border-t border-white/10">
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Contact (e.g. Hotel Reception)" className="glass-input rounded-xl px-3 py-2 text-xs sm:col-span-4" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" className="glass-input rounded-xl px-3 py-2 text-xs sm:col-span-3" />
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note" className="glass-input rounded-xl px-3 py-2 text-xs sm:col-span-3" />
            <button type="submit" className="rounded-xl bg-rose-500 text-white font-bold text-xs py-2 sm:col-span-2">Add SOS</button>
          </form>
        )}
      </div>
    </div>
  );
}

/* ---------------- 7. ROUTE MAP & LIVE MEETUP CHECK-IN ---------------- */
export function RouteMeetupPanel({ trip, currentUser, onUpdateTrip, onToast }) {
  const [loc, setLoc] = useState('');
  const [status, setStatus] = useState('Reached & Waiting');

  const checkIn = (e) => {
    e.preventDefault();
    if (!loc.trim()) return;
    const pin = {
      id: 'pin-' + Date.now(),
      member: currentUser || 'Member',
      location: loc.trim(),
      status,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mapQuery: loc.trim()
    };
    onUpdateTrip({ ...trip, meetupPins: [pin, ...(trip.meetupPins || [])] });
    setLoc('');
    onToast('Meetup check-in posted!');
  };

  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-white flex items-center gap-2 text-sm sm:text-base">
          <MapPin className="w-4 h-4 text-amber-300" /> Live Meetup Check-Ins &amp; Maps
        </h3>
      </div>

      <form onSubmit={checkIn} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="Where are you? (e.g. Ram Raja Mandir Gate)" className="glass-input rounded-xl px-3 py-2 text-xs sm:col-span-6" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-xs sm:col-span-4">
          {['Reached & Waiting', 'On the Way', 'At Cafe / Lunch', 'At Hotel'].map((s) => (
            <option key={s} value={s} className="bg-slate-900">{s}</option>
          ))}
        </select>
        <button type="submit" className="rounded-xl bg-teal-400 text-slate-950 font-extrabold text-xs py-2 sm:col-span-2">
          Pin Me
        </button>
      </form>

      <div className="space-y-2">
        {(trip.meetupPins || []).map((pin) => (
          <div key={pin.id} className="rounded-xl p-3 bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-white">
                {pin.member} <span className="text-xs font-normal text-amber-300">• {pin.status}</span>
              </div>
              <div className="text-xs text-slate-300">{pin.location} ({pin.time})</div>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pin.mapQuery || pin.location)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl glass-pill text-xs font-bold text-teal-200 hover:bg-white/20 flex items-center gap-1"
            >
              <Navigation className="w-3.5 h-3.5" /> Open Maps
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
