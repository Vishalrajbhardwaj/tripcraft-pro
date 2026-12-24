import { calculateSettlements } from './settlement';

function esc(str) {
  return String(str || '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[m]));
}

export function buildStandaloneHtml(trip) {
  const settlement = calculateSettlements(trip.expenses, trip.friends);
  const settledSet = new Set(trip.settledKeys || []);

  const daysHtml = (trip.days || []).map((day) => `
    <div class="card">
      <h3>${esc(day.title)}</h3>
      <ul>
        ${(day.items || []).map((it) => `<li><strong>${esc(it.time)}</strong> — ${esc(it.text)}</li>`).join('')}
      </ul>
    </div>
  `).join('');

  const expensesHtml = (trip.expenses || []).length > 0
    ? (trip.expenses || []).map((e) => `
      <tr>
        <td>${esc(e.title)}</td>
        <td>${esc(e.paidBy)}</td>
        <td>${esc(e.category || 'General')}</td>
        <td style="text-align:right;font-weight:700;">₹${Number(e.amount || 0).toLocaleString('en-IN')}</td>
      </tr>
    `).join('')
    : `<tr><td colspan="4" style="text-align:center;color:#94a3b8;">No expenses recorded yet.</td></tr>`;

  const settlementHtml = settlement.transfers.length > 0
    ? settlement.transfers.map((t) => {
        const isDone = settledSet.has(t.key);
        return `<li><strong>${esc(t.from)}</strong> pays <strong>${esc(t.to)}</strong>: <strong>₹${t.amount.toLocaleString('en-IN')}</strong> ${isDone ? '✅ Settled' : '⏳ Pending'}</li>`;
      }).join('')
    : '<li>All balances are settled!</li>';

  const linksHtml = (trip.links || []).map((l) => `
    <a class="chip" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(trip.title)} — TripCraft Pro Report</title>
<style>
  body { font-family: Inter, system-ui, sans-serif; margin: 0; background: linear-gradient(135deg, #0b1120, #132238, #1f172a); color: #f8fafc; padding: 24px; }
  .wrap { max-width: 900px; margin: 0 auto; }
  .hero { background: rgba(255,255,255,0.09); border: 1px solid rgba(255,255,255,0.2); border-radius: 22px; padding: 28px; margin-bottom: 18px; }
  .kicker { font-size: 11px; letter-spacing: 0.14em; color: #fbbf24; font-weight: 700; text-transform: uppercase; }
  h1 { margin: 8px 0; font-size: 30px; }
  h2 { font-size: 19px; color: #5eead4; margin-top: 24px; }
  h3 { margin: 0 0 10px; color: #fde68a; }
  .card { background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.16); border-radius: 18px; padding: 18px; margin-bottom: 14px; }
  ul { padding-left: 18px; line-height: 1.65; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.12); text-align: left; font-size: 14px; }
  th { color: #94a3b8; font-size: 12px; text-transform: uppercase; }
  .chip { display: inline-block; margin: 4px 6px 4px 0; padding: 8px 14px; border-radius: 999px; background: rgba(251,191,36,0.18); color: #fde68a; text-decoration: none; font-size: 13px; font-weight: 600; border: 1px solid rgba(251,191,36,0.35); }
  .print-btn { background: #f59e0b; color: #0f172a; border: 0; padding: 10px 16px; border-radius: 999px; font-weight: 800; cursor: pointer; }
  @media print { body { background: #fff; color: #0f172a; } .hero, .card { background: #fff; border: 1px solid #cbd5e1; color: #0f172a; } h2, h3, .kicker { color: #0f172a; } .print-btn { display: none; } }
</style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
        <div>
          <div class="kicker">${esc(trip.kicker)}</div>
          <h1>${esc(trip.title)}</h1>
          <p style="color:#fde68a;font-weight:600;margin:6px 0;">${esc(trip.route)}</p>
          <p style="color:#cbd5e1;font-size:14px;margin:0;">${esc(trip.meta)}</p>
        </div>
        <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
      </div>
    </div>

    <h2>Day-by-Day Itinerary</h2>
    ${daysHtml}

    <h2>Expense &amp; Final Settlement Sheet</h2>
    <div class="card">
      <p><strong>Total Group Spend:</strong> ₹${settlement.totalSpent.toLocaleString('en-IN')} &nbsp;|&nbsp; <strong>Per Person Share:</strong> ₹${settlement.perPersonShare.toLocaleString('en-IN')}</p>
      <table>
        <thead><tr><th>Expense</th><th>Paid By</th><th>Category</th><th style="text-align:right;">Amount</th></tr></thead>
        <tbody>${expensesHtml}</tbody>
      </table>
      <h3 style="margin-top:16px;">Settlements</h3>
      <ul>${settlementHtml}</ul>
    </div>

    <h2>Official Links &amp; Notes</h2>
    <div class="card">
      <div>${linksHtml}</div>
      <p style="color:#cbd5e1;font-size:13px;margin-top:12px;">${esc(trip.notes)}</p>
    </div>
  </div>
</body>
</html>`;
}
