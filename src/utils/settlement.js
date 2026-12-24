export function calculateSettlements(expenses = [], friends = []) {
  const memberNames = friends.length > 0 ? friends.map((f) => f.name) : ['You'];
  const totalSpent = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const perPersonShare = memberNames.length > 0 ? totalSpent / memberNames.length : 0;

  const paidMap = {};
  memberNames.forEach((name) => {
    paidMap[name] = 0;
  });

  expenses.forEach((e) => {
    const payer = e.paidBy || memberNames[0];
    if (paidMap[payer] === undefined) paidMap[payer] = 0;
    paidMap[payer] += Number(e.amount) || 0;
  });

  const allNames = Object.keys(paidMap);
  const share = allNames.length > 0 ? totalSpent / allNames.length : 0;

  const debtors = [];
  const creditors = [];

  allNames.forEach((name) => {
    const net = Math.round((paidMap[name] - share) * 100) / 100;
    if (net < -1) debtors.push({ name, amount: Math.abs(net) });
    else if (net > 1) creditors.push({ name, amount: net });
  });

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const amt = Math.round(Math.min(debtors[i].amount, creditors[j].amount));
    if (amt > 0) {
      transfers.push({
        key: `${debtors[i].name}->${creditors[j].name}:${amt}`,
        from: debtors[i].name,
        to: creditors[j].name,
        amount: amt
      });
    }
    debtors[i].amount -= amt;
    creditors[j].amount -= amt;
    if (debtors[i].amount <= 1) i++;
    if (creditors[j].amount <= 1) j++;
  }

  return {
    totalSpent: Math.round(totalSpent),
    perPersonShare: Math.round(perPersonShare),
    paidMap,
    transfers
  };
}

export function buildUpiLink({ upiId, payeeName, amount, note }) {
  const pa = (upiId || '').trim();
  const pn = encodeURIComponent(payeeName || 'Trip Member');
  const am = encodeURIComponent(String(Math.round(amount || 0)));
  const tn = encodeURIComponent(note || 'TripCraft Settlement');
  if (!pa) return '';
  return `upi://pay?pa=${encodeURIComponent(pa)}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

export function buildWhatsAppReminderText(trip, settlementData, shareUrl) {
  const settledSet = new Set(trip.settledKeys || []);
  const pendingLines = settlementData.transfers
    .filter((t) => !settledSet.has(t.key))
    .map((t) => `• ${t.from} → ${t.to}: ₹${t.amount.toLocaleString('en-IN')}`);

  const lines = [
    `✨ *${trip.title}*`,
    `📅 ${trip.kicker}`,
    `🚆 ${trip.route}`,
    trip.lockEnabled ? `🔐 Passcode: *${trip.passcode}*` : '',
    '',
    `💰 *Total Group Spend:* ₹${settlementData.totalSpent.toLocaleString('en-IN')} (₹${settlementData.perPersonShare.toLocaleString('en-IN')}/person)`,
    pendingLines.length > 0 ? `*Pending UPI Settlements:*\n${pendingLines.join('\n')}` : '✅ All expenses settled!',
    '',
    shareUrl ? `🔗 Open Animated Trip Plan: ${shareUrl}` : ''
  ].filter(Boolean);

  return lines.join('\n');
}
