/* ChequeFlow PD Cheque Finance Manager */
'use strict';

const state = {
  db: {
    version: 1,
    settings: {
      businessName: 'OmniLanka Hub',
      defaultRatePercent: 3,
      depositReminderTime: '09:00',
      customBanks: [],
      lang: localStorage.getItem('chequeflow_lang') || 'en',
      seettuLang: localStorage.getItem('chequeflow_lang_seettu') || localStorage.getItem('chequeflow_lang') || 'en',
      chequeLang: localStorage.getItem('chequeflow_lang_cheques') || 'en'
    },
    customers: [],
    seettuCustomers: [],
    cheques: [],
    seettuGroups: []
  },
  activeView: 'dashboard',
  businessMode: null,
  previousView: 'dashboard',
  activeChequeId: null,
  activeKpiType: 'portfolio',
  dashQueueFilter: 'upcoming14',
  chequeFilter: 'all',
  chequeSort: 'chequeDateAsc',
  returnFilter: 'unpaid',
  customerRiskFilter: 'all',
  seettuFilter: 'all',
  activeSeettuGroupId: null,
  activeSeettuRoundNo: 1,
  seettuDetailTab: 'round',
  seettuMemberFilter: 'all',
  searchQuery: '',
  discountMode: 'flat3',
  quickCustomerOpen: false,
  queuedCheques: [],
  receiptContext: null,
  isSaving: false,
  sliderIndex: 0,
  sliderCount: 4,
  sliderTimer: null,
  sliderPaused: false,
  seettuSliderIndex: 0,
  seettuSliderCount: 3,
  seettuSliderTimer: null,
  seettuSliderPaused: false
};

const $ = (id) => document.getElementById(id);

function getActiveLangKey() {
  if (state.businessMode === 'seettu') return 'seettuLang';
  if (state.businessMode === 'cheques') return 'chequeLang';
  return 'lang';
}

function getActiveLang() {
  const s = state.db?.settings || {};
  if (state.businessMode === 'seettu') {
    return s.seettuLang || localStorage.getItem('chequeflow_lang_seettu') || s.lang || localStorage.getItem('chequeflow_lang') || 'en';
  }
  if (state.businessMode === 'cheques') {
    return s.chequeLang || localStorage.getItem('chequeflow_lang_cheques') || 'en';
  }
  return s.lang || localStorage.getItem('chequeflow_lang') || 'en';
}

function isSi() {
  return getActiveLang() === 'si';
}

function tr(en, si) {
  return isSi() ? si : en;
}

function applyStaticLanguage() {
  const si = isSi();
  document.documentElement.lang = si ? 'si' : 'en';
  document.querySelectorAll('[data-si]').forEach((el) => {
    if (el.dataset.en == null) el.dataset.en = el.textContent;
    el.textContent = si ? el.dataset.si : el.dataset.en;
  });
  document.querySelectorAll('[data-si-ph]').forEach((el) => {
    if (el.dataset.enPh == null) el.dataset.enPh = el.getAttribute('placeholder') || '';
    el.setAttribute('placeholder', si ? el.dataset.siPh : el.dataset.enPh);
  });
  const btnText = si ? '🌐 English' : '🌐 සිංහල';
  if ($('btnLangToggle')) $('btnLangToggle').textContent = btnText;
  if ($('btnHubLang')) $('btnHubLang').textContent = btnText;
  if ($('btnOrbisLang')) $('btnOrbisLang').textContent = btnText;
  if (typeof applyOrbisAuthLanguage === 'function') applyOrbisAuthLanguage();
}

async function toggleLanguage() {
  const next = isSi() ? 'en' : 'si';
  const key = getActiveLangKey();
  state.db.settings[key] = next;
  const lsKey = key === 'seettuLang'
    ? 'chequeflow_lang_seettu'
    : (key === 'chequeLang' ? 'chequeflow_lang_cheques' : 'chequeflow_lang');
  localStorage.setItem(lsKey, next);
  applyStaticLanguage();
  if (state.businessMode) {
    renderAll();
  } else if (currentAuthUser) {
    showBusinessLauncher();
  }
  await saveDb();
}

function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function addMonthsIso(isoDate, months) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const targetMonth = (m - 1) + months;
  const dt = new Date(y, targetMonth, 1);
  const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  dt.setDate(Math.min(d, maxDay));
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function diffDays(fromIso, toIso) {
  if (!fromIso || !toIso) return 0;
  const [y1, m1, d1] = fromIso.split('-').map(Number);
  const [y2, m2, d2] = toIso.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

function fmtMoney(val) {
  const num = Number(val) || 0;
  return 'Rs. ' + num.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function fmtShortMoney(val) {
  const num = Number(val) || 0;
  return 'Rs. ' + num.toLocaleString('en-LK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
}

function fmtSeettuTitle(name) {
  return String(name || '').replace(/\b\d{4,}\b/g, (m) => Number(m).toLocaleString('en-LK'));
}

function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtChequeNo(num) {
  return String(num ?? '').replace(/\s+/g, '').trim();
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function formatWaPhone(phone) {
  const digits = String(phone || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('94') && digits.length >= 11) return digits;
  if (digits.startsWith('0') && digits.length >= 9) return '94' + digits.slice(1);
  if (digits.length === 9) return '94' + digits;
  return digits;
}

function openWhatsAppUrl(phone, message) {
  const cleanPhone = formatWaPhone(phone);
  const encoded = encodeURIComponent(String(message || ''));
  const url = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function showToast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : ''}`;
  el.textContent = msg;
  $('toastContainer').appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

/* ---------------- Persistence (Per-User Supabase + Isolated Local Cache) ---------------- */
async function loadDb() {
  normalizeDb({});
  if (!currentAuthUser) {
    setSyncStatus(false, tr('Sign in required', 'පිවිසීම අවශ්‍යයි'));
    return;
  }

  const dbKey = getUserDbStorageKey();
  const displayName = currentAuthUser.user_metadata?.display_name || 'OmniLanka Hub';
  state.db.settings.businessName = displayName;

  const sb = getSupabaseClient();
  if (sb) {
    try {
      const queryPromise = sb
        .from('user_workspaces')
        .select('data')
        .eq('user_id', currentAuthUser.id)
        .maybeSingle();
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Supabase load timeout')), 6000)
      );
      const { data, error } = await Promise.race([queryPromise, timeoutPromise]);

      if (error) throw error;
      if (data && data.data) {
        normalizeDb(data.data);
        localStorage.setItem(dbKey, JSON.stringify(state.db));
      } else {
        const localBackup = localStorage.getItem(dbKey);
        if (localBackup) normalizeDb(JSON.parse(localBackup));
      }
      setSyncStatus(true, `Supabase Cloud (${currentAuthUser.email})`);
      return;
    } catch (err) {
      console.error('Supabase loadDb:', err);
      const localBackup = localStorage.getItem(dbKey);
      if (localBackup) {
        normalizeDb(JSON.parse(localBackup));
      }
      setSyncStatus(false, 'Run SQL setup in Supabase (cached locally)');
      return;
    }
  }

  const localBackup = localStorage.getItem(dbKey);
  if (localBackup) {
    normalizeDb(JSON.parse(localBackup));
  }
  setSyncStatus(false, `Isolated cache (${currentAuthUser.email})`);
}

function buildBiddingSeettuDemoGroups(t = todayIso(), nowIso = new Date().toISOString()) {
  function makeGroup(id, rental, startOffsetMonths, completedRounds, currentRoundPaidSlots, demoAuctionAmt) {
    const memberCount = 10;
    const installment = rental;
    const pot = installment * memberCount;
    const startDate = addMonthsIso(t, startOffsetMonths);
    const custPool = ['scust_demo1', 'scust_demo2', 'scust_demo3', 'scust_demo4', 'scust_demo5', 'scust_demo6', 'scust_demo7', 'scust_demo8', 'scust_demo9', 'scust_demo10'];
    const members = Array.from({ length: memberCount }, (_, i) => ({
      slotNo: i + 1,
      customerId: custPool[i % custPool.length],
      turnNo: i + 1,
      isOrganizer: i === 0,
      securityCheque: false,
      note: i === 0 ? 'Owner — 1st Round' : ''
    }));
    const rounds = Array.from({ length: memberCount }, (_, i) => {
      const rNo = i + 1;
      const due = addMonthsIso(startDate, i);
      const isOwnerRound = rNo === 1;
      const payments = {};
      if (rNo <= completedRounds) {
        const auctionAmt = isOwnerRound ? 0 : demoAuctionAmt;
        const payoutAmt = isOwnerRound ? Math.max(0, pot - installment) : Math.max(0, pot - auctionAmt);
        const payingRental = Number((payoutAmt / (memberCount - 1)).toFixed(2));
        members.forEach((m) => {
          if (m.slotNo !== rNo) {
            const isLateDemo = (m.slotNo === 5 || m.slotNo === 8) && rNo === 1;
            payments[m.slotNo] = { paidAmount: payingRental, paidDate: isLateDemo ? addDaysIso(due, 2) : due, method: 'Cash', note: isLateDemo ? 'Paid 2 days late' : '' };
          }
        });
        return {
          roundNo: rNo, dueDate: due, isOwnerRound, winnerSlotNo: rNo,
          auctionAmount: auctionAmt,
          bidDiscount: auctionAmt,
          organizerFee: 0,
          payoutAmount: payoutAmt,
          payoutStatus: 'paid', payoutDate: due, payments
        };
      }
      if (rNo === completedRounds + 1) {
        const auctionAmt = isOwnerRound ? 0 : demoAuctionAmt;
        const payoutAmt = isOwnerRound ? Math.max(0, pot - installment) : Math.max(0, pot - auctionAmt);
        const payingRental = Number((payoutAmt / (memberCount - 1)).toFixed(2));
        let collectedSlots = 0;
        for (const m of members) {
          if (m.slotNo === rNo) continue;
          if (collectedSlots < currentRoundPaidSlots) {
            payments[m.slotNo] = { paidAmount: payingRental, paidDate: t, method: m.slotNo % 2 === 0 ? 'Bank Transfer' : 'Cash', note: '' };
            collectedSlots++;
          }
        }
        return {
          roundNo: rNo, dueDate: t, isOwnerRound, winnerSlotNo: rNo,
          auctionAmount: auctionAmt, bidDiscount: auctionAmt, organizerFee: 0, payoutAmount: payoutAmt,
          payoutStatus: 'pending', payoutDate: '', payments
        };
      }
      return {
        roundNo: rNo, dueDate: due, isOwnerRound, winnerSlotNo: isOwnerRound ? 1 : null,
        auctionAmount: 0, bidDiscount: 0, organizerFee: 0, payoutAmount: Math.max(0, pot - installment),
        payoutStatus: 'pending', payoutDate: '', payments: {}
      };
    });
    return {
      id,
      name: `Rs. ${installment.toLocaleString('en-LK')} Rental (${fmtShortMoney(pot)} Full)`,
      type: 'bidding',
      frequency: 'monthly',
      customDays: 30,
      startDate,
      memberCount,
      installmentAmount: installment,
      organizerFeeType: 'none',
      organizerFeeValue: 0,
      members,
      rounds,
      notes: '',
      createdAt: nowIso
    };
  }
  return [
    makeGroup('st_demo1', 50000, -2, 2, 7, 65000),
    makeGroup('st_demo2', 75000, -1, 1, 6, 90000),
    makeGroup('st_demo3', 150000, -2, 2, 8, 180000),
    makeGroup('st_demo4', 250000, -1, 1, 7, 300000)
  ];
}

function normalizeDb(data) {
  let seettuGroups = Array.isArray(data.seettuGroups) ? data.seettuGroups : [];
  const hasOnlyLegacyDemoSeettu = seettuGroups.length > 0 && seettuGroups.every((g) => String(g.id || '').startsWith('st_demo')) && (seettuGroups.some((g) => g.type !== 'bidding') || seettuGroups.some((g) => Number(g.installmentAmount) < 50000) || !seettuGroups.some((g) => g.rounds?.[0]?.isOwnerRound === true));
  if (hasOnlyLegacyDemoSeettu) {
    seettuGroups = buildBiddingSeettuDemoGroups();
  }

  const cheques = Array.isArray(data.cheques) ? data.cheques : [];
  const chequeCustIds = new Set(cheques.map((c) => c.customerId).filter(Boolean));
  const rawCustomers = Array.isArray(data.customers) ? data.customers : [];
  const pdCustomers = [];
  const seettuCustomers = Array.isArray(data.seettuCustomers) ? [...data.seettuCustomers] : [];
  const seettuCustById = new Map(seettuCustomers.map((c) => [c.id, c]));

  for (const c of rawCustomers) {
    if ((c.bizType === 'seettu' || c.notes === 'Added via Seettu') && !chequeCustIds.has(c.id)) {
      if (!seettuCustById.has(c.id)) {
        const sc = { ...c, bizType: 'seettu' };
        seettuCustomers.push(sc);
        seettuCustById.set(sc.id, sc);
      }
    } else {
      pdCustomers.push({ ...c, bizType: 'cheques' });
    }
  }

  // Ensure no Seettu slot points to a PD Cheque customer ID
  const pdById = new Map(pdCustomers.map((c) => [c.id, c]));
  const clonedMap = new Map();
  for (const g of seettuGroups) {
    for (const m of (g.members || [])) {
      if (!m.customerId) continue;
      if (seettuCustById.has(m.customerId)) continue;
      if (pdById.has(m.customerId)) {
        if (!clonedMap.has(m.customerId)) {
          const orig = pdById.get(m.customerId);
          const cloned = {
            id: 'scust_' + orig.id,
            name: orig.name,
            phone: orig.phone || '',
            nic: orig.nic || '',
            business: orig.business || '',
            address: orig.address || '',
            notes: '',
            blacklisted: false,
            bizType: 'seettu',
            createdAt: orig.createdAt || new Date().toISOString()
          };
          seettuCustomers.push(cloned);
          seettuCustById.set(cloned.id, cloned);
          clonedMap.set(m.customerId, cloned.id);
        }
        m.customerId = clonedMap.get(m.customerId);
      }
    }
  }

  state.db = {
    version: data.version || 1,
    settings: {
      businessName: data.settings?.businessName || 'OmniLanka Hub',
      defaultRatePercent: Number(data.settings?.defaultRatePercent ?? 3),
      depositReminderTime: data.settings?.depositReminderTime || '09:00',
      customBanks: Array.isArray(data.settings?.customBanks) ? data.settings.customBanks : [],
      lang: data.settings?.lang || localStorage.getItem('chequeflow_lang') || 'en',
      seettuLang: data.settings?.seettuLang || localStorage.getItem('chequeflow_lang_seettu') || data.settings?.lang || localStorage.getItem('chequeflow_lang') || 'en',
      chequeLang: data.settings?.chequeLang || localStorage.getItem('chequeflow_lang_cheques') || 'en'
    },
    customers: pdCustomers,
    seettuCustomers,
    cheques,
    seettuGroups
  };
}

async function saveDb() {
  if (!currentAuthUser) return;
  const dbKey = getUserDbStorageKey();
  localStorage.setItem(dbKey, JSON.stringify(state.db));

  const sb = getSupabaseClient();
  if (!sb) {
    setSyncStatus(false, `Saved locally (${currentAuthUser.email})`);
    return;
  }

  try {
    state.isSaving = true;
    const { error } = await sb
      .from('user_workspaces')
      .upsert(
        {
          user_id: currentAuthUser.id,
          data: state.db,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'user_id' }
      );
    if (error) throw error;
    setSyncStatus(true, `Synced ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
  } catch (err) {
    console.error('Supabase saveDb:', err);
    setSyncStatus(false, 'Cloud sync pending (saved locally)');
  } finally {
    state.isSaving = false;
  }
}

function setSyncStatus(ok, text) {
  $('syncStatusText').textContent = text;
  const dot = document.querySelector('#syncStatusPill .status-dot');
  if (dot) dot.style.background = ok ? '#10b981' : '#f59e0b';
}

/* ---------------- Domain Calculations ---------------- */
function getCustomer(customerId, bizOpt = null) {
  if (!customerId) return null;
  const mode = bizOpt || state.businessMode;
  if (mode === 'seettu') {
    return (state.db.seettuCustomers || []).find((c) => c.id === customerId) || null;
  }
  if (mode === 'cheques') {
    return (state.db.customers || []).find((c) => c.id === customerId) || null;
  }
  return (state.db.customers || []).find((c) => c.id === customerId)
    || (state.db.seettuCustomers || []).find((c) => c.id === customerId)
    || null;
}

function getSeettuMemberStats(customerId) {
  let groupCount = 0;
  let wonCount = 0;
  let unpaidDue = 0;
  for (const g of (state.db.seettuGroups || [])) {
    const gs = getSeettuGroupStats(g);
    for (const m of (g.members || [])) {
      if (m.customerId === customerId) {
        groupCount++;
        if ((g.rounds || []).some((r) => r.winnerSlotNo === m.slotNo)) wonCount++;
        unpaidDue += gs.unpaidDueItems.filter((x) => x.member.slotNo === m.slotNo).reduce((s, x) => s + x.balance, 0);
      }
    }
  }
  return { groupCount, wonCount, unpaidDue };
}

function getChequeHoldingDays(dealDate, chequeDate) {
  return Math.max(0, diffDays(dealDate, chequeDate));
}

function calcDailyChequeInterest(amount, monthlyRatePercent, days) {
  const safeAmount = Math.max(0, Number(amount) || 0);
  const safeRate = Math.max(0, Number(monthlyRatePercent) || 0);
  const safeDays = Math.max(0, Number(days) || 0);
  const perDayFee = (safeAmount * (safeRate / 100)) / 30;
  const fee = perDayFee * safeDays;
  const effectiveRate = safeRate * (safeDays / 30);
  const cash = Math.max(0, safeAmount - fee);
  return { fee, cash, effectiveRate, perDayFee, days: safeDays, monthlyRate: safeRate };
}

function formatChequeRateLabel(c) {
  const eff = Number(c.ratePercent || 0);
  if (c.monthlyRatePercent != null && c.holdingDays != null) {
    return `${eff.toFixed(2)}% (${Number(c.monthlyRatePercent).toFixed(2)}%/mo · ${c.holdingDays}d)`;
  }
  return `${eff.toFixed(2)}%`;
}

function getChequeRecoveryStats(cheque) {
  const base = Number(cheque.amount) || 0;
  const charge = Number(cheque.returnCharge) || 0;
  const totalOwed = base + charge;
  const recoveries = Array.isArray(cheque.recoveries) ? cheque.recoveries : [];
  const recovered = recoveries.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const remaining = Math.max(0, totalOwed - recovered);
  const pct = totalOwed > 0 ? Math.min(100, Math.round((recovered / totalOwed) * 100)) : 100;
  return { totalOwed, recovered, remaining, pct, settled: remaining <= 0.01 };
}

function getCustomerStats(customerId) {
  const cust = getCustomer(customerId);
  const list = state.db.cheques.filter((c) => c.customerId === customerId);
  let totalVolume = 0;
  let totalFee = 0;
  let clearedCount = 0;
  let returnedCount = 0;
  let activeCount = 0;
  let unpaidBalance = 0;

  for (const c of list) {
    totalVolume += Number(c.amount) || 0;
    if (c.status === 'cleared') {
      clearedCount++;
      totalFee += Number(c.feeAmount) || 0;
    } else if (c.status === 'holding' || c.status === 'deposited') activeCount++;
    else if (c.status === 'returned') {
      returnedCount++;
      unpaidBalance += getChequeRecoveryStats(c).remaining;
    }
  }

  let risk = 'trusted';
  let riskLabel = 'Trusted';
  if (cust?.blacklisted) {
    risk = 'blacklisted';
    riskLabel = 'Blacklisted';
  } else if (unpaidBalance > 0.01 || returnedCount >= 2) {
    risk = 'high';
    riskLabel = 'High Risk';
  } else if (returnedCount === 1) {
    risk = 'watch';
    riskLabel = 'Watch';
  }

  const decided = clearedCount + returnedCount;
  const clearanceRate = decided > 0 ? Math.round((clearedCount / decided) * 100) : 100;

  return {
    totalCheques: list.length,
    totalVolume,
    totalFee,
    clearedCount,
    returnedCount,
    activeCount,
    unpaidBalance,
    clearanceRate,
    risk,
    riskLabel
  };
}

function getDueMeta(cheque) {
  const today = todayIso();
  const delta = diffDays(today, cheque.chequeDate);
  if (cheque.status !== 'holding') {
    return { isDueNow: false, isOverdue: false, isDueToday: false, delta, label: '' };
  }
  if (delta < 0) {
    const d = Math.abs(delta);
    return { isDueNow: true, isOverdue: true, isDueToday: false, delta, label: `${d}d OVERDUE` };
  }
  if (delta === 0) {
    return { isDueNow: true, isOverdue: false, isDueToday: true, delta, label: 'DUE TODAY' };
  }
  if (delta === 1) {
    return { isDueNow: false, isOverdue: false, isDueToday: false, delta, label: 'TOMORROW' };
  }
  if (delta >= 2 && delta <= 7) {
    return { isDueNow: false, isOverdue: false, isDueToday: false, delta, label: `This Week (${delta}d)` };
  }
  if (delta >= 8 && delta <= 14) {
    return { isDueNow: false, isOverdue: false, isDueToday: false, delta, label: `Next Week (${delta}d)` };
  }
  return {
    isDueNow: false,
    isOverdue: false,
    isDueToday: false,
    delta,
    label: `in ${delta} days`
  };
}

function getRiskChipHtml(stats) {
  const cls = {
    trusted: 'risk-trusted',
    watch: 'risk-watch',
    high: 'risk-high',
    blacklisted: 'risk-blacklisted'
  }[stats.risk] || 'risk-trusted';
  return `<span class="chip ${cls}">${esc(stats.riskLabel)}</span>`;
}

function getReturnedDateCellHtml(cheque) {
  if (cheque.returnDate) {
    return `
      <strong class="text-red">${esc(cheque.returnDate)}</strong>
      ${cheque.returnReason ? `<div class="text-muted" style="font-size:11.5px;">${esc(cheque.returnReason)}</div>` : ''}
    `;
  }
  const prevReturns = state.db.cheques
    .filter((x) => x.id !== cheque.id && x.customerId === cheque.customerId && x.status === 'returned')
    .sort((a, b) => (b.returnDate || b.chequeDate || '').localeCompare(a.returnDate || a.chequeDate || ''));
  if (prevReturns.length > 0) {
    const prev = prevReturns[0];
    const dt = prev.returnDate || prev.chequeDate || '-';
    return `
      <strong class="text-amber">Prev: ${esc(dt)}</strong>
      <div class="text-muted" style="font-size:11.5px;">#${esc(fmtChequeNo(prev.chequeNumber))} returned</div>
    `;
  }
  return `<span class="text-muted">—</span>`;
}

function getHoldOrdinal(n) {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th Hold`;
  const mod10 = n % 10;
  if (mod10 === 1) return '1st Hold';
  if (mod10 === 2) return '2nd Hold';
  if (mod10 === 3) return '3rd Hold';
  return `${n}th Hold`;
}

function getHoldBadgeHtml(cheque) {
  const count = Array.isArray(cheque.holdHistory) ? cheque.holdHistory.length : 0;
  if (count === 0) return '';
  return `<span class="chip chip-hold-tag" title="Client requested hold (${count}x)">⏸ ${esc(getHoldOrdinal(count))}</span>`;
}

function getStatusChipHtml(cheque) {
  if (cheque.status === 'returned') {
    const rec = getChequeRecoveryStats(cheque);
    return rec.settled
      ? `<span class="chip chip-settled">Returned · Settled</span>`
      : `<span class="chip chip-returned">Returned · Unpaid</span>`;
  }
  const map = {
    holding: '<span class="chip chip-holding">In Hand</span>',
    deposited: '<span class="chip chip-deposited">Deposited</span>',
    cleared: '<span class="chip chip-cleared">Cleared</span>'
  };
  return map[cheque.status] || esc(cheque.status);
}

function showBusinessLauncher() {
  state.businessMode = null;
  $('businessLauncher').classList.remove('hidden');
  $('appShell').classList.add('hidden');
  $('launcherBusinessName').textContent = state.db.settings.businessName || 'OmniLanka Hub';
  $('hubTodayDate').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
  });

  const cheques = state.db.cheques || [];
  const activeVal = cheques
    .filter((c) => c.status === 'holding' || c.status === 'deposited')
    .reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const dueCount = cheques.filter((c) => getDueMeta(c).isDueNow).length;
  const retCount = cheques.filter((c) => c.status === 'returned' && !getChequeRecoveryStats(c).settled).length;
  $('hubChequesStats').innerHTML = `
    <span class="hub-stat-pill">${tr('Portfolio', 'මුළු චෙක්')}: ${fmtShortMoney(activeVal)}</span>
    <span class="hub-stat-pill">${dueCount} ${tr('Due Now', 'අද තැන්පත්')}</span>
    <span class="hub-stat-pill">${retCount} ${tr('Unpaid Returns', 'ආපසු චෙක්')}</span>
  `;

  const groups = state.db.seettuGroups || [];
  let seettuPool = 0;
  let seettuDue = 0;
  for (const g of groups) {
    const gs = getSeettuGroupStats(g);
    if (!gs.isCompleted) seettuPool += gs.pot;
    seettuDue += gs.unpaidDueItems.length;
  }
  $('hubSeettuStats').innerHTML = `
    <span class="hub-stat-pill">${groups.length} ${tr('Seettu Groups', 'සීට්ටු කණ්ඩායම්')}</span>
    <span class="hub-stat-pill">${tr('Pool', 'මුළු මුදල')}: ${fmtShortMoney(seettuPool)}</span>
    <span class="hub-stat-pill">${seettuDue} ${tr('Unpaid Dues', 'නොගෙවූ වාරික')}</span>
  `;
  applyStaticLanguage();
}

function enterBusiness(mode, targetView = null) {
  if (!currentAuthUser) {
    logoutOrbisAuth(false);
    return;
  }
  state.businessMode = mode;
  $('businessLauncher').classList.add('hidden');
  $('appShell').classList.remove('hidden');
  $('sidebarBizLabel').textContent = mode === 'seettu'
    ? tr('Bidding Seettuwa', 'වෙන්දේසි සීට්ටුව')
    : tr('PD Cheques', 'PD චෙක්පත්');

  document.querySelectorAll('.sidebar [data-biz], #mobileBottomNav [data-biz]').forEach((btn) => {
    const b = btn.dataset.biz;
    const visible = b === 'both' || b === mode;
    btn.classList.toggle('hidden', !visible);
  });

  const isSeettu = mode === 'seettu';
  $('topbarSearchBox')?.classList.toggle('hidden', isSeettu);
  if (isSeettu) {
    state.searchQuery = '';
    const searchInput = $('globalSearchInput');
    if (searchInput) searchInput.value = '';
  }

  const view = targetView || (isSeettu ? 'seettu-groups' : 'dashboard');
  switchView(view);
}

/* ---------------- Rendering ---------------- */
function renderAll() {
  if (!state.businessMode) {
    showBusinessLauncher();
    return;
  }
  $('sidebarBusinessName').textContent = state.db.settings.businessName || 'OmniLanka Hub';
  if ($('mobileTopTitle')) {
    $('mobileTopTitle').textContent = state.db.settings.businessName || 'OmniLanka Hub';
  }
  $('sidebarBizLabel').textContent = state.businessMode === 'seettu'
    ? tr('Bidding Seettuwa', 'වෙන්දේසි සීට්ටුව')
    : tr('PD Cheques', 'PD චෙක්පත්');
  applyStaticLanguage();
  const dateEl = $('todayDateLabel');
  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  updateNavBadgesAndBanner();

  if (state.activeView === 'dashboard') renderDashboard();
  else if (state.activeView === 'cheques') renderChequesTable();
  else if (state.activeView === 'cheque-detail') renderChequeDetail();
  else if (state.activeView === 'kpi-detail') renderKpiDetail();
  else if (state.activeView === 'returns') renderReturnsView();
  else if (state.activeView === 'seettu-dashboard' || state.activeView === 'seettu-groups') renderSeettuGroups();
  else if (state.activeView === 'seettu-detail') renderSeettuDetail();
  else if (state.activeView === 'customers') renderCustomersTable();
  else if (state.activeView === 'settings') renderSettingsView();

  applyTableMobileLabels();
}

function applyTableMobileLabels() {
  document.querySelectorAll('table:not(.matrix-table)').forEach((tbl) => {
    const headers = Array.from(tbl.querySelectorAll('thead th')).map((th) => th.textContent.trim());
    if (headers.length === 0) return;
    tbl.querySelectorAll('tbody tr').forEach((tr) => {
      const cells = tr.querySelectorAll('td');
      if (cells.length === 1 && cells[0].hasAttribute('colspan')) return;
      cells.forEach((td, idx) => {
        const lbl = headers[idx] || '';
        td.setAttribute('data-label', lbl);
        const raw = td.textContent.trim();
        td.classList.toggle('mob-empty-cell', raw === '—' || raw === '');
        const isActionCol = /^(action|actions|ක්‍රියා)$/i.test(lbl);
        td.classList.toggle('mob-action-cell', isActionCol);
      });
    });
  });
}

function updateNavBadgesAndBanner() {
  const dueCheques = state.db.cheques.filter((c) => getDueMeta(c).isDueNow);
  const overdueCheques = dueCheques.filter((c) => getDueMeta(c).isOverdue);
  const dueTodayCheques = dueCheques.filter((c) => getDueMeta(c).isDueToday);
  const unpaidReturns = state.db.cheques.filter(
    (c) => c.status === 'returned' && !getChequeRecoveryStats(c).settled
  );

  const dueBadge = $('navDueBadge');
  if (dueCheques.length > 0) {
    dueBadge.textContent = dueCheques.length;
    dueBadge.classList.remove('hidden');
  } else {
    dueBadge.classList.add('hidden');
  }

  const retBadge = $('navReturnBadge');
  if (unpaidReturns.length > 0) {
    retBadge.textContent = unpaidReturns.length;
    retBadge.classList.remove('hidden');
  } else {
    retBadge.classList.add('hidden');
  }

  $('navCustomerBadge').textContent = state.businessMode === 'seettu'
    ? (state.db.seettuCustomers || []).length
    : state.db.customers.length;

  const seettuGroups = state.db.seettuGroups || [];
  let seettuDueCount = 0;
  for (const g of seettuGroups) {
    seettuDueCount += getSeettuGroupStats(g).unpaidDueItems.length;
  }
  const seettuBadge = $('navSeettuBadge');
  if (seettuBadge) {
    if (seettuDueCount > 0) {
      seettuBadge.textContent = seettuDueCount;
      seettuBadge.classList.remove('hidden');
    } else {
      seettuBadge.classList.add('hidden');
    }
  }

  const isSeettuView = state.activeView.startsWith('seettu');

  const banner = $('urgentDepositBanner');
  const bellDot = $('topBellDot');
  const topUtil = document.querySelector('.topbar-utility');
  if (dueCheques.length > 0) {
    if (bellDot) bellDot.classList.remove('hidden');
    const totalDueVal = dueCheques.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const parts = [];
    if (overdueCheques.length > 0) parts.push(`<strong>${overdueCheques.length} overdue</strong>`);
    if (dueTodayCheques.length > 0) parts.push(`<strong>${dueTodayCheques.length} due today</strong>`);
    $('urgentBannerText').innerHTML = `Bank Deposit Reminder: You have ${parts.join(' and ')} cheque(s) totaling <strong>${fmtMoney(totalDueVal)}</strong> ready to deposit.`;
    banner.classList.toggle('hidden', isSeettuView);
    if (topUtil) topUtil.classList.toggle('has-alert', !isSeettuView);
  } else {
    if (bellDot) bellDot.classList.add('hidden');
    banner.classList.add('hidden');
    if (topUtil) topUtil.classList.remove('has-alert');
  }
}

function renderDashboard() {
  const today = todayIso();
  const thisMonth = today.slice(0, 7);
  const cheques = state.db.cheques;

  const activeHolding = cheques.filter((c) => c.status === 'holding');
  const activeDeposited = cheques.filter((c) => c.status === 'deposited');
  const activePortfolioVal = [...activeHolding, ...activeDeposited].reduce((s, c) => s + (Number(c.amount) || 0), 0);

  const dueNow = activeHolding.filter((c) => getDueMeta(c).isDueNow);
  const dueNowVal = dueNow.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const depositedToday = activeDeposited.filter((c) => (c.depositDate || today) === today);
  const depositedTodayVal = depositedToday.reduce((s, c) => s + (Number(c.amount) || 0), 0);

  const clearedCheques = cheques.filter((c) => c.status === 'cleared');
  const monthFee = clearedCheques
    .filter((c) => (c.clearedDate || c.chequeDate || c.dealDate || '').startsWith(thisMonth))
    .reduce((s, c) => s + (Number(c.feeAmount) || 0), 0);
  const totalFee = clearedCheques.reduce((s, c) => s + (Number(c.feeAmount) || 0), 0);
  const pendingFee = [...activeHolding, ...activeDeposited].reduce((s, c) => s + (Number(c.feeAmount) || 0), 0);

  const unpaidReturns = cheques.filter((c) => c.status === 'returned' && !getChequeRecoveryStats(c).settled);
  const unpaidTotal = unpaidReturns.reduce((s, c) => s + getChequeRecoveryStats(c).remaining, 0);

  renderHeroSlideshow({
    activePortfolioVal,
    activeCount: activeHolding.length + activeDeposited.length,
    dueNowCount: dueNow.length,
    dueNowVal,
    depositedTodayCount: depositedToday.length,
    depositedTodayVal,
    monthFee,
    totalFee,
    unpaidReturnsCount: unpaidReturns.length,
    unpaidTotal
  });

  $('dashboardKpis').innerHTML = `
    <div class="fin-kpi fin-kpi-teal is-clickable" data-action="view-kpi" data-id="portfolio" title="View Active Portfolio full details">
      <div class="fin-kpi-arrow">→</div>
      <div>
        <div class="fin-kpi-icon">💼</div>
        <div class="fin-kpi-label">${tr('Active Cheque Portfolio', 'සක්‍රීය චෙක්පත් එකතුව')}</div>
        <div class="fin-kpi-value">${fmtShortMoney(activePortfolioVal)}</div>
      </div>
      <div class="fin-kpi-footer">
        <span class="fin-kpi-pill">${activeHolding.length} ${tr('in hand', 'අතේ ඇති')}</span>
        <span class="fin-kpi-sub">${activeDeposited.length} ${tr('awaiting clear', 'නිෂ්කාශනයට')}</span>
      </div>
    </div>
    <div class="fin-kpi fin-kpi-blue is-clickable" data-action="view-kpi" data-id="profit" title="View Cleared Profit full details">
      <div class="fin-kpi-arrow">→</div>
      <div>
        <div class="fin-kpi-icon">💰</div>
        <div class="fin-kpi-label">${tr('Cleared Profit (This Month)', 'නිෂ්කාශිත ලාභය (මේ මාසය)')}</div>
        <div class="fin-kpi-value">${fmtShortMoney(monthFee)}</div>
      </div>
      <div class="fin-kpi-footer">
        <span class="fin-kpi-pill">${tr('Cleared', 'නිෂ්කාශිත')} ${fmtShortMoney(totalFee)}</span>
        <span class="fin-kpi-sub">${tr('Pending', 'පොරොත්තු')} ${fmtShortMoney(pendingFee)}</span>
      </div>
    </div>
    <div class="fin-kpi fin-kpi-pink is-clickable" data-action="view-kpi" data-id="due" title="View Due & Today Deposited full details">
      <div class="fin-kpi-arrow">→</div>
      <div>
        <div class="fin-kpi-icon">⏰</div>
        <div class="fin-kpi-label">${tr("Due & Today's Deposits", 'අද තැන්පත් කළ යුතු චෙක්')}</div>
        <div class="fin-kpi-value">${dueNow.length} ${tr('Due', 'නියමිත')}${depositedToday.length > 0 ? ` · ${depositedToday.length} ${tr('Dep', 'තැන්පත්')}` : ''}</div>
      </div>
      <div class="fin-kpi-footer">
        <span class="fin-kpi-pill">${fmtShortMoney(dueNowVal + depositedTodayVal)}</span>
        <span class="fin-kpi-sub">${depositedToday.length > 0 ? tr('EOD auto-clear', 'දවස අවසානයේ නිෂ්කාශනය') : tr('ready for bank', 'බැංකු ගත කිරීමට')}</span>
      </div>
    </div>
    <div class="fin-kpi fin-kpi-purple is-clickable" data-action="view-kpi" data-id="returns" title="View Unrecovered Returns full details">
      <div class="fin-kpi-arrow">→</div>
      <div>
        <div class="fin-kpi-icon">↺</div>
        <div class="fin-kpi-label">${tr('Unrecovered Returns', 'අයකරගත යුතු ආපසු චෙක්')}</div>
        <div class="fin-kpi-value">${fmtShortMoney(unpaidTotal)}</div>
      </div>
      <div class="fin-kpi-footer">
        <span class="fin-kpi-pill">${unpaidReturns.length} ${tr('pending', 'ඉතිරි')}</span>
        <span class="fin-kpi-sub">${tr('recovery balance', 'අයකරගැනීමේ ශේෂය')}</span>
      </div>
    </div>
  `;

  renderUpcomingDepositCards();
  renderActivityDonut();

  // Deposit Queue: filterable by Upcoming (14d), Due Now, Tomorrow, This Week, Next Week
  const qf = state.dashQueueFilter || 'upcoming14';
  const holdingQueue = activeHolding
    .map((c) => ({ cheque: c, meta: getDueMeta(c), isDepToday: false }))
    .filter(({ meta }) => {
      if (qf === 'due') return meta.delta <= 0;
      if (qf === 'tomorrow') return meta.delta === 1;
      if (qf === 'thisWeek') return meta.delta >= 0 && meta.delta <= 7;
      if (qf === 'nextWeek') return meta.delta >= 8 && meta.delta <= 14;
      return meta.delta <= 14;
    });

  const depTodayQueue = (qf === 'upcoming14' || qf === 'due')
    ? depositedToday.map((c) => ({ cheque: c, meta: getDueMeta(c), isDepToday: true }))
    : [];

  const queueItems = [...holdingQueue, ...depTodayQueue]
    .sort((a, b) => a.cheque.chequeDate.localeCompare(b.cheque.chequeDate));

  if (queueItems.length === 0) {
    $('dashDepositQueue').innerHTML = `<div class="empty-state">No cheques scheduled in this range.</div>`;
  } else {
    const visibleItems = queueItems.slice(0, 6);
    const moreCount = queueItems.length - visibleItems.length;
    $('dashDepositQueue').innerHTML = `<div class="queue-list">${visibleItems.map(({ cheque, meta, isDepToday }) => {
      const cust = getCustomer(cheque.customerId);
      const cls = isDepToday ? '' : (meta.isOverdue ? 'is-overdue' : meta.isDueToday ? 'is-today' : '');
      const chipHtml = isDepToday
        ? `<span class="chip chip-deposited">Deposited Today · EOD Clear</span>`
        : `<span class="chip ${meta.isOverdue ? 'chip-overdue' : meta.isDueToday ? 'chip-due-today' : 'chip-upcoming'}">${esc(meta.label)}</span>`;
      const actionHtml = isDepToday
        ? `<button class="btn btn-xs btn-success" data-action="clear" data-id="${esc(cheque.id)}">Cleared</button><button class="btn btn-xs btn-danger" data-action="return" data-id="${esc(cheque.id)}">Returned</button>`
        : (meta.isDueNow
            ? `<button class="btn btn-sm btn-primary" data-action="deposit" data-id="${esc(cheque.id)}">Deposit</button>`
            : `<button class="btn btn-sm btn-outline" disabled title="Can only deposit on or after ${esc(cheque.chequeDate)}">Wait</button>`);
      return `
        <div class="queue-item is-clickable ${cls}" data-action="view-cheque" data-id="${esc(cheque.id)}">
          <div class="queue-main">
            <div class="queue-title">
              <span>#${esc(fmtChequeNo(cheque.chequeNumber))} · ${esc(cheque.bank)}</span>
              ${chipHtml}
              ${getHoldBadgeHtml(cheque)}
            </div>
            <div class="queue-meta">
              <button class="link-entity" data-action="view-customer" data-id="${esc(cheque.customerId)}">${esc(cust?.name || 'Unknown')}</button>
              · Deposit Date: <strong>${esc(cheque.chequeDate)}</strong>
              ${cheque.originalChequeDate ? `<span class="text-muted"> (Orig: ${esc(cheque.originalChequeDate)})</span>` : ''}
            </div>
          </div>
          <div class="queue-right">
            <div class="queue-amount num">${fmtShortMoney(cheque.amount)}</div>
            ${actionHtml}
          </div>
        </div>
      `;
    }).join('')}</div>${moreCount > 0 ? `<div style="text-align:center;margin-top:10px;"><button class="link-btn" id="btnShowMoreQueue">+ ${moreCount} more cheque(s) in Cheques &amp; Deposits →</button></div>` : ''}`;
    const moreBtn = $('btnShowMoreQueue');
    if (moreBtn) moreBtn.addEventListener('click', () => switchView('cheques'));
  }

  // Unresolved Returned Cheques (Fincheck Segmented Goals style)
  if (unpaidReturns.length === 0) {
    $('dashReturnedList').innerHTML = `<div class="empty-state">Zero unpaid returned cheques. Clean portfolio!</div>`;
  } else {
    $('dashReturnedList').innerHTML = `<div class="goal-list">${unpaidReturns.slice(0, 4).map((c) => {
      const cust = getCustomer(c.customerId);
      const rec = getChequeRecoveryStats(c);
      const filledSegs = Math.round((rec.pct / 100) * 10);
      const segHtml = Array.from({ length: 10 }, (_, idx) =>
        `<div class="seg-unit ${idx < filledSegs ? 'filled' : ''}"></div>`
      ).join('');
      return `
        <div class="goal-item">
          <div class="goal-top">
            <div class="goal-left">
              <div class="goal-icon">🧾</div>
              <div>
                <div class="goal-title">
                  <button class="link-entity" data-action="view-customer" data-id="${esc(c.customerId)}">${esc(cust?.name || 'Unknown')}</button>
                  · #${esc(fmtChequeNo(c.chequeNumber))}
                </div>
                <div class="goal-sub">${fmtShortMoney(rec.recovered)} / ${fmtShortMoney(rec.totalOwed)} recovered</div>
              </div>
            </div>
            <div class="goal-right">
              <span class="goal-pct">${rec.pct}%</span>
              <button class="btn btn-xs btn-success" data-action="recover" data-id="${esc(c.id)}">Recover</button>
            </div>
          </div>
          <div class="seg-bar">${segHtml}</div>
        </div>
      `;
    }).join('')}</div>`;
  }

  // Recent Deals
  const recent = [...cheques]
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 6);

  if (recent.length === 0) {
    $('dashRecentDeals').innerHTML = `<div class="empty-state">No cheques added yet. Click <strong>+ New Cheque Deal</strong> to record your first PD cheque!</div>`;
  } else {
    $('dashRecentDeals').innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Cheque #</th>
              <th>Customer</th>
              <th>Deposit Date</th>
              <th>Bank</th>
              <th class="num">Amount (Rs.)</th>
              <th>Returned</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${recent.map((c) => {
              const cust = getCustomer(c.customerId);
              const stats = getCustomerStats(c.customerId);
              return `
                <tr>
                  <td class="col-date">${esc(c.dealDate)}</td>
                  <td>
                    <button class="link-entity" data-action="view-cheque" data-id="${esc(c.id)}">#${esc(fmtChequeNo(c.chequeNumber))}</button>
                    <div style="margin-top:2px;">${getHoldBadgeHtml(c)}</div>
                  </td>
                  <td>
                    <button class="link-entity" data-action="view-customer" data-id="${esc(c.customerId)}">${esc(cust?.name || 'Unknown')}</button>
                    ${getRiskChipHtml(stats)}
                  </td>
                  <td class="col-date">
                    <strong>${esc(c.chequeDate)}</strong>
                    ${c.originalChequeDate ? `<div class="text-muted" style="font-size:11px;">Orig: ${esc(c.originalChequeDate)}</div>` : ''}
                  </td>
                  <td>${esc(c.bank)}</td>
                  <td class="num">
                    <strong>${fmtMoney(c.amount)}</strong>
                    <div class="text-muted" style="font-size:11.5px;">Cash: ${fmtShortMoney(c.cashGiven)} · Fee: ${fmtShortMoney(c.feeAmount)}</div>
                  </td>
                  <td>${getReturnedDateCellHtml(c)}</td>
                  <td>${getStatusChipHtml(c)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }
}

function getFilteredCheques() {
  const q = state.searchQuery.trim().toLowerCase();
  let list = state.db.cheques.filter((c) => {
    if (state.chequeFilter === 'due') {
      if (!getDueMeta(c).isDueNow) return false;
    } else if (state.chequeFilter === 'tomorrow') {
      if (c.status !== 'holding' || getDueMeta(c).delta !== 1) return false;
    } else if (state.chequeFilter === 'thisWeek') {
      const d = getDueMeta(c).delta;
      if (c.status !== 'holding' || d < 0 || d > 7) return false;
    } else if (state.chequeFilter === 'nextWeek') {
      const d = getDueMeta(c).delta;
      if (c.status !== 'holding' || d < 8 || d > 14) return false;
    } else if (state.chequeFilter === 'held') {
      if (!((Array.isArray(c.holdHistory) && c.holdHistory.length > 0) || c.originalChequeDate)) return false;
    } else if (state.chequeFilter !== 'all' && c.status !== state.chequeFilter) {
      return false;
    }

    if (q) {
      const cust = getCustomer(c.customerId);
      const qCompact = q.replace(/\s+/g, '');
      const chqFormatted = fmtChequeNo(c.chequeNumber);
      const hay = `${c.chequeNumber} ${chqFormatted} ${c.bank} ${c.branch || ''} ${c.notes || ''} ${cust?.name || ''} ${cust?.phone || ''} ${cust?.business || ''}`.toLowerCase();
      if (!hay.includes(q) && (!qCompact || !hay.replace(/\s+/g, '').includes(qCompact))) return false;
    }
    return true;
  });

  list.sort((a, b) => {
    if (state.chequeSort === 'chequeDateAsc') return (a.chequeDate || '').localeCompare(b.chequeDate || '');
    if (state.chequeSort === 'chequeDateDesc') return (b.chequeDate || '').localeCompare(a.chequeDate || '');
    if (state.chequeSort === 'createdDesc') return (b.createdAt || '').localeCompare(a.createdAt || '');
    if (state.chequeSort === 'amountDesc') return (Number(b.amount) || 0) - (Number(a.amount) || 0);
    return 0;
  });

  return list;
}

function renderChequesTable() {
  const list = getFilteredCheques();
  if (list.length === 0) {
    $('chequesTableWrap').innerHTML = `<div class="empty-state">No cheques match the current filter.</div>`;
    return;
  }

  $('chequesTableWrap').innerHTML = `
    <table>
      <thead>
        <tr>
          <th>${tr('Date', 'දිනය')}</th>
          <th>${tr('Cheque #', 'චෙක් අංකය')}</th>
          <th>${tr('Customer', 'ගනුදෙනුකරු')}</th>
          <th>${tr('Deposit Date', 'තැන්පත් දිනය')}</th>
          <th>${tr('Bank', 'බැංකුව')}</th>
          <th class="num">${tr('Amount (Rs.)', 'මුදල (රු.)')}</th>
          <th>${tr('Returned', 'ආපසු දිනය')}</th>
          <th>${tr('Status', 'තත්ත්වය')}</th>
          <th class="num">${tr('Actions', 'ක්‍රියා')}</th>
        </tr>
      </thead>
      <tbody>
        ${list.map((c) => {
          const cust = getCustomer(c.customerId);
          const stats = getCustomerStats(c.customerId);
          const dueMeta = getDueMeta(c);
          let dueChip = '';
          if (c.status === 'holding') {
            const cls = dueMeta.isOverdue ? 'chip-overdue' : dueMeta.isDueToday ? 'chip-due-today' : 'chip-upcoming';
            dueChip = `<span class="chip ${cls}">${esc(dueMeta.label)}</span>`;
          }

          let actionBtns = '';
          if (c.status === 'holding') {
            if (dueMeta.isDueNow) {
              actionBtns += `<button class="btn btn-xs btn-primary" data-action="deposit" data-id="${esc(c.id)}">Deposit</button>`;
            } else {
              actionBtns += `<button class="btn btn-xs btn-outline" disabled title="Can only deposit on or after ${esc(c.chequeDate)}">Wait</button>`;
            }
            actionBtns += `<button class="btn btn-xs btn-warning" data-action="hold" data-id="${esc(c.id)}">Hold Cheq</button>`;
          } else if (c.status === 'deposited') {
            actionBtns += `<button class="btn btn-xs btn-success" data-action="clear" data-id="${esc(c.id)}">Cleared</button>`;
            actionBtns += `<button class="btn btn-xs btn-danger" data-action="return" data-id="${esc(c.id)}">Returned</button>`;
          } else if (c.status === 'cleared') {
            actionBtns += `<button class="btn btn-xs btn-danger" data-action="return" data-id="${esc(c.id)}">Returned</button>`;
          } else if (c.status === 'returned') {
            const rec = getChequeRecoveryStats(c);
            if (!rec.settled) {
              actionBtns += `<button class="btn btn-xs btn-success" data-action="recover" data-id="${esc(c.id)}">Recover</button>`;
            }
          }
          actionBtns += `<button class="btn btn-xs btn-outline" data-action="receipt" data-id="${esc(c.id)}">Receipt</button>`;
          actionBtns += `<button class="btn btn-xs btn-outline" data-action="edit-cheque" data-id="${esc(c.id)}">Edit</button>`;
          actionBtns += `<button class="btn btn-xs btn-danger-outline" data-action="delete-cheque" data-id="${esc(c.id)}">✕</button>`;

          return `
            <tr>
              <td class="col-date">${esc(c.dealDate)}</td>
              <td>
                <button class="link-entity" data-action="view-cheque" data-id="${esc(c.id)}">#${esc(fmtChequeNo(c.chequeNumber))}</button>
                <div style="margin-top:2px;">${getHoldBadgeHtml(c)}</div>
              </td>
              <td>
                <button class="link-entity" data-action="view-customer" data-id="${esc(c.customerId)}">${esc(cust?.name || 'Unknown')}</button>
                <div style="margin-top:2px;">${getRiskChipHtml(stats)} <span class="text-muted" style="font-size:11px;">${esc(cust?.phone || '')}</span></div>
              </td>
              <td class="col-date">
                <strong>${esc(c.chequeDate)}</strong>
                ${c.originalChequeDate ? `<div class="text-muted" style="font-size:11px;">Orig: ${esc(c.originalChequeDate)}</div>` : ''}
                <div style="margin-top:2px;">${dueChip}</div>
              </td>
              <td>
                <strong>${esc(c.bank)}</strong>
                ${c.branch ? `<div class="text-muted" style="font-size:11.5px;">${esc(c.branch)}</div>` : ''}
              </td>
              <td class="num">
                <strong>${fmtMoney(c.amount)}</strong>
                <div class="text-muted" style="font-size:11px;line-height:1.25;">Cash: ${fmtShortMoney(c.cashGiven)} · Fee: ${fmtShortMoney(c.feeAmount)}<br/>(${Number(c.ratePercent || 0).toFixed(2)}%${c.monthlyRatePercent != null ? ` · ${Number(c.monthlyRatePercent).toFixed(1)}%/mo` : ''})</div>
              </td>
              <td class="col-date">${getReturnedDateCellHtml(c)}</td>
              <td>${getStatusChipHtml(c)}</td>
              <td class="num"><div class="action-group">${actionBtns}</div></td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;
}

function renderReturnsView() {
  const allReturned = state.db.cheques.filter((c) => c.status === 'returned');
  let totalBounced = 0;
  let totalCharges = 0;
  let totalRecovered = 0;
  let totalRemaining = 0;

  for (const c of allReturned) {
    const rec = getChequeRecoveryStats(c);
    totalBounced += Number(c.amount) || 0;
    totalCharges += Number(c.returnCharge) || 0;
    totalRecovered += rec.recovered;
    totalRemaining += rec.remaining;
  }

  $('returnsKpis').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Total Returned Cheques</div>
      <div class="kpi-value">${allReturned.length}</div>
      <div class="kpi-sub">Face value: ${fmtShortMoney(totalBounced)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Return Charges Added</div>
      <div class="kpi-value">${fmtShortMoney(totalCharges)}</div>
      <div class="kpi-sub">Total claim: ${fmtShortMoney(totalBounced + totalCharges)}</div>
    </div>
    <div class="kpi-card kpi-success">
      <div class="kpi-label">Total Recovered</div>
      <div class="kpi-value text-green">${fmtShortMoney(totalRecovered)}</div>
      <div class="kpi-sub">Collected from customers</div>
    </div>
    <div class="kpi-card ${totalRemaining > 0.01 ? 'kpi-danger' : ''}">
      <div class="kpi-label">Outstanding Balance</div>
      <div class="kpi-value ${totalRemaining > 0.01 ? 'text-red' : ''}">${fmtShortMoney(totalRemaining)}</div>
      <div class="kpi-sub">Remaining to collect</div>
    </div>
  `;

  const q = state.searchQuery.trim().toLowerCase();
  const filtered = allReturned.filter((c) => {
    const rec = getChequeRecoveryStats(c);
    if (state.returnFilter === 'unpaid' && rec.settled) return false;
    if (state.returnFilter === 'settled' && !rec.settled) return false;
    if (q) {
      const cust = getCustomer(c.customerId);
      const qCompact = q.replace(/\s+/g, '');
      const hay = `${c.chequeNumber} ${fmtChequeNo(c.chequeNumber)} ${c.bank} ${c.returnReason || ''} ${cust?.name || ''} ${cust?.phone || ''}`.toLowerCase();
      if (!hay.includes(q) && (!qCompact || !hay.replace(/\s+/g, '').includes(qCompact))) return false;
    }
    return true;
  }).sort((a, b) => (b.returnDate || '').localeCompare(a.returnDate || ''));

  if (filtered.length === 0) {
    $('returnsListWrap').innerHTML = `<div class="card"><div class="empty-state">No returned cheques in this category.</div></div>`;
    return;
  }

  $('returnsListWrap').innerHTML = filtered.map((c) => {
    const cust = getCustomer(c.customerId);
    const stats = getCustomerStats(c.customerId);
    const rec = getChequeRecoveryStats(c);
    const recoveries = Array.isArray(c.recoveries) ? c.recoveries : [];

    return `
      <div class="return-card ${rec.settled ? 'is-settled' : ''}">
        <div class="return-card-top">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:15px;">Cheque #${esc(fmtChequeNo(c.chequeNumber))} · ${esc(c.bank)}</strong>
              ${getRiskChipHtml(stats)}
              ${rec.settled ? '<span class="chip chip-settled">Fully Settled</span>' : '<span class="chip chip-returned">Unpaid</span>'}
            </div>
            <div class="text-muted" style="font-size:13px;margin-top:4px;">
              Customer: <button class="link-entity" data-action="view-customer" data-id="${esc(c.customerId)}">${esc(cust?.name || 'Unknown')}</button>
              (${esc(cust?.phone || 'No phone')}) · Returned on <strong>${esc(c.returnDate || '-')}</strong> · Reason: <strong>${esc(c.returnReason || '-')}</strong>
            </div>
            ${c.returnNotes ? `<div class="text-muted" style="font-size:12.5px;margin-top:3px;">Note: ${esc(c.returnNotes)}</div>` : ''}
          </div>
          <div style="text-align:right;">
            <div style="font-size:12px;color:var(--text-muted);">Remaining Balance</div>
            <div class="num ${rec.settled ? 'text-green' : 'text-red'}" style="font-size:20px;font-weight:800;">${fmtMoney(rec.remaining)}</div>
            <div class="action-group mt-8">
              ${!rec.settled ? `<button class="btn btn-sm btn-success" data-action="recover" data-id="${esc(c.id)}">+ Record Payment</button>` : ''}
              <button class="btn btn-sm btn-outline" data-action="toggle-blacklist" data-id="${esc(c.customerId)}">
                ${cust?.blacklisted ? 'Unblacklist' : 'Blacklist Customer'}
              </button>
            </div>
          </div>
        </div>

        <div class="progress-track"><div class="progress-fill" style="width:${rec.pct}%"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-muted);">
          <span>Cheque: ${fmtMoney(c.amount)} + Charge: ${fmtMoney(c.returnCharge || 0)} = Total: <strong>${fmtMoney(rec.totalOwed)}</strong></span>
          <span>Recovered: <strong class="text-green">${fmtMoney(rec.recovered)}</strong> (${rec.pct}%)</span>
        </div>

        ${recoveries.length > 0 ? `
          <div class="recovery-history">
            <strong>Recovery Payments:</strong>
            ${recoveries.map((r) => `
              <div style="margin-top:3px;">• ${esc(r.date)} — <strong class="text-green">${fmtMoney(r.amount)}</strong> via ${esc(r.method)}${r.notes ? ' (' + esc(r.notes) + ')' : ''}</div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

function renderCustomersTable() {
  const q = state.searchQuery.trim().toLowerCase();
  const isSeettu = state.businessMode === 'seettu';
  if ($('customerRiskTabs')) $('customerRiskTabs').classList.toggle('hidden', isSeettu);
  if ($('btnAddCustomerTop')) {
    $('btnAddCustomerTop').textContent = isSeettu
      ? tr('+ Add Seettu Member', '+ සීට්ටු සාමාජිකයෙක් එක් කරන්න')
      : tr('+ Add Customer', '+ ගනුදෙනුකරුවෙක් එක් කරන්න');
  }

  if (isSeettu) {
    const sList = (state.db.seettuCustomers || [])
      .map((cust) => ({ cust, ms: getSeettuMemberStats(cust.id) }))
      .filter(({ cust }) => {
        if (!q) return true;
        const hay = `${cust.name} ${cust.phone || ''} ${cust.nic || ''} ${cust.business || ''} ${cust.address || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => b.ms.unpaidDue - a.ms.unpaidDue || a.cust.name.localeCompare(b.cust.name));

    if (sList.length === 0) {
      $('customersTableWrap').innerHTML = `<div class="empty-state">${tr('No Seettu members yet. Click + Add Seettu Member or add members inside a Seettu group.', 'තවම සීට්ටු සාමාජිකයන් නැත. + සීට්ටු සාමාජිකයෙක් එක් කරන්න click කරන්න.')}</div>`;
      return;
    }

    $('customersTableWrap').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>${tr('Seettu Member', 'සීට්ටු සාමාජිකයා')}</th>
            <th>${tr('Phone & NIC', 'දුරකථන / ජා.හැ.අ')}</th>
            <th class="num">${tr('Seettu Groups', 'සීට්ටු ගණන')}</th>
            <th class="num">${tr('Won Rounds', 'දිනූ වට')}</th>
            <th class="num">${tr('Unpaid Warikaya', 'නොගෙවූ වාරික')}</th>
            <th class="num">${tr('Actions', 'ක්‍රියා')}</th>
          </tr>
        </thead>
        <tbody>
          ${sList.map(({ cust, ms }) => `
            <tr>
              <td>
                <button class="link-entity" data-action="view-customer" data-id="${esc(cust.id)}">${esc(cust.name)}</button>
                ${cust.business ? `<div class="text-muted" style="font-size:12px;">${esc(cust.business)}</div>` : ''}
              </td>
              <td>
                <div>${esc(cust.phone || '—')}</div>
                ${cust.nic ? `<div class="text-muted" style="font-size:11.5px;">NIC: ${esc(cust.nic)}</div>` : ''}
              </td>
              <td class="num">${ms.groupCount}</td>
              <td class="num text-green">${ms.wonCount}</td>
              <td class="num ${ms.unpaidDue > 0 ? 'text-red' : ''}">${fmtShortMoney(ms.unpaidDue)}</td>
              <td class="num">
                <div class="action-group">
                  <button class="btn btn-xs btn-outline" data-action="view-customer" data-id="${esc(cust.id)}">Profile</button>
                  <button class="btn btn-xs btn-outline" data-action="edit-customer" data-id="${esc(cust.id)}">Edit</button>
                  <button class="btn btn-xs btn-danger-outline" data-action="delete-customer" data-id="${esc(cust.id)}">${tr('Delete', 'මකන්න')}</button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    return;
  }

  const list = state.db.customers
    .map((cust) => ({ cust, stats: getCustomerStats(cust.id) }))
    .filter(({ cust, stats }) => {
      if (state.customerRiskFilter !== 'all' && stats.risk !== state.customerRiskFilter) return false;
      if (q) {
        const hay = `${cust.name} ${cust.phone} ${cust.nic || ''} ${cust.business || ''} ${cust.address || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.stats.unpaidBalance - a.stats.unpaidBalance || b.stats.totalVolume - a.stats.totalVolume);

  if (list.length === 0) {
    $('customersTableWrap').innerHTML = `<div class="empty-state">No customers found. Add one with <strong>+ Add Customer</strong> or during a New Cheque Deal.</div>`;
    return;
  }

  $('customersTableWrap').innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Customer</th>
          <th>Phone &amp; NIC</th>
          <th class="num">Cheques</th>
          <th class="num">Returned</th>
          <th class="num">Total Volume</th>
          <th class="num">Profit Earned</th>
          <th class="num">Unpaid Return</th>
          <th>Risk Status</th>
          <th class="num">Actions</th>
        </tr>
      </thead>
      <tbody>
        ${list.map(({ cust, stats }) => `
          <tr>
            <td>
              <button class="link-entity" data-action="view-customer" data-id="${esc(cust.id)}">${esc(cust.name)}</button>
              ${cust.business ? `<div class="text-muted" style="font-size:12px;">${esc(cust.business)}</div>` : ''}
            </td>
            <td>
              <div>${esc(cust.phone)}</div>
              ${cust.nic ? `<div class="text-muted" style="font-size:11.5px;">NIC: ${esc(cust.nic)}</div>` : ''}
            </td>
            <td class="num">${stats.totalCheques}</td>
            <td class="num ${stats.returnedCount > 0 ? 'text-red' : ''}"><strong>${stats.returnedCount}</strong></td>
            <td class="num">${fmtShortMoney(stats.totalVolume)}</td>
            <td class="num text-green">${fmtShortMoney(stats.totalFee)}</td>
            <td class="num ${stats.unpaidBalance > 0 ? 'text-red' : ''}"><strong>${fmtShortMoney(stats.unpaidBalance)}</strong></td>
            <td>${getRiskChipHtml(stats)}</td>
            <td class="num">
              <div class="action-group">
                <button class="btn btn-xs btn-outline" data-action="view-customer" data-id="${esc(cust.id)}">Profile</button>
                <button class="btn btn-xs btn-outline" data-action="edit-customer" data-id="${esc(cust.id)}">Edit</button>
                <button class="btn btn-xs btn-danger-outline" data-action="delete-customer" data-id="${esc(cust.id)}">${tr('Delete', 'මකන්න')}</button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function hasEnteredRealData() {
  const realCust = (state.db.customers || []).some((c) => !String(c.id || '').startsWith('cust_demo'));
  const realSeettuCust = (state.db.seettuCustomers || []).some((c) => {
    const id = String(c.id || '');
    return !id.startsWith('scust_demo') && !id.startsWith('scust_cust_demo');
  });
  const realCheque = (state.db.cheques || []).some((c) => !String(c.id || '').startsWith('chq_demo'));
  const realSeettu = (state.db.seettuGroups || []).some((g) => !String(g.id || '').startsWith('st_demo'));
  return realCust || realSeettuCust || realCheque || realSeettu;
}

async function renderSettingsView() {
  $('inputBusinessName').value = state.db.settings.businessName || '';
  $('inputDefaultRate').value = state.db.settings.defaultRatePercent ?? 3;
  $('inputReminderTime').value = state.db.settings.depositReminderTime || '09:00';
  if ($('secAccountEmail')) $('secAccountEmail').value = currentAuthUser?.email || '';
  if ($('secNewPin')) $('secNewPin').value = '';
  if ($('secConfirmPin')) $('secConfirmPin').value = '';
  if ($('btnLoadSampleData')) {
    $('btnLoadSampleData').classList.toggle('hidden', hasEnteredRealData());
  }

  try {
    const res = await fetch('/api/reminder-task', { cache: 'no-store' });
    if (res.ok) {
      const info = await res.json();
      $('chkWindowsReminder').checked = !!info.enabled;
      if (info.time) $('inputReminderTime').value = info.time;
      $('reminderTaskStatus').textContent = info.enabled
        ? `Active: Windows will pop up an alert daily at ${info.time} and on logon if cheques are due.`
        : 'Not scheduled yet. Check the box above and click "Save Windows Schedule".';
    } else {
      $('reminderTaskStatus').textContent = tr('Click "Enable Browser Notifications" above for due-cheque alerts on this device.', 'මෙම උපාංගයේ දැනුම්දීම් ලබාගැනීමට ඉහත Browser Notifications සක්‍රීය කරන්න.');
    }
  } catch {
    $('reminderTaskStatus').textContent = tr('Click "Enable Browser Notifications" above for due-cheque alerts on this device.', 'මෙම උපාංගයේ දැනුම්දීම් ලබාගැනීමට ඉහත Browser Notifications සක්‍රීය කරන්න.');
  }

  try {
    const res = await fetch('/api/backups', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (!data.backups || data.backups.length === 0) {
        $('backupFilesList').textContent = 'Backups are created automatically whenever you save changes.';
      } else {
        $('backupFilesList').innerHTML = data.backups.map((b) =>
          `<div>• <strong>${esc(b.name)}</strong> (${Math.round(b.size / 1024)} KB · ${esc(b.modified)})</div>`
        ).join('');
      }
    } else {
      $('backupFilesList').textContent = tr('Auto-synced to your private Supabase Cloud account.', 'ඔබේ පුද්ගලික Supabase Cloud ගිණුමට ස්වයංක්‍රීයව සුරැකේ.');
    }
  } catch {
    $('backupFilesList').textContent = tr('Auto-synced to your private Supabase Cloud account.', 'ඔබේ පුද්ගලික Supabase Cloud ගිණුමට ස්වයංක්‍රීයව සුරැකේ.');
  }
}

/* ---------------- Modals & Actions ---------------- */
function openModal(id) {
  $(id).classList.remove('hidden');
  applyTableMobileLabels();
}
function closeModal(id) { $(id).classList.add('hidden'); }

function populateCustomerDropdown(selectedId = '') {
  const sel = $('chequeCustomerSelect');
  const sorted = [...state.db.customers].sort((a, b) => a.name.localeCompare(b.name));
  sel.innerHTML = `<option value="">-- Choose a customer --</option>` + sorted.map((c) => {
    const st = getCustomerStats(c.id);
    const tag = st.risk === 'trusted' ? '' : ` [${st.riskLabel.toUpperCase()}]`;
    return `<option value="${esc(c.id)}">${esc(c.name)} (${esc(c.phone)})${esc(tag)}</option>`;
  }).join('');
  if (selectedId) sel.value = selectedId;
  updateCustomerRiskWarning();
}

function updateCustomerRiskWarning() {
  const warnEl = $('chequeCustomerRiskWarning');
  const custId = $('chequeCustomerSelect').value;
  if (!custId || state.quickCustomerOpen) {
    warnEl.classList.add('hidden');
    return;
  }
  const st = getCustomerStats(custId);
  if (st.risk === 'blacklisted') {
    warnEl.innerHTML = `⛔ BLACKLISTED CUSTOMER! ${st.returnedCount} returned cheque(s), unpaid balance: ${fmtMoney(st.unpaidBalance)}. Proceed with extreme caution.`;
    warnEl.classList.remove('hidden');
  } else if (st.risk === 'high') {
    warnEl.innerHTML = `⚠️ HIGH RISK CUSTOMER: ${st.returnedCount} returned cheque(s). Current unpaid balance: ${fmtMoney(st.unpaidBalance)}.`;
    warnEl.classList.remove('hidden');
  } else if (st.risk === 'watch') {
    warnEl.innerHTML = `⚠️ WATCH LIST: This customer had 1 returned cheque previously (now settled).`;
    warnEl.classList.remove('hidden');
  } else {
    warnEl.classList.add('hidden');
  }
}

function setQuickCustomerMode(open) {
  state.quickCustomerOpen = open;
  $('selectCustomerBlock').classList.toggle('hidden', open);
  $('quickCustomerBlock').classList.toggle('hidden', !open);
  $('chequeCustomerSelect').required = !open;
  $('qcName').required = open;
  $('qcPhone').required = open;
  $('btnToggleQuickCustomer').textContent = open ? '← Select Existing' : '+ New Customer';
  updateCustomerRiskWarning();
}

function updateModePillUI(mode) {
  state.discountMode = mode;
  document.querySelectorAll('#discountModePills .mode-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
}

function setDiscountMode(mode) {
  updateModePillUI(mode);
  const defRate = state.db.settings.defaultRatePercent ?? 3;
  $('chequeRatePercent').readOnly = false;
  $('chequeCashGiven').readOnly = false;

  const isModalOpen = !$('modalCheque').classList.contains('hidden');
  if (mode === 'flat3') {
    $('chequeRatePercent').value = defRate;
  } else if (mode === 'flat4') {
    $('chequeRatePercent').value = 4;
  } else if (mode === 'customPct' && isModalOpen) {
    $('chequeRatePercent').focus();
    $('chequeRatePercent').select();
  } else if (mode === 'manualCash' && isModalOpen) {
    $('chequeCashGiven').focus();
    $('chequeCashGiven').select();
  }
  recalcChequeMath();
}

function recalcChequeMath() {
  const amount = Math.max(0, Number($('chequeAmount').value) || 0);
  const rawRate = $('chequeRatePercent').value.trim();
  const hasRate = rawRate !== '';
  const rawDays = diffDays($('chequeDealDate').value, $('chequeDate').value);
  const days = Math.max(0, rawDays);
  let monthlyRate = hasRate ? Math.max(0, Number(rawRate) || 0) : 0;
  let cash = Math.max(0, Number($('chequeCashGiven').value) || 0);
  let fee = 0;
  let effectiveRate = 0;
  let perDayFee = 0;

  if (state.discountMode === 'manualCash') {
    if (cash > amount) cash = amount;
    fee = Math.max(0, amount - cash);
    effectiveRate = amount > 0 ? (fee / amount) * 100 : 0;
    monthlyRate = amount > 0 && days > 0 ? effectiveRate * (30 / days) : effectiveRate;
    perDayFee = days > 0 ? fee / days : 0;
    $('chequeRatePercent').value = $('chequeCashGiven').value.trim() !== '' ? monthlyRate.toFixed(2) : '';
  } else if (hasRate && amount > 0) {
    const calc = calcDailyChequeInterest(amount, monthlyRate, days);
    fee = calc.fee;
    cash = calc.cash;
    effectiveRate = calc.effectiveRate;
    perDayFee = calc.perDayFee;
    $('chequeCashGiven').value = cash.toFixed(2);
  } else {
    cash = 0;
    fee = 0;
    effectiveRate = 0;
    perDayFee = 0;
    $('chequeCashGiven').value = '';
  }

  $('calcFaceVal').textContent = fmtMoney(amount);
  $('calcFeeVal').textContent = hasRate || state.discountMode === 'manualCash'
    ? `${fmtMoney(fee)} (${effectiveRate.toFixed(2)}%)`
    : 'Enter monthly %';
  const breakdownEl = $('calcFeeBreakdown');
  if (breakdownEl) {
    if (hasRate || state.discountMode === 'manualCash') {
      breakdownEl.textContent = days > 0
        ? `${monthlyRate.toFixed(2)}%/mo ÷ 30 × ${days}d (${fmtMoney(perDayFee)}/day)`
        : '0 holding days (Rs. 0 daily fee)';
    } else {
      breakdownEl.textContent = days > 0
        ? `Daily basis: Monthly % ÷ 30 × ${days} day(s)`
        : 'Monthly % ÷ 30 × holding days';
    }
  }
  $('calcCashVal').textContent = fmtMoney(cash);

  $('chequeDaysDisplay').textContent = rawDays >= 0 ? `${days} day(s)` : `${Math.abs(rawDays)} day(s) before`;
}

function renderChequeBatchBox() {
  const box = $('chequeBatchBox');
  const listEl = $('chequeBatchList');
  const totalsEl = $('chequeBatchTotals');
  const titleEl = $('chequeBatchTitle');
  const saveBtn = $('btnSaveCheque');
  if (!box || !listEl || !totalsEl) return;

  const q = state.queuedCheques || [];
  box.classList.toggle('hidden', q.length === 0);
  if (titleEl) titleEl.textContent = `Cheques Ready in This Deal (${q.length})`;
  if (saveBtn && !$('chequeEditId')?.value) {
    saveBtn.textContent = q.length > 0 ? `Save Batch (${q.length}+) & Receipt 🧾` : 'Save & Print Receipt 🧾';
  }
  if (q.length === 0) {
    listEl.innerHTML = '';
    totalsEl.innerHTML = '';
    return;
  }

  let totalFace = 0;
  let totalFee = 0;
  let totalCash = 0;
  listEl.innerHTML = q.map((item, idx) => {
    totalFace += item.amount;
    totalFee += item.feeAmount;
    totalCash += item.cashGiven;
    return `
      <div class="batch-item-row">
        <div class="batch-item-meta">
          <strong>#${esc(item.chequeNumber)} · ${esc(item.bank)}${item.branch ? ` (${esc(item.branch)})` : ''}</strong>
          <span class="text-muted">Deposit: ${esc(item.chequeDate)} (${item.holdingDays}d) · Rate: ${item.monthlyRatePercent.toFixed(2)}%/mo</span>
        </div>
        <div class="batch-item-nums">
          <span>Amt: <strong>${fmtShortMoney(item.amount)}</strong></span>
          <span class="text-green">Cash: <strong>${fmtShortMoney(item.cashGiven)}</strong></span>
          <button type="button" class="btn btn-danger-outline btn-xs" data-remove-batch="${idx}" title="Remove from batch">×</button>
        </div>
      </div>
    `;
  }).join('');

  totalsEl.innerHTML = `
    <span>Total Face: <strong>${fmtMoney(totalFace)}</strong></span>
    <span class="text-green">Total Fee: <strong>${fmtMoney(totalFee)}</strong></span>
    <span>Batch Cash to Pay: <strong style="font-size:14px;color:var(--primary);">${fmtMoney(totalCash)}</strong></span>
  `;
}

function hasPartialChequeInputs() {
  const num = ($('chequeNumber')?.value || '').trim();
  const amt = ($('chequeAmount')?.value || '').trim();
  return !!(num || amt);
}

function readCurrentChequeDraft() {
  const chequeNumber = fmtChequeNo($('chequeNumber').value);
  const bank = $('chequeBank').value;
  const branch = $('chequeBranch').value.trim();
  const dealDate = $('chequeDealDate').value;
  const chequeDate = $('chequeDate').value;
  const amount = Number($('chequeAmount').value) || 0;
  const cashGiven = Number($('chequeCashGiven').value) || 0;

  if (!chequeNumber) {
    showToast('Please enter the Cheque Number.', 'error');
    $('chequeNumber')?.focus();
    return null;
  }
  if (!bank) {
    showToast('Please select the Issuing Bank.', 'error');
    $('chequeBank')?.focus();
    return null;
  }
  if (!dealDate || !chequeDate) {
    showToast('Please enter Cash Given Date and Cheque Date.', 'error');
    return null;
  }
  if (amount <= 0) {
    showToast('Please enter Cheque Face Value (Rs.).', 'error');
    $('chequeAmount')?.focus();
    return null;
  }
  if ($('chequeRatePercent').value.trim() === '' && $('chequeCashGiven').value.trim() === '') {
    showToast('Please enter Monthly Rate (%) or Cash Paid.', 'error');
    $('chequeRatePercent')?.focus();
    return null;
  }

  const holdingDays = getChequeHoldingDays(dealDate, chequeDate);
  const feeAmount = Math.max(0, amount - cashGiven);
  const ratePercent = amount > 0 ? (feeAmount / amount) * 100 : 0;
  const rawMonthlyRate = $('chequeRatePercent').value.trim();
  const monthlyRatePercent = rawMonthlyRate !== ''
    ? Math.max(0, Number(rawMonthlyRate) || 0)
    : (holdingDays > 0 ? ratePercent * (30 / holdingDays) : ratePercent);

  return {
    chequeNumber,
    bank,
    branch,
    dealDate,
    chequeDate,
    holdingDays,
    amount,
    monthlyRatePercent: Number(monthlyRatePercent.toFixed(4)),
    ratePercent: Number(ratePercent.toFixed(4)),
    feeAmount: Number(feeAmount.toFixed(2)),
    cashGiven: Number(cashGiven.toFixed(2)),
    discountMode: state.discountMode,
    notes: $('chequeNotes').value.trim()
  };
}

function queueCurrentChequeToBatch() {
  const draft = readCurrentChequeDraft();
  if (!draft) return;
  state.queuedCheques.push(draft);
  renderChequeBatchBox();

  // Keep customer, dealDate, bank, branch, and rate for fast multi-cheque entry
  $('chequeNumber').value = '';
  $('chequeAmount').value = '';
  if (state.discountMode === 'manualCash') {
    $('chequeCashGiven').value = '';
    $('chequeRatePercent').value = '';
  }
  $('chequeNotes').value = '';
  recalcChequeMath();
  $('chequeNumber')?.focus();
  showToast(`Cheque #${draft.chequeNumber} added (${state.queuedCheques.length} in deal). Enter next cheque or Save.`, 'success');
}

function openNewChequeModal(editId = null) {
  $('formCheque').reset();
  $('chequeEditId').value = editId || '';
  state.queuedCheques = [];
  setQuickCustomerMode(false);
  const isEdit = !!editId;
  if ($('chequeBatchActions')) $('chequeBatchActions').classList.toggle('hidden', isEdit);
  if ($('btnSaveChequeNoReceipt')) $('btnSaveChequeNoReceipt').classList.toggle('hidden', isEdit);
  if ($('btnSaveCheque')) $('btnSaveCheque').textContent = isEdit ? 'Save Changes' : 'Save & Print Receipt 🧾';
  renderChequeBatchBox();

  if (editId) {
    const c = state.db.cheques.find((x) => x.id === editId);
    if (!c) return;
    $('modalChequeTitle').textContent = `Edit Cheque #${fmtChequeNo(c.chequeNumber)}`;
    populateCustomerDropdown(c.customerId);
    $('chequeNumber').value = fmtChequeNo(c.chequeNumber);
    $('chequeBank').value = c.bank;
    $('chequeBranch').value = c.branch || '';
    $('chequeDealDate').value = c.dealDate || todayIso();
    $('chequeDate').value = c.chequeDate;
    $('chequeAmount').value = c.amount;
    $('chequeCashGiven').value = c.cashGiven;
    $('chequeNotes').value = c.notes || '';
    if (c.monthlyRatePercent != null) {
      $('chequeRatePercent').value = c.monthlyRatePercent;
      setDiscountMode(c.discountMode || 'customPct');
    } else {
      const days = getChequeHoldingDays(c.dealDate || todayIso(), c.chequeDate);
      const eff = Number(c.ratePercent || 0);
      $('chequeRatePercent').value = days > 0 ? ((eff * 30) / days).toFixed(2) : eff;
      // Preserve legacy flat-rate deals without silently altering cashGiven unless user edits rate/date
      updateModePillUI('manualCash');
    }
  } else {
    $('modalChequeTitle').textContent = 'New PD Cheque Deal';
    populateCustomerDropdown();
    if (state.db.customers.length === 0) setQuickCustomerMode(true);
    const today = todayIso();
    $('chequeDealDate').value = today;
    $('chequeDate').value = addDaysIso(today, 30);
    $('chequeRatePercent').value = '';
    setDiscountMode('customPct');
  }

  recalcChequeMath();
  openModal('modalCheque');
}

async function quickDepositChequeMobile(chequeId) {
  const c = state.db.cheques.find((x) => x.id === chequeId);
  if (!c) return;
  if (!getDueMeta(c).isDueNow) {
    showToast(`Cannot deposit before cheque date (${c.chequeDate}).`, 'error');
    return;
  }
  c.status = 'deposited';
  c.depositDate = todayIso();
  c.depositBankAccount = c.depositBankAccount || '';
  c.depositSlipNo = c.depositSlipNo || '';
  await saveDb();
  renderAll();
  showToast(tr(`Cheque #${fmtChequeNo(c.chequeNumber)} marked Deposited!`, `චෙක් #${fmtChequeNo(c.chequeNumber)} තැන්පත් කළා!`), 'success');
}

function openDepositModal(chequeId) {
  const c = state.db.cheques.find((x) => x.id === chequeId);
  if (!c) return;
  if (!getDueMeta(c).isDueNow) {
    showToast(`Cannot deposit before cheque date (${c.chequeDate}).`, 'error');
    return;
  }
  const cust = getCustomer(c.customerId);
  $('depositChequeId').value = c.id;
  $('depositDate').value = todayIso();
  $('depositBankAccount').value = '';
  $('depositSlipNo').value = '';
  $('depositChequeSummary').innerHTML = `
    <strong>Cheque #${esc(fmtChequeNo(c.chequeNumber))}</strong> (${esc(c.bank)})<br/>
    Customer: ${esc(cust?.name || 'Unknown')} · Amount: <strong>${fmtMoney(c.amount)}</strong>
  `;
  openModal('modalDeposit');
}

function updateHoldDailyHint() {
  const hint = $('holdDailyHint');
  if (!hint) return;
  const c = state.db.cheques.find((x) => x.id === $('holdChequeId').value);
  const newDate = $('holdNewDate').value;
  if (!c || !newDate) {
    hint.textContent = '';
    return;
  }
  const extraDays = Math.max(0, diffDays(c.chequeDate, newDate));
  const monthlyRate = Number(c.monthlyRatePercent ?? c.ratePercent ?? state.db.settings.defaultRatePercent ?? 3);
  if (extraDays <= 0 || monthlyRate <= 0) {
    hint.textContent = extraDays === 0 ? 'Same date (0 extra days).' : '';
    return;
  }
  const calc = calcDailyChequeInterest(c.amount, monthlyRate, extraDays);
  const suggested = Number(calc.fee.toFixed(2));
  hint.innerHTML = `+${extraDays} extra day(s) @ ${monthlyRate.toFixed(2)}%/mo = <strong>${fmtMoney(suggested)}</strong> <button type="button" class="link-entity" id="btnApplyHoldDaily" style="font-size:12px;">Use ${fmtShortMoney(suggested)}</button>`;
  const applyBtn = $('btnApplyHoldDaily');
  if (applyBtn) {
    applyBtn.onclick = () => { $('holdExtraFee').value = suggested.toFixed(2); };
  }
}

function openHoldModal(chequeId) {
  const c = state.db.cheques.find((x) => x.id === chequeId);
  if (!c) return;
  if (c.status !== 'holding') {
    showToast('Only In Hand cheques can be rescheduled.', 'error');
    return;
  }
  const cust = getCustomer(c.customerId);
  const nextCount = (Array.isArray(c.holdHistory) ? c.holdHistory.length : 0) + 1;
  const origDate = c.originalChequeDate || c.chequeDate;
  $('holdChequeId').value = c.id;
  $('holdNewDate').value = addDaysIso(c.chequeDate > todayIso() ? c.chequeDate : todayIso(), 5);
  $('holdExtraFee').value = 0;
  $('holdReason').value = '';
  $('holdChequeSummary').innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
      <strong>Cheque #${esc(fmtChequeNo(c.chequeNumber))}</strong>
      <span class="chip chip-hold-tag">⏸ ${esc(getHoldOrdinal(nextCount))}</span>
    </div>
    Customer: ${esc(cust?.name || 'Unknown')} · Amount: <strong>${fmtMoney(c.amount)}</strong><br/>
    Current Deposit Date: <strong>${esc(c.chequeDate)}</strong> · Original Date: <strong>${esc(origDate)}</strong>
  `;
  updateHoldDailyHint();
  openModal('modalHold');
}

function openChequeDetail(chequeId) {
  const c = state.db.cheques.find((x) => x.id === chequeId);
  if (!c) return;
  if (state.activeView !== 'cheque-detail') {
    state.previousView = state.activeView;
  }
  state.activeChequeId = chequeId;
  switchView('cheque-detail');
}

function renderChequeDetail() {
  const wrap = $('chequeDetailWrap');
  if (!wrap) return;
  const c = state.db.cheques.find((x) => x.id === state.activeChequeId);
  if (!c) {
    wrap.innerHTML = `<div class="card"><div class="empty-state">Cheque not found. <button class="btn btn-sm btn-primary" data-action="back-from-detail">← Back</button></div></div>`;
    return;
  }

  const cust = getCustomer(c.customerId);
  const stats = getCustomerStats(c.customerId);
  const dueMeta = getDueMeta(c);
  const holds = Array.isArray(c.holdHistory) ? c.holdHistory : [];
  const recoveries = Array.isArray(c.recoveries) ? c.recoveries : [];
  const rec = c.status === 'returned' ? getChequeRecoveryStats(c) : null;

  let dueChip = '';
  if (c.status === 'holding') {
    const cls = dueMeta.isOverdue ? 'chip-overdue' : dueMeta.isDueToday ? 'chip-due-today' : 'chip-upcoming';
    dueChip = `<span class="chip ${cls}">${esc(dueMeta.label)}</span>`;
  }

  let actionBar = '';
  if (c.status === 'holding') {
    if (dueMeta.isDueNow) {
      actionBar += `<button class="btn btn-primary" data-action="deposit" data-id="${esc(c.id)}">🏦 Deposit Now</button>`;
    } else {
      actionBar += `<button class="btn btn-outline" disabled title="Can only deposit on or after ${esc(c.chequeDate)}">🔒 Deposit Locked (${esc(c.chequeDate)})</button>`;
    }
    actionBar += `<button class="btn btn-warning" data-action="hold" data-id="${esc(c.id)}">⏸ Client Request Hold</button>`;
  } else if (c.status === 'deposited') {
    actionBar += `<button class="btn btn-success" data-action="clear" data-id="${esc(c.id)}">✓ Mark Cleared</button>`;
    actionBar += `<button class="btn btn-danger" data-action="return" data-id="${esc(c.id)}">✕ Mark Returned</button>`;
  } else if (c.status === 'cleared') {
    actionBar += `<button class="btn btn-danger" data-action="return" data-id="${esc(c.id)}">✕ Mark Returned</button>`;
  } else if (c.status === 'returned' && rec && !rec.settled) {
    actionBar += `<button class="btn btn-success" data-action="recover" data-id="${esc(c.id)}">💰 Record Recovery</button>`;
  }
  actionBar += `<button class="btn btn-outline" data-action="receipt" data-id="${esc(c.id)}">🖨 Receipt</button>`;
  actionBar += `<button class="btn btn-outline" data-action="edit-cheque" data-id="${esc(c.id)}">✎ Edit Deal</button>`;
  actionBar += `<button class="btn btn-danger-outline" data-action="delete-cheque" data-id="${esc(c.id)}">Delete</button>`;

  wrap.innerHTML = `
    <div class="detail-topbar">
      <div class="detail-title-group">
        <button class="btn btn-outline btn-sm" data-action="back-from-detail">← Back</button>
        <h2 class="detail-heading">Cheque #${esc(fmtChequeNo(c.chequeNumber))}</h2>
        ${getStatusChipHtml(c)}
        ${dueChip}
        ${getHoldBadgeHtml(c)}
      </div>
      <div class="action-group">${actionBar}</div>
    </div>

    <div class="dashboard-grid mt-16">
      <div class="card fin-card">
        <div class="card-header fin-card-header">
          <h3 class="card-title">Cheque &amp; Customer Details</h3>
          ${getRiskChipHtml(stats)}
        </div>
        <div class="card-body">
          <div class="detail-kv-grid">
            <div class="detail-kv"><span>Customer</span><strong><button class="link-entity" data-action="view-customer" data-id="${esc(c.customerId)}">${esc(cust?.name || 'Unknown')}</button></strong></div>
            <div class="detail-kv"><span>Phone</span><strong>${esc(cust?.phone || '—')}</strong></div>
            <div class="detail-kv"><span>Bank &amp; Branch</span><strong>${esc(c.bank)}${c.branch ? ' · ' + esc(c.branch) : ''}</strong></div>
            <div class="detail-kv"><span>Cash Given Date</span><strong>${esc(c.dealDate)}</strong></div>
            <div class="detail-kv">
              <span>Current Deposit Date</span>
              <strong class="${dueMeta.isOverdue ? 'text-red' : dueMeta.isDueToday ? 'text-amber' : ''}">${esc(c.chequeDate)}</strong>
            </div>
            <div class="detail-kv">
              <span>Original 1st Date</span>
              <strong>${esc(c.originalChequeDate || c.chequeDate)}</strong>
            </div>
          </div>
          ${c.notes ? `<div class="info-box mt-12"><strong>Deal Note:</strong> ${esc(c.notes)}</div>` : ''}
        </div>
      </div>

      <div class="card fin-card">
        <div class="card-header fin-card-header">
          <h3 class="card-title">Financial &amp; Profit Summary</h3>
        </div>
        <div class="card-body">
          <div class="detail-kv-grid">
            <div class="detail-kv"><span>Cheque Face Value</span><strong class="num">${fmtMoney(c.amount)}</strong></div>
            <div class="detail-kv"><span>Cash Paid Out</span><strong class="num">${fmtMoney(c.cashGiven)}</strong></div>
            <div class="detail-kv"><span>Deal Rate (Daily Basis)</span><strong>${esc(formatChequeRateLabel(c))}</strong></div>
            <div class="detail-kv"><span>Extra Hold Fees</span><strong class="num text-amber">${fmtMoney(c.extraHoldFee || 0)}</strong></div>
            <div class="detail-kv"><span>Total Fee Profit</span><strong class="num text-green">${fmtMoney(c.feeAmount)}</strong></div>
            <div class="detail-kv"><span>Hold Requests</span><strong>${holds.length > 0 ? esc(getHoldOrdinal(holds.length)) : 'None'}</strong></div>
          </div>
          ${c.status === 'deposited' ? `<div class="info-box mt-12">Deposited on <strong>${esc(c.depositDate || '-')}</strong>${c.depositBankAccount ? ' to ' + esc(c.depositBankAccount) : ''}${c.depositSlipNo ? ' (Ref: ' + esc(c.depositSlipNo) + ')' : ''}</div>` : ''}
          ${c.status === 'cleared' ? `<div class="info-box mt-12" style="background:#ecfdf5;border-color:#a7f3d0;">Cleared on <strong>${esc(c.clearedDate || '-')}</strong></div>` : ''}
        </div>
      </div>
    </div>

    <div class="card fin-card mt-16">
      <div class="card-header fin-card-header">
        <div>
          <h3 class="card-title">Client Hold &amp; Date Change History</h3>
          <p class="card-sub">Every customer hold request is tagged (1st Hold, 2nd Hold, etc.) with original date preserved</p>
        </div>
        ${c.status === 'holding' ? `<button class="btn btn-warning btn-sm" data-action="hold" data-id="${esc(c.id)}">+ Add Hold Date</button>` : ''}
      </div>
      <div class="card-body">
        ${holds.length === 0 ? `<div class="empty-state">No client hold requests yet. Original deposit date is <strong>${esc(c.chequeDate)}</strong>.</div>` : `
          <div class="hold-timeline">
            ${holds.map((h) => `
              <div class="hold-row">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="chip chip-hold-tag">⏸ ${esc(getHoldOrdinal(h.number))}</span>
                  <strong>${esc(h.fromDate)} → ${esc(h.toDate)}</strong>
                  ${Number(h.extraFee) > 0 ? `<span class="chip chip-cleared">+${fmtShortMoney(h.extraFee)} hold fee</span>` : ''}
                </div>
                <div class="text-muted" style="font-size:12.5px;margin-top:4px;">
                  Requested on ${esc(h.requestedAt || '-')} ${h.reason ? '· Reason: ' + esc(h.reason) : ''}
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>

    ${c.status === 'returned' && rec ? `
      <div class="card fin-card mt-16">
        <div class="card-header fin-card-header">
          <div>
            <h3 class="card-title">Return &amp; Recovery Ledger</h3>
            <p class="card-sub">Returned on ${esc(c.returnDate || '-')} · ${esc(c.returnReason || '-')}</p>
          </div>
          ${!rec.settled ? `<button class="btn btn-success btn-sm" data-action="recover" data-id="${esc(c.id)}">+ Record Payment</button>` : ''}
        </div>
        <div class="card-body">
          <div class="progress-track"><div class="progress-fill" style="width:${rec.pct}%"></div></div>
          <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--text-muted);">
            <span>Total Owed: <strong>${fmtMoney(rec.totalOwed)}</strong> (Charge: ${fmtMoney(c.returnCharge || 0)})</span>
            <span>Recovered: <strong class="text-green">${fmtMoney(rec.recovered)}</strong> · Remaining: <strong class="text-red">${fmtMoney(rec.remaining)}</strong></span>
          </div>
          ${recoveries.length > 0 ? `
            <div class="recovery-history">
              ${recoveries.map((r) => `<div>• ${esc(r.date)} — <strong class="text-green">${fmtMoney(r.amount)}</strong> via ${esc(r.method)}${r.notes ? ' (' + esc(r.notes) + ')' : ''}</div>`).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    ` : ''}
  `;
}

function openKpiDetail(kpiType) {
  state.activeKpiType = kpiType || 'portfolio';
  switchView('kpi-detail');
}

function renderKpiChequeRows(cheques) {
  if (cheques.length === 0) {
    return `<div class="empty-state">No cheques in this category.</div>`;
  }
  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Cheque #</th>
            <th>Customer</th>
            <th>Deposit Date</th>
            <th>Bank</th>
            <th class="num">Amount (Rs.)</th>
            <th>Returned</th>
            <th>Status</th>
            <th class="num">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${cheques.map((c) => {
            const cust = getCustomer(c.customerId);
            const stats = getCustomerStats(c.customerId);
            const dueMeta = getDueMeta(c);
            let dueChip = '';
            if (c.status === 'holding') {
              const cls = dueMeta.isOverdue ? 'chip-overdue' : dueMeta.isDueToday ? 'chip-due-today' : 'chip-upcoming';
              dueChip = `<span class="chip ${cls}">${esc(dueMeta.label)}</span>`;
            }
            let btns = `<button class="btn btn-xs btn-outline" data-action="view-cheque" data-id="${esc(c.id)}">Details</button>`;
            if (c.status === 'holding') {
              if (dueMeta.isDueNow) {
                btns += `<button class="btn btn-xs btn-primary" data-action="deposit" data-id="${esc(c.id)}">Deposit</button>`;
              } else {
                btns += `<button class="btn btn-xs btn-outline" disabled title="Can only deposit on or after ${esc(c.chequeDate)}">Wait</button>`;
              }
              btns += `<button class="btn btn-xs btn-warning" data-action="hold" data-id="${esc(c.id)}">Hold</button>`;
            } else if (c.status === 'deposited') {
              btns += `<button class="btn btn-xs btn-success" data-action="clear" data-id="${esc(c.id)}">Cleared</button>`;
              btns += `<button class="btn btn-xs btn-danger" data-action="return" data-id="${esc(c.id)}">Returned</button>`;
            } else if (c.status === 'cleared') {
              btns += `<button class="btn btn-xs btn-danger" data-action="return" data-id="${esc(c.id)}">Returned</button>`;
            } else if (c.status === 'returned' && !getChequeRecoveryStats(c).settled) {
              btns += `<button class="btn btn-xs btn-success" data-action="recover" data-id="${esc(c.id)}">Recover</button>`;
            }
            return `
              <tr>
                <td class="col-date">${esc(c.dealDate)}</td>
                <td>
                  <button class="link-entity" data-action="view-cheque" data-id="${esc(c.id)}">#${esc(fmtChequeNo(c.chequeNumber))}</button>
                  <div style="margin-top:2px;">${getHoldBadgeHtml(c)}</div>
                </td>
                <td>
                  <button class="link-entity" data-action="view-customer" data-id="${esc(c.customerId)}">${esc(cust?.name || 'Unknown')}</button>
                  <div style="margin-top:2px;">${getRiskChipHtml(stats)}</div>
                </td>
                <td class="col-date">
                  <strong>${esc(c.chequeDate)}</strong>
                  ${c.originalChequeDate ? `<div class="text-muted" style="font-size:11px;">Orig: ${esc(c.originalChequeDate)}</div>` : ''}
                  <div style="margin-top:2px;">${dueChip}</div>
                </td>
                <td>${esc(c.bank)}</td>
                <td class="num">
                  <strong>${fmtMoney(c.amount)}</strong>
                  <div class="text-muted" style="font-size:11.5px;">Cash: ${fmtShortMoney(c.cashGiven)} · Fee: ${fmtShortMoney(c.feeAmount)}</div>
                </td>
                <td>${getReturnedDateCellHtml(c)}</td>
                <td>${getStatusChipHtml(c)}</td>
                <td class="num"><div class="action-group">${btns}</div></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderKpiDetail() {
  const wrap = $('kpiDetailWrap');
  if (!wrap) return;
  const type = state.activeKpiType || 'portfolio';
  const cheques = state.db.cheques;
  const today = todayIso();
  const thisMonth = today.slice(0, 7);

  if (type === 'portfolio') {
    const holding = cheques.filter((c) => c.status === 'holding').sort((a, b) => a.chequeDate.localeCompare(b.chequeDate));
    const deposited = cheques.filter((c) => c.status === 'deposited').sort((a, b) => a.chequeDate.localeCompare(b.chequeDate));
    const active = [...holding, ...deposited];
    const holdingVal = holding.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const depositedVal = deposited.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const heldCount = active.filter((c) => Array.isArray(c.holdHistory) && c.holdHistory.length > 0).length;

    wrap.innerHTML = `
      <div class="detail-topbar">
        <div class="detail-title-group">
          <button class="btn btn-outline btn-sm" data-action="back-dashboard">← Back to Dashboard</button>
          <h2 class="detail-heading">Active Cheque Portfolio — Full Details</h2>
        </div>
        <button class="btn btn-primary btn-sm" id="btnKpiNewCheque">+ New Cheque Deal</button>
      </div>
      <div class="kpi-grid mt-16">
        <div class="kpi-card"><div class="kpi-label">Total Active Portfolio</div><div class="kpi-value">${fmtShortMoney(holdingVal + depositedVal)}</div><div class="kpi-sub">${active.length} active cheque(s)</div></div>
        <div class="kpi-card"><div class="kpi-label">In Hand (Before Deposit)</div><div class="kpi-value">${fmtShortMoney(holdingVal)}</div><div class="kpi-sub">${holding.length} cheque(s)</div></div>
        <div class="kpi-card"><div class="kpi-label">Deposited (Awaiting Clear)</div><div class="kpi-value">${fmtShortMoney(depositedVal)}</div><div class="kpi-sub">${deposited.length} cheque(s)</div></div>
        <div class="kpi-card"><div class="kpi-label">Client-Held / Rescheduled</div><div class="kpi-value">${heldCount}</div><div class="kpi-sub">Active cheques with hold tags</div></div>
      </div>
      <div class="card fin-card mt-16">
        <div class="card-header fin-card-header"><h3 class="card-title">All Active Cheques (In Hand &amp; Deposited)</h3></div>
        ${renderKpiChequeRows(active)}
      </div>
    `;
  } else if (type === 'profit') {
    const clearedCheques = cheques.filter((c) => c.status === 'cleared');
    const monthCheques = clearedCheques.filter((c) => (c.clearedDate || c.chequeDate || c.dealDate || '').startsWith(thisMonth));
    const monthFee = monthCheques.reduce((s, c) => s + (Number(c.feeAmount) || 0), 0);
    const totalFee = clearedCheques.reduce((s, c) => s + (Number(c.feeAmount) || 0), 0);
    const pendingFee = cheques
      .filter((c) => c.status === 'holding' || c.status === 'deposited')
      .reduce((s, c) => s + (Number(c.feeAmount) || 0), 0);
    const extraHoldFees = clearedCheques.reduce((s, c) => s + (Number(c.extraHoldFee) || 0), 0);
    const totalVol = clearedCheques.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const avgRate = totalVol > 0 ? (totalFee / totalVol) * 100 : 0;

    const monthMap = {};
    for (const c of clearedCheques) {
      const m = (c.clearedDate || c.chequeDate || c.dealDate || '').slice(0, 7) || 'Unknown';
      if (!monthMap[m]) monthMap[m] = { count: 0, vol: 0, cash: 0, fee: 0 };
      monthMap[m].count++;
      monthMap[m].vol += Number(c.amount) || 0;
      monthMap[m].cash += Number(c.cashGiven) || 0;
      monthMap[m].fee += Number(c.feeAmount) || 0;
    }
    const monthRows = Object.entries(monthMap).sort((a, b) => b[0].localeCompare(a[0]));
    const sorted = [...clearedCheques].sort((a, b) => (b.clearedDate || b.dealDate || '').localeCompare(a.clearedDate || a.dealDate || ''));

    wrap.innerHTML = `
      <div class="detail-topbar">
        <div class="detail-title-group">
          <button class="btn btn-outline btn-sm" data-action="back-dashboard">← Back to Dashboard</button>
          <h2 class="detail-heading">Cleared Profit &amp; Fees — Full Details</h2>
        </div>
      </div>
      <div class="kpi-grid mt-16">
        <div class="kpi-card"><div class="kpi-label">This Month Cleared Profit</div><div class="kpi-value text-green">${fmtShortMoney(monthFee)}</div><div class="kpi-sub">${monthCheques.length} cleared cheque(s) in ${esc(thisMonth)}</div></div>
        <div class="kpi-card"><div class="kpi-label">All-Time Cleared Profit</div><div class="kpi-value text-green">${fmtShortMoney(totalFee)}</div><div class="kpi-sub">Avg realized rate: ${avgRate.toFixed(2)}%</div></div>
        <div class="kpi-card"><div class="kpi-label">Pending Clearance Fee</div><div class="kpi-value text-amber">${fmtShortMoney(pendingFee)}</div><div class="kpi-sub">Realized only after cheque clears</div></div>
        <div class="kpi-card"><div class="kpi-label">Cleared Hold Fees</div><div class="kpi-value">${fmtShortMoney(extraHoldFees)}</div><div class="kpi-sub">Extra fees from cleared holds</div></div>
      </div>
      <div class="card fin-card mt-16">
        <div class="card-header fin-card-header"><h3 class="card-title">Monthly Realized Profit Breakdown (Cleared Only)</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Month</th><th class="num">Cleared</th><th class="num">Face Value</th><th class="num">Cash Paid Out</th><th class="num">Realized Profit</th></tr></thead>
            <tbody>
              ${monthRows.length === 0 ? '<tr><td colspan="5" class="empty-state">No cleared cheques yet — profit appears after cheques clear.</td></tr>' : monthRows.map(([m, d]) => `<tr><td><strong>${esc(m)}</strong></td><td class="num">${d.count}</td><td class="num">${fmtMoney(d.vol)}</td><td class="num">${fmtMoney(d.cash)}</td><td class="num text-green"><strong>${fmtMoney(d.fee)}</strong></td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
      <div class="card fin-card mt-16">
        <div class="card-header fin-card-header"><h3 class="card-title">Cleared Cheques Profit Ledger</h3></div>
        ${renderKpiChequeRows(sorted)}
      </div>
    `;
  } else if (type === 'due') {
    const dueCheques = cheques.filter((c) => getDueMeta(c).isDueNow).sort((a, b) => a.chequeDate.localeCompare(b.chequeDate));
    const depositedToday = cheques
      .filter((c) => c.status === 'deposited' && (c.depositDate || today) === today)
      .sort((a, b) => a.chequeDate.localeCompare(b.chequeDate));
    const overdue = dueCheques.filter((c) => getDueMeta(c).isOverdue);
    const dueToday = dueCheques.filter((c) => getDueMeta(c).isDueToday);
    const overVal = overdue.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const todayVal = dueToday.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const depTodayVal = depositedToday.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const unpaidRet = cheques.filter((c) => c.status === 'returned' && !getChequeRecoveryStats(c).settled);
    const unpaidRetVal = unpaidRet.reduce((s, c) => s + getChequeRecoveryStats(c).remaining, 0);

    wrap.innerHTML = `
      <div class="detail-topbar">
        <div class="detail-title-group">
          <button class="btn btn-outline btn-sm" data-action="back-dashboard">← Back to Dashboard</button>
          <h2 class="detail-heading">Due &amp; Today's Deposits — Full Details</h2>
        </div>
      </div>
      <div class="kpi-grid mt-16">
        <div class="kpi-card"><div class="kpi-label">Ready to Deposit Now</div><div class="kpi-value">${fmtShortMoney(overVal + todayVal)}</div><div class="kpi-sub">${dueCheques.length} cheque(s) pending deposit</div></div>
        <div class="kpi-card"><div class="kpi-label">Overdue Deposits</div><div class="kpi-value text-red">${overdue.length} (${fmtShortMoney(overVal)})</div><div class="kpi-sub">Past deposit date</div></div>
        <div class="kpi-card"><div class="kpi-label">Deposited Today (EOD Clear)</div><div class="kpi-value text-green">${depositedToday.length} (${fmtShortMoney(depTodayVal)})</div><div class="kpi-sub">Auto-clears at end of day if not returned</div></div>
        <div class="kpi-card" style="cursor:pointer;" data-action="view-kpi" data-id="returns" title="View Returned Cheques"><div class="kpi-label">Returned Cheques</div><div class="kpi-value text-red">${unpaidRet.length} (${fmtShortMoney(unpaidRetVal)})</div><div class="kpi-sub">Unpaid recovery balance →</div></div>
      </div>
      <div class="card fin-card mt-16">
        <div class="card-header fin-card-header"><h3 class="card-title">Overdue &amp; Due Today (Pending Bank Deposit)</h3></div>
        ${renderKpiChequeRows(dueCheques)}
      </div>
      <div class="card fin-card mt-16">
        <div class="card-header fin-card-header">
          <div>
            <h3 class="card-title">Deposited Today — Showing Until End of Day</h3>
            <p class="card-sub">If not marked Returned before end of day, these automatically clear tomorrow</p>
          </div>
        </div>
        ${renderKpiChequeRows(depositedToday)}
      </div>
    `;
  } else if (type === 'returns') {
    const unpaid = cheques.filter((c) => c.status === 'returned' && !getChequeRecoveryStats(c).settled);
    const allRet = cheques.filter((c) => c.status === 'returned');
    let totalClaim = 0, totalRec = 0, totalRem = 0;
    for (const c of allRet) {
      const r = getChequeRecoveryStats(c);
      totalClaim += r.totalOwed;
      totalRec += r.recovered;
      totalRem += r.remaining;
    }

    wrap.innerHTML = `
      <div class="detail-topbar">
        <div class="detail-title-group">
          <button class="btn btn-outline btn-sm" data-action="back-dashboard">← Back to Dashboard</button>
          <h2 class="detail-heading">Unrecovered Returns — Full Details</h2>
        </div>
      </div>
      <div class="kpi-grid mt-16">
        <div class="kpi-card"><div class="kpi-label">Unpaid Returned Cheques</div><div class="kpi-value text-red">${unpaid.length}</div><div class="kpi-sub">${allRet.length} total bounced all-time</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Claim (Face + Charge)</div><div class="kpi-value">${fmtShortMoney(totalClaim)}</div><div class="kpi-sub">Across all returned cheques</div></div>
        <div class="kpi-card"><div class="kpi-label">Total Recovered</div><div class="kpi-value text-green">${fmtShortMoney(totalRec)}</div><div class="kpi-sub">Collected payments</div></div>
        <div class="kpi-card"><div class="kpi-label">Outstanding Balance</div><div class="kpi-value text-red">${fmtShortMoney(totalRem)}</div><div class="kpi-sub">Remaining to collect</div></div>
      </div>
      <div class="card fin-card mt-16">
        <div class="card-header fin-card-header"><h3 class="card-title">Unpaid Returned Cheques</h3></div>
        ${renderKpiChequeRows(unpaid)}
      </div>
    `;
  } else if (type === 'tomorrow') {
    const tmrDate = addDaysIso(today, 1);
    const tmrCheques = cheques
      .filter((c) => c.status === 'holding' && getDueMeta(c).delta === 1)
      .sort((a, b) => a.chequeDate.localeCompare(b.chequeDate));
    const tmrVal = tmrCheques.reduce((s, c) => s + (Number(c.amount) || 0), 0);

    wrap.innerHTML = `
      <div class="detail-topbar">
        <div class="detail-title-group">
          <button class="btn btn-outline btn-sm" data-action="back-dashboard">← Back to Dashboard</button>
          <h2 class="detail-heading">Tomorrow for Deposit (${esc(tmrDate)})</h2>
        </div>
      </div>
      <div class="kpi-grid mt-16">
        <div class="kpi-card"><div class="kpi-label">Tomorrow Full Amount</div><div class="kpi-value">${fmtShortMoney(tmrVal)}</div><div class="kpi-sub">Deposit date: ${esc(tmrDate)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Cheques Count</div><div class="kpi-value">${tmrCheques.length}</div><div class="kpi-sub">Ready tomorrow</div></div>
      </div>
      <div class="card fin-card mt-16">
        <div class="card-header fin-card-header"><h3 class="card-title">Cheques Scheduled for Tomorrow</h3></div>
        ${renderKpiChequeRows(tmrCheques)}
      </div>
    `;
  } else if (type === 'nextWeek') {
    const thisWeekCheques = cheques
      .filter((c) => c.status === 'holding' && getDueMeta(c).delta >= 2 && getDueMeta(c).delta <= 7)
      .sort((a, b) => a.chequeDate.localeCompare(b.chequeDate));
    const nextWeekCheques = cheques
      .filter((c) => c.status === 'holding' && getDueMeta(c).delta >= 8 && getDueMeta(c).delta <= 14)
      .sort((a, b) => a.chequeDate.localeCompare(b.chequeDate));
    const thisWeekVal = thisWeekCheques.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const nextWeekVal = nextWeekCheques.reduce((s, c) => s + (Number(c.amount) || 0), 0);

    wrap.innerHTML = `
      <div class="detail-topbar">
        <div class="detail-title-group">
          <button class="btn btn-outline btn-sm" data-action="back-dashboard">← Back to Dashboard</button>
          <h2 class="detail-heading">Next Week for Deposit — Full Details</h2>
        </div>
      </div>
      <div class="kpi-grid mt-16">
        <div class="kpi-card"><div class="kpi-label">Next Week (Days 8–14)</div><div class="kpi-value">${fmtShortMoney(nextWeekVal)}</div><div class="kpi-sub">${nextWeekCheques.length} cheque(s)</div></div>
        <div class="kpi-card"><div class="kpi-label">This Week (Days 2–7)</div><div class="kpi-value">${fmtShortMoney(thisWeekVal)}</div><div class="kpi-sub">${thisWeekCheques.length} cheque(s)</div></div>
        <div class="kpi-card"><div class="kpi-label">Combined (Days 2–14)</div><div class="kpi-value">${fmtShortMoney(thisWeekVal + nextWeekVal)}</div><div class="kpi-sub">${thisWeekCheques.length + nextWeekCheques.length} upcoming cheque(s)</div></div>
      </div>
      <div class="card fin-card mt-16">
        <div class="card-header fin-card-header"><h3 class="card-title">Next Week Cheques (Days 8–14)</h3></div>
        ${renderKpiChequeRows(nextWeekCheques)}
      </div>
      <div class="card fin-card mt-16">
        <div class="card-header fin-card-header"><h3 class="card-title">Later This Week (Days 2–7)</h3></div>
        ${renderKpiChequeRows(thisWeekCheques)}
      </div>
    `;
  }

  const newBtn = $('btnKpiNewCheque');
  if (newBtn) newBtn.addEventListener('click', () => openNewChequeModal());
}

function openReturnModal(chequeId) {
  const c = state.db.cheques.find((x) => x.id === chequeId);
  if (!c) return;
  const cust = getCustomer(c.customerId);
  $('returnChequeId').value = c.id;
  $('returnDate').value = todayIso();
  $('returnReason').value = 'Insufficient Funds (RD)';
  $('returnCharge').value = 0;
  $('returnNotes').value = '';
  $('returnChequeSummary').innerHTML = `
    <strong>Cheque #${esc(fmtChequeNo(c.chequeNumber))}</strong> (${esc(c.bank)})<br/>
    Customer: ${esc(cust?.name || 'Unknown')} · Amount: <strong>${fmtMoney(c.amount)}</strong>
  `;
  openModal('modalReturn');
}

function openRecoveryModal(chequeId) {
  const c = state.db.cheques.find((x) => x.id === chequeId);
  if (!c) return;
  const cust = getCustomer(c.customerId);
  const rec = getChequeRecoveryStats(c);
  $('recoveryChequeId').value = c.id;
  $('recoveryDate').value = todayIso();
  $('recoveryAmount').value = rec.remaining.toFixed(2);
  $('recoveryAmount').dataset.maxBalance = rec.remaining.toFixed(2);
  $('recoveryMethod').value = 'Cash';
  $('recoveryNotes').value = '';
  $('recoveryChequeSummary').innerHTML = `
    <strong>Cheque #${esc(fmtChequeNo(c.chequeNumber))}</strong> · ${esc(cust?.name || 'Unknown')}<br/>
    Total Owed: ${fmtMoney(rec.totalOwed)} · Recovered: ${fmtMoney(rec.recovered)} · <strong class="text-red">Remaining: ${fmtMoney(rec.remaining)}</strong>
  `;
  openModal('modalRecovery');
}

function openCustomerModal(editId = null) {
  $('formCustomer').reset();
  $('customerEditId').value = editId || '';
  const isSeettu = state.businessMode === 'seettu';
  const blkRow = $('custBlacklisted')?.closest('.form-group');
  if (blkRow) blkRow.classList.toggle('hidden', isSeettu);

  const delBtn = $('btnDeleteCustomerModal');
  if (editId) {
    const cust = getCustomer(editId);
    if (!cust) return;
    $('modalCustomerTitle').textContent = isSeettu ? tr('Edit Seettu Member', 'සීට්ටු සාමාජිකයා සංස්කරණය') : 'Edit Customer';
    $('custName').value = cust.name;
    $('custPhone').value = cust.phone;
    $('custNic').value = cust.nic || '';
    $('custBusiness').value = cust.business || '';
    $('custAddress').value = cust.address || '';
    $('custNotes').value = cust.notes || '';
    $('custBlacklisted').checked = !!cust.blacklisted;
    if (delBtn) delBtn.classList.remove('hidden');
  } else {
    $('modalCustomerTitle').textContent = isSeettu ? tr('Add Seettu Member', 'නව සීට්ටු සාමාජිකයා') : 'Add Customer';
    if (delBtn) delBtn.classList.add('hidden');
  }
  openModal('modalCustomer');
}

async function deleteCustomerById(customerId) {
  const isSeettu = state.businessMode === 'seettu';
  const cust = getCustomer(customerId);
  if (!cust) return;

  if (isSeettu) {
    if (!confirm(tr(`Delete Seettu member "${cust.name}"? They will also be unassigned from any Seettu slots.`, `"${cust.name}" සීට්ටු සාමාජිකයා මකා දමන්නද?`))) return;
    state.db.seettuCustomers = (state.db.seettuCustomers || []).filter((c) => c.id !== customerId);
    for (const g of (state.db.seettuGroups || [])) {
      for (const m of (g.members || [])) {
        if (m.customerId === customerId) m.customerId = '';
      }
    }
    await saveDb();
    closeModal('modalCustomer');
    closeModal('modalCustomerProfile');
    renderAll();
    showToast(tr(`"${cust.name}" deleted.`, `"${cust.name}" මකා දමන ලදී.`), 'info');
    return;
  }

  const chqCount = state.db.cheques.filter((c) => c.customerId === customerId).length;
  const msg = chqCount > 0
    ? tr(`"${cust.name}" has ${chqCount} cheque record(s). Delete this customer anyway?`, `"${cust.name}" සතුව චෙක්පත් ${chqCount}ක් ඇත. එසේම මකා දමන්නද?`)
    : tr(`Delete customer "${cust.name}"?`, `"${cust.name}" ගනුදෙනුකරු මකා දමන්නද?`);
  if (!confirm(msg)) return;

  state.db.customers = state.db.customers.filter((c) => c.id !== customerId);
  await saveDb();
  closeModal('modalCustomer');
  closeModal('modalCustomerProfile');
  renderAll();
  showToast(tr(`"${cust.name}" deleted.`, `"${cust.name}" මකා දමන ලදී.`), 'info');
}

function openCustomerProfile(customerId) {
  const isSeettu = state.businessMode === 'seettu';
  const cust = getCustomer(customerId);
  if (!cust) return;

  if (isSeettu) {
    const ms = getSeettuMemberStats(customerId);
    const seettuRows = [];
    for (const g of (state.db.seettuGroups || [])) {
      for (const m of (g.members || [])) {
        if (m.customerId === customerId) {
          const gs = getSeettuGroupStats(g);
          const unpaid = gs.unpaidDueItems.filter((x) => x.member.slotNo === m.slotNo).reduce((s, x) => s + x.balance, 0);
          const wonRound = (g.rounds || []).find((r) => r.winnerSlotNo === m.slotNo);
          seettuRows.push({ g, m, unpaid, wonRound });
        }
      }
    }

    $('profileCustomerTitle').textContent = cust.name;
    $('profileCustomerBody').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
        <div>
          <strong style="font-size:17px;">${esc(cust.name)}</strong>
          <div class="text-muted" style="margin-top:4px;">
            Phone: <strong>${esc(cust.phone || '—')}</strong>
            ${cust.nic ? ` · NIC: ${esc(cust.nic)}` : ''}
            ${cust.business ? ` · Business: ${esc(cust.business)}` : ''}
          </div>
          ${cust.address ? `<div class="text-muted" style="font-size:12.5px;">Address: ${esc(cust.address)}</div>` : ''}
          ${cust.notes ? `<div class="text-muted" style="font-size:12.5px;">Notes: ${esc(cust.notes)}</div>` : ''}
        </div>
        <div class="action-group">
          <button class="btn btn-sm btn-outline" id="btnProfileEditCustomer">Edit Info</button>
          <button class="btn btn-sm btn-danger-outline" id="btnProfileDeleteCustomer">${tr('Delete', 'මකන්න')}</button>
        </div>
      </div>

      <div class="kpi-grid mt-16">
        <div class="kpi-card">
          <div class="kpi-label">Seettu Slots</div>
          <div class="kpi-value" style="font-size:17px;">${ms.groupCount}</div>
          <div class="kpi-sub">Assigned slots</div>
        </div>
        <div class="kpi-card kpi-success">
          <div class="kpi-label">Won Rounds</div>
          <div class="kpi-value text-green" style="font-size:17px;">${ms.wonCount}</div>
          <div class="kpi-sub">Payouts won</div>
        </div>
        <div class="kpi-card ${ms.unpaidDue > 0 ? 'kpi-danger' : ''}">
          <div class="kpi-label">Unpaid Warikaya</div>
          <div class="kpi-value ${ms.unpaidDue > 0 ? 'text-red' : ''}" style="font-size:17px;">${fmtShortMoney(ms.unpaidDue)}</div>
          <div class="kpi-sub">Current due balance</div>
        </div>
      </div>

      <h4 class="mt-16 mb-8">Seettu Participation</h4>
      ${seettuRows.length === 0
        ? '<div class="text-muted" style="font-size:13px;">Not assigned to any Seettu slot yet.</div>'
        : `<div class="table-wrap"><table><thead><tr><th>Seettu Group</th><th>Slot / Turn</th><th class="num">Installment</th><th class="num">Unpaid Due</th><th>Status</th></tr></thead><tbody>${seettuRows.map(({ g, m, unpaid, wonRound }) => `<tr><td><strong>${esc(fmtSeettuTitle(g.name))}</strong></td><td>Slot #${m.slotNo} (Turn #${m.turnNo})</td><td class="num">${fmtShortMoney(g.installmentAmount)}</td><td class="num ${unpaid > 0 ? 'text-red' : ''}"><strong>${fmtShortMoney(unpaid)}</strong></td><td>${wonRound ? `<span class="chip chip-cleared">Won R${wonRound.roundNo}</span>` : '<span class="chip chip-holding">Waiting</span>'}${m.securityCheque ? ' <span class="chip chip-upcoming">PD Sec.</span>' : ''}</td></tr>`).join('')}</tbody></table></div>`}
    `;

    $('btnProfileEditCustomer').onclick = () => {
      closeModal('modalCustomerProfile');
      openCustomerModal(customerId);
    };
    $('btnProfileDeleteCustomer').onclick = () => deleteCustomerById(customerId);
    openModal('modalCustomerProfile');
    return;
  }

  const stats = getCustomerStats(customerId);
  const cheques = state.db.cheques
    .filter((c) => c.customerId === customerId)
    .sort((a, b) => (b.chequeDate || '').localeCompare(a.chequeDate || ''));

  $('profileCustomerTitle').textContent = cust.name;
  $('profileCustomerBody').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
      <div>
        <div style="display:flex;align-items:center;gap:8px;">
          <strong style="font-size:17px;">${esc(cust.name)}</strong>
          ${getRiskChipHtml(stats)}
        </div>
        <div class="text-muted" style="margin-top:4px;">
          Phone: <strong>${esc(cust.phone)}</strong>
          ${cust.nic ? ` · NIC: ${esc(cust.nic)}` : ''}
          ${cust.business ? ` · Shop: ${esc(cust.business)}` : ''}
        </div>
        ${cust.address ? `<div class="text-muted" style="font-size:12.5px;">Address: ${esc(cust.address)}</div>` : ''}
        ${cust.notes ? `<div class="text-muted" style="font-size:12.5px;">Notes: ${esc(cust.notes)}</div>` : ''}
      </div>
      <div class="action-group">
        <button class="btn btn-sm btn-outline" id="btnProfileEditCustomer">Edit Info</button>
        <button class="btn btn-sm ${cust.blacklisted ? 'btn-success' : 'btn-danger'}" id="btnProfileToggleBlacklist">
          ${cust.blacklisted ? 'Remove Blacklist' : 'Blacklist'}
        </button>
        <button class="btn btn-sm btn-danger-outline" id="btnProfileDeleteCustomer">${tr('Delete', 'මකන්න')}</button>
      </div>
    </div>

    <div class="kpi-grid mt-16">
      <div class="kpi-card">
        <div class="kpi-label">Total Volume</div>
        <div class="kpi-value" style="font-size:17px;">${fmtShortMoney(stats.totalVolume)}</div>
        <div class="kpi-sub">${stats.totalCheques} cheque(s)</div>
      </div>
      <div class="kpi-card kpi-success">
        <div class="kpi-label">Profit Earned</div>
        <div class="kpi-value text-green" style="font-size:17px;">${fmtShortMoney(stats.totalFee)}</div>
        <div class="kpi-sub">${stats.clearanceRate}% clearance rate</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Returned Count</div>
        <div class="kpi-value ${stats.returnedCount > 0 ? 'text-red' : ''}" style="font-size:17px;">${stats.returnedCount}</div>
        <div class="kpi-sub">${stats.clearedCount} cleared</div>
      </div>
      <div class="kpi-card ${stats.unpaidBalance > 0 ? 'kpi-danger' : ''}">
        <div class="kpi-label">Unpaid Return</div>
        <div class="kpi-value ${stats.unpaidBalance > 0 ? 'text-red' : ''}" style="font-size:17px;">${fmtShortMoney(stats.unpaidBalance)}</div>
        <div class="kpi-sub">Current owed balance</div>
      </div>
    </div>

    <h4 class="mt-16 mb-8" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
      <span>Cheque History</span>
      ${(() => {
        const recentBatch = cheques.find((c) => c.batchId && cheques.filter((x) => x.batchId === c.batchId).length > 1);
        const sameDayGroups = cheques.filter((c) => c.dealDate === (cheques[0]?.dealDate || ''));
        const targetId = recentBatch?.id || (sameDayGroups.length > 1 ? sameDayGroups[0].id : null);
        return targetId
          ? `<button type="button" class="btn btn-outline btn-xs" id="btnProfileCombinedReceipt" data-cheque-id="${esc(targetId)}">🧾 Combined Receipt</button>`
          : '';
      })()}
    </h4>
    ${cheques.length === 0 ? '<div class="empty-state">No cheques for this customer yet.</div>' : `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Cheque #</th>
              <th>Bank</th>
              <th>Deposit Date</th>
              <th class="num">Amount</th>
              <th class="num">Fee</th>
              <th>Status</th>
              <th class="num">Receipt</th>
            </tr>
          </thead>
          <tbody>
            ${cheques.map((c) => `
              <tr>
                <td><strong>#${esc(fmtChequeNo(c.chequeNumber))}</strong></td>
                <td>${esc(c.bank)}</td>
                <td>${esc(c.chequeDate)}</td>
                <td class="num">${fmtMoney(c.amount)}</td>
                <td class="num text-green">${fmtMoney(c.feeAmount)}</td>
                <td>${getStatusChipHtml(c)}</td>
                <td class="num"><button type="button" class="btn btn-outline btn-xs" data-profile-receipt="${esc(c.id)}">🧾</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `}
  `;

  if ($('btnProfileCombinedReceipt')) {
    $('btnProfileCombinedReceipt').onclick = () => {
      const cid = $('btnProfileCombinedReceipt').dataset.chequeId;
      closeModal('modalCustomerProfile');
      openReceiptModal(cid, true);
    };
  }
  $('customerProfileBody').querySelectorAll('[data-profile-receipt]').forEach((btn) => {
    btn.onclick = () => {
      closeModal('modalCustomerProfile');
      openReceiptModal(btn.dataset.profileReceipt, true);
    };
  });

  $('btnProfileEditCustomer').onclick = () => {
    closeModal('modalCustomerProfile');
    openCustomerModal(customerId);
  };
  $('btnProfileToggleBlacklist').onclick = async () => {
    cust.blacklisted = !cust.blacklisted;
    await saveDb();
    openCustomerProfile(customerId);
    renderAll();
    showToast(cust.blacklisted ? 'Customer blacklisted.' : 'Customer removed from blacklist.');
  };
  $('btnProfileDeleteCustomer').onclick = () => deleteCustomerById(customerId);

  openModal('modalCustomerProfile');
}

function renderReceiptModalBody() {
  const ctx = state.receiptContext;
  if (!ctx || !ctx.primary) return;
  const c = ctx.primary;
  const cust = ctx.cust;
  const items = ctx.showBatch && ctx.groupCheques.length > 1 ? ctx.groupCheques : [c];
  const isMulti = items.length > 1;

  const totalAmount = items.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const totalFee = items.reduce((s, x) => s + (Number(x.feeAmount) || 0), 0);
  const totalCash = items.reduce((s, x) => s + (Number(x.cashGiven) || 0), 0);

  const toggleHtml = ctx.groupCheques.length > 1
    ? `
      <div class="receipt-mode-switch no-print">
        <button type="button" class="tab-btn ${!ctx.showBatch ? 'active' : ''}" id="btnReceiptSingleMode">
          Single (#${esc(fmtChequeNo(c.chequeNumber))})
        </button>
        <button type="button" class="tab-btn ${ctx.showBatch ? 'active' : ''}" id="btnReceiptBatchMode">
          Combined Deal (${ctx.groupCheques.length} Cheques)
        </button>
      </div>
    `
    : '';

  const detailsHtml = isMulti
    ? `
      <table class="receipt-items-table">
        <thead>
          <tr>
            <th>Cheque / Bank</th>
            <th>Due Date</th>
            <th class="num">Face Value</th>
            <th class="num">Fee</th>
            <th class="num">Cash Paid</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((x) => `
            <tr>
              <td>
                <strong>#${esc(fmtChequeNo(x.chequeNumber))}</strong><br/>
                <span class="text-muted">${esc(x.bank)}${x.branch ? ' · ' + esc(x.branch) : ''} (${esc(formatChequeRateLabel(x))})</span>
              </td>
              <td>${esc(x.chequeDate)}</td>
              <td class="num">${fmtMoney(x.amount)}</td>
              <td class="num">${fmtMoney(x.feeAmount)}</td>
              <td class="num"><strong>${fmtMoney(x.cashGiven)}</strong></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div class="receipt-row"><span>Total Cheques (${items.length}):</span><strong>${fmtMoney(totalAmount)}</strong></div>
      <div class="receipt-row"><span>Total Discount / Fee:</span><span>- ${fmtMoney(totalFee)}</span></div>
      <div class="receipt-row receipt-total"><span>Total Cash Paid to Customer:</span><span>${fmtMoney(totalCash)}</span></div>
    `
    : `
      <table class="receipt-items-table">
        <thead>
          <tr>
            <th>Cheque / Bank</th>
            <th>Due Date</th>
            <th class="num">Face Value</th>
            <th class="num">Fee</th>
            <th class="num">Cash Paid</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <strong>#${esc(fmtChequeNo(c.chequeNumber))}</strong><br/>
              <span class="text-muted">${esc(c.bank)}${c.branch ? ' · ' + esc(c.branch) : ''} (${esc(formatChequeRateLabel(c))})</span>
            </td>
            <td>${esc(c.chequeDate)}</td>
            <td class="num">${fmtMoney(c.amount)}</td>
            <td class="num">${fmtMoney(c.feeAmount)}</td>
            <td class="num"><strong>${fmtMoney(c.cashGiven)}</strong></td>
          </tr>
        </tbody>
      </table>
      <div class="receipt-row"><span>Cheque Face Value:</span><strong>${fmtMoney(c.amount)}</strong></div>
      <div class="receipt-row"><span>Discount Fee (${esc(formatChequeRateLabel(c))}):</span><span>- ${fmtMoney(c.feeAmount)}</span></div>
      <div class="receipt-row receipt-total"><span>Cash Paid to Customer:</span><span>${fmtMoney(c.cashGiven)}</span></div>
      ${c.notes ? `<div class="mt-8 text-muted" style="font-size:12px;">Notes: ${esc(c.notes)}</div>` : ''}
    `;

  const custSlug = (cust?.name || 'Customer').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
  ctx.filename = isMulti
    ? `Receipt-${custSlug}-${items.length}-Cheques-${c.dealDate}.pdf`
    : `Receipt-${custSlug}-${fmtChequeNo(c.chequeNumber)}-${c.dealDate}.pdf`;
  ctx.cachedPdf = null;

  $('receiptContent').innerHTML = `
    ${toggleHtml}
    <div class="receipt-box" id="receiptPdfSheet">
      <div class="receipt-head">
        <strong style="font-size:17px;letter-spacing:0.04em;">${esc(state.db.settings.businessName)}</strong>
        <span class="receipt-sub">${isMulti ? `Combined PD Cheque Receipt (${items.length} Cheques)` : 'Official PD Cheque Cash Advance Receipt'}</span>
      </div>
      <div class="receipt-meta-grid">
        <div class="receipt-meta-item"><span>Deal Date</span><strong>${esc(c.dealDate)}</strong></div>
        <div class="receipt-meta-item"><span>Customer</span><strong>${esc(cust?.name || '')}</strong></div>
        <div class="receipt-meta-item"><span>Mobile / WA</span><strong>${esc(cust?.phone || '—')}</strong></div>
      </div>
      ${detailsHtml}
    </div>
  `;

  const lines = [
    `*${state.db.settings.businessName} — PD Cheque Receipt*`,
    `Customer: ${cust?.name || ''}`,
    `Deal Date: ${c.dealDate}`,
    ''
  ];
  items.forEach((x, idx) => {
    lines.push(`${idx + 1}. #${fmtChequeNo(x.chequeNumber)} (${x.bank}) · Due: ${x.chequeDate} · Amt: ${fmtMoney(x.amount)} · Cash: ${fmtMoney(x.cashGiven)}`);
  });
  lines.push('');
  lines.push(`Total Face Value: ${fmtMoney(totalAmount)}`);
  lines.push(`Total Discount Fee: ${fmtMoney(totalFee)}`);
  lines.push(`*Total Cash Paid: ${fmtMoney(totalCash)}*`);
  lines.push('');
  lines.push(`📎 Receipt PDF: ${ctx.filename}`);
  ctx.waText = lines.join('\n');

  if ($('btnReceiptSingleMode')) {
    $('btnReceiptSingleMode').onclick = () => {
      ctx.showBatch = false;
      renderReceiptModalBody();
    };
  }
  if ($('btnReceiptBatchMode')) {
    $('btnReceiptBatchMode').onclick = () => {
      ctx.showBatch = true;
      renderReceiptModalBody();
    };
  }
}

function triggerReceiptDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function buildReceiptPdfAsset() {
  const ctx = state.receiptContext;
  const sheet = $('receiptPdfSheet');
  if (!ctx || !sheet || !window.html2pdf) return null;
  if (ctx.cachedPdf && ctx.cachedPdf.filename === ctx.filename) {
    return ctx.cachedPdf;
  }

  const clone = sheet.cloneNode(true);
  clone.style.width = '100%';
  clone.style.maxWidth = 'none';
  clone.style.margin = '0';
  clone.style.boxShadow = 'none';

  const blob = await window.html2pdf()
    .set({
      margin: [10, 10, 10, 10],
      filename: ctx.filename,
      image: { type: 'jpeg', quality: 0.96 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          const ov = clonedDoc.querySelector('.html2pdf__overlay');
          if (ov) ov.style.opacity = '1';
        }
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    })
    .from(clone)
    .outputPdf('blob');

  const file = new File([blob], ctx.filename, { type: 'application/pdf' });
  ctx.cachedPdf = { blob, file, filename: ctx.filename };
  return ctx.cachedPdf;
}

async function handleDownloadReceiptPdf() {
  const btn = $('btnDownloadReceiptPdf');
  if (btn) btn.disabled = true;
  try {
    const asset = await buildReceiptPdfAsset();
    if (!asset) {
      window.print();
      return;
    }
    triggerReceiptDownload(asset.blob, asset.filename);
    showToast(`PDF downloaded (${asset.filename})`, 'success');
  } catch {
    window.print();
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleWhatsAppReceiptPdf() {
  const ctx = state.receiptContext;
  if (!ctx) return;
  const btn = $('btnWaReceipt');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Preparing PDF...';
  }
  try {
    const asset = await buildReceiptPdfAsset();
    if (asset && navigator.canShare && navigator.canShare({ files: [asset.file] })) {
      try {
        await navigator.share({
          title: `${state.db.settings.businessName} Receipt`,
          text: ctx.waText,
          files: [asset.file]
        });
        showToast('Receipt PDF shared!', 'success');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (asset) {
      triggerReceiptDownload(asset.blob, asset.filename);
    }
    openWhatsAppUrl(ctx.waPhone, ctx.waText);
    showToast(
      asset
        ? `PDF downloaded (${asset.filename}) — attach it in the WhatsApp chat that opened!`
        : 'Opening WhatsApp with receipt summary.',
      'info'
    );
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '💬 WhatsApp PDF';
    }
  }
}

function openReceiptModal(chequeId, preferBatch = true) {
  const c = state.db.cheques.find((x) => x.id === chequeId);
  if (!c) return;
  const cust = getCustomer(c.customerId);
  let groupCheques = [];
  if (c.batchId) {
    groupCheques = state.db.cheques.filter((x) => x.batchId === c.batchId);
  }
  if (groupCheques.length <= 1 && c.dealDate) {
    const sameDay = state.db.cheques.filter((x) => x.customerId === c.customerId && x.dealDate === c.dealDate);
    if (sameDay.length > 1) groupCheques = sameDay;
  }
  if (groupCheques.length === 0) groupCheques = [c];

  state.receiptContext = {
    primary: c,
    cust,
    groupCheques,
    showBatch: preferBatch && groupCheques.length > 1,
    waText: '',
    waPhone: cust?.phone || '',
    filename: '',
    cachedPdf: null
  };
  renderReceiptModalBody();
  openModal('modalReceipt');
}

/* ---------------- Event Handlers & Data Mutations ---------------- */
function switchView(viewName) {
  if (!currentAuthUser) {
    logoutOrbisAuth(false);
    return;
  }
  const sidebarEl = document.querySelector('.sidebar');
  if (sidebarEl) sidebarEl.classList.remove('mobile-open');
  if ($('mobileDrawerBackdrop')) $('mobileDrawerBackdrop').classList.add('hidden');
  state.activeView = viewName;
  const navHighlight =
    viewName === 'cheque-detail' ? 'cheques' :
    viewName === 'kpi-detail' ? 'dashboard' :
    viewName === 'seettu-detail' ? 'seettu-groups' : viewName;
  document.querySelectorAll('.nav-item[data-view], .mob-nav-btn[data-view]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === navHighlight);
  });
  document.querySelectorAll('.view').forEach((v) => {
    v.classList.toggle('active', v.id === `view-${viewName}`);
  });
  renderAll();
}

async function handleActionClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;

  if (action === 'view-cheque') openChequeDetail(id);
  else if (action === 'view-kpi') openKpiDetail(id);
  else if (action === 'back-dashboard') switchView('dashboard');
  else if (action === 'back-from-detail') switchView(state.previousView || 'dashboard');
  else if (action === 'view-seettu') openSeettuDetail(id);
  else if (action === 'seettu-new-tier') openSeettuGroupModal(null, Number(btn.dataset.tier) || 50000);
  else if (action === 'back-seettu-groups') switchView('seettu-groups');
  else if (action === 'edit-seettu') openSeettuGroupModal(id);
  else if (action === 'delete-seettu') {
    const g = (state.db.seettuGroups || []).find((x) => x.id === id);
    if (!g) return;
    if (!confirm(`Delete Seettu group "${g.name}"? This cannot be undone.`)) return;
    state.db.seettuGroups = state.db.seettuGroups.filter((x) => x.id !== id);
    await saveDb();
    if (state.activeView === 'seettu-detail' && state.activeSeettuGroupId === id) switchView('seettu-groups');
    else renderAll();
    showToast('Seettu group deleted.');
  }
  else if (action === 'seettu-select-round') {
    const g = (state.db.seettuGroups || []).find((x) => x.id === state.activeSeettuGroupId);
    const targetR = Number(btn.dataset.round) || 1;
    const maxUnlocked = g ? getSeettuMaxUnlockedRoundNo(g) : targetR;
    if (targetR > maxUnlocked) {
      showToast(tr(`Round ${targetR} is frozen. Mark Round ${maxUnlocked} Paid first.`, `වටය ${targetR} අගුළු දමා ඇත. පළමුව වටය ${maxUnlocked} ගෙවා අවසන් කරන්න.`), 'info');
      return;
    }
    state.activeSeettuRoundNo = targetR;
    renderSeettuDetail();
  }
  else if (action === 'seettu-tab') {
    state.seettuDetailTab = btn.dataset.tab || 'round';
    renderSeettuDetail();
  }
  else if (action === 'seettu-member-filter') {
    state.seettuMemberFilter = btn.dataset.filter || 'all';
    renderSeettuDetail();
  }
  else if (action === 'seettu-edit-member') openSeettuMemberModal(id, Number(btn.dataset.slot));
  else if (action === 'seettu-add-member') await addSeettuMemberQuick(id);
  else if (action === 'seettu-remove-member') await removeSeettuMemberFromSlot(id, Number(btn.dataset.slot));
  else if (action === 'seettu-collect') await quickToggleSeettuCollection(id, Number(btn.dataset.round), Number(btn.dataset.slot));
  else if (action === 'seettu-winner') openSeettuWinnerModal(id, Number(btn.dataset.round));
  else if (action === 'seettu-wa-modal') openSeettuWaModal(id, Number(btn.dataset.round));
  else if (action === 'seettu-wa-winner') {
    const rNo = Number(btn.dataset.round);
    const g = (state.db.seettuGroups || []).find((x) => x.id === id);
    const r = g?.rounds?.find((x) => x.roundNo === rNo);
    if (!g || !r || !r.winnerSlotNo) {
      showToast(tr('Select the round winner first.', 'පළමුව වටයේ ජයග්‍රාහකයා තෝරන්න.'), 'info');
      return;
    }
    const winMember = (g.members || []).find((m) => m.slotNo === r.winnerSlotNo);
    const winCust = winMember?.customerId ? getCustomer(winMember.customerId) : null;
    openWhatsAppUrl(winCust?.phone, buildSeettuWinnerWaMessage(g, r));
  }
  else if (action === 'seettu-wa-member') {
    const rNo = Number(btn.dataset.round);
    const slotNo = Number(btn.dataset.slot);
    const g = (state.db.seettuGroups || []).find((x) => x.id === id);
    const r = g?.rounds?.find((x) => x.roundNo === rNo);
    const member = g?.members?.find((m) => m.slotNo === slotNo);
    if (!g || !r || !member) return;
    const cust = member.customerId ? getCustomer(member.customerId) : null;
    const msg = r.winnerSlotNo === member.slotNo
      ? buildSeettuWinnerWaMessage(g, r)
      : buildSeettuMemberWaMessage(g, r, member);
    openWhatsAppUrl(cust?.phone, msg);
  }
  else if (action === 'seettu-mark-round-paid') {
    const rNo = Number(btn.dataset.round);
    const g = (state.db.seettuGroups || []).find((x) => x.id === id);
    const r = g?.rounds?.find((x) => x.roundNo === rNo);
    if (!g || !r) return;
    const isOwnerR = r.roundNo === 1 && r.isOwnerRound !== false;
    const auctionAmt = Number(r.auctionAmount ?? r.bidDiscount) || 0;
    if (!r.winnerSlotNo || (!isOwnerR && auctionAmt <= 0)) {
      openSeettuWinnerModal(id, rNo, true);
      showToast(tr('Select the winner and enter the Bid / Auction amount first.', 'පළමුව ජයග්‍රාහක සහ වෙන්දේසි මුදල ඇතුළත් කරන්න.'), 'info');
      return;
    }
    settleSeettuRoundPayout(g, r, r.winnerSlotNo, auctionAmt, todayIso(), true);
    const nextRound = (g.rounds || []).find((x) => x.roundNo > r.roundNo && x.payoutStatus !== 'paid');
    if (nextRound) state.activeSeettuRoundNo = nextRound.roundNo;
    await saveDb();
    renderAll();
    launchConfetti();
    showToast(
      nextRound
        ? tr(`Round ${r.roundNo} Paid! Moved to Round ${nextRound.roundNo}.`, `වටය ${r.roundNo} ගෙවා අවසන්! වටය ${nextRound.roundNo} වෙත මාරු විය.`)
        : `Round ${r.roundNo} marked Paid! Winner payout: ${fmtShortMoney(r.payoutAmount)}`,
      'success'
    );
  }
  else if (action === 'hold') openHoldModal(id);
  else if (action === 'deposit') {
    if (window.innerWidth <= 768) {
      await quickDepositChequeMobile(id);
    } else {
      openDepositModal(id);
    }
  }
  else if (action === 'return') openReturnModal(id);
  else if (action === 'recover') openRecoveryModal(id);
  else if (action === 'receipt') openReceiptModal(id);
  else if (action === 'edit-cheque') openNewChequeModal(id);
  else if (action === 'view-customer') openCustomerProfile(id);
  else if (action === 'edit-customer') openCustomerModal(id);
  else if (action === 'delete-customer') await deleteCustomerById(id);
  else if (action === 'clear') {
    const c = state.db.cheques.find((x) => x.id === id);
    if (!c) return;
    c.status = 'cleared';
    c.clearedDate = todayIso();
    await saveDb();
    renderAll();
    launchConfetti();
    showToast(`Cheque #${fmtChequeNo(c.chequeNumber)} marked CLEARED!`, 'success');
  } else if (action === 'delete-cheque') {
    const c = state.db.cheques.find((x) => x.id === id);
    if (!c) return;
    if (!confirm(`Delete Cheque #${fmtChequeNo(c.chequeNumber)} (${fmtMoney(c.amount)})? This cannot be undone.`)) return;
    state.db.cheques = state.db.cheques.filter((x) => x.id !== id);
    await saveDb();
    if (state.activeView === 'cheque-detail' && state.activeChequeId === id) {
      switchView(state.previousView || 'cheques');
    } else {
      renderAll();
    }
    showToast('Cheque deleted.');
  } else if (action === 'toggle-blacklist') {
    const cust = getCustomer(id);
    if (!cust) return;
    cust.blacklisted = !cust.blacklisted;
    await saveDb();
    renderAll();
    showToast(cust.blacklisted ? `${cust.name} blacklisted.` : `${cust.name} removed from blacklist.`);
  }
}

function bindEvents() {
  // Business Hub Launcher & Switcher
  $('btnPickCheques').addEventListener('click', () => enterBusiness('cheques', 'dashboard'));
  $('btnPickSeettu').addEventListener('click', () => enterBusiness('seettu', 'seettu-groups'));
  $('btnHubCustomers').addEventListener('click', () => enterBusiness('cheques', 'customers'));
  $('btnHubSettings').addEventListener('click', () => enterBusiness('cheques', 'settings'));
  $('btnSwitchBusiness').addEventListener('click', () => showBusinessLauncher());
  $('btnLangToggle').addEventListener('click', () => toggleLanguage());
  $('btnHubLang').addEventListener('click', () => toggleLanguage());
  $('btnHubLogout').addEventListener('click', () => logoutOrbisAuth());
  $('btnTopLogout').addEventListener('click', () => logoutOrbisAuth());
  if ($('btnInstallAppHub')) $('btnInstallAppHub').addEventListener('click', () => triggerPwaInstall());
  if ($('btnInstallAppTop')) $('btnInstallAppTop').addEventListener('click', () => triggerPwaInstall());

  if ($('btnMobileMenu')) {
    $('btnMobileMenu').addEventListener('click', () => {
      const sb = document.querySelector('.sidebar');
      const bd = $('mobileDrawerBackdrop');
      if (!sb || !bd) return;
      const open = sb.classList.toggle('mobile-open');
      bd.classList.toggle('hidden', !open);
    });
  }
  if ($('mobileDrawerBackdrop')) {
    $('mobileDrawerBackdrop').addEventListener('click', () => {
      const sb = document.querySelector('.sidebar');
      if (sb) sb.classList.remove('mobile-open');
      $('mobileDrawerBackdrop').classList.add('hidden');
    });
  }
  document.querySelectorAll('.sidebar button').forEach((b) => {
    b.addEventListener('click', () => {
      if (window.innerWidth <= 768) {
        const sb = document.querySelector('.sidebar');
        if (sb) sb.classList.remove('mobile-open');
        if ($('mobileDrawerBackdrop')) $('mobileDrawerBackdrop').classList.add('hidden');
      }
    });
  });

  // Navigation
  document.querySelectorAll('.nav-item[data-view], .mob-nav-btn[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  if ($('mobBtnNewCheque')) $('mobBtnNewCheque').addEventListener('click', () => openNewChequeModal());
  if ($('mobBtnNewSeettu')) $('mobBtnNewSeettu').addEventListener('click', () => openSeettuGroupModal());
  if ($('mobBtnSwitchBiz')) $('mobBtnSwitchBiz').addEventListener('click', () => showBusinessLauncher());

  $('btnDashViewAllCheques').addEventListener('click', () => switchView('cheques'));
  $('btnDashViewAllReturns').addEventListener('click', () => switchView('returns'));
  $('btnViewDueBanner').addEventListener('click', () => {
    state.chequeFilter = 'due';
    document.querySelectorAll('#chequeStatusTabs .tab-btn').forEach((t) => {
      t.classList.toggle('active', t.dataset.filter === 'due');
    });
    switchView('cheques');
  });

  // Global search
  $('globalSearchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    if (state.activeView === 'dashboard') {
      switchView('cheques');
    } else {
      renderAll();
    }
  });

  // Filter tabs
  document.querySelectorAll('#chequeStatusTabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.chequeFilter = btn.dataset.filter;
      document.querySelectorAll('#chequeStatusTabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderChequesTable();
    });
  });

  $('dashQueueFilterSelect').addEventListener('change', (e) => {
    state.dashQueueFilter = e.target.value;
    renderDashboard();
  });

  $('chequeSortSelect').addEventListener('change', (e) => {
    state.chequeSort = e.target.value;
    renderChequesTable();
  });

  document.querySelectorAll('#returnFilterTabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.returnFilter = btn.dataset.filter;
      document.querySelectorAll('#returnFilterTabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderReturnsView();
    });
  });

  document.querySelectorAll('#customerRiskTabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.customerRiskFilter = btn.dataset.risk;
      document.querySelectorAll('#customerRiskTabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderCustomersTable();
    });
  });

  // Open Modals & Top Bell
  $('btnTopBell').addEventListener('click', () => {
    const dueNow = state.db.cheques.filter((c) => getDueMeta(c).isDueNow);
    if (dueNow.length > 0) {
      state.chequeFilter = 'due';
      document.querySelectorAll('#chequeStatusTabs .tab-btn').forEach((t) => t.classList.toggle('active', t.dataset.filter === 'due'));
      switchView('cheques');
    } else {
      showToast('All caught up! No cheques due for deposit today.', 'success');
    }
  });
  $('btnNewChequeSidebar').addEventListener('click', () => openNewChequeModal());
  $('btnAddCustomerTop').addEventListener('click', () => openCustomerModal());

  // Close Modals (button, backdrop click, Escape key)
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) closeModal(bd.id);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((bd) => closeModal(bd.id));
    }
  });

  // Delegated actions inside mainContent
  $('mainContent').addEventListener('click', handleActionClick);

  // Cheque Modal interactions
  $('btnToggleQuickCustomer').addEventListener('click', () => setQuickCustomerMode(!state.quickCustomerOpen));
  $('chequeCustomerSelect').addEventListener('change', updateCustomerRiskWarning);
  document.querySelectorAll('#discountModePills .mode-pill').forEach((btn) => {
    btn.addEventListener('click', () => setDiscountMode(btn.dataset.mode));
  });
  $('chequeAmount').addEventListener('input', recalcChequeMath);
  $('chequeDealDate').addEventListener('input', recalcChequeMath);
  $('chequeDate').addEventListener('input', recalcChequeMath);
  $('holdNewDate').addEventListener('input', updateHoldDailyHint);
  $('chequeRatePercent').addEventListener('input', () => {
    const raw = $('chequeRatePercent').value.trim();
    const val = Number(raw);
    const defRate = Number(state.db.settings.defaultRatePercent ?? 3);
    if (raw !== '' && val === defRate) updateModePillUI('flat3');
    else if (raw !== '' && val === 4) updateModePillUI('flat4');
    else updateModePillUI('customPct');
    recalcChequeMath();
  });
  $('chequeCashGiven').addEventListener('input', () => {
    updateModePillUI('manualCash');
    recalcChequeMath();
  });

  if ($('btnQueueCheque')) {
    $('btnQueueCheque').addEventListener('click', queueCurrentChequeToBatch);
  }
  if ($('btnClearChequeBatch')) {
    $('btnClearChequeBatch').addEventListener('click', () => {
      state.queuedCheques = [];
      renderChequeBatchBox();
      showToast('Batch cleared.');
    });
  }
  if ($('chequeBatchList')) {
    $('chequeBatchList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove-batch]');
      if (!btn) return;
      const idx = Number(btn.dataset.removeBatch);
      if (!Number.isNaN(idx)) {
        state.queuedCheques.splice(idx, 1);
        renderChequeBatchBox();
      }
    });
  }

  async function saveChequeDeal(openReceiptAfter = true) {
    let customerId = $('chequeCustomerSelect').value;

    if (state.quickCustomerOpen) {
      const name = $('qcName').value.trim();
      const phone = $('qcPhone').value.trim();
      if (!name || !phone) {
        showToast('Please enter customer name and phone.', 'error');
        return;
      }
      const newCust = {
        id: uid('cust'),
        name,
        phone,
        nic: $('qcNic').value.trim(),
        business: $('qcBusiness').value.trim(),
        address: '',
        notes: '',
        blacklisted: false,
        createdAt: new Date().toISOString()
      };
      state.db.customers.push(newCust);
      customerId = newCust.id;
    } else {
      if (!customerId) {
        showToast('Please select a customer.', 'error');
        return;
      }
      const st = getCustomerStats(customerId);
      if (st.risk === 'blacklisted' && !$('chequeEditId').value) {
        if (!confirm('WARNING: This customer is BLACKLISTED! Are you sure you still want to accept their cheque?')) {
          return;
        }
      }
    }

    const editId = $('chequeEditId').value;
    if (editId) {
      const draft = readCurrentChequeDraft();
      if (!draft) return;
      const existing = state.db.cheques.find((x) => x.id === editId);
      if (!existing) return;
      Object.assign(existing, { customerId, ...draft });
      await saveDb();
      closeModal('modalCheque');
      renderAll();
      showToast('Cheque updated!', 'success');
      return;
    }

    const itemsToSave = [...(state.queuedCheques || [])];
    if (itemsToSave.length === 0 || hasPartialChequeInputs()) {
      const draft = readCurrentChequeDraft();
      if (!draft) return;
      itemsToSave.push(draft);
    }
    if (itemsToSave.length === 0) {
      showToast('Please enter cheque details.', 'error');
      return;
    }

    const batchId = itemsToSave.length > 1 ? uid('batch') : '';
    const createdIds = [];
    for (const draft of itemsToSave) {
      const id = uid('chq');
      createdIds.push(id);
      state.db.cheques.push({
        id,
        batchId,
        customerId,
        ...draft,
        status: 'holding',
        recoveries: [],
        createdAt: new Date().toISOString()
      });
    }

    state.queuedCheques = [];
    await saveDb();
    closeModal('modalCheque');
    renderAll();
    showToast(
      createdIds.length > 1 ? `${createdIds.length} cheques saved together!` : 'Cheque deal saved!',
      'success'
    );
    if (openReceiptAfter && createdIds[0]) {
      openReceiptModal(createdIds[0], createdIds.length > 1);
    }
  }

  // Save Cheque Form
  $('formCheque').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveChequeDeal(true);
  });
  if ($('btnSaveChequeNoReceipt')) {
    $('btnSaveChequeNoReceipt').addEventListener('click', async () => {
      await saveChequeDeal(false);
    });
  }

  // Deposit Form
  $('formDeposit').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('depositChequeId').value;
    const c = state.db.cheques.find((x) => x.id === id);
    if (!c) return;
    c.status = 'deposited';
    c.depositDate = $('depositDate').value;
    c.depositBankAccount = $('depositBankAccount').value.trim();
    c.depositSlipNo = $('depositSlipNo').value.trim();
    await saveDb();
    closeModal('modalDeposit');
    renderAll();
    showToast(`Cheque #${fmtChequeNo(c.chequeNumber)} marked Deposited!`, 'success');
  });

  // Client Request Hold Form
  $('formHold').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('holdChequeId').value;
    const c = state.db.cheques.find((x) => x.id === id);
    if (!c) return;
    const newDate = $('holdNewDate').value;
    if (!newDate) return;
    const extraFee = Math.max(0, Number($('holdExtraFee').value) || 0);
    const reason = $('holdReason').value.trim();

    if (!c.originalChequeDate) c.originalChequeDate = c.chequeDate;
    if (!Array.isArray(c.holdHistory)) c.holdHistory = [];
    const nextNum = c.holdHistory.length + 1;
    c.holdHistory.push({
      id: uid('hold'),
      number: nextNum,
      fromDate: c.chequeDate,
      toDate: newDate,
      extraFee,
      reason,
      requestedAt: todayIso()
    });
    c.chequeDate = newDate;
    if (extraFee > 0) {
      c.extraHoldFee = Number(((Number(c.extraHoldFee) || 0) + extraFee).toFixed(2));
      c.feeAmount = Number(((Number(c.feeAmount) || 0) + extraFee).toFixed(2));
    }

    await saveDb();
    closeModal('modalHold');
    renderAll();
    showToast(`Cheque #${fmtChequeNo(c.chequeNumber)} rescheduled (${getHoldOrdinal(nextNum)}) to ${newDate}.`, 'success');
  });

  // Return Form
  $('formReturn').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('returnChequeId').value;
    const c = state.db.cheques.find((x) => x.id === id);
    if (!c) return;
    c.status = 'returned';
    c.returnDate = $('returnDate').value;
    c.returnReason = $('returnReason').value;
    c.returnCharge = Number($('returnCharge').value) || 0;
    c.returnNotes = $('returnNotes').value.trim();
    if (!Array.isArray(c.recoveries)) c.recoveries = [];
    await saveDb();
    closeModal('modalReturn');
    renderAll();
    showToast(`Cheque #${fmtChequeNo(c.chequeNumber)} marked RETURNED. Customer risk updated.`, 'error');
  });

  // Recovery Form
  $('btnFillFullRecovery').addEventListener('click', () => {
    $('recoveryAmount').value = $('recoveryAmount').dataset.maxBalance || '';
  });

  $('formRecovery').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('recoveryChequeId').value;
    const c = state.db.cheques.find((x) => x.id === id);
    if (!c) return;
    const amt = Number($('recoveryAmount').value) || 0;
    if (amt <= 0) return;
    if (!Array.isArray(c.recoveries)) c.recoveries = [];
    c.recoveries.push({
      id: uid('rec'),
      date: $('recoveryDate').value,
      amount: amt,
      method: $('recoveryMethod').value,
      notes: $('recoveryNotes').value.trim()
    });
    await saveDb();
    closeModal('modalRecovery');
    renderAll();
    const after = getChequeRecoveryStats(c);
    if (after.settled) launchConfetti();
    showToast(after.settled ? 'Returned cheque fully settled!' : `Recovery of ${fmtShortMoney(amt)} recorded.`, 'success');
  });

  // Customer Form
  $('formCustomer').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = $('customerEditId').value;
    const payload = {
      name: $('custName').value.trim(),
      phone: $('custPhone').value.trim(),
      nic: $('custNic').value.trim(),
      business: $('custBusiness').value.trim(),
      address: $('custAddress').value.trim(),
      notes: $('custNotes').value.trim(),
      blacklisted: $('custBlacklisted').checked
    };
    if (editId) {
      const cust = getCustomer(editId);
      if (cust) Object.assign(cust, payload);
      showToast(state.businessMode === 'seettu' ? 'Seettu member updated!' : 'Customer updated!', 'success');
    } else if (state.businessMode === 'seettu') {
      if (!Array.isArray(state.db.seettuCustomers)) state.db.seettuCustomers = [];
      state.db.seettuCustomers.push({
        id: uid('scust'),
        ...payload,
        blacklisted: false,
        bizType: 'seettu',
        createdAt: new Date().toISOString()
      });
      showToast('Seettu member added!', 'success');
    } else {
      state.db.customers.push({
        id: uid('cust'),
        ...payload,
        bizType: 'cheques',
        createdAt: new Date().toISOString()
      });
      showToast('Customer added!', 'success');
    }
    await saveDb();
    closeModal('modalCustomer');
    renderAll();
  });

  // Print, Download PDF & WhatsApp PDF receipt
  $('btnPrintReceipt').addEventListener('click', () => {
    const prev = document.title;
    if (state.receiptContext?.filename) {
      document.title = state.receiptContext.filename.replace(/\.pdf$/i, '');
      const restore = () => {
        document.title = prev;
        window.removeEventListener('afterprint', restore);
      };
      window.addEventListener('afterprint', restore);
    }
    window.print();
  });
  if ($('btnDownloadReceiptPdf')) {
    $('btnDownloadReceiptPdf').addEventListener('click', handleDownloadReceiptPdf);
  }
  if ($('btnWaReceipt')) {
    $('btnWaReceipt').addEventListener('click', handleWhatsAppReceiptPdf);
  }
  if ($('btnDeleteCustomerModal')) {
    $('btnDeleteCustomerModal').addEventListener('click', async () => {
      const editId = $('customerEditId').value;
      if (editId) await deleteCustomerById(editId);
    });
  }

  // Settings & Reminders
  $('btnSaveBusinessSettings').addEventListener('click', async () => {
    state.db.settings.businessName = $('inputBusinessName').value.trim() || 'OmniLanka Hub';
    state.db.settings.defaultRatePercent = Number($('inputDefaultRate').value ?? 3);
    await saveDb();
    renderAll();
    showToast('Business settings saved!', 'success');
  });

  $('btnSaveReminderTask').addEventListener('click', async () => {
    const enabled = $('chkWindowsReminder').checked;
    const time = $('inputReminderTime').value || '09:00';
    state.db.settings.depositReminderTime = time;
    await saveDb();
    try {
      const res = await fetch('/api/reminder-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled, time })
      });
      if (!res.ok) throw new Error('Failed');
      showToast(enabled ? `Windows reminder set for ${time} daily!` : 'Windows reminder disabled.', 'success');
      renderSettingsView();
    } catch {
      showToast('Could not update Windows Task Scheduler.', 'error');
    }
  });

  async function triggerWindowsPopup() {
    try {
      const res = await fetch('/api/notify', { method: 'POST' });
      const data = await res.json();
      showToast(`Alert sent! Due today: ${data.dueTodayCount}, Overdue: ${data.overdueCount}`, 'success');
    } catch {
      showToast('Could not trigger Windows notification.', 'error');
    }
  }

  $('btnTestWindowsAlert').addEventListener('click', triggerWindowsPopup);
  $('btnTestPopupSidebar').addEventListener('click', triggerWindowsPopup);

  $('btnEnableBrowserNotify').addEventListener('click', async () => {
    if (!('Notification' in window)) {
      showToast('Browser notifications not supported.', 'error');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      fireBrowserDueNotification();
      showToast('Browser notifications enabled!', 'success');
    } else {
      showToast('Notification permission denied.', 'error');
    }
  });

  // Export / Import / Sample
  $('btnExportJson').addEventListener('click', () => {
    downloadFile(
      `omnilankahub-backup-${todayIso()}.json`,
      JSON.stringify(state.db, null, 2),
      'application/json'
    );
  });

  $('btnExportChequesCsv').addEventListener('click', () => {
    const headers = ['ChequeNumber', 'Customer', 'Phone', 'Bank', 'Branch', 'DealDate', 'DepositDate', 'Amount', 'RatePct', 'FeeAmount', 'CashGiven', 'Status', 'ReturnDate', 'ReturnReason', 'Recovered', 'Remaining'];
    const rows = state.db.cheques.map((c) => {
      const cust = getCustomer(c.customerId);
      const rec = getChequeRecoveryStats(c);
      return [
        c.chequeNumber, cust?.name || '', cust?.phone || '', c.bank, c.branch || '',
        c.dealDate, c.chequeDate, c.amount, c.ratePercent, c.feeAmount, c.cashGiven,
        c.status, c.returnDate || '', c.returnReason || '',
        c.status === 'returned' ? rec.recovered : '',
        c.status === 'returned' ? rec.remaining : ''
      ];
    });
    downloadCsv(`cheques-${todayIso()}.csv`, [headers, ...rows]);
  });

  $('btnExportCustomersCsv').addEventListener('click', () => {
    if (state.businessMode === 'seettu') {
      const headers = ['Name', 'Phone', 'NIC', 'Business', 'SeettuGroups', 'WonRounds', 'UnpaidWarikaya'];
      const rows = (state.db.seettuCustomers || []).map((cust) => {
        const ms = getSeettuMemberStats(cust.id);
        return [cust.name, cust.phone || '', cust.nic || '', cust.business || '', ms.groupCount, ms.wonCount, ms.unpaidDue];
      });
      downloadCsv(`seettu-members-${todayIso()}.csv`, [headers, ...rows]);
      return;
    }
    const headers = ['Name', 'Phone', 'NIC', 'Business', 'Risk', 'TotalCheques', 'ReturnedCount', 'TotalVolume', 'TotalProfit', 'UnpaidBalance'];
    const rows = state.db.customers.map((cust) => {
      const s = getCustomerStats(cust.id);
      return [cust.name, cust.phone, cust.nic || '', cust.business || '', s.riskLabel, s.totalCheques, s.returnedCount, s.totalVolume, s.totalFee, s.unpaidBalance];
    });
    downloadCsv(`pd-cheque-customers-${todayIso()}.csv`, [headers, ...rows]);
  });

  $('inputImportJson').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.customers) || !Array.isArray(parsed.cheques)) {
        throw new Error('Invalid backup format');
      }
      normalizeDb(parsed);
      await saveDb();
      renderAll();
      showToast('Backup restored successfully!', 'success');
    } catch {
      showToast('Invalid backup JSON file.', 'error');
    }
    e.target.value = '';
  });

  $('btnLoadSampleData').addEventListener('click', async () => {
    if (hasEnteredRealData()) {
      $('btnLoadSampleData').classList.add('hidden');
      showToast(tr('Sample data is disabled once real data is entered.', 'සැබෑ දත්ත ඇතුළත් කළ පසු Sample Data ලබාගත නොහැක.'), 'info');
      return;
    }
    if ((state.db.cheques.length > 0 || (state.db.seettuGroups || []).length > 0) && !confirm('Replace current demo data with fresh sample data?')) return;
    loadSampleData();
    await saveDb();
    renderAll();
    showToast('Sample demo data loaded!', 'success');
  });

  $('btnClearAllData').addEventListener('click', () => {
    if ($('resetConfirmPassword')) $('resetConfirmPassword').value = '';
    if ($('resetConfirmError')) $('resetConfirmError').classList.add('hidden');
    openModal('modalConfirmReset');
    setTimeout(() => $('resetConfirmPassword')?.focus(), 60);
  });

  if ($('formConfirmReset')) {
    $('formConfirmReset').addEventListener('submit', async (e) => {
      e.preventDefault();
      const sb = getSupabaseClient();
      const pass = ($('resetConfirmPassword')?.value || '');
      const errEl = $('resetConfirmError');
      const btn = $('btnConfirmResetSubmit');

      if (!currentAuthUser?.email || !sb) {
        showToast(tr('Sign in required.', 'පළමුව පිවිසෙන්න.'), 'error');
        return;
      }
      if (!pass) {
        if (errEl) {
          errEl.textContent = tr('Please enter your account password.', 'කරුණාකර ඔබේ මුරපදය ඇතුළත් කරන්න.');
          errEl.classList.remove('hidden');
        }
        return;
      }

      if (btn) btn.disabled = true;
      try {
        const { error } = await sb.auth.signInWithPassword({
          email: currentAuthUser.email,
          password: pass
        });
        if (error) {
          if (errEl) {
            errEl.textContent = tr('Incorrect password. Data was NOT deleted.', 'මුරපදය වැරදියි. දත්ත මකා දැමුවේ නැත.');
            errEl.classList.remove('hidden');
          }
          return;
        }

        state.db.customers = [];
        state.db.seettuCustomers = [];
        state.db.cheques = [];
        state.db.seettuGroups = [];
        await saveDb();
        closeModal('modalConfirmReset');
        renderAll();
        showToast(tr('All data has been reset.', 'සියලු දත්ත මකා දමන ලදී.'), 'info');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  // Seettu navigation, filters & forms
  $('btnNewSeettuSidebar').addEventListener('click', () => openSeettuGroupModal());
  $('btnAddSeettuGroup').addEventListener('click', () => openSeettuGroupModal());

  document.querySelectorAll('#seettuFilterTabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.seettuFilter = btn.dataset.filter;
      document.querySelectorAll('#seettuFilterTabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderSeettuGroups();
    });
  });

  ['sgMemberCount', 'sgInstallment'].forEach((id) => {
    $(id).addEventListener('input', updateSeettuGroupCalc);
    $(id).addEventListener('change', updateSeettuGroupCalc);
  });
  document.querySelectorAll('#sgPotPresetPills .mode-pill').forEach((btn) => {
    btn.addEventListener('click', () => selectSeettuPotPreset(btn.dataset.pot));
  });
  $('sgInstallment').addEventListener('input', syncSeettuPotPillFromValues);
  $('sgMemberCount').addEventListener('input', updateSeettuGroupCalc);

  $('formSeettuGroup').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveSeettuGroupFromForm();
  });
  $('smCustomerSelect').addEventListener('change', updateSeettuMemberWarning);
  $('formSeettuMember').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveSeettuMemberFromForm();
  });
  $('btnFillFullSeettuPay').addEventListener('click', () => {
    $('spAmount').value = $('spAmount').dataset.maxBalance || '';
  });
  $('formSeettuPayment').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveSeettuPaymentFromForm();
  });
  $('swAuctionAmount').addEventListener('input', updateSeettuWinnerNet);
  $('swWinnerSlot').addEventListener('change', updateSeettuWinnerNet);
  $('formSeettuWinner').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveSeettuWinnerFromForm();
  });
  $('btnCopyWaGroup').addEventListener('click', async () => {
    const box = $('waGroupMessage');
    if (!box || !box.value) return;
    try {
      await navigator.clipboard.writeText(box.value);
    } catch {
      box.select();
      document.execCommand('copy');
    }
    showToast(tr('WhatsApp round message copied!', 'WhatsApp පණිවිඩය පිටපත් විය!'), 'success');
  });
  $('btnOpenWaGroup').addEventListener('click', () => {
    openWhatsAppUrl('', $('waGroupMessage').value);
  });

  // Hero Slideshow controls
  $('sliderPrev').addEventListener('click', () => goToSlide(state.sliderIndex - 1));
  $('sliderNext').addEventListener('click', () => goToSlide(state.sliderIndex + 1));
  $('heroSlider').addEventListener('mouseenter', () => { state.sliderPaused = true; });
  $('heroSlider').addEventListener('mouseleave', () => { state.sliderPaused = false; });
  $('sliderTrack').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-slide-action]');
    if (!btn) return;
    const act = btn.dataset.slideAction;
    if (act === 'due') {
      state.chequeFilter = 'due';
      document.querySelectorAll('#chequeStatusTabs .tab-btn').forEach((t) => t.classList.toggle('active', t.dataset.filter === 'due'));
      switchView('cheques');
    } else if (act === 'new') {
      openNewChequeModal();
    } else if (act === 'returns') {
      switchView('returns');
    } else if (act === 'customers') {
      switchView('customers');
    }
  });
}

/* ---------------- Tomorrow & Next Week Deposit Cards + Donut ---------------- */
function renderUpcomingDepositCards() {
  const wrap = $('upcomingDepositCards');
  if (!wrap) return;
  const holding = state.db.cheques.filter((c) => c.status === 'holding');
  const tmrDate = addDaysIso(todayIso(), 1);
  const tmrList = holding.filter((c) => getDueMeta(c).delta === 1);
  const thisWeekList = holding.filter((c) => {
    const d = getDueMeta(c).delta;
    return d >= 2 && d <= 7;
  });
  const nextWeekList = holding.filter((c) => {
    const d = getDueMeta(c).delta;
    return d >= 8 && d <= 14;
  });

  const tmrVal = tmrList.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const thisWeekVal = thisWeekList.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const nextWeekVal = nextWeekList.reduce((s, c) => s + (Number(c.amount) || 0), 0);

  wrap.innerHTML = `
    <div class="fin-kpi fin-kpi-amber is-clickable" data-action="view-kpi" data-id="tomorrow" title="View Tomorrow's Deposit Details">
      <div class="fin-kpi-arrow">→</div>
      <div>
        <div class="fin-kpi-icon">📅</div>
        <div class="fin-kpi-label">Tomorrow for Deposit</div>
        <div class="fin-kpi-value">${fmtShortMoney(tmrVal)}</div>
      </div>
      <div class="fin-kpi-footer">
        <span class="fin-kpi-pill">${tmrList.length} cheque${tmrList.length === 1 ? '' : 's'}</span>
        <span class="fin-kpi-sub">${esc(tmrDate)}</span>
      </div>
    </div>

    <div class="fin-kpi fin-kpi-indigo is-clickable" data-action="view-kpi" data-id="nextWeek" title="View Next Week Deposit Details">
      <div class="fin-kpi-arrow">→</div>
      <div>
        <div class="fin-kpi-icon">🗓️</div>
        <div class="fin-kpi-label">Next Week for Deposit</div>
        <div class="fin-kpi-value">${fmtShortMoney(nextWeekVal)}</div>
      </div>
      <div class="fin-kpi-footer">
        <span class="fin-kpi-pill">${nextWeekList.length} (8–14d)</span>
        <span class="fin-kpi-sub">2–7d: ${fmtShortMoney(thisWeekVal)}</span>
      </div>
    </div>
  `;
}

function renderActivityDonut() {
  const wrap = $('activityDonutWrap');
  if (!wrap) return;
  const cheques = state.db.cheques;
  const buckets = [
    { label: 'In Hand', color: '#669bbc', val: 0 },
    { label: 'Cleared', color: '#48d6d2', val: 0 },
    { label: 'Deposited', color: '#bba2ff', val: 0 },
    { label: 'Returned', color: '#ff9ec3', val: 0 }
  ];
  for (const c of cheques) {
    const amt = Number(c.amount) || 0;
    if (c.status === 'holding') buckets[0].val += amt;
    else if (c.status === 'cleared') buckets[1].val += amt;
    else if (c.status === 'deposited') buckets[2].val += amt;
    else if (c.status === 'returned') buckets[3].val += amt;
  }
  const total = buckets.reduce((s, b) => s + b.val, 0);
  const availNowCheques = cheques.filter((c) => getDueMeta(c).isDueNow);
  const availNowVal = availNowCheques.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const holdingAllVal = buckets[0].val;
  const r = 54;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const segsHtml = total > 0
    ? buckets.filter((b) => b.val > 0).map((b) => {
        const len = (b.val / total) * circ;
        const dash = `${Math.max(4, len - 3).toFixed(2)} ${circ.toFixed(2)}`;
        const seg = `<circle cx="76" cy="76" r="${r}" fill="none" stroke="${b.color}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${dash}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 76 76)"/>`;
        offset += len;
        return seg;
      }).join('')
    : `<circle cx="76" cy="76" r="${r}" fill="none" stroke="#edf2f7" stroke-width="14"/>`;

  wrap.innerHTML = `
    <div class="donut-layout">
      <div class="donut-wrap">
        <svg width="152" height="152" viewBox="0 0 152 152">
          <circle cx="76" cy="76" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="14"/>
          ${segsHtml}
        </svg>
        <div class="donut-center">
          <div class="donut-total">${fmtShortMoney(total)}</div>
          <div class="donut-caption">Total Cheques</div>
        </div>
      </div>
      <div class="donut-legend">
        ${buckets.map((b) => {
          const pct = total > 0 ? Math.round((b.val / total) * 100) : 0;
          return `
            <div class="legend-row">
              <div class="legend-left">
                <span class="legend-dot" style="background:${b.color}"></span>
                <span>${b.label}</span>
              </div>
              <span class="legend-pct">${pct}%</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
    <div class="donut-deposit-strip">
      <button type="button" class="deposit-stat-pill is-ready" data-action="view-kpi" data-id="due">
        <span>Available to Deposit Now</span>
        <strong class="num">${fmtShortMoney(availNowVal)}</strong>
      </button>
      <button type="button" class="deposit-stat-pill" data-action="view-kpi" data-id="portfolio">
        <span>Total In Hand (All)</span>
        <strong class="num">${fmtShortMoney(holdingAllVal)}</strong>
      </button>
    </div>
  `;
}

/* ---------------- Hero Slideshow & Celebrations ---------------- */
function renderHeroSlideshow(m) {
  const customers = state.db.customers;
  let trusted = 0, watch = 0, risky = 0;
  for (const c of customers) {
    const r = getCustomerStats(c.id).risk;
    if (r === 'trusted') trusted++;
    else if (r === 'watch') watch++;
    else risky++;
  }
  const totalCashOut = state.db.cheques.reduce((s, c) => s + (Number(c.cashGiven) || 0), 0);

  const slides = [
    {
      theme: m.dueNowCount > 0 ? 'slide-theme-pink' : 'slide-theme-teal',
      kicker: m.dueNowCount > 0 ? '⏰ Deposit Action Needed' : (m.depositedTodayCount > 0 ? '🏦 Deposited Today · EOD Clear' : '✨ Daily Cheque Pulse'),
      title: m.dueNowCount > 0
        ? `${m.dueNowCount} Cheque(s) Ready for Bank Deposit Today!`
        : (m.depositedTodayCount > 0
            ? `${m.depositedTodayCount} Cheque(s) Deposited Today (${fmtShortMoney(m.depositedTodayVal)})`
            : 'All Scheduled Bank Deposits Are Up To Date'),
      desc: m.dueNowCount > 0
        ? `Don't forget to bank ${fmtMoney(m.dueNowVal)} — mark them deposited in one click.`
        : (m.depositedTodayCount > 0
            ? `Showing until end of day — auto-clears if not marked returned.`
            : `Managing ${m.activeCount} active cheque(s) worth ${fmtShortMoney(m.activePortfolioVal)} smoothly.`),
      metricLabel: m.dueNowCount > 0 ? 'Due For Deposit' : (m.depositedTodayCount > 0 ? 'Deposited Today' : 'Active Portfolio'),
      metricValue: fmtShortMoney(m.dueNowCount > 0 ? m.dueNowVal : (m.depositedTodayCount > 0 ? m.depositedTodayVal : m.activePortfolioVal)),
      ctaLabel: m.dueNowCount > 0 ? 'Deposit Now →' : (m.depositedTodayCount > 0 ? 'View Today →' : '+ New Cheque Deal'),
      ctaAction: (m.dueNowCount > 0 || m.depositedTodayCount > 0) ? 'due' : 'new'
    },
    {
      theme: 'slide-theme-blue',
      kicker: '💰 Profit Spotlight',
      title: `${fmtShortMoney(m.monthFee)} Earned This Month`,
      desc: `Total cash rotated: ${fmtShortMoney(totalCashOut)} · All-time fee earnings: ${fmtShortMoney(m.totalFee)}.`,
      metricLabel: 'All-Time Profit',
      metricValue: fmtShortMoney(m.totalFee),
      ctaLabel: '+ Add Cheque Deal',
      ctaAction: 'new'
    },
    {
      theme: 'slide-theme-pink',
      kicker: '🛡️ Returned Cheque Watch',
      title: m.unpaidReturnsCount > 0
        ? `${m.unpaidReturnsCount} Unpaid Returned Cheque(s) Need Follow-Up`
        : 'Zero Unpaid Returned Cheques',
      desc: m.unpaidReturnsCount > 0
        ? `Track partial cash payments, bank charges, and replacement cheques in real time.`
        : 'Every bounced cheque has been settled — clean recovery ledger!',
      metricLabel: 'Pending Recovery',
      metricValue: fmtShortMoney(m.unpaidTotal),
      ctaLabel: 'Open Recovery Center →',
      ctaAction: 'returns'
    },
    {
      theme: 'slide-theme-purple',
      kicker: '👥 Customer Risk Intelligence',
      title: `${customers.length} Customer(s) in Your Network`,
      desc: `${trusted} Trusted · ${watch} Watch · ${risky} High Risk / Blacklisted — auto-warned before every deal.`,
      metricLabel: 'Trusted Clients',
      metricValue: `${trusted} / ${customers.length}`,
      ctaLabel: 'View Customers →',
      ctaAction: 'customers'
    }
  ];

  state.sliderCount = slides.length;
  $('sliderTrack').innerHTML = slides.map((s) => `
    <div class="hero-slide ${s.theme}">
      <div class="slide-copy">
        <div class="slide-kicker">${s.kicker}</div>
        <h2 class="slide-title">${esc(s.title)}</h2>
        <p class="slide-desc">${esc(s.desc)}</p>
      </div>
      <div class="slide-metric-card">
        <div>
          <div class="slide-metric-label">${esc(s.metricLabel)}</div>
          <div class="slide-metric-value">${esc(s.metricValue)}</div>
        </div>
        <button type="button" class="slide-cta" data-slide-action="${esc(s.ctaAction)}">${esc(s.ctaLabel)}</button>
      </div>
    </div>
  `).join('');

  $('sliderDots').innerHTML = slides.map((_, idx) =>
    `<button type="button" class="slider-dot ${idx === state.sliderIndex ? 'active' : ''}" data-slide-dot="${idx}" aria-label="Slide ${idx + 1}"></button>`
  ).join('');

  document.querySelectorAll('[data-slide-dot]').forEach((dot) => {
    dot.addEventListener('click', () => goToSlide(Number(dot.dataset.slideDot)));
  });

  goToSlide(state.sliderIndex, false);
  startSliderAutoPlay();
}

function goToSlide(index, resetProgress = true) {
  const count = state.sliderCount || 4;
  state.sliderIndex = ((index % count) + count) % count;
  const track = $('sliderTrack');
  if (track) {
    track.style.transform = `translateX(-${state.sliderIndex * 100}%)`;
  }
  document.querySelectorAll('.slider-dot').forEach((dot, idx) => {
    dot.classList.toggle('active', idx === state.sliderIndex);
  });
  if (resetProgress) restartSliderProgressBar();
}

function restartSliderProgressBar() {
  const bar = $('sliderProgressBar');
  if (!bar) return;
  bar.style.transition = 'none';
  bar.style.width = '0%';
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      bar.style.transition = 'width 5.2s linear';
      bar.style.width = '100%';
    });
  });
}

function startSliderAutoPlay() {
  if (state.sliderTimer) clearInterval(state.sliderTimer);
  restartSliderProgressBar();
  state.sliderTimer = setInterval(() => {
    if (!state.sliderPaused && state.activeView === 'dashboard') {
      goToSlide(state.sliderIndex + 1);
    }
  }, 5400);
}

function launchConfetti() {
  const canvas = $('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6'];
  const pieces = Array.from({ length: 75 }, () => ({
    x: canvas.width * (0.2 + Math.random() * 0.6),
    y: canvas.height * 0.35,
    vx: (Math.random() - 0.5) * 12,
    vy: -Math.random() * 11 - 4,
    size: Math.random() * 7 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.25,
    life: 0
  }));

  let frame = 0;
  function tick() {
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of pieces) {
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.32;
      p.rot += p.vrot;
      const alpha = Math.max(0, 1 - p.life / 95);
      if (alpha > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
    }
    if (alive && frame < 110) {
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  requestAnimationFrame(tick);
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadCsv(filename, matrix) {
  const csv = matrix.map((row) =>
    row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
  ).join('\r\n');
  downloadFile(filename, csv, 'text/csv;charset=utf-8;');
}

function fireBrowserDueNotification() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const dueNow = state.db.cheques.filter((c) => getDueMeta(c).isDueNow);
  if (dueNow.length === 0) return;
  const total = dueNow.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  new Notification('OmniLanka Hub Deposit Alert', {
    body: `${dueNow.length} cheque(s) totaling ${fmtShortMoney(total)} are due for bank deposit today/overdue!`
  });
}

function loadSampleData() {
  const t = todayIso();
  const nowIso = new Date().toISOString();
  const customers = [
    { id: 'cust_demo1', name: 'Nimal Perera', phone: '077 451 2290', nic: '198412301234', business: 'Perera Hardware', address: 'Pettah, Colombo 11', notes: 'Regular wholesale client', blacklisted: false, createdAt: nowIso },
    { id: 'cust_demo2', name: 'Ruwan Silva', phone: '071 882 4410', nic: '199023405678', business: 'Silva Auto Parts', address: 'Kandy Road, Kadawatha', notes: 'Had 1 settled return earlier', blacklisted: false, createdAt: nowIso },
    { id: 'cust_demo3', name: 'Kasun Jayawardena', phone: '076 901 3344', nic: '198809112233', business: 'KJ Traders', address: 'High Level Road, Maharagama', notes: 'Unpaid returned cheque — follow up weekly', blacklisted: false, createdAt: nowIso },
    { id: 'cust_demo4', name: 'Chaminda Fernando', phone: '077 320 9981', nic: '198205140891', business: 'Fernando Textiles', address: 'Pamunuwa, Maharagama', notes: 'Trusted garment buyer', blacklisted: false, createdAt: nowIso },
    { id: 'cust_demo5', name: 'Suresh Kumar', phone: '075 612 7700', nic: '199130204455', business: 'SK Electronics', address: 'Galle Road, Wellawatte', notes: 'Do not accept new cheques until old balance is cleared', blacklisted: true, createdAt: nowIso },
    { id: 'cust_demo6', name: 'Mahesh Bandara', phone: '077 884 1122', nic: '198611223344', business: 'Bandara Distributors', address: 'Peradeniya Rd, Kandy', notes: 'Fast-moving distributor', blacklisted: false, createdAt: nowIso },
    { id: 'cust_demo7', name: 'Dilshan Wijesinghe', phone: '072 553 6699', nic: '199304157788', business: 'DW Timber & Mills', address: 'Galle Rd, Moratuwa', notes: 'Occasional 4% deals', blacklisted: false, createdAt: nowIso },
    { id: 'cust_demo8', name: 'Tharaka Senanayake', phone: '078 441 9020', nic: '198907281155', business: 'Senanayake Motors', address: 'Negombo Rd, Wattala', notes: 'Reliable regular customer', blacklisted: false, createdAt: nowIso }
  ];

  const rows = [
    // Overdue (3)
    ['chq_demo1', 'cust_demo2', '882104', 'Sampath Bank', 'Kadawatha', -32, -2, 120000, 3, 'holding', { notes: 'Overdue — deposit immediately' }],
    ['chq_demo2', 'cust_demo6', '412019', 'Commercial Bank', 'Kandy', -28, -3, 175000, 3, 'holding', { notes: '3 days overdue' }],
    ['chq_demo3', 'cust_demo7', '903112', 'Seylan Bank', 'Moratuwa', -25, -1, 95000, 4, 'holding', { notes: 'Yesterday date — deposit today', originalChequeDate: addDaysIso(t, -6), holdHistory: [{ id: 'h1', number: 1, fromDate: addDaysIso(t, -6), toDate: addDaysIso(t, -1), extraFee: 1000, reason: 'Client requested 5 days hold', requestedAt: addDaysIso(t, -6) }] }],
    // Due Today (4)
    ['chq_demo4', 'cust_demo1', '551024', 'Commercial Bank', 'Pettah', -30, 0, 250000, 3, 'holding', { notes: 'Due for deposit today' }],
    ['chq_demo5', 'cust_demo4', '319450', 'Hatton National Bank (HNB)', 'Maharagama', -14, 0, 180000, 3, 'holding', { notes: 'Second cheque due today' }],
    ['chq_demo6', 'cust_demo8', '661204', 'NDB Bank', 'Wattala', -21, 0, 145000, 3.5, 'holding', { notes: 'Due today' }],
    ['chq_demo7', 'cust_demo6', '412055', 'Bank of Ceylon (BOC)', 'Kandy', -18, 0, 210000, 3, 'holding', { notes: 'Due today' }],
    // Deposited Today (awaiting EOD clear) (3)
    ['chq_demo8', 'cust_demo4', '319402', 'Bank of Ceylon (BOC)', 'Nugegoda', -12, 0, 150000, 3, 'deposited', { depositDate: t, depositBankAccount: 'Commercial Bank Main A/C', depositSlipNo: 'DEP-9041', notes: 'Deposited today — EOD auto-clear' }],
    ['chq_demo9', 'cust_demo1', '551039', 'Commercial Bank', 'Pettah', -20, 0, 165000, 3, 'deposited', { depositDate: t, depositBankAccount: 'Commercial Bank Main A/C', depositSlipNo: 'DEP-9042', notes: 'Deposited this morning' }],
    ['chq_demo10', 'cust_demo8', '661189', 'Sampath Bank', 'Wattala', -19, 0, 88000, 3, 'deposited', { depositDate: t, depositBankAccount: 'Sampath Current A/C', depositSlipNo: 'DEP-9043', notes: 'Banked today' }],
    // Tomorrow (4)
    ['chq_demo11', 'cust_demo4', '319510', 'Sampath Bank', 'Maharagama', -7, 1, 135000, 3, 'holding', { notes: 'Deposit tomorrow' }],
    ['chq_demo12', 'cust_demo1', '551060', 'Hatton National Bank (HNB)', 'Pettah', -15, 1, 225000, 3, 'holding', { notes: 'Tomorrow Pettah batch' }],
    ['chq_demo13', 'cust_demo6', '412080', 'Commercial Bank', 'Kandy', -11, 1, 160000, 3, 'holding', { notes: 'Tomorrow deposit' }],
    ['chq_demo14', 'cust_demo7', '903155', 'DFCC Bank', 'Moratuwa', -9, 1, 110000, 4, 'holding', { notes: '4% timber deal — tomorrow' }],
    // This Week (Days 2-7) (6)
    ['chq_demo15', 'cust_demo1', '551088', 'Hatton National Bank (HNB)', 'Fort', -10, 4, 200000, 3, 'holding', { notes: 'This week' }],
    ['chq_demo16', 'cust_demo8', '661230', 'People\'s Bank', 'Wattala', -14, 2, 175000, 3, 'holding', { notes: 'In 2 days' }],
    ['chq_demo17', 'cust_demo2', '882140', 'Sampath Bank', 'Kadawatha', -12, 3, 140000, 3, 'holding', { notes: 'In 3 days' }],
    ['chq_demo18', 'cust_demo4', '319540', 'Commercial Bank', 'Maharagama', -8, 5, 260000, 3, 'holding', { notes: 'In 5 days' }],
    ['chq_demo19', 'cust_demo6', '412101', 'Nations Trust Bank', 'Kandy', -6, 6, 190000, 3.5, 'holding', { notes: 'In 6 days' }],
    ['chq_demo20', 'cust_demo7', '903188', 'Pan Asia Bank', 'Moratuwa', -4, 7, 125000, 4, 'holding', { notes: 'End of this week' }],
    // Next Week (Days 8-14) (6)
    ['chq_demo21', 'cust_demo1', '551145', 'Commercial Bank', 'Pettah', -5, 9, 275000, 3, 'holding', { notes: 'Next week' }],
    ['chq_demo22', 'cust_demo8', '661265', 'Sampath Bank', 'Wattala', -6, 8, 155000, 3, 'holding', { notes: 'Next week start' }],
    ['chq_demo23', 'cust_demo4', '319590', 'Hatton National Bank (HNB)', 'Maharagama', -4, 10, 320000, 3, 'holding', { notes: 'Large next week cheque' }],
    ['chq_demo24', 'cust_demo6', '412130', 'Bank of Ceylon (BOC)', 'Kandy', -3, 11, 185000, 3, 'holding', { notes: 'Next week' }],
    ['chq_demo25', 'cust_demo2', '882195', 'Commercial Bank', 'Kadawatha', -2, 12, 98000, 3.5, 'holding', { notes: 'Held once earlier', originalChequeDate: addDaysIso(t, 5), holdHistory: [{ id: 'h2', number: 1, fromDate: addDaysIso(t, 5), toDate: addDaysIso(t, 12), extraFee: 1500, reason: 'Client requested 7-day extension', requestedAt: addDaysIso(t, -1) }] }],
    ['chq_demo26', 'cust_demo7', '903210', 'Seylan Bank', 'Moratuwa', -1, 14, 215000, 4, 'holding', { notes: 'Next week end' }],
    // Later (>14 days) (3)
    ['chq_demo27', 'cust_demo1', '551200', 'Commercial Bank', 'Pettah', -2, 18, 350000, 3, 'holding', { notes: 'Later this month' }],
    ['chq_demo28', 'cust_demo4', '319620', 'NDB Bank', 'Nugegoda', -1, 22, 240000, 3, 'holding', { notes: 'Next month' }],
    ['chq_demo29', 'cust_demo8', '661300', 'Hatton National Bank (HNB)', 'Wattala', 0, 28, 195000, 3, 'holding', { notes: 'New 28-day PD cheque' }],
    // Cleared (5 — realized profits across months)
    ['chq_demo30', 'cust_demo1', '449012', 'Commercial Bank', 'Pettah', -45, -15, 300000, 3, 'cleared', { depositDate: addDaysIso(t, -15), clearedDate: addDaysIso(t, -13), notes: 'Cleared smoothly' }],
    ['chq_demo31', 'cust_demo4', '318900', 'Hatton National Bank (HNB)', 'Maharagama', -36, -6, 260000, 3, 'cleared', { depositDate: addDaysIso(t, -6), clearedDate: addDaysIso(t, -5), notes: 'Cleared this month' }],
    ['chq_demo32', 'cust_demo6', '411800', 'Commercial Bank', 'Kandy', -40, -9, 180000, 3, 'cleared', { depositDate: addDaysIso(t, -9), clearedDate: addDaysIso(t, -8), autoCleared: true, notes: 'Auto-cleared EOD' }],
    ['chq_demo33', 'cust_demo1', '448800', 'Commercial Bank', 'Pettah', -75, -45, 220000, 3, 'cleared', { depositDate: addDaysIso(t, -45), clearedDate: addDaysIso(t, -43), notes: 'Cleared earlier month' }],
    ['chq_demo34', 'cust_demo8', '660910', 'Sampath Bank', 'Wattala', -62, -32, 160000, 3, 'cleared', { depositDate: addDaysIso(t, -32), clearedDate: addDaysIso(t, -30), notes: 'Cleared last month' }],
    // Returned (4 — 1 settled, 3 unpaid/partial recovery)
    ['chq_demo35', 'cust_demo2', '881990', 'Sampath Bank', 'Kadawatha', -43, -20, 95000, 3, 'returned', { depositDate: addDaysIso(t, -20), returnDate: addDaysIso(t, -18), returnReason: 'Effects Not Cleared', returnCharge: 1000, returnNotes: 'Customer paid full cash + bank charge', recoveries: [{ id: 'rec_demo1', date: addDaysIso(t, -15), amount: 96000, method: 'Cash', notes: 'Settled in full' }] }],
    ['chq_demo36', 'cust_demo3', '771290', 'Nations Trust Bank', 'Maharagama', -35, -10, 150000, 3, 'returned', { depositDate: addDaysIso(t, -10), returnDate: addDaysIso(t, -8), returnReason: 'Insufficient Funds (RD)', returnCharge: 1500, returnNotes: 'Promised balance by Friday', recoveries: [{ id: 'rec_demo2', date: addDaysIso(t, -5), amount: 60000, method: 'Cash', notes: 'First installment' }] }],
    ['chq_demo37', 'cust_demo5', '604311', 'Seylan Bank', 'Wellawatte', -105, -14, 110000, 4, 'returned', { depositDate: addDaysIso(t, -14), returnDate: addDaysIso(t, -12), returnReason: 'Payment Stopped by Drawer', returnCharge: 2000, returnNotes: 'Customer blacklisted after stop payment', recoveries: [{ id: 'rec_demo3', date: addDaysIso(t, -7), amount: 25000, method: 'Bank Transfer', notes: 'Partial recovery' }] }],
    ['chq_demo38', 'cust_demo3', '771315', 'Nations Trust Bank', 'Maharagama', -26, -4, 85000, 3, 'returned', { depositDate: addDaysIso(t, -4), returnDate: addDaysIso(t, -3), returnReason: 'Insufficient Funds (RD)', returnCharge: 1000, returnNotes: 'Second bounce from KJ Traders', recoveries: [] }]
  ];

  state.db.customers = customers;
  state.db.seettuCustomers = [
    { id: 'scust_demo1', name: 'Owner (Slot 1)', phone: '077 100 1000', nic: '', business: '', address: '', notes: 'Organizer', blacklisted: false, bizType: 'seettu', createdAt: nowIso },
    { id: 'scust_demo2', name: 'Samantha Perera', phone: '077 214 5588', nic: '', business: '', address: '', notes: '', blacklisted: false, bizType: 'seettu', createdAt: nowIso },
    { id: 'scust_demo3', name: 'janaka Jayawardena', phone: '071 445 8890', nic: '', business: '', address: '', notes: '', blacklisted: false, bizType: 'seettu', createdAt: nowIso },
    { id: 'scust_demo4', name: 'Nadeesha Silva', phone: '076 312 7744', nic: '', business: '', address: '', notes: '', blacklisted: false, bizType: 'seettu', createdAt: nowIso },
    { id: 'scust_demo5', name: 'Pradeep Kumara', phone: '077 890 3311', nic: '', business: '', address: '', notes: '', blacklisted: false, bizType: 'seettu', createdAt: nowIso },
    { id: 'scust_demo6', name: 'Chathura Bandara', phone: '075 667 2210', nic: '', business: '', address: '', notes: '', blacklisted: false, bizType: 'seettu', createdAt: nowIso },
    { id: 'scust_demo7', name: 'Sanduni Fernando', phone: '078 554 9012', nic: '', business: '', address: '', notes: '', blacklisted: false, bizType: 'seettu', createdAt: nowIso },
    { id: 'scust_demo8', name: 'Roshan Rathnayake', phone: '072 998 4421', nic: '', business: '', address: '', notes: '', blacklisted: false, bizType: 'seettu', createdAt: nowIso },
    { id: 'scust_demo9', name: 'Malith Gunasekara', phone: '077 601 8833', nic: '', business: '', address: '', notes: '', blacklisted: false, bizType: 'seettu', createdAt: nowIso },
    { id: 'scust_demo10', name: 'Ishara Wickramasinghe', phone: '071 334 5500', nic: '', business: '', address: '', notes: '', blacklisted: false, bizType: 'seettu', createdAt: nowIso }
  ];
  state.db.cheques = rows.map(([id, customerId, chequeNumber, bank, branch, dealOff, chqOff, amount, monthlyRate, status, extra]) => {
    const dealDate = addDaysIso(t, dealOff);
    const chequeDate = addDaysIso(t, chqOff);
    const days = getChequeHoldingDays(dealDate, chequeDate);
    const calc = calcDailyChequeInterest(amount, monthlyRate, days);
    const baseFee = Number(calc.fee.toFixed(2));
    const extraHold = Array.isArray(extra.holdHistory)
      ? extra.holdHistory.reduce((s, h) => s + (Number(h.extraFee) || 0), 0)
      : 0;
    return {
      id,
      customerId,
      chequeNumber,
      bank,
      branch,
      dealDate,
      chequeDate,
      holdingDays: days,
      amount,
      monthlyRatePercent: monthlyRate,
      ratePercent: Number(calc.effectiveRate.toFixed(4)),
      extraHoldFee: extraHold,
      feeAmount: Number((baseFee + extraHold).toFixed(2)),
      cashGiven: Number((amount - baseFee).toFixed(2)),
      discountMode: monthlyRate === 3 ? 'flat3' : monthlyRate === 4 ? 'flat4' : 'customPct',
      status,
      recoveries: [],
      createdAt: nowIso,
      ...extra
    };
  });

  // Sample Bidding Seettuwa Groups (50,000, 75,000, 150,000, 250,000 tiers)
  state.db.seettuGroups = buildBiddingSeettuDemoGroups(t, nowIso);
}

/* ---------------- Seettu Business Engine ---------------- */
function calcSeettuRoundDate(startDate, frequency, customDays, roundNo) {
  const idx = Math.max(0, roundNo - 1);
  if (frequency === 'weekly') return addDaysIso(startDate, idx * 7);
  if (frequency === 'custom') return addDaysIso(startDate, idx * (Number(customDays) || 10));
  return addMonthsIso(startDate, idx);
}

function getSeettuRoundWinnerPayout(group, round) {
  const count = Math.max(2, Number(group?.memberCount) || 10);
  const baseRental = Number(group?.installmentAmount) || 0;
  const pot = baseRental * count;
  if (!round) return Math.max(0, pot - baseRental);
  if (round.roundNo === 1 && round.isOwnerRound !== false) {
    return Math.max(0, pot - baseRental);
  }
  const auctionAmt = Number(round.auctionAmount ?? round.bidDiscount) || 0;
  if (auctionAmt > 0) {
    return Math.max(0, pot - auctionAmt);
  }
  return Math.max(0, pot - baseRental);
}

function getSeettuRoundRental(group, round) {
  const count = Math.max(2, Number(group?.memberCount) || 10);
  const baseRental = Number(group?.installmentAmount) || 0;
  const pot = baseRental * count;
  if (!round || (round.roundNo === 1 && round.isOwnerRound !== false)) {
    return baseRental;
  }
  const auctionAmt = Number(round.auctionAmount ?? round.bidDiscount) || 0;
  if (auctionAmt > 0) {
    const netWin = Math.max(0, pot - auctionAmt);
    return Number((netWin / (count - 1)).toFixed(2));
  }
  return baseRental;
}

function getSeettuBaseOrgFee(group) {
  const pot = (Number(group.installmentAmount) || 0) * (Number(group.memberCount) || 0);
  if (group.organizerFeeType === 'fixedFee') return Number(group.organizerFeeValue) || 0;
  if (group.organizerFeeType === 'percent') return Number(((pot * (Number(group.organizerFeeValue) || 0)) / 100).toFixed(2));
  return 0;
}

function getSeettuMemberSummary(group, member) {
  const today = todayIso();
  const rounds = Array.isArray(group.rounds) ? group.rounds : [];
  let dueRoundsCount = 0;
  let paidRoundsCount = 0;
  let onTimeCount = 0;
  let lateCount = 0;
  let unpaidCount = 0;
  let unpaidBalance = 0;
  const unpaidRounds = [];

  for (const r of rounds) {
    if (r.dueDate <= today) {
      if (r.winnerSlotNo === member.slotNo) {
        dueRoundsCount++;
        paidRoundsCount++;
        onTimeCount++;
        continue;
      }
      const rInst = getSeettuRoundRental(group, r);
      dueRoundsCount++;
      const p = r.payments?.[member.slotNo];
      const paid = Number(p?.paidAmount) || 0;
      if (paid >= rInst - 0.01) {
        paidRoundsCount++;
        if (p?.paidDate && p.paidDate <= r.dueDate) onTimeCount++;
        else lateCount++;
      } else {
        unpaidCount++;
        const bal = Math.max(0, rInst - paid);
        unpaidBalance += bal;
        unpaidRounds.push({ roundNo: r.roundNo, dueDate: r.dueDate, balance: bal });
      }
    }
  }

  const wonRound = rounds.find((r) => r.winnerSlotNo === member.slotNo && r.payoutStatus === 'paid') || null;
  const assignedRound = rounds.find((r) => r.winnerSlotNo === member.slotNo) || null;
  let punctuality = 'new';
  if (unpaidCount > 0) punctuality = 'unpaid';
  else if (dueRoundsCount > 0 && lateCount === 0) punctuality = 'ontime';
  else if (lateCount > 0) punctuality = 'late';

  return {
    dueRoundsCount,
    paidRoundsCount,
    onTimeCount,
    lateCount,
    unpaidCount,
    unpaidBalance,
    unpaidRounds,
    wonRound,
    assignedRound,
    punctuality
  };
}

function getSeettuGroupStats(group) {
  const today = todayIso();
  const inst = Number(group.installmentAmount) || 0;
  const count = Number(group.memberCount) || 0;
  const pot = inst * count;
  const rounds = Array.isArray(group.rounds) ? group.rounds : [];
  const members = Array.isArray(group.members) ? group.members : [];

  const unpaidDueItems = [];
  const pendingPayoutRounds = [];
  let paidRoundsCount = 0;
  let totalCollectedAll = 0;
  let commissionEarned = 0;

  for (const r of rounds) {
    const rInst = getSeettuRoundRental(group, r);
    const payments = r.payments || {};
    let roundCollected = 0;
    for (const m of members) {
      if (r.winnerSlotNo === m.slotNo) continue;
      const p = payments[m.slotNo];
      const paid = Number(p?.paidAmount) || 0;
      roundCollected += paid;
      if (r.dueDate <= today && (rInst - paid) > 0.01) {
        unpaidDueItems.push({
          group,
          round: r,
          member: m,
          owed: rInst,
          paid,
          balance: Math.max(0, rInst - paid)
        });
      }
    }
    totalCollectedAll += roundCollected;
    if (r.payoutStatus === 'paid') {
      paidRoundsCount++;
      commissionEarned += Number(r.organizerFee) || 0;
    } else if (r.dueDate <= today) {
      pendingPayoutRounds.push(r);
    }
  }

  const memberSummaries = members.map((m) => ({ member: m, summary: getSeettuMemberSummary(group, m) }));
  const paidOutMembersCount = memberSummaries.filter((x) => !!x.summary.wonRound).length;
  const waitingMembersCount = Math.max(0, members.length - paidOutMembersCount);
  const unpaidMembersCount = memberSummaries.filter((x) => x.summary.unpaidCount > 0).length;
  const onTimeMembersCount = memberSummaries.filter((x) => x.summary.punctuality === 'ontime').length;
  const lateMembersCount = memberSummaries.filter((x) => x.summary.punctuality === 'late').length;

  const currentRound = rounds.find((r) => r.payoutStatus !== 'paid') || rounds[rounds.length - 1] || null;
  const isCompleted = rounds.length > 0 && paidRoundsCount === rounds.length && unpaidDueItems.length === 0;

  return {
    pot,
    paidRoundsCount,
    totalRounds: rounds.length,
    totalCollectedAll,
    commissionEarned,
    unpaidDueItems,
    pendingPayoutRounds,
    memberSummaries,
    paidOutMembersCount,
    waitingMembersCount,
    unpaidMembersCount,
    onTimeMembersCount,
    lateMembersCount,
    currentRound,
    isCompleted
  };
}

function renderSeettuDashboard() {
  const groups = state.db.seettuGroups || [];
  let activeCount = 0;
  let totalPool = 0;
  let totalCommission = 0;
  const allDueItems = [];
  const allPendingPayouts = [];

  for (const g of groups) {
    const gs = getSeettuGroupStats(g);
    if (!gs.isCompleted) {
      activeCount++;
      totalPool += gs.pot;
    }
    totalCommission += gs.commissionEarned;
    allDueItems.push(...gs.unpaidDueItems);
    for (const r of gs.pendingPayoutRounds) {
      allPendingPayouts.push({ group: g, round: r, stats: gs });
    }
  }

  const totalDueMoney = allDueItems.reduce((s, x) => s + x.balance, 0);
  const totalPayoutMoney = allPendingPayouts.reduce((s, x) => s + (Number(x.round.payoutAmount) || x.stats.pot), 0);

  renderSeettuSlideshow({
    activeCount,
    totalPool,
    totalCommission,
    dueCount: allDueItems.length,
    totalDueMoney,
    payoutCount: allPendingPayouts.length,
    totalPayoutMoney
  });

  const SEETTU_TIERS = [
    { rental: 50000, cls: 'fin-kpi-teal', icon: '🪙' },
    { rental: 75000, cls: 'fin-kpi-blue', icon: '💎' },
    { rental: 150000, cls: 'fin-kpi-pink', icon: '🏆' },
    { rental: 250000, cls: 'fin-kpi-purple', icon: '👑' }
  ];

  $('seettuDashboardKpis').innerHTML = SEETTU_TIERS.map((tier) => {
    const matches = groups.filter((g) => Math.round(Number(g.installmentAmount) || 0) === tier.rental);
    const activeGrp = matches.find((g) => !getSeettuGroupStats(g).isCompleted) || matches[0] || null;
    if (activeGrp) {
      const gs = getSeettuGroupStats(activeGrp);
      const curR = gs.currentRound?.roundNo || 1;
      const dueCnt = gs.unpaidMembersCount;
      return `
        <div class="fin-kpi ${tier.cls} is-clickable" data-action="view-seettu" data-id="${esc(activeGrp.id)}" title="${esc(activeGrp.name)}">
          <div class="fin-kpi-arrow">→</div>
          <div>
            <div class="fin-kpi-icon">${tier.icon}</div>
            <div class="fin-kpi-label">${fmtShortMoney(tier.rental)} ${tr('Bidding Seettuwa', 'වෙන්දේසි සීට්ටුව')}</div>
            <div class="fin-kpi-value">${fmtShortMoney(gs.pot)}</div>
          </div>
          <div class="fin-kpi-footer">
            <span class="fin-kpi-pill">${activeGrp.memberCount} ${tr('members', 'සාමාජික')} · R${curR}</span>
            <span class="fin-kpi-sub">${dueCnt > 0 ? `${dueCnt} ${tr('unpaid', 'නොගෙවූ')}` : tr('Up to date', 'සියල්ල ගෙවා ඇත')}</span>
          </div>
        </div>
      `;
    }
    return `
      <div class="fin-kpi ${tier.cls} is-clickable" data-action="seettu-new-tier" data-tier="${tier.rental}" title="${tr('Create new Seettuwa', 'නව සීට්ටුවක් අරඹන්න')}">
        <div class="fin-kpi-arrow">+</div>
        <div>
          <div class="fin-kpi-icon">${tier.icon}</div>
          <div class="fin-kpi-label">${fmtShortMoney(tier.rental)} ${tr('Bidding Seettuwa', 'වෙන්දේසි සීට්ටුව')}</div>
          <div class="fin-kpi-value">${fmtShortMoney(tier.rental)}</div>
        </div>
        <div class="fin-kpi-footer">
          <span class="fin-kpi-pill">+ ${tr('Start Seettu', 'අරඹන්න')}</span>
          <span class="fin-kpi-sub">10 × ${fmtShortMoney(tier.rental)} = ${fmtShortMoney(tier.rental * 10)}</span>
        </div>
      </div>
    `;
  }).join('');

  // Active Seettu Groups cards
  if (groups.length === 0) {
    $('seettuDashGroups').innerHTML = `<div class="empty-state">No Seettu groups yet. Click <strong>+ New Seettu</strong> to create your first group!</div>`;
  } else {
    $('seettuDashGroups').innerHTML = `<div class="queue-list">${groups.map((g) => {
      const gs = getSeettuGroupStats(g);
      const cur = gs.currentRound;
      const pct = gs.totalRounds > 0 ? Math.round((gs.paidRoundsCount / gs.totalRounds) * 100) : 0;
      const filledSegs = Math.round((pct / 100) * 10);
      const segHtml = Array.from({ length: 10 }, (_, idx) => `<div class="seg-unit ${idx < filledSegs ? 'filled-teal' : ''}"></div>`).join('');
      return `
        <div class="queue-item is-clickable" data-action="view-seettu" data-id="${esc(g.id)}">
          <div class="queue-main">
            <div class="queue-title">
              <span>${esc(g.name)}</span>
              <span class="chip chip-deposited">Bidding Seettuwa</span>
              ${gs.unpaidDueItems.length > 0 ? `<span class="chip chip-overdue">${gs.unpaidDueItems.length} due</span>` : '<span class="chip chip-cleared">Up to date</span>'}
            </div>
            <div class="queue-meta">
              <strong>${g.memberCount} Members</strong> ·
              Paid Out: <strong>${gs.paidOutMembersCount}/${g.memberCount}</strong> ·
              Unpaid: <strong class="${gs.unpaidMembersCount > 0 ? 'text-red' : 'text-green'}">${gs.unpaidMembersCount}</strong> ·
              On-Time: <strong class="text-green">${gs.onTimeMembersCount}</strong>
              ${cur ? ` · R${cur.roundNo} (${esc(cur.dueDate)})` : ''}
            </div>
            <div class="seg-bar mt-8">${segHtml}</div>
          </div>
          <div class="queue-right">
            <button class="btn btn-sm btn-primary" data-action="view-seettu" data-id="${esc(g.id)}">Open →</button>
          </div>
        </div>
      `;
    }).join('')}</div>`;
  }

  // Due & Overdue Member Collections
  if (allDueItems.length === 0) {
    $('seettuDashDueList').innerHTML = `<div class="empty-state">All due Seettu member installments are collected!</div>`;
  } else {
    $('seettuDashDueList').innerHTML = `<div class="queue-list">${allDueItems.slice(0, 8).map((item) => {
      const cust = getCustomer(item.member.customerId);
      const stats = item.member.customerId ? getCustomerStats(item.member.customerId) : null;
      const isPast = item.round.dueDate < todayIso();
      return `
        <div class="queue-item ${isPast ? 'is-overdue' : 'is-today'}">
          <div class="queue-main">
            <div class="queue-title">
              <span>${esc(cust?.name || `Slot #${item.member.slotNo}`)}</span>
              ${stats ? getRiskChipHtml(stats) : ''}
              <span class="chip ${isPast ? 'chip-overdue' : 'chip-due-today'}">R${item.round.roundNo} · ${esc(item.round.dueDate)}</span>
            </div>
            <div class="queue-meta">${esc(item.group.name)}${cust?.phone ? ' · ' + esc(cust.phone) : ''} · Paid ${fmtShortMoney(item.paid)} / ${fmtShortMoney(item.owed)}</div>
          </div>
          <div class="queue-right">
            <div class="queue-amount text-red num">${fmtShortMoney(item.balance)}</div>
            <button class="btn btn-sm btn-success" data-action="seettu-collect" data-id="${esc(item.group.id)}" data-round="${item.round.roundNo}" data-slot="${item.member.slotNo}">Collect</button>
          </div>
        </div>
      `;
    }).join('')}</div>`;
  }

  // Pending Winner Payouts
  if (allPendingPayouts.length === 0) {
    $('seettuDashPayouts').innerHTML = `<div class="empty-state">No pending Seettu winner payouts right now.</div>`;
  } else {
    $('seettuDashPayouts').innerHTML = `<div class="queue-list">${allPendingPayouts.map(({ group, round, stats }) => {
      const winMember = (group.members || []).find((m) => m.slotNo === round.winnerSlotNo);
      const winCust = winMember?.customerId ? getCustomer(winMember.customerId) : null;
      const net = Number(round.payoutAmount) || (stats.pot - (Number(round.organizerFee) || 0) - (Number(round.bidDiscount) || 0));
      return `
        <div class="queue-item is-today">
          <div class="queue-main">
            <div class="queue-title">
              <span>${esc(group.name)} · Round ${round.roundNo}</span>
            </div>
            <div class="queue-meta">
              Winner: <strong>${esc(winCust?.name || (winMember ? `Slot #${winMember.slotNo}` : 'Not selected'))}</strong> · Due ${esc(round.dueDate)}
            </div>
          </div>
          <div class="queue-right">
            <div class="queue-amount num">${fmtShortMoney(net)}</div>
            <button class="btn btn-sm btn-primary" data-action="seettu-winner" data-id="${esc(group.id)}" data-round="${round.roundNo}">Pay Winner</button>
          </div>
        </div>
      `;
    }).join('')}</div>`;
  }
}

function renderSeettuSlideshow(m) {
  const slides = [
    {
      theme: m.dueCount > 0 ? 'slide-theme-pink' : 'slide-theme-teal',
      kicker: m.dueCount > 0 ? '⏰ Seettu Collections Due' : '✨ Seettu Collections Clear',
      title: m.dueCount > 0 ? `${m.dueCount} Member Installment(s) Pending` : 'All Due Seettu Installments Collected',
      desc: m.dueCount > 0 ? `Collect ${fmtMoney(m.totalDueMoney)} from members for current/past rounds.` : `Managing ${m.activeCount} active Seettu group(s) smoothly.`,
      metricLabel: 'Due Collections',
      metricValue: fmtShortMoney(m.dueCount > 0 ? m.totalDueMoney : m.totalPool),
      ctaLabel: m.dueCount > 0 ? 'View Due Groups →' : '+ New Seettu Group',
      ctaAction: m.dueCount > 0 ? 'due' : 'new'
    },
    {
      theme: 'slide-theme-blue',
      kicker: '💰 Organizer Profit',
      title: `${fmtShortMoney(m.totalCommission)} Commission Earned`,
      desc: `Active pool volume across all Seettu groups: ${fmtShortMoney(m.totalPool)}.`,
      metricLabel: 'Total Commission',
      metricValue: fmtShortMoney(m.totalCommission),
      ctaLabel: 'All Seettu Groups →',
      ctaAction: 'groups'
    },
    {
      theme: 'slide-theme-purple',
      kicker: '🏆 Winner Payouts',
      title: m.payoutCount > 0 ? `${m.payoutCount} Round Payout(s) Pending` : 'All Due Winner Payouts Paid',
      desc: m.payoutCount > 0 ? `Net payouts ready: ${fmtMoney(m.totalPayoutMoney)}.` : 'Every completed round has been paid to its winner.',
      metricLabel: 'Pending Payouts',
      metricValue: fmtShortMoney(m.totalPayoutMoney),
      ctaLabel: 'Manage Rounds →',
      ctaAction: 'groups'
    }
  ];

  state.seettuSliderCount = slides.length;
  $('seettuSliderTrack').innerHTML = slides.map((s) => `
    <div class="hero-slide ${s.theme}">
      <div class="slide-copy">
        <div class="slide-kicker">${s.kicker}</div>
        <h2 class="slide-title">${esc(s.title)}</h2>
        <p class="slide-desc">${esc(s.desc)}</p>
      </div>
      <div class="slide-metric-card">
        <div>
          <div class="slide-metric-label">${esc(s.metricLabel)}</div>
          <div class="slide-metric-value">${esc(s.metricValue)}</div>
        </div>
        <button type="button" class="slide-cta" data-seettu-slide-action="${esc(s.ctaAction)}">${esc(s.ctaLabel)}</button>
      </div>
    </div>
  `).join('');

  $('seettuSliderDots').innerHTML = slides.map((_, idx) =>
    `<button type="button" class="slider-dot ${idx === state.seettuSliderIndex ? 'active' : ''}" data-seettu-dot="${idx}"></button>`
  ).join('');
  document.querySelectorAll('[data-seettu-dot]').forEach((d) => {
    d.addEventListener('click', () => goToSeettuSlide(Number(d.dataset.seettuDot)));
  });

  goToSeettuSlide(state.seettuSliderIndex, false);
  if (state.seettuSliderTimer) clearInterval(state.seettuSliderTimer);
  restartSeettuProgressBar();
  state.seettuSliderTimer = setInterval(() => {
    if (!state.seettuSliderPaused && state.activeView === 'seettu-dashboard') {
      goToSeettuSlide(state.seettuSliderIndex + 1);
    }
  }, 5400);
}

function goToSeettuSlide(index, resetProgress = true) {
  const count = state.seettuSliderCount || 3;
  state.seettuSliderIndex = ((index % count) + count) % count;
  const track = $('seettuSliderTrack');
  if (track) track.style.transform = `translateX(-${state.seettuSliderIndex * 100}%)`;
  document.querySelectorAll('#seettuSliderDots .slider-dot').forEach((d, i) => d.classList.toggle('active', i === state.seettuSliderIndex));
  if (resetProgress) restartSeettuProgressBar();
}

function restartSeettuProgressBar() {
  const bar = $('seettuSliderProgressBar');
  if (!bar) return;
  bar.style.transition = 'none';
  bar.style.width = '0%';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    bar.style.transition = 'width 5.2s linear';
    bar.style.width = '100%';
  }));
}

function renderSeettuGroups() {
  const q = state.searchQuery.trim().toLowerCase();
  const list = (state.db.seettuGroups || []).filter((g) => {
    const gs = getSeettuGroupStats(g);
    if (state.seettuFilter === 'active' && gs.isCompleted) return false;
    if (state.seettuFilter === 'completed' && !gs.isCompleted) return false;
    if (state.seettuFilter === 'due' && gs.unpaidDueItems.length === 0) return false;
    if (q) {
      const memberNames = (g.members || []).map((m) => getCustomer(m.customerId)?.name || '').join(' ');
      const titleFormatted = fmtSeettuTitle(g.name);
      if (!`${g.name} ${titleFormatted} ${g.type} ${g.frequency} ${memberNames}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  if (list.length === 0) {
    $('seettuGroupsWrap').innerHTML = `<div class="card"><div class="empty-state">No Seettu groups match this filter. Click <strong>+ New Seettu Group</strong> to create one.</div></div>`;
    return;
  }

  $('seettuGroupsWrap').innerHTML = `<div class="seettu-groups-grid">${list.map((g) => {
    const gs = getSeettuGroupStats(g);
    const pct = gs.totalRounds > 0 ? Math.round((gs.paidRoundsCount / gs.totalRounds) * 100) : 0;
    const dueTotal = gs.unpaidDueItems.reduce((s, x) => s + x.balance, 0);
    return `
      <div class="seettu-group-card" data-action="view-seettu" data-id="${esc(g.id)}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
          <div>
            <strong style="font-size:15.5px;">${esc(fmtSeettuTitle(g.name))}</strong>
            <div class="text-muted" style="font-size:12px;margin-top:2px;">
              Bidding Seettuwa · Starts ${esc(g.startDate)}
            </div>
          </div>
          <span class="chip ${gs.isCompleted ? 'chip-cleared' : 'chip-holding'}">${gs.isCompleted ? 'Completed' : 'Active'}</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0 10px;">
          <div><div class="text-muted" style="font-size:11px;">Members</div><strong class="num">${g.memberCount}</strong></div>
          <div><div class="text-muted" style="font-size:11px;">Paid Out</div><strong class="num text-green">${gs.paidOutMembersCount}/${g.memberCount}</strong></div>
          <div><div class="text-muted" style="font-size:11px;">Unpaid</div><strong class="num ${gs.unpaidMembersCount > 0 ? 'text-red' : 'text-green'}">${gs.unpaidMembersCount} (${fmtShortMoney(dueTotal)})</strong></div>
          <div><div class="text-muted" style="font-size:11px;">On-Time</div><strong class="num text-green">${gs.onTimeMembersCount}</strong></div>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text-muted);margin-top:8px;">
          <span>Rounds Paid: <strong>${gs.paidRoundsCount} / ${gs.totalRounds}</strong></span>
          <div class="action-group">
            <button class="btn btn-xs btn-outline" data-action="edit-seettu" data-id="${esc(g.id)}">Edit</button>
            <button class="btn btn-xs btn-primary" data-action="view-seettu" data-id="${esc(g.id)}">Manage →</button>
          </div>
        </div>
      </div>
    `;
  }).join('')}</div>`;
}

function getSeettuMaxUnlockedRoundNo(group) {
  const rounds = group?.rounds || [];
  const firstUnpaid = rounds.find((r) => r.payoutStatus !== 'paid');
  return firstUnpaid ? firstUnpaid.roundNo : (rounds.length || 1);
}

function isSeettuCollectionUnlocked(group, round) {
  if (!group || !round) return false;
  if (round.roundNo > getSeettuMaxUnlockedRoundNo(group)) return false;
  if (!round.winnerSlotNo) return false;
  const isOwnerRound = round.roundNo === 1 && round.isOwnerRound !== false;
  const auctionAmt = Number(round.auctionAmount ?? round.bidDiscount) || 0;
  if (!isOwnerRound && auctionAmt <= 0) return false;
  return true;
}

function openSeettuDetail(groupId) {
  const g = (state.db.seettuGroups || []).find((x) => x.id === groupId);
  if (!g) return;
  state.activeSeettuGroupId = groupId;
  state.activeSeettuRoundNo = getSeettuMaxUnlockedRoundNo(g);
  state.seettuDetailTab = 'round';
  state.seettuMemberFilter = 'all';
  switchView('seettu-detail');
}

function renderSeettuDetail() {
  const wrap = $('seettuDetailWrap');
  if (!wrap) return;
  const g = (state.db.seettuGroups || []).find((x) => x.id === state.activeSeettuGroupId);
  if (!g) {
    wrap.innerHTML = `<div class="card"><div class="empty-state">Seettu group not found. <button class="btn btn-sm btn-primary" data-action="back-seettu-groups">← Back</button></div></div>`;
    return;
  }

  const gs = getSeettuGroupStats(g);
  const rounds = g.rounds || [];
  const completedRoundsCount = rounds.filter((r) => r.payoutStatus === 'paid').length;
  const maxUnlockedRoundNo = getSeettuMaxUnlockedRoundNo(g);
  if (state.activeSeettuRoundNo > maxUnlockedRoundNo) {
    state.activeSeettuRoundNo = maxUnlockedRoundNo;
  }
  const members = [...(g.members || [])].sort((a, b) => a.turnNo - b.turnNo || a.slotNo - b.slotNo);
  const round = rounds.find((r) => r.roundNo === state.activeSeettuRoundNo) || rounds[0];
  const inst = Number(g.installmentAmount) || 0;

  let roundCollected = 0;
  const isOwnerRound = !!(round && round.roundNo === 1 && round.isOwnerRound !== false);
  const roundAuctionAmt = round ? (Number(round.auctionAmount ?? round.bidDiscount) || 0) : 0;
  const roundRental = round ? getSeettuRoundRental(g, round) : inst;
  const netPayout = round ? getSeettuRoundWinnerPayout(g, round) : 0;
  const payingMembersCount = round?.winnerSlotNo ? Math.max(1, members.length - 1) : Math.max(1, members.length);
  let paidMembersCount = 0;
  if (round) {
    for (const m of members) {
      if (round.winnerSlotNo === m.slotNo) continue;
      const amt = Number(round.payments?.[m.slotNo]?.paidAmount) || 0;
      roundCollected += amt;
      if (amt >= roundRental - 0.01 && roundRental > 0) paidMembersCount++;
    }
  }
  const winMember = round?.winnerSlotNo ? members.find((m) => m.slotNo === round.winnerSlotNo) : null;
  const winCust = winMember?.customerId ? getCustomer(winMember.customerId) : null;
  const roundTargetTotal = Number((roundRental * payingMembersCount).toFixed(2));
  const collectionUnlocked = isSeettuCollectionUnlocked(g, round);
  if (!['round', 'members', 'matrix'].includes(state.seettuDetailTab)) {
    state.seettuDetailTab = 'round';
  }

  wrap.innerHTML = `
    <div class="detail-topbar">
      <div class="detail-title-group">
        <button class="btn btn-outline btn-sm" data-action="back-seettu-groups">← All Groups</button>
        <h2 class="detail-heading">${esc(fmtSeettuTitle(g.name))}</h2>
        <span class="chip chip-deposited">Bidding Seettuwa</span>
      </div>
      <div class="action-group">
        <button class="btn btn-outline btn-sm" data-action="edit-seettu" data-id="${esc(g.id)}">✎ Edit Group</button>
        <button class="btn btn-danger-outline btn-sm" data-action="delete-seettu" data-id="${esc(g.id)}">Delete</button>
      </div>
    </div>

    <div class="toolbar mt-16">
      <div class="filter-tabs">
        <button class="tab-btn ${state.seettuDetailTab === 'round' ? 'active' : ''}" data-action="seettu-tab" data-tab="round">Round Collections &amp; Payout</button>
        <button class="tab-btn ${state.seettuDetailTab === 'members' ? 'active' : ''}" data-action="seettu-tab" data-tab="members">Turn Order Setup</button>
        <button class="tab-btn ${state.seettuDetailTab === 'matrix' ? 'active' : ''}" data-action="seettu-tab" data-tab="matrix">Full Matrix</button>
      </div>
    </div>

    ${state.seettuDetailTab === 'round' && round ? `
      <div class="card fin-card">
        <div class="card-header fin-card-header" style="flex-wrap:wrap;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <h3 class="card-title">Select Round</h3>
              <span class="seettu-count-pill" title="${tr('Rounds completed', 'අවසන් කළ වට ගණන')}">${completedRoundsCount} / ${rounds.length}</span>
            </div>
            <p class="card-sub">Click any round to collect member installments or pay the winner</p>
          </div>
          <div class="round-pills">
            ${rounds.map((r) => {
              const isLocked = r.roundNo > maxUnlockedRoundNo;
              return `
                <button type="button" class="round-pill ${r.roundNo === round.roundNo ? 'active' : ''} ${r.payoutStatus === 'paid' ? 'is-paid' : ''} ${isLocked ? 'is-locked' : ''}" data-action="seettu-select-round" data-round="${r.roundNo}" ${isLocked ? `title="Pay Round ${maxUnlockedRoundNo} first"` : ''}>
                  ${isLocked ? '🔒 ' : ''}R${r.roundNo}${r.payoutStatus === 'paid' ? ' ✓' : ''}
                </button>
              `;
            }).join('')}
          </div>
        </div>
        <div class="card-body">
          ${(() => {
            const collectPct = roundTargetTotal > 0 ? Math.min(100, Math.round((roundCollected / roundTargetTotal) * 100)) : 0;
            const winnerDisplay = winCust?.name
              ? `${winCust.name} (Slot #${winMember.slotNo})`
              : (winMember ? (isOwnerRound ? `Owner (Slot #${winMember.slotNo})` : `Slot #${winMember.slotNo}`) : 'Not selected yet');
            return `
              <div class="round-summary-card">
                <div class="round-summary-head">
                  <div class="round-summary-title">
                    <span class="round-title-num">${tr('Round', 'වටය')} ${round.roundNo}</span>
                    <span class="seettu-count-pill">${paidMembersCount} / ${payingMembersCount}</span>
                    <span class="chip ${isOwnerRound ? 'chip-deposited' : 'chip-upcoming'}">${isOwnerRound ? tr('Owner Turn (Round 1)', 'හිමිකරුගේ වටය (1)') : tr('Auction Round', 'වෙන්දේසි වටය')}</span>
                    <span class="round-due-tag">${tr('Due', 'දිනය')}: ${esc(round.dueDate)}</span>
                    ${round.payoutStatus === 'paid' ? `<span class="chip chip-settled">${tr('Paid', 'ගෙවා ඇත')} ${esc(round.payoutDate || '')}</span>` : `<span class="chip chip-due-today">${tr('Payout Pending', 'ගෙවීම ඉතිරි')}</span>`}
                  </div>
                  <div class="round-summary-actions">
                    ${round.winnerSlotNo ? `<button class="btn btn-wa btn-sm" data-action="seettu-wa-winner" data-id="${esc(g.id)}" data-round="${round.roundNo}">💬 ${tr('WA Winner', 'ජයග්‍රාහකට WA')}</button>` : ''}
                    <button class="btn btn-wa-outline btn-sm" data-action="seettu-wa-modal" data-id="${esc(g.id)}" data-round="${round.roundNo}">💬 ${tr('WA Members', 'සාමාජික WA')}</button>
                    ${round.payoutStatus !== 'paid' ? `<button class="btn btn-success btn-sm" data-action="seettu-mark-round-paid" data-id="${esc(g.id)}" data-round="${round.roundNo}">✓ ${tr('Mark Round Paid', 'වටය ගෙවූ බව සලකුණු කරන්න')}</button>` : ''}
                    <button class="btn btn-primary btn-sm" data-action="seettu-winner" data-id="${esc(g.id)}" data-round="${round.roundNo}">
                      ${round.payoutStatus === 'paid' ? `✎ ${tr('Edit Winner / Auction', 'ජයග්‍රාහක / වෙන්දේසිය වෙනස්')}` : `🏆 ${tr('Set Winner & Auction', 'ජයග්‍රාහක සහ වෙන්දේසිය')}`}
                    </button>
                  </div>
                </div>
                <div class="round-mini-grid">
                  <div class="round-stat-card rs-amber">
                    <div class="round-stat-label">${isOwnerRound ? tr('Owner Round', 'හිමිකරුගේ වටය') : tr('Auction Amount', 'වෙන්දේසි මුදල')}</div>
                    <div class="round-stat-value">${isOwnerRound ? tr('No Auction', 'වෙන්දේසි නැත') : fmtMoney(roundAuctionAmt)}</div>
                    <div class="round-stat-sub">${tr('Full Pot', 'සම්පූර්ණ මුදල')}: ${fmtShortMoney(gs.pot)}</div>
                  </div>
                  <div class="round-stat-card rs-blue">
                    <div class="round-stat-label">${tr('Warikaya / Member', 'සාමාජික වාරිකය')}</div>
                    <div class="round-stat-value">${fmtMoney(roundRental)}</div>
                    <div class="round-stat-sub">${payingMembersCount} ${tr('paying member(s)', 'දෙනෙකු ගෙවයි')}</div>
                  </div>
                  <div class="round-stat-card rs-teal">
                    <div class="round-stat-label">${tr('Collected', 'එකතු කළ මුදල')} (${paidMembersCount}/${payingMembersCount} · ${collectPct}%)</div>
                    <div class="round-stat-value text-green">${fmtMoney(roundCollected)}</div>
                    <div class="round-stat-sub">${tr('of', '/')} ${fmtMoney(roundTargetTotal)}</div>
                    <div class="progress-track" style="margin:4px 0 0;height:6px;"><div class="progress-fill" style="width:${collectPct}%"></div></div>
                  </div>
                  <div class="round-stat-card rs-purple">
                    <div class="round-stat-label">${tr('Winner Payout', 'ජයග්‍රාහක මුදල')}</div>
                    <div class="round-stat-value">${fmtMoney(netPayout)}</div>
                    <div class="round-stat-sub">🏆 ${esc(winnerDisplay)}</div>
                  </div>
                </div>
              </div>
            `;
          })()}

          ${!collectionUnlocked ? `
            <div class="round-lock-banner">
              <span>🔒 ${tr(
                isOwnerRound
                  ? 'Collection frozen: Select the Round 1 Winner first.'
                  : 'Collection frozen: Set the Winner & enter the Bid / Auction amount before collecting payments.',
                isOwnerRound
                  ? 'ගෙවීම් අගුළු දමා ඇත: පළමුව 1වන වටයේ ජයග්‍රාහක තෝරන්න.'
                  : 'ගෙවීම් අගුළු දමා ඇත: මුදල් එකතු කිරීමට පෙර ජයග්‍රාහක සහ වෙන්දේසි මුදල (Bid Amount) ඇතුළත් කරන්න.'
              )}</span>
              <button type="button" class="btn btn-xs btn-primary" data-action="seettu-winner" data-id="${esc(g.id)}" data-round="${round.roundNo}">🏆 ${tr('Set Winner & Auction', 'ජයග්‍රාහක සහ වෙන්දේසිය')}</button>
            </div>
          ` : ''}

          <div class="table-wrap mt-12">
            <table>
              <thead>
                <tr>
                  <th>Turn</th>
                  <th>Slot</th>
                  <th>Member &amp; Risk</th>
                  <th>Security</th>
                  <th class="num">Rental Due</th>
                  <th class="num">Paid</th>
                  <th class="num">Balance</th>
                  <th class="num">Action</th>
                </tr>
              </thead>
              <tbody>
                ${members.map((m) => {
                  const cust = m.customerId ? getCustomer(m.customerId) : null;
                  const stats = m.customerId ? getCustomerStats(m.customerId) : null;
                  const isWin = round.winnerSlotNo === m.slotNo;
                  const p = round.payments?.[m.slotNo];
                  const paid = isWin ? 0 : (Number(p?.paidAmount) || 0);
                  const dueForRow = isWin ? 0 : roundRental;
                  const bal = isWin ? 0 : Math.max(0, roundRental - paid);
                  return `
                    <tr>
                      <td><strong>#${m.turnNo}</strong></td>
                      <td>Slot ${m.slotNo}</td>
                      <td>
                        ${cust ? `<button class="link-entity" data-action="view-customer" data-id="${esc(cust.id)}">${esc(cust.name)}</button>` : '<span class="text-muted">Unassigned</span>'}
                        ${isWin ? `<span class="chip chip-cleared">★ ${isOwnerRound ? 'Owner Winner' : 'Winner'}</span>` : ''}
                        ${m.isOrganizer ? '<span class="chip chip-deposited">Owner</span>' : ''}
                      </td>
                      <td>${m.securityCheque ? '<span class="chip chip-upcoming">PD Sec.</span>' : '<span class="text-muted">—</span>'}</td>
                      <td class="num">${isWin ? '<span class="text-muted">Rs. 0.00</span>' : fmtMoney(dueForRow)}</td>
                      <td class="num text-green">${isWin ? '<span class="text-muted">—</span>' : fmtMoney(paid)}</td>
                      <td class="num ${bal > 0 ? 'text-red' : ''}"><strong>${fmtMoney(bal)}</strong></td>
                      <td class="num">
                        <div class="row-actions-inline">
                          ${isWin
                            ? `<span class="chip chip-settled">${isOwnerRound ? 'Owner Turn' : 'Winner · No Rental'}</span>`
                            : !collectionUnlocked
                              ? `<button class="btn btn-xs btn-outline" disabled title="${tr('Set Winner & Bid Amount first', 'පළමුව ජයග්‍රාහක සහ වෙන්දේසි මුදල දමන්න')}">🔒 Frozen</button>`
                              : bal > 0.01
                                ? `<button class="btn btn-xs btn-success" data-action="seettu-collect" data-id="${esc(g.id)}" data-round="${round.roundNo}" data-slot="${m.slotNo}">Collect</button>`
                                : `<button class="btn btn-xs btn-outline" data-action="seettu-collect" data-id="${esc(g.id)}" data-round="${round.roundNo}" data-slot="${m.slotNo}">Paid ✓</button>`}
                          <button class="btn btn-xs btn-wa" data-action="seettu-wa-member" data-id="${esc(g.id)}" data-round="${round.roundNo}" data-slot="${m.slotNo}" title="${tr('Send full round details via WhatsApp', 'WhatsApp මගින් සම්පූර්ණ විස්තර යවන්න')}">💬 WA</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    ` : ''}

    ${state.seettuDetailTab === 'members' ? `
      <div class="card fin-card">
        <div class="card-header fin-card-header" style="flex-wrap:wrap;gap:8px;">
          <h3 class="card-title">${tr('Members & Turn Order', 'සාමාජිකයන් සහ වාර පිළිවෙල')} (${members.length} ${tr('Slots', 'දෙනා')})</h3>
          <button type="button" class="btn btn-sm btn-primary" data-action="seettu-add-member" data-id="${esc(g.id)}">+ ${tr('Add Member', 'සාමාජිකයෙක් එක් කරන්න')}</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Turn #</th><th>Slot</th><th>Assigned Customer</th><th>Phone</th><th>Tags</th><th>Note</th><th class="num">Action</th></tr></thead>
            <tbody>
              ${members.map((m) => {
                const cust = m.customerId ? getCustomer(m.customerId) : null;
                const stats = m.customerId ? getCustomerStats(m.customerId) : null;
                return `
                  <tr>
                    <td><strong>Turn #${m.turnNo}</strong></td>
                    <td>Slot ${m.slotNo}</td>
                    <td>${cust ? `<button class="link-entity" data-action="view-customer" data-id="${esc(cust.id)}">${esc(cust.name)}</button>` : '<span class="text-muted">Unassigned</span>'}</td>
                    <td>${esc(cust?.phone || '—')}</td>
                    <td>${m.isOrganizer ? '<span class="chip chip-deposited">Organizer</span> ' : ''}${m.securityCheque ? '<span class="chip chip-upcoming">PD Security Chq</span>' : ''}</td>
                    <td class="text-muted">${esc(m.note || '—')}</td>
                    <td class="num">
                      <div class="row-actions-inline">
                        <button class="btn btn-xs btn-outline" data-action="seettu-edit-member" data-id="${esc(g.id)}" data-slot="${m.slotNo}">${cust ? tr('Edit', 'වෙනස්') : tr('Add Name', 'නම දාන්න')}</button>
                        ${(cust || members.length > 2) ? `<button class="btn btn-xs btn-danger-outline" data-action="seettu-remove-member" data-id="${esc(g.id)}" data-slot="${m.slotNo}">${cust ? tr('Remove', 'ඉවත්') : tr('Delete Slot', 'මකන්න')}</button>` : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    ${state.seettuDetailTab === 'matrix' ? `
      <div class="card fin-card">
        <div class="card-header fin-card-header"><h3 class="card-title">Full Round × Member Matrix</h3></div>
        <div class="table-wrap">
          <table class="matrix-table">
            <thead>
              <tr>
                <th>Member</th>
                ${rounds.map((r) => `<th style="text-align:center;">R${r.roundNo}<div style="font-size:10px;font-weight:500;">${esc(r.dueDate.slice(5))}</div></th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${members.map((m) => {
                const cust = m.customerId ? getCustomer(m.customerId) : null;
                return `
                  <tr>
                    <td><strong>${esc(cust?.name || `Slot #${m.slotNo}`)}</strong></td>
                    ${rounds.map((r) => {
                      const rInst = getSeettuRoundRental(g, r);
                      const paid = Number(r.payments?.[m.slotNo]?.paidAmount) || 0;
                      const won = r.winnerSlotNo === m.slotNo;
                      const isDue = r.dueDate <= todayIso();
                      const rUnlocked = isSeettuCollectionUnlocked(g, r);
                      let cls = 'matrix-upcoming', txt = '—';
                      if (r.roundNo > maxUnlockedRoundNo) { cls = 'matrix-upcoming'; txt = '🔒'; }
                      else if (won) { cls = 'matrix-paid'; txt = '★ Win'; }
                      else if (paid >= rInst - 0.01) { cls = 'matrix-paid'; txt = '✓'; }
                      else if (paid > 0) { cls = 'matrix-partial'; txt = fmtShortMoney(paid).replace('Rs. ', ''); }
                      else if (!rUnlocked) { cls = 'matrix-upcoming'; txt = '🔒'; }
                      else if (isDue) { cls = 'matrix-due'; txt = 'Due'; }
                      return `<td class="matrix-cell ${cls}" style="cursor:${rUnlocked ? 'pointer' : 'not-allowed'};" ${rUnlocked ? `data-action="seettu-collect" data-id="${esc(g.id)}" data-round="${r.roundNo}" data-slot="${m.slotNo}"` : ''}>${txt}</td>`;
                    }).join('')}
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}
  `;
}

/* ---------------- Seettu Modals & Savers ---------------- */
function selectSeettuPotPreset(rentalStr) {
  document.querySelectorAll('#sgPotPresetPills .mode-pill').forEach((b) => {
    b.classList.toggle('active', b.dataset.pot === rentalStr);
  });
  const rental = Number(rentalStr) || 50000;
  const count = Math.max(2, Number($('sgMemberCount').value) || 10);
  const fullPot = rental * count;
  $('sgInstallment').value = rental;
  const curName = $('sgName').value.trim();
  if (!curName || /^Rs\.\s[\d,]+\s(Rental|Bidding)/.test(curName)) {
    $('sgName').value = `Rs. ${rental.toLocaleString('en-LK')} Rental (${fmtShortMoney(fullPot)} Full)`;
  }
  updateSeettuGroupCalc();
}

function syncSeettuPotPillFromValues() {
  const inst = Math.round(Math.max(0, Number($('sgInstallment').value) || 0));
  const presets = ['50000', '75000', '150000', '250000'];
  const match = presets.includes(String(inst)) ? String(inst) : '';
  document.querySelectorAll('#sgPotPresetPills .mode-pill').forEach((b) => {
    b.classList.toggle('active', b.dataset.pot === match);
  });
}

function updateSeettuGroupCalc() {
  const count = Math.max(2, Number($('sgMemberCount').value) || 0);
  const inst = Math.max(0, Number($('sgInstallment').value) || 0);
  const pot = count * inst;
  $('sgCalcPot').textContent = fmtMoney(pot);
}

function openSeettuGroupModal(editId = null, presetRental = 50000) {
  $('formSeettuGroup').reset();
  $('seettuGroupEditId').value = editId || '';
  if (editId) {
    const g = (state.db.seettuGroups || []).find((x) => x.id === editId);
    if (!g) return;
    $('modalSeettuGroupTitle').textContent = `${tr('Edit', 'සංස්කරණය')} ${fmtSeettuTitle(g.name)}`;
    $('sgName').value = fmtSeettuTitle(g.name);
    $('sgStartDate').value = g.startDate;
    $('sgMemberCount').value = g.memberCount;
    $('sgInstallment').value = g.installmentAmount;
    syncSeettuPotPillFromValues();
  } else {
    $('modalSeettuGroupTitle').textContent = tr('New Bidding Seettuwa', 'නව වෙන්දේසි සීට්ටුව');
    $('sgStartDate').value = todayIso();
    $('sgMemberCount').value = 10;
    selectSeettuPotPreset(String(presetRental || 50000));
  }
  updateSeettuGroupCalc();
  openModal('modalSeettuGroup');
}

async function saveSeettuGroupFromForm() {
  const editId = $('seettuGroupEditId').value;
  const name = fmtSeettuTitle($('sgName').value.trim());
  const type = 'bidding';
  const frequency = 'monthly';
  const customDays = 30;
  const startDate = $('sgStartDate').value;
  const memberCount = Math.max(2, Math.min(50, Number($('sgMemberCount').value) || 10));
  const installmentAmount = Math.max(100, Number($('sgInstallment').value) || 1000);
  const organizerFeeType = 'none';
  const organizerFeeValue = 0;
  const notes = '';

  if (!Array.isArray(state.db.seettuGroups)) state.db.seettuGroups = [];

  if (editId) {
    const g = state.db.seettuGroups.find((x) => x.id === editId);
    if (!g) return;
    Object.assign(g, { name, type, frequency, customDays, startDate, memberCount, installmentAmount, organizerFeeType, organizerFeeValue, notes });
    // Expand or shrink slots/rounds safely
    while (g.members.length < memberCount) {
      const sNo = g.members.length + 1;
      g.members.push({ slotNo: sNo, customerId: '', turnNo: sNo, isOrganizer: false, securityCheque: false, note: '' });
    }
    if (g.members.length > memberCount) g.members = g.members.slice(0, memberCount);
    const pot = memberCount * installmentAmount;
    while (g.rounds.length < memberCount) {
      const rNo = g.rounds.length + 1;
      g.rounds.push({
        roundNo: rNo,
        dueDate: calcSeettuRoundDate(startDate, frequency, customDays, rNo),
        winnerSlotNo: null,
        bidDiscount: 0,
        organizerFee: 0,
        payoutAmount: pot,
        payoutStatus: 'pending',
        payoutDate: '',
        payments: {}
      });
    }
    if (g.rounds.length > memberCount) g.rounds = g.rounds.slice(0, memberCount);
    for (const r of g.rounds) {
      r.dueDate = calcSeettuRoundDate(startDate, frequency, customDays, r.roundNo);
    }
    showToast('Bidding Seettuwa updated!', 'success');
  } else {
    const pot = memberCount * installmentAmount;
    const members = Array.from({ length: memberCount }, (_, i) => ({
      slotNo: i + 1,
      customerId: '',
      turnNo: i + 1,
      isOrganizer: i === 0,
      securityCheque: false,
      note: i === 0 ? 'Owner — Round 1' : ''
    }));
    const rounds = Array.from({ length: memberCount }, (_, i) => ({
      roundNo: i + 1,
      dueDate: calcSeettuRoundDate(startDate, frequency, customDays, i + 1),
      isOwnerRound: i === 0,
      winnerSlotNo: i === 0 ? 1 : null,
      auctionAmount: 0,
      bidDiscount: 0,
      organizerFee: 0,
      payoutAmount: Math.max(0, pot - installmentAmount),
      payoutStatus: 'pending',
      payoutDate: '',
      payments: {}
    }));
    const newGroup = {
      id: uid('st'),
      name, type, frequency, customDays, startDate, memberCount, installmentAmount,
      organizerFeeType, organizerFeeValue, members, rounds, notes,
      createdAt: new Date().toISOString()
    };
    state.db.seettuGroups.push(newGroup);
    state.activeSeettuGroupId = newGroup.id;
    state.activeSeettuRoundNo = 1;
    state.seettuDetailTab = 'members';
    showToast('Bidding Seettuwa created! Assign your members next.', 'success');
    await saveDb();
    closeModal('modalSeettuGroup');
    switchView('seettu-detail');
    return;
  }

  await saveDb();
  closeModal('modalSeettuGroup');
  renderAll();
}

function openSeettuMemberModal(groupId, slotNo) {
  const g = (state.db.seettuGroups || []).find((x) => x.id === groupId);
  if (!g) return;
  const m = (g.members || []).find((x) => x.slotNo === slotNo);
  if (!m) return;
  $('smGroupId').value = groupId;
  $('smSlotNo').value = slotNo;
  $('modalSeettuMemberTitle').textContent = `Slot #${slotNo} — ${g.name}`;

  const sorted = [...(state.db.seettuCustomers || [])].sort((a, b) => a.name.localeCompare(b.name));
  $('smCustomerSelect').innerHTML = `<option value="">-- Choose a Seettu member --</option>` + sorted.map((c) => {
    return `<option value="${esc(c.id)}">${esc(c.name)}${c.phone ? ` (${esc(c.phone)})` : ''}</option>`;
  }).join('');
  $('smCustomerSelect').value = m.customerId || '';
  if ($('smMemberName')) $('smMemberName').value = '';
  if ($('smMemberPhone')) $('smMemberPhone').value = '';
  $('smTurnNo').value = m.turnNo || slotNo;
  $('smIsOrganizer').checked = !!m.isOrganizer;
  $('smSecurityCheque').checked = !!m.securityCheque;
  $('smNote').value = m.note || '';
  updateSeettuMemberWarning();
  openModal('modalSeettuMember');
}

function updateSeettuMemberWarning() {
  const warn = $('smCustomerWarning');
  if (warn) warn.classList.add('hidden');
}

async function addSeettuMemberQuick(groupId) {
  const g = (state.db.seettuGroups || []).find((x) => x.id === groupId);
  if (!g) return;
  const openSlot = (g.members || []).find((m) => !m.customerId);
  if (openSlot) {
    openSeettuMemberModal(groupId, openSlot.slotNo);
    return;
  }
  const newNo = (g.members?.length || 0) + 1;
  if (newNo > 50) {
    showToast(tr('Maximum 50 members per Seettu group.', 'උපරිම සාමාජිකයන් 50කි.'), 'error');
    return;
  }
  g.memberCount = newNo;
  g.members.push({ slotNo: newNo, customerId: '', turnNo: newNo, isOrganizer: false, securityCheque: false, note: '' });
  const pot = newNo * (Number(g.installmentAmount) || 50000);
  g.rounds.push({
    roundNo: newNo,
    dueDate: addMonthsIso(g.startDate || todayIso(), newNo - 1),
    isOwnerRound: false,
    winnerSlotNo: null,
    auctionAmount: 0,
    bidDiscount: 0,
    organizerFee: 0,
    payoutAmount: pot,
    payoutDate: '',
    payoutStatus: 'pending',
    payments: {}
  });
  await saveDb();
  renderAll();
  openSeettuMemberModal(groupId, newNo);
}

async function removeSeettuMemberFromSlot(groupId, slotNo) {
  const g = (state.db.seettuGroups || []).find((x) => x.id === groupId);
  if (!g) return;
  const m = (g.members || []).find((x) => x.slotNo === slotNo);
  if (!m) return;

  if (m.customerId) {
    m.customerId = '';
    await saveDb();
    renderAll();
    showToast(tr(`Member removed from Slot #${slotNo}.`, `Slot #${slotNo} වෙතින් සාමාජිකයා ඉවත් කළා.`), 'info');
    return;
  }

  if (g.members.length <= 2) {
    showToast(tr('Minimum 2 slots required.', 'අවම සාමාජිකයන් 2ක් අවශ්‍යයි.'), 'error');
    return;
  }
  if (!confirm(tr(`Delete unassigned Slot #${slotNo}?`, `හිස් Slot #${slotNo} මකා දමන්නද?`))) return;

  g.members = g.members.filter((x) => x.slotNo !== slotNo).map((x, idx) => ({
    ...x,
    slotNo: idx + 1,
    turnNo: idx + 1
  }));
  g.memberCount = g.members.length;
  g.rounds = g.rounds.slice(0, g.memberCount);
  await saveDb();
  renderAll();
  showToast(tr(`Slot removed. Group now has ${g.memberCount} members.`, `Slot ඉවත් කළා. දැන් සාමාජිකයන් ${g.memberCount}කි.`), 'info');
}

async function saveSeettuMemberFromForm() {
  const g = (state.db.seettuGroups || []).find((x) => x.id === $('smGroupId').value);
  const slotNo = Number($('smSlotNo').value);
  const m = g?.members?.find((x) => x.slotNo === slotNo);
  if (!m) return;

  let customerId = $('smCustomerSelect').value;
  const typedName = ($('smMemberName')?.value || '').trim();
  const typedPhone = ($('smMemberPhone')?.value || '').trim();

  if (typedName) {
    if (!Array.isArray(state.db.seettuCustomers)) state.db.seettuCustomers = [];
    const existing = state.db.seettuCustomers.find((c) => c.name.toLowerCase() === typedName.toLowerCase());
    if (existing) {
      customerId = existing.id;
      if (typedPhone && !existing.phone) existing.phone = typedPhone;
    } else {
      const newCust = {
        id: uid('scust'),
        name: typedName,
        phone: typedPhone || '',
        nic: '',
        address: '',
        blacklisted: false,
        bizType: 'seettu',
        notes: '',
        createdAt: new Date().toISOString()
      };
      state.db.seettuCustomers.push(newCust);
      customerId = newCust.id;
    }
  }

  m.customerId = customerId;
  m.turnNo = Number($('smTurnNo').value) || slotNo;
  m.isOrganizer = $('smIsOrganizer').checked;
  m.securityCheque = $('smSecurityCheque').checked;
  m.note = $('smNote').value.trim();
  await saveDb();
  closeModal('modalSeettuMember');
  renderAll();
  showToast(`Slot #${slotNo} updated!`, 'success');
}

async function quickToggleSeettuCollection(groupId, roundNo, slotNo) {
  const g = (state.db.seettuGroups || []).find((x) => x.id === groupId);
  const r = g?.rounds?.find((x) => x.roundNo === roundNo);
  const m = g?.members?.find((x) => x.slotNo === slotNo);
  if (!g || !r || !m) return;
  if (r.winnerSlotNo === slotNo) return;
  if (!isSeettuCollectionUnlocked(g, r)) {
    const maxR = getSeettuMaxUnlockedRoundNo(g);
    showToast(
      r.roundNo > maxR
        ? tr(`Round ${r.roundNo} is frozen. Mark Round ${maxR} Paid first.`, `වටය ${r.roundNo} අගුළු දමා ඇත. පළමුව වටය ${maxR} ගෙවා අවසන් කරන්න.`)
        : tr('Set Winner & Bid Amount first before collecting payments.', 'ගෙවීම් එකතු කිරීමට පෙර ජයග්‍රාහක සහ වෙන්දේසි මුදල ඇතුළත් කරන්න.'),
      'info'
    );
    return;
  }

  if (!r.payments) r.payments = {};
  const inst = getSeettuRoundRental(g, r);
  const prevPaid = Number(r.payments[slotNo]?.paidAmount) || 0;
  const cust = m.customerId ? getCustomer(m.customerId, 'seettu') : null;
  const label = cust?.name || `Slot #${slotNo}`;

  if (prevPaid >= inst - 0.01) {
    delete r.payments[slotNo];
    await saveDb();
    renderAll();
    showToast(tr(`${label} marked Unpaid.`, `${label} නොගෙවූ ලෙස සලකුණු කළා.`), 'info');
    return;
  }

  r.payments[slotNo] = {
    paidAmount: inst,
    paidDate: todayIso(),
    method: 'Cash',
    note: ''
  };
  await saveDb();
  renderAll();
  showToast(tr(`${label} — Paid ✓ (${fmtShortMoney(inst)})`, `${label} — ගෙව්වා ✓ (${fmtShortMoney(inst)})`), 'success');
}

function openSeettuPaymentModal(groupId, roundNo, slotNo) {
  const g = (state.db.seettuGroups || []).find((x) => x.id === groupId);
  const r = g?.rounds?.find((x) => x.roundNo === roundNo);
  const m = g?.members?.find((x) => x.slotNo === slotNo);
  if (!g || !r || !m) return;
  const cust = m.customerId ? getCustomer(m.customerId) : null;
  const inst = getSeettuRoundRental(g, r);
  const prevPaid = Number(r.payments?.[slotNo]?.paidAmount) || 0;
  const bal = Math.max(0, inst - prevPaid);

  $('spGroupId').value = groupId;
  $('spRoundNo').value = roundNo;
  $('spSlotNo').value = slotNo;
  $('spDate').value = todayIso();
  $('spAmount').value = (bal > 0 ? bal : inst).toFixed(2);
  $('spAmount').dataset.maxBalance = (bal > 0 ? bal : inst).toFixed(2);
  $('spMethod').value = r.payments?.[slotNo]?.method || 'Cash';
  $('spNote').value = r.payments?.[slotNo]?.note || '';
  $('spSummary').innerHTML = `
    <strong>${esc(cust?.name || `Slot #${slotNo}`)}</strong> · Round ${roundNo} (${esc(r.dueDate)})<br/>
    Round Rental: ${fmtMoney(inst)} · Already Paid: ${fmtMoney(prevPaid)} · <strong class="text-red">Balance: ${fmtMoney(bal)}</strong>
  `;
  openModal('modalSeettuPayment');
}

async function saveSeettuPaymentFromForm() {
  const g = (state.db.seettuGroups || []).find((x) => x.id === $('spGroupId').value);
  const r = g?.rounds?.find((x) => x.roundNo === Number($('spRoundNo').value));
  const slotNo = Number($('spSlotNo').value);
  if (!g || !r) return;
  if (!r.payments) r.payments = {};
  const addAmt = Math.max(0, Number($('spAmount').value) || 0);
  const prev = Number(r.payments[slotNo]?.paidAmount) || 0;
  const inst = getSeettuRoundRental(g, r);
  const newTotal = Math.min(inst, prev + addAmt);

  r.payments[slotNo] = {
    paidAmount: newTotal,
    paidDate: $('spDate').value,
    method: $('spMethod').value,
    note: $('spNote').value.trim()
  };
  await saveDb();
  closeModal('modalSeettuPayment');
  renderAll();
  showToast(newTotal >= inst ? 'Rental collected in full!' : 'Partial Seettu rental saved.', 'success');
}

function settleSeettuRoundPayout(group, round, winnerSlotNo, auctionAmt, payoutDate, isPaid) {
  const count = Math.max(2, Number(group.memberCount) || 10);
  const baseRental = Number(group.installmentAmount) || 0;
  const pot = baseRental * count;
  const isOwnerRound = round.roundNo === 1 && round.isOwnerRound !== false;
  const cleanAuction = isOwnerRound ? 0 : Math.max(0, Number(auctionAmt) || 0);

  const prevWinner = round.winnerSlotNo;
  if (prevWinner && round.payments?.[prevWinner]?.deductedFromPayout) {
    delete round.payments[prevWinner];
  }
  if (winnerSlotNo && round.payments?.[winnerSlotNo]?.deductedFromPayout) {
    delete round.payments[winnerSlotNo];
  }

  round.winnerSlotNo = winnerSlotNo || (isOwnerRound ? 1 : null);
  round.auctionAmount = cleanAuction;
  round.bidDiscount = cleanAuction;
  round.organizerFee = 0;
  round.payoutAmount = isOwnerRound
    ? Math.max(0, pot - baseRental)
    : Math.max(0, pot - cleanAuction);
  round.payoutDate = payoutDate || todayIso();
  round.payoutStatus = isPaid ? 'paid' : 'pending';
}

function openSeettuWinnerModal(groupId, roundNo, forcePaid = false) {
  const g = (state.db.seettuGroups || []).find((x) => x.id === groupId);
  const r = g?.rounds?.find((x) => x.roundNo === roundNo);
  if (!g || !r) return;
  const count = Math.max(2, Number(g.memberCount) || 10);
  const baseRental = Number(g.installmentAmount) || 0;
  const pot = baseRental * count;
  const isOwnerRound = r.roundNo === 1 && r.isOwnerRound !== false;
  const currentAuctionAmt = isOwnerRound ? 0 : (Number(r.auctionAmount ?? r.bidDiscount) || 0);

  $('swGroupId').value = groupId;
  $('swRoundNo').value = roundNo;
  $('swWinnerSlot').dataset.pot = String(pot);
  $('swWinnerSlot').dataset.members = String(count);
  $('swWinnerSlot').dataset.baseRental = String(baseRental);
  $('swWinnerSlot').dataset.isOwner = isOwnerRound ? '1' : '0';

  const wonSlots = new Set((g.rounds || []).filter((x) => x.roundNo !== roundNo && x.winnerSlotNo).map((x) => x.winnerSlotNo));
  $('swWinnerSlot').innerHTML = `<option value="">-- Choose winner --</option>` + (g.members || []).map((m) => {
    const cust = m.customerId ? getCustomer(m.customerId) : null;
    const label = cust ? `${cust.name} (Slot #${m.slotNo})` : (m.slotNo === 1 ? 'Owner (Slot #1)' : `Slot #${m.slotNo}`);
    return `<option value="${m.slotNo}">${esc(label)}${wonSlots.has(m.slotNo) ? ' [Already Won]' : ''}</option>`;
  }).join('');
  $('swWinnerSlot').value = r.winnerSlotNo || (isOwnerRound ? '1' : '');
  $('swAuctionAmount').value = currentAuctionAmt;
  $('swAuctionAmount').readOnly = isOwnerRound;
  $('swPayoutDate').value = r.payoutDate || todayIso();
  $('swPaid').checked = forcePaid || r.payoutStatus === 'paid';
  $('swSummary').innerHTML = `<strong>${esc(g.name)}</strong> · Round ${roundNo} (${isOwnerRound ? 'Owner 1st Turn' : 'Auction / Wendesi'})<br/>Full Amount: <strong>${fmtMoney(pot)}</strong> (${fmtShortMoney(baseRental)} × ${count} members)`;
  updateSeettuWinnerNet();
  openModal('modalSeettuWinner');
}

function updateSeettuWinnerNet() {
  const count = Math.max(2, Number($('swWinnerSlot').dataset.members) || 10);
  const pot = Number($('swWinnerSlot').dataset.pot) || 0;
  const baseRental = Number($('swWinnerSlot').dataset.baseRental) || 0;
  const isOwnerRound = $('swWinnerSlot').dataset.isOwner === '1';
  const auctionAmt = isOwnerRound ? 0 : Math.max(0, Number($('swAuctionAmount').value) || 0);
  const payout = isOwnerRound ? Math.max(0, pot - baseRental) : Math.max(0, pot - auctionAmt);
  const payingMembers = count - 1;
  const rentalPerMember = payout / payingMembers;

  $('swFullPotDisplay').textContent = fmtMoney(pot);
  $('swNetPayoutDisplay').textContent = isOwnerRound
    ? `${fmtMoney(payout)} (Owner turn · ${payingMembers} × ${fmtShortMoney(baseRental)})`
    : `${fmtMoney(payout)} (${pot.toLocaleString('en-LK')} − ${auctionAmt.toLocaleString('en-LK')})`;
  $('swRentalDisplay').textContent = `${fmtMoney(rentalPerMember)} (${payout.toLocaleString('en-LK')} ÷ ${payingMembers} members)`;
}

async function saveSeettuWinnerFromForm() {
  const g = (state.db.seettuGroups || []).find((x) => x.id === $('swGroupId').value);
  const r = g?.rounds?.find((x) => x.roundNo === Number($('swRoundNo').value));
  if (!g || !r) return;
  const winnerSlotNo = Number($('swWinnerSlot').value) || null;
  const auctionAmt = Math.max(0, Number($('swAuctionAmount').value) || 0);
  const payoutDate = $('swPayoutDate').value || todayIso();
  const isPaid = $('swPaid').checked;
  settleSeettuRoundPayout(g, r, winnerSlotNo, auctionAmt, payoutDate, isPaid);
  const perMember = getSeettuRoundRental(g, r);
  if (r.payoutStatus === 'paid') {
    const nextRound = (g.rounds || []).find((x) => x.roundNo > r.roundNo && x.payoutStatus !== 'paid');
    if (nextRound) state.activeSeettuRoundNo = nextRound.roundNo;
  }
  await saveDb();
  closeModal('modalSeettuWinner');
  renderAll();
  if (r.payoutStatus === 'paid') launchConfetti();
  showToast(
    r.payoutStatus === 'paid'
      ? `Round ${r.roundNo} winner paid ${fmtShortMoney(r.payoutAmount)}! Warikaya: ${fmtShortMoney(perMember)}`
      : `Round ${r.roundNo} saved! Warikaya: ${fmtShortMoney(perMember)}`,
    'success'
  );
}

function getSeettuMemberLabel(group, member) {
  const cust = member?.customerId ? getCustomer(member.customerId) : null;
  if (cust?.name) return cust.name;
  return member?.slotNo === 1 ? tr('Owner', 'හිමිකරු') : `${tr('Slot', 'අංකය')} #${member?.slotNo || '?'}`;
}

function buildSeettuWinnerWaMessage(group, round) {
  const biz = state.db.settings.businessName || 'Seettu Manager';
  const count = Math.max(2, Number(group.memberCount) || 10);
  const baseRental = Number(group.installmentAmount) || 0;
  const pot = baseRental * count;
  const isOwnerRound = round.roundNo === 1 && round.isOwnerRound !== false;
  const auctionAmt = isOwnerRound ? 0 : (Number(round.auctionAmount ?? round.bidDiscount) || 0);
  const netPayout = getSeettuRoundWinnerPayout(group, round);
  const warikaya = getSeettuRoundRental(group, round);
  const payingCount = Math.max(1, count - 1);
  const winMember = (group.members || []).find((m) => m.slotNo === round.winnerSlotNo);
  const winnerName = winMember ? getSeettuMemberLabel(group, winMember) : tr('Winner', 'ජයග්‍රාහක');
  const paidStatusText = round.payoutStatus === 'paid'
    ? tr(`PAID (${round.payoutDate || todayIso()})`, `ගෙවා ඇත (${round.payoutDate || todayIso()})`)
    : tr('Payout Pending', 'ගෙවීම සූදානම්');

  if (isSi()) {
    return [
      `*${biz} — සීට්ටු ජයග්‍රාහක දැනුම්දීම* 🏆`,
      `සීට්ටුව: *${group.name}*`,
      `වටය: *${round.roundNo} / ${count}* (${isOwnerRound ? 'හිමිකරුගේ පළමු වටය' : 'වෙන්දේසි වටය'})`,
      `දිනය: ${round.dueDate || '—'}`,
      `────────────────────`,
      `ජයග්‍රාහකයා: *${winnerName}* (Slot #${round.winnerSlotNo || 1})`,
      `මුළු සීට්ටු මුදල: ${fmtMoney(pot)} (${fmtShortMoney(baseRental)} × ${count})`,
      isOwnerRound
        ? `අඩු කිරීම (හිමිකරු වාරිකය): ${fmtMoney(baseRental)}`
        : `වෙන්දේසි අඩු කිරීම (Bid): ${fmtMoney(auctionAmt)}`,
      `*ඔබට හිමි මුදල: ${fmtMoney(netPayout)}*`,
      `මෙම වටයේ ඔබේ වාරිකය: Rs. 0.00 (ජයග්‍රාහකට වාරික නැත)`,
      `අනෙක් සාමාජික ${payingCount} දෙනාගේ වාරිකය: ${fmtMoney(warikaya)}`,
      `තත්ත්වය: *${paidStatusText}*`,
      `────────────────────`,
      `සුබ පැතුම්! ස්තූතියි.`
    ].join('\n');
  }

  return [
    `*${biz} — Seettu Winner Notice* 🏆`,
    `Seettuwa: *${group.name}*`,
    `Round: *${round.roundNo} / ${count}* (${isOwnerRound ? 'Owner 1st Turn' : 'Auction Round'})`,
    `Due Date: ${round.dueDate || '—'}`,
    `────────────────────`,
    `Winner: *${winnerName}* (Slot #${round.winnerSlotNo || 1})`,
    `Full Seettu Pool: ${fmtMoney(pot)} (${fmtShortMoney(baseRental)} × ${count})`,
    isOwnerRound
      ? `Owner Turn Adjustment: ${fmtMoney(baseRental)}`
      : `Auction Deduction: ${fmtMoney(auctionAmt)}`,
    `*Net Payout to You: ${fmtMoney(netPayout)}*`,
    `Your Rental This Round: Rs. 0.00 (Winner Exempt)`,
    `Paying Members (${payingCount}) Warikaya: ${fmtMoney(warikaya)}`,
    `Payout Status: *${paidStatusText}*`,
    `────────────────────`,
    `Congratulations & Thank you!`
  ].join('\n');
}

function buildSeettuMemberWaMessage(group, round, member) {
  const biz = state.db.settings.businessName || 'Seettu Manager';
  const count = Math.max(2, Number(group.memberCount) || 10);
  const baseRental = Number(group.installmentAmount) || 0;
  const pot = baseRental * count;
  const isOwnerRound = round.roundNo === 1 && round.isOwnerRound !== false;
  const auctionAmt = isOwnerRound ? 0 : (Number(round.auctionAmount ?? round.bidDiscount) || 0);
  const netPayout = getSeettuRoundWinnerPayout(group, round);
  const warikaya = getSeettuRoundRental(group, round);
  const winMember = round.winnerSlotNo ? (group.members || []).find((m) => m.slotNo === round.winnerSlotNo) : null;
  const winnerLabel = winMember ? `${getSeettuMemberLabel(group, winMember)} (Slot #${winMember.slotNo})` : tr('Not Selected Yet', 'තවම තෝරා නැත');
  const memberName = getSeettuMemberLabel(group, member);
  const p = round.payments?.[member.slotNo];
  const paid = Number(p?.paidAmount) || 0;
  const balance = Math.max(0, warikaya - paid);

  if (isSi()) {
    return [
      `*${biz} — සීට්ටු වාරික විස්තර* 📋`,
      `හිතවත් *${memberName}* (Slot #${member.slotNo}),`,
      `සීට්ටුව: *${group.name}*`,
      `වටය: *${round.roundNo} / ${count}* · ගෙවිය යුතු දිනය: *${round.dueDate || '—'}*`,
      `────────────────────`,
      `මුළු සීට්ටු මුදල: ${fmtMoney(pot)}`,
      `වටයේ ජයග්‍රාහකයා: ${winnerLabel}`,
      isOwnerRound ? `හිමිකරුගේ වටය (වෙන්දේසි නැත)` : `වෙන්දේසි මුදල: ${fmtMoney(auctionAmt)}`,
      `ජයග්‍රාහක මුදල: ${fmtMoney(netPayout)}`,
      `────────────────────`,
      `*මෙම වටයේ වාරිකය (Warikaya): ${fmtMoney(warikaya)}*`,
      `ගෙවා ඇති මුදල: ${fmtMoney(paid)}`,
      balance > 0.01
        ? `*ඉතිරි ගෙවිය යුතු මුදල: ${fmtMoney(balance)}*`
        : `තත්ත්වය: *සම්පූර්ණයෙන් ගෙවා ඇත ✓* (${p?.paidDate || todayIso()})`,
      `────────────────────`,
      balance > 0.01 ? `කරුණාකර නියමිත දිනට වාරිකය ගෙවන්න. ස්තූතියි!` : `ගෙවීම සඳහා ස්තූතියි!`
    ].join('\n');
  }

  return [
    `*${biz} — Seettu Warikaya Details* 📋`,
    `Dear *${memberName}* (Slot #${member.slotNo}),`,
    `Seettuwa: *${group.name}*`,
    `Round: *${round.roundNo} / ${count}* · Due Date: *${round.dueDate || '—'}*`,
    `────────────────────`,
    `Full Seettu Pool: ${fmtMoney(pot)}`,
    `Round Winner: ${winnerLabel}`,
    isOwnerRound ? `Owner Turn (No Auction)` : `Auction Amount: ${fmtMoney(auctionAmt)}`,
    `Winner Payout: ${fmtMoney(netPayout)}`,
    `────────────────────`,
    `*Round Warikaya (Due): ${fmtMoney(warikaya)}*`,
    `Paid Amount: ${fmtMoney(paid)}`,
    balance > 0.01
      ? `*Remaining Balance Due: ${fmtMoney(balance)}*`
      : `Status: *Paid in Full ✓* (${p?.paidDate || todayIso()})`,
    `────────────────────`,
    balance > 0.01 ? `Kindly settle your installment on time. Thank you!` : `Thank you for your payment!`
  ].join('\n');
}

function buildSeettuGroupWaMessage(group, round) {
  const biz = state.db.settings.businessName || 'Seettu Manager';
  const count = Math.max(2, Number(group.memberCount) || 10);
  const baseRental = Number(group.installmentAmount) || 0;
  const pot = baseRental * count;
  const isOwnerRound = round.roundNo === 1 && round.isOwnerRound !== false;
  const auctionAmt = isOwnerRound ? 0 : (Number(round.auctionAmount ?? round.bidDiscount) || 0);
  const netPayout = getSeettuRoundWinnerPayout(group, round);
  const warikaya = getSeettuRoundRental(group, round);
  const members = group.members || [];
  const winMember = round.winnerSlotNo ? members.find((m) => m.slotNo === round.winnerSlotNo) : null;
  const winnerLabel = winMember ? `${getSeettuMemberLabel(group, winMember)} (Slot #${winMember.slotNo})` : tr('Pending', 'තවම නැත');

  const lines = [];
  let totalCollected = 0;
  members.forEach((m) => {
    const name = getSeettuMemberLabel(group, m);
    if (round.winnerSlotNo === m.slotNo) {
      lines.push(`🏆 #${m.slotNo} ${name} — ${tr('Winner (No Rental)', 'ජයග්‍රාහක (වාරික නැත)')}`);
      return;
    }
    const paid = Number(round.payments?.[m.slotNo]?.paidAmount) || 0;
    totalCollected += paid;
    const bal = Math.max(0, warikaya - paid);
    if (bal <= 0.01) {
      lines.push(`✅ #${m.slotNo} ${name} — ${fmtShortMoney(paid)}`);
    } else if (paid > 0) {
      lines.push(`🟡 #${m.slotNo} ${name} — ${tr('Paid', 'ගෙව්වා')} ${fmtShortMoney(paid)} / ${tr('Due', 'ඉතිරි')} ${fmtShortMoney(bal)}`);
    } else {
      lines.push(`⏳ #${m.slotNo} ${name} — ${tr('Due', 'ගෙවිය යුතුයි')} ${fmtShortMoney(bal)}`);
    }
  });

  const payingCount = round.winnerSlotNo ? Math.max(1, count - 1) : count;
  const targetTotal = warikaya * payingCount;

  if (isSi()) {
    return [
      `*${biz} — ${group.name} (වටය ${round.roundNo}/${count})*`,
      `දිනය: ${round.dueDate || '—'} · මුළු මුදල: ${fmtShortMoney(pot)}`,
      `🏆 ජයග්‍රාහකයා: *${winnerLabel}*`,
      isOwnerRound ? `හිමිකරුගේ වටය (වෙන්දේසි නැත)` : `🔨 වෙන්දේසි මුදල: ${fmtMoney(auctionAmt)}`,
      `💰 ජයග්‍රාහක මුදල: *${fmtMoney(netPayout)}* (${round.payoutStatus === 'paid' ? 'ගෙවා ඇත ✓' : 'ගෙවීම ඉතිරි'})`,
      `📌 සාමාජික වාරිකය (${payingCount} දෙනෙකු): *${fmtMoney(warikaya)}*`,
      `එකතු කළ මුදල: ${fmtShortMoney(totalCollected)} / ${fmtShortMoney(targetTotal)}`,
      `────────────────────`,
      ...lines
    ].join('\n');
  }

  return [
    `*${biz} — ${group.name} (Round ${round.roundNo}/${count})*`,
    `Due Date: ${round.dueDate || '—'} · Full Pool: ${fmtShortMoney(pot)}`,
    `🏆 Winner: *${winnerLabel}*`,
    isOwnerRound ? `Owner Turn (No Auction)` : `🔨 Auction Amount: ${fmtMoney(auctionAmt)}`,
    `💰 Winner Payout: *${fmtMoney(netPayout)}* (${round.payoutStatus === 'paid' ? 'Paid ✓' : 'Pending'})`,
    `📌 Warikaya (${payingCount} paying): *${fmtMoney(warikaya)}*`,
    `Collected: ${fmtShortMoney(totalCollected)} / ${fmtShortMoney(targetTotal)}`,
    `────────────────────`,
    ...lines
  ].join('\n');
}

function openSeettuWaModal(groupId, roundNo) {
  const g = (state.db.seettuGroups || []).find((x) => x.id === groupId);
  const r = g?.rounds?.find((x) => x.roundNo === roundNo);
  if (!g || !r) return;

  $('modalSeettuWaTitle').textContent = `${tr('WhatsApp Round Details', 'WhatsApp වටයේ විස්තර')} — ${g.name} (${tr('Round', 'වටය')} ${r.roundNo})`;
  $('lblWaGroupMessage').textContent = tr('Full Round Summary (Group / Broadcast)', 'සම්පූර්ණ වටයේ සාරාංශය (Group / Broadcast)');
  $('btnCopyWaGroup').textContent = tr('Copy Message', 'පිටපත් කරන්න');
  $('btnOpenWaGroup').textContent = `💬 ${tr('Open WhatsApp', 'WhatsApp විවෘත කරන්න')}`;
  $('lblWaMembersList').textContent = tr('Individual Messages — Winner & Paying Members', 'තනි පණිවිඩ — ජයග්‍රාහක සහ සාමාජිකයන්');
  $('waGroupMessage').value = buildSeettuGroupWaMessage(g, r);

  const warikaya = getSeettuRoundRental(g, r);
  const members = [...(g.members || [])].sort((a, b) => {
    const aw = r.winnerSlotNo === a.slotNo ? -1 : 0;
    const bw = r.winnerSlotNo === b.slotNo ? -1 : 0;
    return aw - bw || a.slotNo - b.slotNo;
  });

  $('waMembersList').innerHTML = members.map((m) => {
    const cust = m.customerId ? getCustomer(m.customerId) : null;
    const phone = cust?.phone || '';
    const hasPhone = !!formatWaPhone(phone);
    const isWin = r.winnerSlotNo === m.slotNo;
    const paid = isWin ? 0 : (Number(r.payments?.[m.slotNo]?.paidAmount) || 0);
    const bal = isWin ? 0 : Math.max(0, warikaya - paid);
    const name = getSeettuMemberLabel(g, m);
    const statusChip = isWin
      ? `<span class="chip chip-cleared">🏆 ${tr('Winner Payout', 'ජයග්‍රාහක')} ${fmtShortMoney(getSeettuRoundWinnerPayout(g, r))}</span>`
      : bal <= 0.01
        ? `<span class="chip chip-settled">${tr('Paid', 'ගෙවා ඇත')} ✓</span>`
        : `<span class="chip chip-due-today">${tr('Due', 'ඉතිරි')} ${fmtShortMoney(bal)}</span>`;

    return `
      <div class="wa-member-row ${isWin ? 'wa-member-winner' : ''}">
        <div class="wa-member-info">
          <div class="wa-member-name">
            <span class="wa-slot-badge">#${m.slotNo}</span>
            <span>${esc(name)}</span>
            ${statusChip}
          </div>
          <div class="wa-member-sub">
            ${hasPhone ? `📞 ${esc(phone)}` : `<span class="text-muted">${tr('No phone number saved — opens WhatsApp picker', 'දුරකථන අංකය නැත — WhatsApp හි තෝරාගත හැක')}</span>`}
          </div>
        </div>
        <button type="button" class="btn btn-sm btn-wa" data-action="seettu-wa-member" data-id="${esc(g.id)}" data-round="${r.roundNo}" data-slot="${m.slotNo}">
          💬 ${isWin ? tr('WA Winner', 'ජයග්‍රාහකට WA') : tr('Send WA', 'WA යවන්න')}
        </button>
      </div>
    `;
  }).join('');

  openModal('modalSeettuWa');
}

async function autoClearEndOfDayDepositedCheques() {
  const today = todayIso();
  let changed = 0;
  for (const c of state.db.cheques) {
    if (c.status === 'deposited') {
      const depDate = c.depositDate || c.chequeDate || '';
      if (depDate && depDate < today) {
        c.status = 'cleared';
        c.clearedDate = depDate;
        c.autoCleared = true;
        changed++;
      }
    }
  }
  if (changed > 0) {
    await saveDb();
    showToast(`${changed} deposited cheque(s) auto-cleared at end of day.`, 'success');
  }
  return changed;
}

/* ---------------- Real Supabase Auth & Protected Routes ---------------- */
const SUPABASE_URL = 'https://ohkopmcuvbwgjeiqusto.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_XgP3Dcjo2-d64aeTKSR-Ug_4IT9S6wC';
const ORBIS_ACTIVITY_KEY = 'chequeflow_last_activity';
const ORBIS_INACTIVITY_MS = 5 * 60 * 1000;

let supabaseClient = null;
let currentAuthUser = null;
let orbisIsSignup = false;
let orbisLoginMode = 'otp'; // 'otp' | 'password'
let orbisWaveAnimId = null;
let orbisLastActivityWrite = 0;
let pendingLoginOtpEmail = '';
let pendingSignupOtpEmail = '';

function getSupabaseClient() {
  if (!supabaseClient && window.supabase && typeof window.supabase.createClient === 'function') {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  }
  return supabaseClient;
}

function getCurrentUserKey() {
  return currentAuthUser?.id || '';
}

function getUserDbStorageKey() {
  if (!currentAuthUser?.id) return 'chequeflow_unauth_tmp';
  return 'chequeflow_db_' + currentAuthUser.id;
}

function resetOtpStates() {
  pendingLoginOtpEmail = '';
  pendingSignupOtpEmail = '';
  if ($('orbisLoginOtpBox')) $('orbisLoginOtpBox').classList.add('hidden');
  if ($('orbisLoginOtp')) $('orbisLoginOtp').value = '';
  if ($('orbisLoginOtpNotice')) $('orbisLoginOtpNotice').textContent = '';
  if ($('orbisOtpBox')) $('orbisOtpBox').classList.add('hidden');
  if ($('orbisSignupOtp')) $('orbisSignupOtp').value = '';
  if ($('orbisOtpNotice')) $('orbisOtpNotice').textContent = '';
}

function setLoginMode(mode) {
  orbisLoginMode = 'password';
  if ($('orbisLoginPassWrap')) $('orbisLoginPassWrap').classList.remove('hidden');
  if ($('orbisLoginPass')) $('orbisLoginPass').required = true;
  if ($('orbisLoginError')) $('orbisLoginError').classList.add('hidden');
  applyOrbisAuthLanguage();
}

function recordOrbisActivity(force = false) {
  const now = Date.now();
  if (!force && now - orbisLastActivityWrite < 5000) return;
  orbisLastActivityWrite = now;
  localStorage.setItem(ORBIS_ACTIVITY_KEY, String(now));
}

function isOrbisInactiveExpired() {
  const last = Number(localStorage.getItem(ORBIS_ACTIVITY_KEY)) || 0;
  return last > 0 && (Date.now() - last >= ORBIS_INACTIVITY_MS);
}

function applyOrbisAuthLanguage() {
  if (!$('authGate')) return;
  $('orbisBrandName').textContent = 'OmniLanka Hub';
  if (orbisIsSignup) {
    $('orbisWelcomeTitle').textContent = tr('HELLO, FRIEND', 'ආයුබෝවන්');
    $('orbisWelcomeSub').textContent = tr('CREATE YOUR ACCOUNT', 'ඔබේ ගිණුම සාදන්න');
  } else {
    $('orbisWelcomeTitle').textContent = tr('WELCOME BACK', 'සාදරයෙන් පිළිගනිමු');
    $('orbisWelcomeSub').textContent = tr('YOUR FINANCE WORKSPACE, IN ONE PLACE', 'ඔබේ සියලු මූල්‍ය කටයුතු එකම තැනකින්');
  }
  if ($('orbisWelcomeDesc')) $('orbisWelcomeDesc').textContent = '';
  if ($('orbisDefaultHint')) $('orbisDefaultHint').textContent = '';

  $('orbisLoginTitle').textContent = tr('Sign in', 'පිවිසෙන්න');
  $('orbisLoginSub').textContent = tr('Enter your registered email and password', 'ඔබේ ඊමේල් ලිපිනය සහ මුරපදය ඇතුළත් කරන්න');
  if ($('lblOrbisLoginEmail')) $('lblOrbisLoginEmail').textContent = tr('Email Address', 'ඊමේල් ලිපිනය');
  $('lblOrbisLoginPass').textContent = tr('Password', 'මුරපදය');
  $('lblOrbisRemember').textContent = tr('Auto-logout after 5 min idle', 'විනාඩි 5ක් භාවිතා නොකළහොත් Auto-Logout');
  $('orbisSubmitText').textContent = tr('Sign in', 'පිවිසෙන්න');
  $('lblOrbisNoAcc').textContent = tr('New user?', 'අලුත් පරිශීලකයෙක්ද?');
  $('btnOrbisToSignup').textContent = tr('Create Account', 'ගිණුමක් සාදන්න');

  $('orbisSignupTitle').textContent = tr('Create Account', 'නව ගිණුමක් සාදන්න');
  $('orbisSignupSub').textContent = tr('Create your private OmniLanka Hub account', 'ඔබේ පුද්ගලික OmniLanka Hub ගිණුම සාදන්න');
  $('lblOrbisSignupName').textContent = tr('Business / Owner Name', 'ව්‍යාපාරයේ / හිමිකරුගේ නම');
  $('lblOrbisSignupUser').textContent = tr('Email Address', 'ඊමේල් ලිපිනය');
  $('lblOrbisSignupPass').textContent = tr('Set Password (min 6 chars)', 'මුරපදය සකසන්න (අකුරු 6+)');
  if ($('lblOrbisSignupOtp')) $('lblOrbisSignupOtp').textContent = tr('Enter Email OTP Code', 'ඊමේල් වෙත ආ OTP අංකය');
  if ($('btnOrbisResendOtp')) $('btnOrbisResendOtp').textContent = tr('Resend', 'නැවත යවන්න');
  $('orbisSignupSubmitText').textContent = pendingSignupOtpEmail
    ? tr('Verify OTP & Create Account', 'OTP තහවුරු කර ගිණුම සාදන්න')
    : tr('Create Account', 'ගිණුම සාදන්න');
  $('lblOrbisHaveAcc').textContent = tr('Already have an account?', 'දැනටමත් ගිණුමක් තිබේද?');
  $('btnOrbisToLogin').textContent = tr('Sign in', 'පිවිසෙන්න');

  if ($('orbisPinTitle')) {
    $('orbisPinTitle').textContent = tr('Quick PIN', 'ඉක්මන් PIN');
    $('orbisPinSub').textContent = tr('Enter your 6-digit PIN to unlock your workspace', 'ඔබේ පද්ධතිය විවෘත කිරීමට කොටු 6යේ PIN අංකය ඇතුළත් කරන්න');
    $('lblOrbisQuickPin').textContent = tr('Enter 6-Digit PIN', 'අංක 6ක PIN අංකය');
    $('orbisPinSubmitText').textContent = tr('Unlock with PIN', 'PIN වලින් විවෘත කරන්න');
    $('lblOrbisPinSwitch').textContent = tr('Different user or forgot PIN?', 'වෙනත් ගිණුමක් හෝ PIN අමතකද?');
    $('btnOrbisPinSwitchUser').textContent = tr('Sign Out / Use Password', 'Sign Out / මුරපදය භාවිතා කරන්න');
  }
}

function syncOrbisFieldLabels() {
  document.querySelectorAll('.orbis-field').forEach((wrap) => {
    const inp = wrap.querySelector('input');
    if (inp) wrap.classList.toggle('has-value', inp.value.length > 0);
  });
}

function rowOffsets(seedPhase) {
  const rows = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const wave = Math.sin(t * Math.PI * 2 + seedPhase) * 34 + Math.cos(t * Math.PI * 3 + seedPhase * 1.4) * 18;
    rows.push(wave);
  }
  return rows;
}

function buildOrbisWavePath(progress, isRightSide, offsets) {
  const h = 620;
  const w = 1000;
  const baseX = progress * w;
  const amp = Math.sin(progress * Math.PI) * 1.35;
  const pts = offsets.map((off, idx) => {
    const y = (idx / (offsets.length - 1)) * h;
    const edgeWave = idx === 0 || idx === offsets.length - 1 ? off * 0.4 : off;
    const x = Math.max(0, Math.min(w, baseX + edgeWave * (0.45 + amp)));
    return [x, y];
  });

  let curve = `M ${pts[0][0].toFixed(1)},0`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const ym = ((y0 + y1) / 2).toFixed(1);
    curve += ` C ${x0.toFixed(1)},${ym} ${x1.toFixed(1)},${ym} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }

  return isRightSide
    ? `${curve} L ${w},${h} L ${w},0 Z`
    : `${curve} L 0,${h} L 0,0 Z`;
}

function animateOrbisLiquidWave(toSignup) {
  const card = $('orbisCard');
  const path = $('orbisWavePath');
  if (!card || !path) return;

  if (orbisWaveAnimId) cancelAnimationFrame(orbisWaveAnimId);
  card.classList.add('is-swapping');
  const phase = Math.random() * Math.PI * 2;
  const offsets = rowOffsets(phase);
  const start = performance.now();
  const duration = 640;

  setTimeout(() => {
    orbisIsSignup = toSignup;
    card.classList.toggle('is-signup', toSignup);
    $('formOrbisLogin').classList.toggle('hidden', toSignup);
    $('formOrbisSignup').classList.toggle('hidden', !toSignup);
    $('orbisLoginError').classList.add('hidden');
    $('orbisSignupError').classList.add('hidden');
    applyOrbisAuthLanguage();
    syncOrbisFieldLabels();
  }, 240);

  function step(now) {
    const t = Math.min(1, (now - start) / duration);
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    if (!toSignup) {
      // Swapping from right (signup) back to left (login)
      if (ease < 0.5) {
        const p = 0.52 - (ease / 0.5) * 0.52;
        path.setAttribute('d', buildOrbisWavePath(p, true, offsets));
      } else {
        const p = ((ease - 0.5) / 0.5) * 0.48;
        path.setAttribute('d', buildOrbisWavePath(p, false, offsets));
      }
    } else {
      // Swapping from left (login) to right (signup)
      if (ease < 0.5) {
        const p = 0.48 + (ease / 0.5) * 0.52;
        path.setAttribute('d', buildOrbisWavePath(p, false, offsets));
      } else {
        const p = 1 - ((ease - 0.5) / 0.5) * 0.48;
        path.setAttribute('d', buildOrbisWavePath(p, true, offsets));
      }
    }

    if (t < 1) {
      orbisWaveAnimId = requestAnimationFrame(step);
    } else {
      path.setAttribute('d', buildOrbisWavePath(toSignup ? 0.52 : 0.48, toSignup, offsets));
      card.classList.remove('is-swapping');
      orbisWaveAnimId = null;
    }
  }

  orbisWaveAnimId = requestAnimationFrame(step);
}

const ORBIS_PIN_LOCKED_KEY = 'chequeflow_pin_locked';
const ORBIS_TAB_UNLOCKED_KEY = 'chequeflow_tab_unlocked';
const ORBIS_FORCE_PASSWORD_KEY = 'chequeflow_force_password';
let isUnlockingAuth = false;

async function hashQuickPin(pin, userId) {
  const input = `${userId}:${String(pin || '').trim()}`;
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function getUserPinHash(userId) {
  if (!userId) return '';
  return localStorage.getItem('chequeflow_pin_' + userId) || '';
}

async function setUserPinHash(userId, pin) {
  if (!userId) return;
  const hashed = await hashQuickPin(pin, userId);
  localStorage.setItem('chequeflow_pin_' + userId, hashed);
}

function clearPinBoxes(containerId, hiddenInputId) {
  const wrap = $(containerId);
  if (wrap) {
    wrap.querySelectorAll('.pin-box').forEach((b) => {
      b.value = '';
      b.classList.remove('is-filled');
    });
  }
  if ($(hiddenInputId)) $(hiddenInputId).value = '';
}

function bindSixBoxPinInput(containerId, hiddenInputId, onComplete = null) {
  const wrap = $(containerId);
  if (!wrap) return;
  const boxes = Array.from(wrap.querySelectorAll('.pin-box'));
  const syncValue = () => {
    const val = boxes.map((b) => b.value).join('');
    if ($(hiddenInputId)) $(hiddenInputId).value = val;
    boxes.forEach((b) => b.classList.toggle('is-filled', b.value.length > 0));
    return val;
  };

  boxes.forEach((box, idx) => {
    box.addEventListener('input', () => {
      const clean = box.value.replace(/\D/g, '');
      if (clean.length > 1) {
        // Handle autofill/paste into single input
        for (let i = 0; i < boxes.length; i++) {
          boxes[i].value = clean[i] || '';
        }
        const v = syncValue();
        const nextIdx = Math.min(clean.length, boxes.length - 1);
        boxes[nextIdx].focus();
        if (v.length === boxes.length && typeof onComplete === 'function') onComplete(v);
        return;
      }
      box.value = clean;
      const v = syncValue();
      if (clean && idx < boxes.length - 1) {
        boxes[idx + 1].focus();
      } else if (clean && idx === boxes.length - 1 && v.length === boxes.length && typeof onComplete === 'function') {
        onComplete(v);
      }
    });

    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !box.value && idx > 0) {
        boxes[idx - 1].value = '';
        syncValue();
        boxes[idx - 1].focus();
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        boxes[idx - 1].focus();
      } else if (e.key === 'ArrowRight' && idx < boxes.length - 1) {
        boxes[idx + 1].focus();
      }
    });

    box.addEventListener('paste', (e) => {
      e.preventDefault();
      const text = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, boxes.length);
      if (!text) return;
      for (let i = 0; i < boxes.length; i++) {
        boxes[i].value = text[i] || '';
      }
      const v = syncValue();
      boxes[Math.min(text.length, boxes.length - 1)].focus();
      if (v.length === boxes.length && typeof onComplete === 'function') onComplete(v);
    });
  });
}

function showQuickPinScreen(user, dueToInactivity = false) {
  if (!user) return;
  currentAuthUser = user;
  localStorage.setItem(ORBIS_PIN_LOCKED_KEY, '1');
  sessionStorage.removeItem(ORBIS_TAB_UNLOCKED_KEY);
  state.businessMode = null;
  state.activeChequeId = null;
  state.activeSeettuGroupId = null;
  $('appShell').classList.add('hidden');
  $('businessLauncher').classList.add('hidden');
  $('authGate').classList.remove('hidden', 'is-leaving');
  $('formOrbisLogin').classList.add('hidden');
  $('formOrbisSignup').classList.add('hidden');
  if ($('formOrbisPin')) $('formOrbisPin').classList.remove('hidden');
  if ($('orbisPinUserName')) $('orbisPinUserName').textContent = user.user_metadata?.display_name || tr('Owner', 'හිමිකරු');
  if ($('orbisPinUserEmail')) $('orbisPinUserEmail').textContent = user.email || '';
  clearPinBoxes('orbisPinBoxes', 'orbisQuickPin');
  syncOrbisFieldLabels();
  applyOrbisAuthLanguage();

  const pinErr = $('orbisPinError');
  if (pinErr) {
    if (dueToInactivity) {
      pinErr.textContent = tr('Auto-locked after 5 minutes of inactivity. Enter PIN.', 'විනාඩි 5ක් නිශ්ක්‍රීය නිසා අගුළු දැමුණා. PIN ඇතුළත් කරන්න.');
      pinErr.classList.remove('hidden');
    } else {
      pinErr.classList.add('hidden');
    }
  }
  setTimeout(() => $('orbisPinBoxes')?.querySelector('.pin-box')?.focus(), 80);
}

async function handleRestoredSupabaseSession(user) {
  if (!user) {
    await logoutOrbisAuth(false, true);
    return;
  }
  if (localStorage.getItem(ORBIS_FORCE_PASSWORD_KEY) === '1') {
    await logoutOrbisAuth(false, true);
    return;
  }
  const hasPin = !!getUserPinHash(user.id);
  const isLocked = localStorage.getItem(ORBIS_PIN_LOCKED_KEY) === '1';
  const tabUnlocked = sessionStorage.getItem(ORBIS_TAB_UNLOCKED_KEY) === '1';
  if (isOrbisInactiveExpired()) {
    if (hasPin) showQuickPinScreen(user, true);
    else await logoutOrbisAuth(true, true);
    return;
  }
  if (hasPin && (isLocked || !tabUnlocked)) {
    showQuickPinScreen(user, false);
    return;
  }
  if (!hasPin && isLocked) {
    await logoutOrbisAuth(true, true);
    return;
  }
  await completeSupabaseUnlock(user, { explicit: true });
}

async function completeSupabaseUnlock(user, options = {}) {
  if (!user || isUnlockingAuth) return;
  if (!options.explicit) {
    await handleRestoredSupabaseSession(user);
    return;
  }
  if (currentAuthUser?.id === user.id && $('authGate')?.classList.contains('hidden')) return;
  isUnlockingAuth = true;
  try {
    currentAuthUser = user;
    localStorage.removeItem(ORBIS_PIN_LOCKED_KEY);
    localStorage.removeItem(ORBIS_FORCE_PASSWORD_KEY);
    sessionStorage.setItem(ORBIS_TAB_UNLOCKED_KEY, '1');
    recordOrbisActivity(true);
    await loadDb();
    applyStaticLanguage();

    const gate = $('authGate');
    gate.classList.add('is-leaving');
    setTimeout(async () => {
      resetOtpStates();
      if ($('formOrbisPin')) $('formOrbisPin').classList.add('hidden');
      $('formOrbisLogin').classList.remove('hidden');
      gate.classList.add('hidden');
      gate.classList.remove('is-leaving');
      showBusinessLauncher();
      await autoClearEndOfDayDepositedCheques();
      const hasPin = !!getUserPinHash(user.id);
      const skipped = localStorage.getItem('chequeflow_pin_skipped_' + user.id) === '1';
      if (!hasPin && !skipped && $('modalSetupQuickPin')) {
        clearPinBoxes('modalQuickPinBoxes', 'modalQuickPinInput');
        clearPinBoxes('modalQuickPinConfirmBoxes', 'modalQuickPinConfirm');
        openModal('modalSetupQuickPin');
        setTimeout(() => $('modalQuickPinBoxes')?.querySelector('.pin-box')?.focus(), 80);
      }
    }, 340);
  } finally {
    isUnlockingAuth = false;
  }
}

async function logoutOrbisAuth(dueToInactivity = false, forceFullSignOut = false) {
  if (!forceFullSignOut && currentAuthUser && getUserPinHash(currentAuthUser.id)) {
    showQuickPinScreen(currentAuthUser, dueToInactivity);
    return;
  }

  localStorage.setItem(ORBIS_FORCE_PASSWORD_KEY, '1');
  currentAuthUser = null;
  localStorage.removeItem(ORBIS_PIN_LOCKED_KEY);
  sessionStorage.removeItem(ORBIS_TAB_UNLOCKED_KEY);
  localStorage.removeItem(ORBIS_ACTIVITY_KEY);

  const sb = getSupabaseClient();
  if (sb) {
    try { await sb.auth.signOut({ scope: 'local' }); } catch { /* ignore */ }
    try { await sb.auth.signOut(); } catch { /* ignore */ }
  }
  // Ensure cached Supabase auth tokens cannot survive a forced/inactivity logout
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && /^sb-.*-auth-token/.test(k)) {
        localStorage.removeItem(k);
      }
    }
  } catch { /* ignore */ }
  state.businessMode = null;
  state.activeChequeId = null;
  state.activeSeettuGroupId = null;
  state.searchQuery = '';
  normalizeDb({});
  resetOtpStates();

  $('appShell').classList.add('hidden');
  $('businessLauncher').classList.add('hidden');
  $('authGate').classList.remove('hidden', 'is-leaving');
  if ($('formOrbisPin')) $('formOrbisPin').classList.add('hidden');
  $('formOrbisLogin').classList.remove('hidden');
  $('formOrbisSignup').classList.add('hidden');
  if ($('orbisLoginPass')) $('orbisLoginPass').value = '';
  syncOrbisFieldLabels();
  applyOrbisAuthLanguage();

  if (dueToInactivity) {
    const err = $('orbisLoginError');
    err.textContent = tr('Auto-logged out after 5 minutes of inactivity.', 'විනාඩි 5ක් භාවිතා නොකළ නිසා ස්වයංක්‍රීයව Logout විය.');
    err.classList.remove('hidden');
  } else {
    $('orbisLoginError').classList.add('hidden');
  }
}

function startOrbisInactivityWatcher() {
  const bump = () => {
    if (currentAuthUser && $('authGate') && $('authGate').classList.contains('hidden')) {
      recordOrbisActivity(false);
    }
  };
  ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'].forEach((evt) => {
    window.addEventListener(evt, bump, { passive: true });
  });
  const checkExpiredNow = () => {
    if (currentAuthUser && $('authGate') && $('authGate').classList.contains('hidden') && isOrbisInactiveExpired()) {
      logoutOrbisAuth(true);
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkExpiredNow();
  });
  window.addEventListener('focus', checkExpiredNow);
  window.addEventListener('pageshow', checkExpiredNow);
  setInterval(checkExpiredNow, 15000);
}

function showOrbisFormError(formEl, errEl, msg) {
  errEl.textContent = msg;
  errEl.classList.remove('hidden');
  formEl.classList.remove('orbis-shake');
  void formEl.offsetWidth;
  formEl.classList.add('orbis-shake');
}

function initOrbisAuth() {
  const gate = $('authGate');
  const card = $('orbisCard');
  if (!gate || !card) return;

  gate.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    card.style.setProperty('--px', `${(nx * 14).toFixed(1)}px`);
    card.style.setProperty('--py', `${(ny * 12).toFixed(1)}px`);
  });

  gate.querySelectorAll('.orbis-field input').forEach((inp) => {
    inp.addEventListener('input', syncOrbisFieldLabels);
    inp.addEventListener('change', syncOrbisFieldLabels);
  });

  $('btnOrbisLang').addEventListener('click', () => toggleLanguage());
  $('btnOrbisToSignup').addEventListener('click', () => {
    resetOtpStates();
    animateOrbisLiquidWave(true);
  });
  $('btnOrbisToLogin').addEventListener('click', () => {
    resetOtpStates();
    animateOrbisLiquidWave(false);
  });

  if ($('tabLoginOtp')) $('tabLoginOtp').addEventListener('click', () => setLoginMode('otp'));
  if ($('tabLoginPass')) $('tabLoginPass').addEventListener('click', () => setLoginMode('password'));

  $('btnOrbisTogglePass').addEventListener('click', () => {
    const inp = $('orbisLoginPass');
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    $('btnOrbisTogglePass').textContent = show ? tr('Hide', 'සඟවන්න') : tr('Show', 'පෙන්වන්න');
  });

  $('btnOrbisSignupTogglePass').addEventListener('click', () => {
    const inp = $('orbisSignupPass');
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    $('btnOrbisSignupTogglePass').textContent = show ? tr('Hide', 'සඟවන්න') : tr('Show', 'පෙන්වන්න');
  });

  async function sendRegistrationOtp(email, password, displayName = '') {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase client failed to load. Check internet connection.');
    const redirectUrl = window.location.protocol.startsWith('http')
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://omnilankahub.github.io/Cashflow/';
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { display_name: displayName }
      }
    });
    if (error) throw error;
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error(tr('This email is already registered. Please sign in instead.', 'මෙම ඊමේල් ලිපිනය දැනටමත් ලියාපදිංචි වී ඇත. Sign in වන්න.'));
    }
    return data;
  }

  $('formOrbisLogin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    const email = ($('orbisLoginEmail')?.value || '').trim().toLowerCase();
    const password = $('orbisLoginPass').value;
    const errEl = $('orbisLoginError');
    const formEl = $('formOrbisLogin');

    if (!email || !email.includes('@')) {
      showOrbisFormError(formEl, errEl, tr('Please enter a valid email address.', 'නිවැරදි ඊමේල් ලිපිනයක් ඇතුළත් කරන්න.'));
      return;
    }
    if (!password) {
      showOrbisFormError(formEl, errEl, tr('Please enter your password.', 'කරුණාකර මුරපදය ඇතුළත් කරන්න.'));
      return;
    }

    errEl.classList.add('hidden');
    $('orbisLoginSpinner').classList.remove('hidden');
    $('orbisSubmitText').textContent = tr('Signing in...', 'පිවිසෙමින්...');
    try {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      localStorage.removeItem(ORBIS_FORCE_PASSWORD_KEY);
      await completeSupabaseUnlock(data.user, { explicit: true });
    } catch (err) {
      showOrbisFormError(formEl, errEl, err.message || tr('Invalid email or password.', 'ඊමේල් ලිපිනය හෝ මුරපදය වැරදියි.'));
    } finally {
      $('orbisLoginSpinner').classList.add('hidden');
      applyOrbisAuthLanguage();
    }
  });

  $('formOrbisSignup').addEventListener('submit', async (e) => {
    e.preventDefault();
    const sb = getSupabaseClient();
    const name = $('orbisSignupName').value.trim();
    const email = $('orbisSignupUser').value.trim().toLowerCase();
    const password = $('orbisSignupPass').value;
    const errEl = $('orbisSignupError');
    const formEl = $('formOrbisSignup');

    if (!name || !email.includes('@') || password.length < 6) {
      showOrbisFormError(
        formEl,
        errEl,
        tr('Enter your name, valid email, and a password (min 6 characters).', 'නම, නිවැරදි ඊමේල් ලිපිනය සහ අකුරු 6+ මුරපදයක් ඇතුළත් කරන්න.')
      );
      return;
    }

    errEl.classList.add('hidden');

    if (pendingSignupOtpEmail !== email) {
      $('orbisSignupSpinner').classList.remove('hidden');
      $('orbisSignupSubmitText').textContent = tr('Sending OTP...', 'OTP යවමින්...');
      try {
        const res = await sendRegistrationOtp(email, password, name);
        if (res?.session?.user) {
          showToast(tr('Account created!', 'ගිණුම සාදන ලදී!'), 'success');
          localStorage.removeItem(ORBIS_FORCE_PASSWORD_KEY);
          await completeSupabaseUnlock(res.session.user, { explicit: true });
          return;
        }
        pendingSignupOtpEmail = email;
        $('orbisOtpBox').classList.remove('hidden');
        $('orbisOtpNotice').innerHTML = `${tr('Verification email sent to', 'තහවුරු කිරීමේ ඊමේල් පණිවිඩය යැව්වා')}: <strong>${esc(email)}</strong><div style="font-size:11.5px;margin-top:3px;">${tr('Enter the 6-digit OTP code from your email (or click the Confirm link in Gmail).', 'ඔබේ Gmail වෙත ආ අංක 6ක OTP කේතය දමන්න (හෝ Confirm link එක click කරන්න).')}</div>`;
        syncOrbisFieldLabels();
        $('orbisSignupOtp').focus();
      } catch (err) {
        showOrbisFormError(formEl, errEl, err.message || tr('Failed to send registration OTP.', 'OTP යැවීම අසාර්ථකයි.'));
      } finally {
        $('orbisSignupSpinner').classList.add('hidden');
        applyOrbisAuthLanguage();
      }
      return;
    }

    const token = ($('orbisSignupOtp')?.value || '').trim();
    if (!token) {
      showOrbisFormError(formEl, errEl, tr('Enter the OTP code sent to your email.', 'ඊමේල් වෙත ආ OTP අංකය ඇතුළත් කරන්න.'));
      return;
    }

    $('orbisSignupSpinner').classList.remove('hidden');
    $('orbisSignupSubmitText').textContent = tr('Verifying...', 'තහවුරු කරමින්...');
    try {
      const { data, error } = await sb.auth.verifyOtp({ email, token, type: 'signup' });
      if (error) throw error;
      showToast(tr('Email verified & account created!', 'ඊමේල් තහවුරු කර ගිණුම සාදන ලදී!'), 'success');
      localStorage.removeItem(ORBIS_FORCE_PASSWORD_KEY);
      await completeSupabaseUnlock(data.user, { explicit: true });
    } catch (err) {
      showOrbisFormError(formEl, errEl, err.message || tr('Invalid or expired OTP.', 'OTP අංකය වැරදියි හෝ කල් ඉකුත් වී ඇත.'));
    } finally {
      $('orbisSignupSpinner').classList.add('hidden');
      applyOrbisAuthLanguage();
    }
  });

  if ($('btnOrbisResendOtp')) {
    $('btnOrbisResendOtp').addEventListener('click', async () => {
      const sb = getSupabaseClient();
      const email = $('orbisSignupUser').value.trim().toLowerCase();
      if (!sb || !email.includes('@')) return;
      try {
        const { error } = await sb.auth.resend({ type: 'signup', email });
        if (error) throw error;
        pendingSignupOtpEmail = email;
        showToast(tr('New registration OTP sent to your email!', 'නව OTP කේතය ඔබේ ඊමේල් වෙත යැව්වා!'), 'success');
      } catch (err) {
        showToast(err.message || 'Could not resend OTP.', 'error');
      }
    });
  }

  if ($('formChangePin')) {
    $('formChangePin').addEventListener('submit', async (e) => {
      e.preventDefault();
      const sb = getSupabaseClient();
      if (!sb || !currentAuthUser) return;
      const newPassword = $('secNewPin').value;
      const confPassword = $('secConfirmPin').value;

      if (newPassword.length < 6) {
        showToast(tr('Password must be at least 6 characters.', 'මුරපදය අවම වශයෙන් අකුරු 6ක් විය යුතුය.'), 'error');
        return;
      }
      if (newPassword !== confPassword) {
        showToast(tr('Passwords do not match.', 'මුරපද දෙක සමාන නොවේ.'), 'error');
        return;
      }

      const { error } = await sb.auth.updateUser({ password: newPassword });
      if (error) {
        showToast(error.message || 'Failed to update password.', 'error');
        return;
      }
      $('secNewPin').value = '';
      $('secConfirmPin').value = '';
      showToast(tr('Password updated successfully!', 'මුරපදය සාර්ථකව යාවත්කාලීන කළා!'), 'success');
    });
  }

  if ($('formSetQuickPin')) {
    $('formSetQuickPin').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentAuthUser) return;
      const pin = ($('secQuickPin')?.value || '').trim();
      if (!/^\d{4,6}$/.test(pin)) {
        showToast(tr('Quick PIN must be 4–6 digits (numbers only).', 'Quick PIN අංකය ඉලක්කම් 4–6ක් විය යුතුය.'), 'error');
        return;
      }
      await setUserPinHash(currentAuthUser.id, pin);
      $('secQuickPin').value = '';
      showToast(tr('Quick PIN saved! Next time you can unlock with this PIN.', 'Quick PIN සුරැකුණා! ඊළඟ වතාවේ සිට PIN වලින් පිවිසිය හැක.'), 'success');
    });
  }

  bindSixBoxPinInput('orbisPinBoxes', 'orbisQuickPin', () => {
    $('formOrbisPin')?.requestSubmit();
  });
  bindSixBoxPinInput('modalQuickPinBoxes', 'modalQuickPinInput', () => {
    $('modalQuickPinConfirmBoxes')?.querySelector('.pin-box')?.focus();
  });
  bindSixBoxPinInput('modalQuickPinConfirmBoxes', 'modalQuickPinConfirm');

  if ($('btnOrbisToggleQuickPin')) {
    $('btnOrbisToggleQuickPin').addEventListener('click', () => {
      const boxes = $('orbisPinBoxes')?.querySelectorAll('.pin-box');
      if (!boxes || boxes.length === 0) return;
      const show = boxes[0].type === 'password';
      boxes.forEach((b) => { b.type = show ? 'text' : 'password'; });
      $('btnOrbisToggleQuickPin').textContent = show ? tr('Hide', 'සඟවන්න') : tr('Show', 'පෙන්වන්න');
    });
  }

  if ($('formModalQuickPin')) {
    $('formModalQuickPin').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentAuthUser) return;
      const p1 = ($('modalQuickPinInput')?.value || '').trim();
      const p2 = ($('modalQuickPinConfirm')?.value || '').trim();
      if (!/^\d{6}$/.test(p1)) {
        showToast(tr('Please enter all 6 digits for your PIN.', 'කරුණාකර කොටු 6ටම අංක 6ක PIN එක ඇතුළත් කරන්න.'), 'error');
        return;
      }
      if (p1 !== p2) {
        showToast(tr('PIN numbers do not match.', 'PIN අංක දෙක සමාන නොවේ.'), 'error');
        return;
      }
      await setUserPinHash(currentAuthUser.id, p1);
      localStorage.removeItem('chequeflow_pin_skipped_' + currentAuthUser.id);
      closeModal('modalSetupQuickPin');
      showToast(tr('6-Digit Quick PIN saved! Next time log in using just this PIN.', 'අංක 6 Quick PIN සුරැකුණා! ඊළඟ වතාවේ සිට PIN එකෙන්ම log විය හැක.'), 'success');
    });
  }

  if ($('btnSkipQuickPin')) {
    $('btnSkipQuickPin').addEventListener('click', () => {
      if (currentAuthUser) {
        localStorage.setItem('chequeflow_pin_skipped_' + currentAuthUser.id, '1');
      }
      closeModal('modalSetupQuickPin');
    });
  }

  if ($('btnOrbisPinSwitchUser')) {
    $('btnOrbisPinSwitchUser').addEventListener('click', () => logoutOrbisAuth(false, true));
  }

  if ($('formOrbisPin')) {
    $('formOrbisPin').addEventListener('submit', async (e) => {
      e.preventDefault();
      const sb = getSupabaseClient();
      const pin = ($('orbisQuickPin')?.value || '').trim();
      const errEl = $('orbisPinError');
      const formEl = $('formOrbisPin');

      if (!currentAuthUser || !/^\d{4,6}$/.test(pin)) {
        showOrbisFormError(formEl, errEl, tr('Enter your 4–6 digit PIN.', 'අංක 4–6 PIN අංකය ඇතුළත් කරන්න.'));
        return;
      }

      const expectedHash = getUserPinHash(currentAuthUser.id);
      const enteredHash = await hashQuickPin(pin, currentAuthUser.id);
      if (!expectedHash || enteredHash !== expectedHash) {
        showOrbisFormError(formEl, errEl, tr('Incorrect PIN. Try again or use Password.', 'PIN අංකය වැරදියි. නැවත උත්සාහ කරන්න.'));
        clearPinBoxes('orbisPinBoxes', 'orbisQuickPin');
        setTimeout(() => $('orbisPinBoxes')?.querySelector('.pin-box')?.focus(), 80);
        return;
      }

      errEl.classList.add('hidden');
      $('orbisPinSpinner').classList.remove('hidden');
      $('orbisPinSubmitText').textContent = tr('Unlocking...', 'විවෘත වෙමින්...');
      try {
        const { data } = await sb.auth.getSession();
        if (!data?.session?.user) {
          showToast(tr('Session expired. Please sign in with Password.', 'Session කල් ඉකුත් වී ඇත. මුරපදයෙන් පිවිසෙන්න.'), 'info');
          await logoutOrbisAuth(false, true);
          return;
        }
        localStorage.removeItem(ORBIS_FORCE_PASSWORD_KEY);
        await completeSupabaseUnlock(data.session.user, { explicit: true });
      } finally {
        $('orbisPinSpinner').classList.add('hidden');
        applyOrbisAuthLanguage();
      }
    });
  }

  setLoginMode('password');
  syncOrbisFieldLabels();
  applyOrbisAuthLanguage();
  startOrbisInactivityWatcher();
}

/* ---------------- Desktop / Mobile PWA Install ---------------- */
let deferredInstallPrompt = null;

function isPwaStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function syncPwaInstallButtons() {
  const installed = isPwaStandalone();
  ['btnInstallAppHub', 'btnInstallAppTop'].forEach((id) => {
    const btn = $(id);
    if (!btn) return;
    btn.classList.toggle('hidden', installed);
  });
}

async function triggerPwaInstall() {
  if (deferredInstallPrompt) {
    try {
      deferredInstallPrompt.prompt();
      const res = await deferredInstallPrompt.userChoice;
      if (res && res.outcome === 'accepted') {
        showToast(tr('Installing OmniLanka Hub Desktop App...', 'OmniLanka Hub Desktop App install වෙමින් පවතී...'), 'success');
      }
      deferredInstallPrompt = null;
      syncPwaInstallButtons();
      return;
    } catch {
      // fall through to manual hint
    }
  }
  const msg = tr(
    'To install: click the ⊕ Install icon in Chrome/Edge address bar, or Menu (⋮) → Cast, save, and share → Install OmniLanka Hub.',
    'Install කිරීමට: Chrome/Edge address bar එකේ දකුණු පැත්තේ ⊕ Install icon එක click කරන්න, නැතිනම් Menu (⋮) → Cast, save, and share → Install OmniLanka Hub තෝරන්න.'
  );
  showToast(msg, 'info');
}

function initPwaInstallSupport() {
  syncPwaInstallButtons();
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    syncPwaInstallButtons();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    syncPwaInstallButtons();
    showToast(tr('OmniLanka Hub installed on your device!', 'OmniLanka Hub Desktop App සාර්ථකව Install වුණා!'), 'success');
  });
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

/* ---------------- Boot ---------------- */
(async function init() {
  initPwaInstallSupport();
  bindEvents();
  initOrbisAuth();
  applyStaticLanguage();

  const sb = getSupabaseClient();
  if (sb) {
    sb.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        if (currentAuthUser) setTimeout(() => logoutOrbisAuth(false), 0);
        return;
      }
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user && !currentAuthUser) {
        // Defer outside onAuthStateChange so supabase-js v2 auth lock is released before DB queries
        setTimeout(() => handleRestoredSupabaseSession(session.user), 0);
      }
    });

    try {
      const { data } = await sb.auth.getSession();
      const session = data?.session;
      if (session?.user) {
        await handleRestoredSupabaseSession(session.user);
      } else {
        $('authGate').classList.remove('hidden');
        $('businessLauncher').classList.add('hidden');
      }
    } catch {
      $('authGate').classList.remove('hidden');
      $('businessLauncher').classList.add('hidden');
    }
  } else {
    $('authGate').classList.remove('hidden');
    $('businessLauncher').classList.add('hidden');
  }

  fireBrowserDueNotification();
  setInterval(async () => {
    if (!currentAuthUser) return;
    const changed = await autoClearEndOfDayDepositedCheques();
    if (changed > 0) renderAll();
  }, 60000);
})();
