/* Japan Kade — Electric & Installment Manager */
(() => {
  const STORAGE_KEY = 'japan_kade_db_v1';
  const SNAPSHOT_KEY = 'japan_kade_daily_snapshots_v1';
  const DEFAULT_CLOUD_URL = 'https://japankade-api.japankade.workers.dev';
  const CLOUD_URL_KEY = 'japan_kade_cloud_url_v1';
  const AUTH_TOKEN_KEY = 'japan_kade_auth_token_v1';
  const SYNC_COLLECTIONS = ['items', 'customers', 'contracts', 'payments', 'activities', 'systemLogs'];
  const DEMO_IDS = {
    items: ['itm_1', 'itm_2', 'itm_3', 'itm_4', 'itm_5'],
    customers: ['cus_1', 'cus_2', 'cus_3', 'cus_4', 'cus_5'],
    contracts: ['con_1', 'con_2', 'con_3', 'con_4', 'con_5'],
    payments: ['pay_1', 'pay_2'],
    activities: ['act_1', 'act_2', 'act_3', 'act_4'],
  };

  const I18N = {
    en: {
      brandSub: 'Electric & Installments',
      navDashboard: 'Dashboard',
      navDaily: 'Daily Tracker',
      navActivities: 'Daily Activities',
      navInstallments: 'Installments',
      navInventory: 'Electric Items',
      navCustomers: 'Customers & NIC',
      navReports: 'Reports (PDF / Excel)',
      navSettings: 'Access, Cloud & Backup',
      todayDateLabel: 'Today',
      globalSearchPlaceholder: 'Search customer, NIC, card code, tracking code...',
      newSaleBtn: 'New Installment',
      dailyStatusTitle: 'Daily Payment Status Breakdown',
      dailyStatusSub: 'Real-time customer aging updated daily',
      viewAllTracker: 'Open Daily Tracker →',
      dueTodayTitle: "Today's Collections (Must Collect Today)",
      dueTodaySub: 'Customers due today — with address & card code',
      fullRouteBtn: 'Full Route →',
      portfolioHealthTitle: 'Portfolio & Profit Summary',
      portfolioHealthSub: 'Purchase cost vs Selling + Interest',
      todayActivitiesTitle: 'Recent Activities',
      todayActivitiesSub: 'Payments, new installment sales, customers & stock updates today',
      viewAllActivities: 'View All →',
      dailyActivitiesTitle: 'Daily Activity Log',
      dailyActivitiesSub: 'Complete daily record of payments, sales, NIC registrations & item updates',
      dailyTrackerTitle: 'Daily Payment & Aging Tracker',
      dailyTrackerSub: 'Monitor On-Time, Late, Over 60 Days, Over 90 Days & Non-Payers',
      installmentsTitle: 'Installment Contracts (Gewanna Denawa)',
      installmentsSub: '4% & 5% monthly interest plans, schedules & receipts',
      inventoryTitle: 'Electric Items Inventory (Badu)',
      inventorySub: 'Track purchase price, selling price, profit margin & stock',
      customersTitle: 'Customers & NIC Registry',
      customersSub: 'Register NIC number, address, phone, guarantor & NIC photos',
      repInstallmentTitle: 'Installment Loan Report',
      repInstallmentSub: 'Agreement Card Codes, balances, interest & aging status',
      repStockTitle: 'Electric Items Stock Report',
      repStockSub: 'Tracking codes, purchase vs selling value, profit & stock',
    },
    si: {
      brandSub: 'විදුලි උපකරණ සහ වාරික කළමනාකරණය',
      navDashboard: 'මුල් පිටුව',
      navDaily: 'දෛනික යාවත්කාලීන',
      navActivities: 'දෛනික ක්‍රියාකාරකම්',
      navInstallments: 'ගෙවන්න දුන් භාණ්ඩ',
      navInventory: 'විදුලි බඩු තොගය',
      navCustomers: 'පාරිභෝගිකයින් & NIC',
      navReports: 'වාර්තා (PDF / Excel)',
      navSettings: 'පිවිසුම්, Cloud සහ බැකප්',
      todayDateLabel: 'අද දිනය',
      globalSearchPlaceholder: 'නම, NIC, කාඩ් අංකය, භාණ්ඩ කේතය...',
      newSaleBtn: 'නව වාරික විකුණුමක්',
      dailyStatusTitle: 'දෛනික ගෙවීම් තත්ත්ව විශ්ලේෂණය',
      dailyStatusSub: 'දිනපතා යාවත්කාලීන වන පාරිභෝගික තත්ත්වය',
      viewAllTracker: 'සම්පූර්ණ විස්තරය →',
      dueTodayTitle: 'අද දවසේ එකතු කළ යුතු ගෙවීම්',
      dueTodaySub: 'අද දිනයේ ගෙවිය යුතු පාරිභෝගිකයින් (ලිපිනය සහ කාඩ් අංකය සමඟ)',
      fullRouteBtn: 'සම්පූර්ණ ලැයිස්තුව →',
      portfolioHealthTitle: 'ලාභ සහ ආයෝජන සාරාංශය',
      portfolioHealthSub: 'ගැනුම් මිල, විකුණුම් මිල සහ පොලිය',
      todayActivitiesTitle: 'අද දිනයේ ක්‍රියාකාරකම්',
      todayActivitiesSub: 'අද ලැබුණු ගෙවීම්, නව විකුණුම්, පාරිභෝගික සහ තොග යාවත්කාලීන',
      viewAllActivities: 'සියලු ක්‍රියාකාරකම් →',
      dailyActivitiesTitle: 'දෛනික ක්‍රියාකාරකම් ලොගය',
      dailyActivitiesSub: 'ගෙවීම්, විකුණුම්, NIC ලියාපදිංචි සහ භාණ්ඩ යාවත්කාලීන සටහන්',
      dailyTrackerTitle: 'දෛනික ගෙවීම් සහ ප්‍රමාද ලැයිස්තුව',
      dailyTrackerSub: 'නියමිත වෙලාවට, ප්‍රමාද, දින 60+, දින 90+ සහ නොගෙවන අය',
      installmentsTitle: 'වාරික ගිවිසුම් (ගෙවන්න දෙනවා)',
      installmentsSub: '4% සහ 5% මාසික පොලී ක්‍රම සහ රිසිට්පත්',
      inventoryTitle: 'විදුලි භාණ්ඩ තොගය',
      inventorySub: 'ගැනුම් මිල, විකුණුම් මිල, ලාභය සහ තොග ප්‍රමාණය',
      customersTitle: 'පාරිභෝගිකයින් සහ NIC ලියාපදිංචිය',
      customersSub: 'NIC අංකය, ලිපිනය, දුරකථන සහ NIC ඡායාරූප',
      repInstallmentTitle: 'වාරික ණය වාර්තාව',
      repInstallmentSub: 'ගිවිසුම් කාඩ් අංක, ශේෂයන්, පොලිය සහ ප්‍රමාද තත්ත්වය',
      repStockTitle: 'විදුලි භාණ්ඩ තොග වාර්තාව',
      repStockSub: 'ට්‍රැකින් කේත, ගැනුම්/විකුණුම් මිල, ලාභය සහ තොගය',
    }
  };

  const STATUS_META = {
    on_time: { label: 'On-Time', labelSi: 'වෙලාවට ගෙවන', badge: 'badge-on_time', bucketClass: 'bucket-ontime' },
    late: { label: 'Late (1–60d)', labelSi: 'ප්‍රමාද (දින 1–60)', badge: 'badge-late', bucketClass: 'bucket-late' },
    over_60: { label: 'Over 60 Days', labelSi: 'දින 60ට වැඩි', badge: 'badge-over_60', bucketClass: 'bucket-60' },
    over_90: { label: 'Over 90 Days', labelSi: 'දින 90ට වැඩි', badge: 'badge-over_90', bucketClass: 'bucket-90' },
    defaulter: { label: 'Non-Payer', labelSi: 'ගෙවන්නෙම නැති', badge: 'badge-defaulter', bucketClass: 'bucket-defaulter' },
    completed: { label: 'Completed', labelSi: 'ගෙවා අවසන්', badge: 'badge-completed', bucketClass: '' },
  };

  // Helpers
  const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const todayISO = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const addDaysISO = (baseISO, days) => {
    const d = new Date(baseISO + 'T00:00:00');
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const formatOrdinal = (n) => {
    const num = Number(n);
    const mod100 = num % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
    const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[num % 10] || 'th';
    return `${num}${suffix}`;
  };

  const addMonthsISO = (baseISO, months) => {
    const d = new Date(baseISO + 'T00:00:00');
    return addMonthsWithDayISO(baseISO, months, d.getDate());
  };

  const addMonthsWithDayISO = (baseISO, months, dayOfMonth) => {
    const d = new Date(baseISO + 'T00:00:00');
    const targetMonthIndex = d.getMonth() + months;
    const targetYear = d.getFullYear() + Math.floor(targetMonthIndex / 12);
    const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
    const maxDay = new Date(targetYear, targetMonth + 1, 0).getDate();
    const clampedDay = Math.min(Math.max(1, Number(dayOfMonth) || d.getDate()), maxDay);
    const m = String(targetMonth + 1).padStart(2, '0');
    const day = String(clampedDay).padStart(2, '0');
    return `${targetYear}-${m}-${day}`;
  };

  const getFirstWeeklyDueISO = (startISO, dueDayOfWeek) => {
    const d = new Date(startISO + 'T00:00:00');
    const startDay = d.getDay();
    const targetDay = Number.isInteger(Number(dueDayOfWeek)) ? Number(dueDayOfWeek) : startDay;
    const daysUntil = (targetDay - startDay + 7) % 7 || 7;
    return addDaysISO(startISO, daysUntil);
  };

  const formatContractSchedule = (c) => {
    if (c.paymentFrequency === 'weekly') {
      const dayIdx = Number.isInteger(Number(c.dueDayOfWeek))
        ? Number(c.dueDayOfWeek)
        : new Date(c.startDate + 'T00:00:00').getDay();
      return `Weekly (${WEEKDAY_SHORT[dayIdx]})`;
    }
    const dayNum = Number(c.dueDayOfMonth) || new Date(c.startDate + 'T00:00:00').getDate();
    return `Monthly (${formatOrdinal(dayNum)})`;
  };

  const getPaymentsOnDate = (contractId, dateISO = todayISO()) =>
    db.payments.filter((p) => p.contractId === contractId && p.date === dateISO);

  const hasPaidToday = (contractId) => getPaymentsOnDate(contractId, todayISO()).length > 0;

  const esc = (str) => String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const AVATAR_GRADIENTS = [
    'linear-gradient(135deg, #669bbc, #1d4466)',
    'linear-gradient(135deg, #10b981, #059669)',
    'linear-gradient(135deg, #8ab6d2, #3b6e91)',
    'linear-gradient(135deg, #f59e0b, #d97706)',
    'linear-gradient(135deg, #3b6e91, #1d4466)',
  ];

  function avatarBadge(name = '?') {
    const parts = String(name).trim().split(/\s+/);
    const initials = ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?';
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    const bg = AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
    return `<span class="cus-avatar" style="background:${bg}">${esc(initials)}</span>`;
  }

  function createDemoData() {
    const t = todayISO();
    const items = [
      { id: 'itm_1', isDemo: true, trackingCode: 'JK-TV-001', name: 'Innovex 32" LED TV', category: 'TV & Audio', purchasePrice: 42000, sellingPrice: 54000, stock: 6, warrantyMonths: 24 },
      { id: 'itm_2', isDemo: true, trackingCode: 'JK-FR-002', name: 'Sisil 180L Inverter Fridge', category: 'Refrigerator', purchasePrice: 78000, sellingPrice: 96000, stock: 4, warrantyMonths: 36 },
      { id: 'itm_3', isDemo: true, trackingCode: 'JK-WM-003', name: 'Singer 7kg Washing Machine', category: 'Washing Machine', purchasePrice: 52000, sellingPrice: 66000, stock: 5, warrantyMonths: 24 },
      { id: 'itm_4', isDemo: true, trackingCode: 'JK-RC-004', name: 'Panasonic 1.8L Rice Cooker', category: 'Kitchen Appliances', purchasePrice: 11500, sellingPrice: 15500, stock: 12, warrantyMonths: 12 },
      { id: 'itm_5', isDemo: true, trackingCode: 'JK-FN-005', name: 'KDK Stand Fan 16"', category: 'Fans & Cooling', purchasePrice: 14500, sellingPrice: 19500, stock: 8, warrantyMonths: 12 },
    ];

    const customers = [
      { id: 'cus_1', isDemo: true, name: 'Kasun Perera', nic: '921450821V', phone: '0771234567', address: 'No 45, Kandy Rd, Kadawatha', guarantorName: 'Nimal Perera', guarantorPhone: '0712345678', nicFront: '', nicBack: '', createdAt: addDaysISO(t, -120) },
      { id: 'cus_2', isDemo: true, name: 'Dilani Silva', nic: '199567801234', phone: '0769876543', address: '12/A, Temple Rd, Gampaha', guarantorName: 'Sunil Silva', guarantorPhone: '0778889990', nicFront: '', nicBack: '', createdAt: addDaysISO(t, -95) },
      { id: 'cus_3', isDemo: true, name: 'Ruwan Bandara', nic: '882341902V', phone: '0714455667', address: 'Main St, Kurunegala', guarantorName: 'Kamal Bandara', guarantorPhone: '0723344556', nicFront: '', nicBack: '', createdAt: addDaysISO(t, -150) },
      { id: 'cus_4', isDemo: true, name: 'Chamara Jayasinghe', nic: '903120456V', phone: '0753322110', address: 'Station Rd, Ragama', guarantorName: 'Saman Kumara', guarantorPhone: '0771122334', nicFront: '', nicBack: '', createdAt: addDaysISO(t, -180) },
      { id: 'cus_5', isDemo: true, name: 'Nadeesha Fernando', nic: '199845602345', phone: '0785566778', address: 'Negombo Rd, Wattala', guarantorName: 'Priyantha Fernando', guarantorPhone: '0719988776', nicFront: '', nicBack: '', createdAt: addDaysISO(t, -200) },
    ];

    const makeContract = (id, agreementCode, customerId, item, downPayment, rate, months, startDate, paidAmount, isDefaulter = false) => {
      const principal = item.sellingPrice - downPayment;
      const totalInterest = Math.round(principal * (rate / 100) * months);
      const totalPayable = principal + totalInterest;
      const monthlyInstallment = Math.ceil(totalPayable / months);
      return {
        id,
        isDemo: true,
        agreementCode,
        customerId,
        itemId: item.id,
        itemTrackingCode: item.trackingCode || '',
        itemName: item.name,
        purchasePrice: item.purchasePrice,
        sellingPrice: item.sellingPrice,
        downPayment,
        principal,
        interestRate: rate,
        months,
        totalInterest,
        totalPayable,
        monthlyInstallment,
        paidAmount,
        startDate,
        isDefaulter,
        notes: ''
      };
    };

    const contracts = [
      // Due Today (nextDueDate === today)
      makeContract('con_1', 'CARD-1001', 'cus_1', items[0], 10000, 4, 6, addMonthsISO(t, -2), 9094),
      // Late (20 days overdue)
      makeContract('con_2', 'CARD-1002', 'cus_2', items[1], 20000, 5, 10, addDaysISO(addMonthsISO(t, -2), -20), 11400),
      // Over 60 days (72 days overdue)
      makeContract('con_3', 'CARD-1003', 'cus_3', items[2], 16000, 5, 8, addDaysISO(addMonthsISO(t, -1), -72), 0),
      // Over 90 days (98 days overdue)
      makeContract('con_4', 'CARD-1004', 'cus_4', items[4], 4500, 4, 5, addDaysISO(addMonthsISO(t, -1), -98), 0),
      // Non-payer / Defaulter (>120 days)
      makeContract('con_5', 'CARD-1005', 'cus_5', items[3], 3500, 5, 4, addDaysISO(addMonthsISO(t, -1), -135), 0, true),
    ];

    const payments = [
      { id: 'pay_1', isDemo: true, contractId: 'con_1', amount: 9094, date: addMonthsISO(t, -1), method: 'Cash', note: '1st Installment' },
      { id: 'pay_2', isDemo: true, contractId: 'con_2', amount: 11400, date: addDaysISO(t, -50), method: 'Bank Transfer', note: '1st Installment' },
    ];

    const activities = [
      { id: 'act_2', isDemo: true, type: 'customer', date: t, time: '11:30 AM', title: 'Customer NIC Verified', detail: 'Dilani Silva (199567801234) — Gampaha', amount: null },
      { id: 'act_3', isDemo: true, type: 'item', date: t, time: '02:05 PM', title: 'Electric Item Stock Checked', detail: 'Panasonic 1.8L Rice Cooker (12 pcs in stock)', amount: null },
      { id: 'act_1', isDemo: true, type: 'payment', date: addMonthsISO(t, -1), time: '10:15 AM', title: 'Installment Payment Received', detail: 'Kasun Perera — Innovex 32" LED TV (Cash)', amount: 9094, paymentId: 'pay_1' },
      { id: 'act_4', isDemo: true, type: 'sale', date: addDaysISO(t, -1), time: '04:20 PM', title: 'New Installment Sale (4%)', detail: 'Kasun Perera — Innovex 32" LED TV (6 months)', amount: 54000 },
    ];

    return {
      settings: {
        bizName: 'Japan Kade',
        bizAddress: 'Sri Lanka',
        bizPhone: '0770000000',
        defaultRate: 4,
        currency: 'Rs.',
        theme: 'light',
        lang: 'en',
        adminPassword: '1234',
        demoActive: true,
        autoBackupEnabled: true,
        lastAutoBackupDate: '',
      },
      items,
      customers,
      contracts,
      payments,
      activities,
      systemLogs: activities.map((a) => ({
        id: uid('log'),
        isDemo: true,
        category: a.type,
        date: a.date,
        time: a.time,
        action: a.title,
        detail: a.detail,
        amount: a.amount ?? null,
      })),
    };
  }

  function createEmptyDB() {
    return {
      settings: {
        bizName: 'Japan Kade',
        bizAddress: 'Sri Lanka',
        bizPhone: '0770000000',
        defaultRate: 4,
        currency: 'Rs.',
        theme: 'light',
        lang: 'en',
        adminPassword: '1234',
        demoActive: false,
        autoBackupEnabled: true,
        lastAutoBackupDate: '',
        reminderTime: '09:00',
        idleLockMinutes: 5,
      },
      items: [],
      customers: [],
      contracts: [],
      payments: [],
      activities: [],
      systemLogs: [],
    };
  }

  function normalizeDB(raw) {
    const data = raw && typeof raw === 'object' ? raw : createDemoData();
    const s = data.settings && typeof data.settings === 'object' ? data.settings : {};
    if (!Array.isArray(data.items)) data.items = [];
    if (!Array.isArray(data.customers)) data.customers = [];
    if (!Array.isArray(data.contracts)) data.contracts = [];
    if (!Array.isArray(data.payments)) data.payments = [];
    if (!Array.isArray(data.activities)) data.activities = [];

    let demoActive = typeof s.demoActive === 'boolean' ? s.demoActive : null;
    if (demoActive === null) {
      const hasRecords = data.items.length > 0 || data.customers.length > 0 || data.contracts.length > 0;
      const onlyKnownDemo = hasRecords
        && data.items.every((i) => DEMO_IDS.items.includes(i.id))
        && data.customers.every((c) => DEMO_IDS.customers.includes(c.id))
        && data.contracts.every((c) => DEMO_IDS.contracts.includes(c.id));
      demoActive = onlyKnownDemo;
      if (onlyKnownDemo) {
        data.items.forEach((i) => { i.isDemo = true; });
        data.customers.forEach((c) => { c.isDemo = true; });
        data.contracts.forEach((c) => { c.isDemo = true; });
        data.payments.forEach((p) => { if (DEMO_IDS.payments.includes(p.id)) p.isDemo = true; });
        data.activities.forEach((a) => { if (DEMO_IDS.activities.includes(a.id)) a.isDemo = true; });
      }
    }

    data.settings = {
      bizName: s.bizName || 'Japan Kade',
      bizAddress: s.bizAddress || 'Sri Lanka',
      bizPhone: s.bizPhone || '',
      defaultRate: Number.isFinite(Number(s.defaultRate)) ? Number(s.defaultRate) : 4,
      currency: s.currency || 'Rs.',
      theme: s.theme === 'dark' ? 'dark' : 'light',
      lang: s.lang === 'si' ? 'si' : 'en',
      adminPassword: String(s.adminPassword || '1234'),
      demoActive: Boolean(demoActive),
      autoBackupEnabled: s.autoBackupEnabled !== false,
      lastAutoBackupDate: String(s.lastAutoBackupDate || ''),
      reminderTime: String(s.reminderTime || '09:00'),
      idleLockMinutes: Number.isFinite(Number(s.idleLockMinutes)) ? Number(s.idleLockMinutes) : 5,
    };

    if (!Array.isArray(data.systemLogs)) {
      data.systemLogs = data.activities.map((a) => ({
        id: uid('log'),
        isDemo: Boolean(a.isDemo),
        category: a.type || 'activity',
        date: a.date || todayISO(),
        time: a.time || '',
        action: a.title || '',
        detail: a.detail || '',
        amount: a.amount ?? null,
      }));
    }
    return data;
  }

  function clearDemoDataIfNeeded(keepIds = {}) {
    const hasDemoFlags = Boolean(db.settings?.demoActive)
      || db.items.some((x) => x.isDemo)
      || db.customers.some((x) => x.isDemo)
      || db.contracts.some((x) => x.isDemo);
    if (!hasDemoFlags) return false;

    const keepItem = keepIds.itemId || '';
    const keepCus = keepIds.customerId || '';

    db.items = db.items.filter((i) => {
      if (i.id === keepItem) { delete i.isDemo; return true; }
      return !i.isDemo;
    });
    db.customers = db.customers.filter((c) => {
      if (c.id === keepCus) { delete c.isDemo; return true; }
      return !c.isDemo;
    });
    db.contracts = db.contracts.filter((c) => !c.isDemo);
    db.payments = db.payments.filter((p) => !p.isDemo);
    db.activities = db.activities.filter((a) => !a.isDemo);
    db.systemLogs = (db.systemLogs || []).filter((l) => !l.isDemo);
    db.settings.demoActive = false;
    return true;
  }

  // Cloud Auth & D1 Sync State
  const cloudState = {
    mode: 'loading', // 'loading' | 'cloud' | 'offline'
    initialized: false,
    url: getStoredCloudUrl(),
    user: null,
    lockedUserId: null,
    revision: 0,
    updatedAt: null,
    updatedBy: null,
    users: [],
    authLogs: [],
    cloudBackups: [],
    syncStatus: 'idle', // 'idle' | 'synced' | 'syncing' | 'error' | 'offline'
    syncError: '',
    lastSyncedSnapshot: null,
    pendingDirty: false,
  };

  let syncQueue = Promise.resolve();
  let isSyncInFlight = false;
  let migrationPromptShown = false;

  function getStoredCloudUrl() {
    try {
      const saved = localStorage.getItem(CLOUD_URL_KEY);
      return (saved || DEFAULT_CLOUD_URL).trim().replace(/\/+$/, '');
    } catch {
      return DEFAULT_CLOUD_URL;
    }
  }

  function setStoredCloudUrl(url) {
    const clean = String(url || DEFAULT_CLOUD_URL).trim().replace(/\/+$/, '') || DEFAULT_CLOUD_URL;
    localStorage.setItem(CLOUD_URL_KEY, clean);
    cloudState.url = clean;
    return clean;
  }

  function getAuthToken() {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY) || sessionStorage.getItem(AUTH_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  }

  function setAuthToken(token, remember = true) {
    try {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      sessionStorage.removeItem(AUTH_TOKEN_KEY);
      if (token) {
        (remember ? localStorage : sessionStorage).setItem(AUTH_TOKEN_KEY, token);
      }
    } catch {
      // Ignore storage failures
    }
  }

  function isCloudAdmin() {
    return cloudState.mode !== 'cloud' || cloudState.user?.role === 'admin';
  }

  async function apiFetch(path, options = {}) {
    const url = `${cloudState.url}${path}`;
    const headers = { ...(options.headers || {}) };
    if (options.body !== undefined && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const token = getAuthToken();
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(url, { ...options, headers });
    let data = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }
    if (!res.ok) {
      const err = new Error(data.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function sanitizeCloudSettings(settingsObj) {
    const copy = { ...(settingsObj || {}) };
    delete copy.adminPassword;
    return copy;
  }

  function captureSnapshot(dbObj) {
    const collections = {};
    for (const col of SYNC_COLLECTIONS) {
      const map = new Map();
      const arr = Array.isArray(dbObj?.[col]) ? dbObj[col] : [];
      arr.forEach((rec, idx) => {
        if (!rec || !rec.id) return;
        map.set(String(rec.id), {
          sortOrder: idx,
          record: rec,
          json: JSON.stringify(rec),
        });
      });
      collections[col] = map;
    }
    return {
      settingsJson: JSON.stringify(sanitizeCloudSettings(dbObj?.settings)),
      collections,
    };
  }

  function computeSyncDiff(prevSnap, nextSnap) {
    const upserts = [];
    const deletes = [];
    for (const col of SYNC_COLLECTIONS) {
      const prevMap = prevSnap?.collections?.[col] || new Map();
      const nextMap = nextSnap.collections[col];
      for (const [id, entry] of nextMap.entries()) {
        const old = prevMap.get(id);
        if (!old || old.json !== entry.json || old.sortOrder !== entry.sortOrder) {
          upserts.push({ collection: col, id, sortOrder: entry.sortOrder, record: entry.record });
        }
      }
      for (const [id, oldEntry] of prevMap.entries()) {
        if (!nextMap.has(id)) {
          deletes.push({ collection: col, id, isDemo: Boolean(oldEntry.record?.isDemo) });
        }
      }
    }
    const settingsChanged = !prevSnap || prevSnap.settingsJson !== nextSnap.settingsJson;
    return { upserts, deletes, settingsChanged };
  }

  function updateCloudSyncUI() {
    const pill = document.getElementById('cloudSyncPill');
    const dot = document.getElementById('cloudSyncDot');
    const text = document.getElementById('cloudSyncText');
    if (pill && dot && text) {
      dot.className = 'sync-dot';
      if (cloudState.mode === 'offline') {
        text.textContent = 'Offline Local';
      } else if (cloudState.mode === 'loading') {
        dot.classList.add('syncing');
        text.textContent = 'Connecting...';
      } else if (cloudState.syncStatus === 'syncing') {
        dot.classList.add('syncing');
        text.textContent = 'Saving...';
      } else if (cloudState.syncStatus === 'error') {
        dot.classList.add('error');
        text.textContent = 'Sync Error';
      } else {
        dot.classList.add('synced');
        text.textContent = `Cloud Synced · #${cloudState.revision}`;
      }
    }

    const userCard = document.getElementById('sidebarUserCard');
    if (userCard) {
      if (cloudState.mode === 'cloud' && cloudState.user) {
        userCard.style.display = 'flex';
        const u = cloudState.user;
        const av = document.getElementById('sidebarUserAvatar');
        const nm = document.getElementById('sidebarUserName');
        const rl = document.getElementById('sidebarUserRole');
        const em = document.getElementById('sidebarUserEmail');
        if (av) av.textContent = (u.name || u.email || 'U').trim().charAt(0).toUpperCase();
        if (nm) nm.textContent = u.name || 'User';
        if (rl) {
          rl.textContent = u.role === 'admin' ? 'Admin' : 'Staff';
          rl.className = `role-pill ${u.role === 'admin' ? '' : 'staff'}`;
        }
        if (em) em.textContent = u.email || '';
      } else {
        userCard.style.display = 'none';
      }
    }
  }

  // State Management
  let db = createEmptyDB();
  let currentView = 'dashboard';
  let dailyFilter = 'all';
  let activityTypeFilter = 'all';
  let activityDateFilter = todayISO();
  let searchQuery = '';

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const demo = createDemoData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
        return demo;
      }
      return normalizeDB(JSON.parse(raw));
    } catch (e) {
      return createDemoData();
    }
  }

  function hasNonDemoLocalRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = normalizeDB(JSON.parse(raw));
      if (parsed.settings?.demoActive) return null;
      const count = (parsed.items?.length || 0) + (parsed.customers?.length || 0) + (parsed.contracts?.length || 0);
      return count > 0 ? parsed : null;
    } catch {
      return null;
    }
  }

  function saveDB(syncOptions = {}) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    if (cloudState.mode === 'cloud' && cloudState.user) {
      enqueueCloudSync(syncOptions);
    }
  }

  function enqueueCloudSync(syncOptions = {}) {
    cloudState.pendingDirty = true;
    syncQueue = syncQueue.then(() => performCloudSync(syncOptions)).catch(() => {});
    return syncQueue;
  }

  async function performCloudSync({ replaceAll = false, force = false } = {}) {
    if (cloudState.mode !== 'cloud' || !cloudState.user) return;
    const nextSnap = captureSnapshot(db);
    const diff = computeSyncDiff(cloudState.lastSyncedSnapshot, nextSnap);
    if (!replaceAll && !diff.settingsChanged && diff.upserts.length === 0 && diff.deletes.length === 0) {
      cloudState.pendingDirty = false;
      cloudState.syncStatus = 'synced';
      updateCloudSyncUI();
      return;
    }

    isSyncInFlight = true;
    cloudState.syncStatus = 'syncing';
    cloudState.syncError = '';
    updateCloudSyncUI();

    try {
      const bodyPayload = {
        baseRevision: cloudState.revision,
        replaceAll,
        force,
      };
      if (replaceAll) {
        bodyPayload.db = {
          settings: sanitizeCloudSettings(db.settings),
          items: db.items,
          customers: db.customers,
          contracts: db.contracts,
          payments: db.payments,
          activities: db.activities,
          systemLogs: db.systemLogs,
        };
      } else {
        if (diff.settingsChanged) bodyPayload.settings = sanitizeCloudSettings(db.settings);
        bodyPayload.upserts = diff.upserts;
        bodyPayload.deletes = diff.deletes;
      }

      const res = await apiFetch('/api/sync', {
        method: 'POST',
        body: JSON.stringify(bodyPayload),
      });

      cloudState.revision = res.revision;
      cloudState.updatedAt = res.updatedAt;
      cloudState.updatedBy = res.updatedBy;
      cloudState.lastSyncedSnapshot = nextSnap;
      cloudState.pendingDirty = false;
      cloudState.syncStatus = 'synced';
      updateCloudSyncUI();
      if (currentView === 'settings') renderCloudAndAccessSettings();
    } catch (err) {
      if (err.status === 401) {
        handleSessionExpired('Your session has expired. Please sign in again.');
        return;
      }
      if (err.status === 409 && err.data?.conflict && !replaceAll) {
        try {
          const fresh = await apiFetch('/api/bootstrap');
          const serverDb = normalizeDB(fresh.db);
          const serverSnap = captureSnapshot(serverDb);
          const serverDiff = computeSyncDiff(cloudState.lastSyncedSnapshot, serverSnap);
          const serverTouched = new Set([
            ...serverDiff.upserts.map((x) => `${x.collection}:${x.id}`),
            ...serverDiff.deletes.map((x) => `${x.collection}:${x.id}`),
          ]);
          const localTouched = new Set([
            ...diff.upserts.map((x) => `${x.collection}:${x.id}`),
            ...diff.deletes.map((x) => `${x.collection}:${x.id}`),
          ]);
          const hasOverlap = [...localTouched].some((k) => serverTouched.has(k));

          if (!hasOverlap && !diff.settingsChanged) {
            for (const u of diff.upserts) {
              const arr = serverDb[u.collection];
              const idx = arr.findIndex((r) => r.id === u.id);
              if (idx >= 0) arr[idx] = u.record;
              else arr.unshift(u.record);
            }
            for (const d of diff.deletes) {
              serverDb[d.collection] = serverDb[d.collection].filter((r) => r.id !== d.id);
            }
            db = serverDb;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
            cloudState.revision = fresh.revision;
            cloudState.lastSyncedSnapshot = serverSnap;
            const retrySnap = captureSnapshot(db);
            const retryDiff = computeSyncDiff(serverSnap, retrySnap);
            const retryRes = await apiFetch('/api/sync', {
              method: 'POST',
              body: JSON.stringify({
                baseRevision: fresh.revision,
                replaceAll: false,
                force: false,
                upserts: retryDiff.upserts,
                deletes: retryDiff.deletes,
              }),
            });
            cloudState.revision = retryRes.revision;
            cloudState.updatedAt = retryRes.updatedAt;
            cloudState.updatedBy = retryRes.updatedBy;
            cloudState.lastSyncedSnapshot = retrySnap;
            cloudState.pendingDirty = false;
            cloudState.syncStatus = 'synced';
            updateCloudSyncUI();
            renderAll();
            toast('Merged latest updates from another device!');
            return;
          }

          applyBootstrapPayload(fresh);
          toast('Another device updated the same record. Reloaded latest cloud data.');
          return;
        } catch (mergeErr) {
          cloudState.syncStatus = 'error';
          cloudState.syncError = mergeErr.message;
        }
      } else {
        cloudState.syncStatus = 'error';
        cloudState.syncError = err.message || 'Cloud sync failed';
        toast(`Cloud sync error: ${cloudState.syncError}`);
      }
      updateCloudSyncUI();
      if (currentView === 'settings') renderCloudAndAccessSettings();
    } finally {
      isSyncInFlight = false;
    }
  }

  function logSystem(category, action, detail, amount = null, dateOverride = null) {
    if (!Array.isArray(db.systemLogs)) db.systemLogs = [];
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const actorTag = cloudState.mode === 'cloud' && cloudState.user ? ` [${cloudState.user.email}]` : '';
    db.systemLogs.unshift({
      id: uid('log'),
      category,
      date: dateOverride || todayISO(),
      time,
      action,
      detail: `${detail || ''}${actorTag}`,
      amount,
    });
  }

  function logActivity(type, title, detail, amount = null, dateOverride = null, extra = {}) {
    if (!Array.isArray(db.activities)) db.activities = [];
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    db.activities.unshift({
      id: uid('act'),
      type,
      date: dateOverride || todayISO(),
      time,
      title,
      detail,
      amount,
      ...extra,
    });
    logSystem(type, title, detail, amount, dateOverride);
  }

  const fmtMoney = (n) => {
    const cur = db.settings?.currency || 'Rs.';
    return `${cur} ${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  };

  // Aging & Status Calculation
  function evaluateContract(c) {
    const totalInstallments = c.totalInstallments || c.months || 1;
    const balance = Math.max(0, c.totalPayable - c.paidAmount);
    if (balance <= 0) {
      return { status: 'completed', daysOverdue: 0, balance: 0, nextDueDate: null, installmentsPaid: totalInstallments, isDueToday: false, isExactDueToday: false };
    }
    const perInstallment = Math.max(1, c.monthlyInstallment || 1);
    const installmentsPaid = Math.floor(c.paidAmount / perInstallment);
    const nextDueIndex = Math.min(totalInstallments, installmentsPaid + 1);

    let nextDueDate;
    if (c.paymentFrequency === 'weekly') {
      const firstDue = getFirstWeeklyDueISO(c.startDate, c.dueDayOfWeek);
      nextDueDate = addDaysISO(firstDue, (nextDueIndex - 1) * 7);
    } else if (c.dueDayOfMonth) {
      nextDueDate = addMonthsWithDayISO(c.startDate, nextDueIndex, c.dueDayOfMonth);
    } else {
      nextDueDate = addMonthsISO(c.startDate, nextDueIndex);
    }

    const today = todayISO();
    const todayMs = new Date(today + 'T00:00:00').getTime();
    const dueMs = new Date(nextDueDate + 'T00:00:00').getTime();
    const daysOverdue = Math.max(0, Math.floor((todayMs - dueMs) / 86400000));
    const isDueToday = nextDueDate <= today;
    const isExactDueToday = nextDueDate === today;

    let status = 'on_time';
    if (c.isDefaulter || daysOverdue > 120) status = 'defaulter';
    else if (daysOverdue > 90) status = 'over_90';
    else if (daysOverdue > 60) status = 'over_60';
    else if (daysOverdue > 0) status = 'late';

    return { status, daysOverdue, balance, nextDueDate, installmentsPaid, isDueToday, isExactDueToday };
  }

  function getCustomer(id) {
    return db.customers.find((c) => c.id === id) || { name: 'Unknown', nic: '-', phone: '', address: '' };
  }

  function getItem(id) {
    return db.items.find((i) => i.id === id);
  }

  function statusLabel(status) {
    const lang = db.settings?.lang || 'en';
    const m = STATUS_META[status] || STATUS_META.on_time;
    return lang === 'si' ? m.labelSi : m.label;
  }

  function toast(msg) {
    const wrap = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  // Modal System
  function openModal(title, html, onMount, large = false) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBox').classList.toggle('modal-lg', Boolean(large));
    const body = document.getElementById('modalBody');
    body.innerHTML = html;
    document.getElementById('modalBackdrop').classList.add('open');
    document.body.classList.add('printing-modal');
    if (onMount) onMount(body);
  }

  function closeModal() {
    document.getElementById('modalBackdrop').classList.remove('open');
    document.getElementById('modalBox').classList.remove('modal-lg');
    document.body.classList.remove('printing-modal');
  }

  // Admin Password Verification Modal (Cloud PBKDF2 or Local Offline PIN)
  function requireAdminPassword(title, desc, extraHtml, onVerified, submitLabel = 'Confirm & Delete', submitClass = 'btn-danger-outline') {
    const inCloud = cloudState.mode === 'cloud' && cloudState.user;
    if (inCloud && cloudState.user.role !== 'admin') {
      toast(`Admin access required. Signed in as Staff (${cloudState.user.email}).`);
      return;
    }

    const currentPwd = String(db.settings?.adminPassword || '1234');
    const pwdLabel = inCloud
      ? `Admin Account Password (${esc(cloudState.user.email)}) *`
      : 'Local Security PIN *';
    const pwdPlaceholder = inCloud
      ? 'Enter your Admin login password'
      : 'Enter local security PIN (default: 1234)';

    openModal(`🔐 ${title}`, `
      <form id="adminPwdGateForm" class="form-stack">
        <p style="font-size:0.86rem;color:var(--text-muted);line-height:1.45;">${desc}</p>
        ${extraHtml || ''}
        <div class="form-group">
          <label>${pwdLabel}</label>
          <input type="password" id="gateAdminPwd" required placeholder="${pwdPlaceholder}" autocomplete="current-password" />
        </div>
        <div id="gatePwdErr" style="color:var(--danger);font-size:0.82rem;font-weight:600;display:none;"></div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-outline" style="flex:1;" onclick="document.getElementById('modalCloseBtn').click()">Cancel</button>
          <button type="submit" class="btn ${submitClass}" id="gateSubmitBtn" style="flex:1;">${submitLabel}</button>
        </div>
      </form>
    `, (body) => {
      const inp = body.querySelector('#gateAdminPwd');
      const errEl = body.querySelector('#gatePwdErr');
      const subBtn = body.querySelector('#gateSubmitBtn');
      setTimeout(() => inp.focus(), 50);
      body.querySelector('#adminPwdGateForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        errEl.style.display = 'none';

        if (inCloud) {
          subBtn.disabled = true;
          const origLabel = subBtn.textContent;
          subBtn.textContent = 'Verifying...';
          try {
            await apiFetch('/api/auth/verify-password', {
              method: 'POST',
              body: JSON.stringify({ password: inp.value, requireAdmin: true, context: title }),
            });
            closeModal();
            onVerified(body);
          } catch (err) {
            errEl.textContent = err.message || 'Incorrect Admin Password! Please try again.';
            errEl.style.display = 'block';
            subBtn.disabled = false;
            subBtn.textContent = origLabel;
          }
          return;
        }

        if (inp.value !== currentPwd) {
          errEl.textContent = 'Incorrect Local Security PIN! Please try again.';
          errEl.style.display = 'block';
          logSystem('security', 'Failed Local PIN Attempt', title);
          saveDB();
          return;
        }
        closeModal();
        onVerified(body);
      });
    });
  }

  // Daily Snapshots & Automatic Daily Backup Helpers
  function loadDailySnapshots() {
    try {
      const raw = localStorage.getItem(SNAPSHOT_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveDailySnapshot(dateStr) {
    try {
      const list = loadDailySnapshots().filter((s) => s.date !== dateStr);
      list.unshift({
        date: dateStr,
        savedAt: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        customersCount: db.customers.length,
        itemsCount: db.items.length,
        contractsCount: db.contracts.length,
        data: JSON.stringify(db),
      });
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(list.slice(0, 7)));
    } catch (e) {
      // Ignore storage quota errors on snapshot cache
    }
  }

  function triggerBackupDownload(mode = 'manual', payloadObj = null, customDate = null) {
    const dateTag = customDate || todayISO();
    const prefix = mode === 'auto' ? 'japan-kade-auto-backup' : 'japan-kade-backup';
    const filename = `${prefix}-${dateTag}.json`;
    const dataToExport = payloadObj || db;
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    if (mode === 'auto') {
      db.settings.lastAutoBackupDate = dateTag;
      saveDailySnapshot(dateTag);
      logSystem('system', 'Automatic Daily Backup Downloaded', filename);
      saveDB();
      if (currentView === 'settings') renderSettings();
      toast(`📦 Automatic daily backup downloaded (${dateTag})!`);
    } else if (mode === 'manual') {
      saveDailySnapshot(todayISO());
      logSystem('admin', 'Backup Downloaded by Admin', filename);
      saveDB();
      if (currentView === 'settings') renderSettings();
      toast('Backup downloaded!');
    }
  }

  function checkDailyAutoBackup() {
    if (db.settings?.autoBackupEnabled === false) return;
    if (db.settings?.demoActive) return;
    const today = todayISO();
    if (db.settings?.lastAutoBackupDate === today) return;
    const hasData = db.customers.length > 0 || db.items.length > 0 || db.contracts.length > 0;
    if (!hasData) return;
    triggerBackupDownload('auto');
  }

  function openRestoreBackupModal() {
    const inCloud = cloudState.mode === 'cloud' && cloudState.user;
    if (inCloud && cloudState.user.role !== 'admin') {
      toast('Only Admin accounts can restore backups.');
      return;
    }
    const currentPwd = String(db.settings?.adminPassword || '1234');
    openModal('🔐 Upload & Restore Backup (.json)', `
      <form id="restoreBackupForm" class="form-stack">
        <p style="font-size:0.85rem;color:var(--text-muted);line-height:1.45;">
          Select a <strong>Japan Kade (.json)</strong> backup file and enter your <strong>${inCloud ? 'Admin Login Password' : 'Local Security PIN'}</strong> to restore.
        </p>
        <div class="form-group">
          <label>Select Backup File (.json) *</label>
          <input type="file" id="gateRestoreFile" accept=".json" required />
        </div>
        <div class="form-group">
          <label>${inCloud ? 'Admin Login Password *' : 'Local Security PIN *'}</label>
          <input type="password" id="gateRestorePwd" required placeholder="${inCloud ? 'Enter Admin login password' : 'Enter local PIN (default: 1234)'}" autocomplete="current-password" />
        </div>
        <div id="gateRestoreErr" style="color:var(--danger);font-size:0.82rem;font-weight:600;display:none;"></div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-outline" style="flex:1;" onclick="document.getElementById('modalCloseBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-primary" id="gateRestoreSubmitBtn" style="flex:1;">Verify &amp; Restore</button>
        </div>
      </form>
    `, (body) => {
      const fileInp = body.querySelector('#gateRestoreFile');
      const pwdInp = body.querySelector('#gateRestorePwd');
      const errEl = body.querySelector('#gateRestoreErr');
      const subBtn = body.querySelector('#gateRestoreSubmitBtn');
      body.querySelector('#restoreBackupForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        errEl.style.display = 'none';
        const file = fileInp.files[0];
        if (!file) {
          errEl.textContent = 'Please select a .json backup file.';
          errEl.style.display = 'block';
          return;
        }

        if (inCloud) {
          subBtn.disabled = true;
          subBtn.textContent = 'Verifying...';
          try {
            await apiFetch('/api/auth/verify-password', {
              method: 'POST',
              body: JSON.stringify({ password: pwdInp.value, requireAdmin: true, context: 'Restore JSON Backup' }),
            });
          } catch (err) {
            errEl.textContent = err.message || 'Incorrect Admin Password! Restore blocked.';
            errEl.style.display = 'block';
            subBtn.disabled = false;
            subBtn.textContent = 'Verify & Restore';
            return;
          }
        } else if (pwdInp.value !== currentPwd) {
          errEl.textContent = 'Incorrect Local Security PIN! Restore blocked.';
          errEl.style.display = 'block';
          logSystem('security', 'Failed Local PIN Attempt', 'Upload / Restore Backup');
          saveDB();
          return;
        }

        const reader = new FileReader();
        reader.onload = (ev) => {
          try {
            const parsed = JSON.parse(ev.target.result);
            if (!parsed.items || !parsed.customers || !parsed.contracts) throw new Error('Invalid backup');
            db = normalizeDB(parsed);
            if (!db.settings.adminPassword) db.settings.adminPassword = currentPwd;
            logSystem('admin', 'Backup Restored from JSON', `${file.name} (${db.customers.length} customers, ${db.contracts.length} contracts)`);
            saveDB({ replaceAll: true, force: true });
            closeModal();
            renderAll();
            toast('Backup restored successfully!');
          } catch (err) {
            errEl.textContent = 'Invalid backup JSON file.';
            errEl.style.display = 'block';
            subBtn.disabled = false;
            subBtn.textContent = 'Verify & Restore';
          }
        };
        reader.readAsText(file);
      });
    });
  }

  // Image Compression for NIC photos
  function compressImage(file, maxW = 800, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // WhatsApp Reminder Link
  function buildWhatsAppLink(customer, contract, evalInfo) {
    let phone = (customer.phone || '').replace(/\D/g, '');
    if (phone.startsWith('0')) phone = '94' + phone.slice(1);
    const unit = contract.paymentFrequency === 'weekly' ? 'week' : 'month';
    const cardPart = contract.agreementCode ? ` [${contract.agreementCode}]` : '';
    const msg = `Ayubowan ${customer.name},\nJapan Kade reminder: Your installment${cardPart} for ${contract.itemName} (${fmtMoney(contract.monthlyInstallment)}/${unit}) has a balance of ${fmtMoney(evalInfo.balance)}.${evalInfo.daysOverdue > 0 ? ` Overdue by ${evalInfo.daysOverdue} days.` : ''} Please settle at your earliest. Thank you!`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }

  // Navigation & I18N
  function applyI18n() {
    const lang = db.settings?.lang || 'en';
    const dict = I18N[lang] || I18N.en;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (dict[k]) el.textContent = dict[k];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const k = el.getAttribute('data-i18n-placeholder');
      if (dict[k]) el.placeholder = dict[k];
    });
    document.getElementById('brandNameDisplay').textContent = db.settings?.bizName || 'Japan Kade';
    const activeNav = document.querySelector(`.nav-item[data-view="${currentView}"] span`);
    if (activeNav) document.getElementById('pageTitle').textContent = activeNav.textContent;
  }

  function applyTheme() {
    const theme = db.settings?.theme || 'light';
    document.documentElement.setAttribute('data-theme', theme);
  }

  function navigate(view) {
    currentView = view;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    document.getElementById(`view-${view}`).classList.add('active');
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === view));

    const activeNav = document.querySelector(`.nav-item[data-view="${view}"] span`);
    document.getElementById('pageTitle').textContent = activeNav ? activeNav.textContent : 'Japan Kade';
    document.getElementById('sidebar').classList.remove('open');
    renderAll();
  }

  // Renderers
  function renderAll() {
    document.getElementById('sidebarDate').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
    applyI18n();
    applyTheme();
    updateOverdueBadge();

    const demoBanner = document.getElementById('demoModeBanner');
    if (demoBanner) {
      const showDemo = Boolean(db.settings?.demoActive)
        && (db.items.some((x) => x.isDemo) || db.customers.some((x) => x.isDemo) || db.contracts.some((x) => x.isDemo));
      demoBanner.style.display = showDemo ? 'flex' : 'none';
    }

    if (currentView === 'dashboard') renderDashboard();
    else if (currentView === 'daily') renderDailyTracker();
    else if (currentView === 'activities') renderActivities();
    else if (currentView === 'installments') renderInstallments();
    else if (currentView === 'inventory') renderInventory();
    else if (currentView === 'customers') renderCustomers();
    else if (currentView === 'reports') renderReports();
    else if (currentView === 'settings') renderSettings();
  }

  function updateOverdueBadge() {
    let overdueCount = 0;
    db.contracts.forEach((c) => {
      const ev = evaluateContract(c);
      if (['late', 'over_60', 'over_90', 'defaulter'].includes(ev.status)) overdueCount++;
    });
    const badge = document.getElementById('overdueBadge');
    badge.textContent = overdueCount;
    badge.style.display = overdueCount > 0 ? 'inline-block' : 'none';

    const todayActs = (db.activities || []).filter((a) => a.date === todayISO()).length;
    const actBadge = document.getElementById('todayActBadge');
    if (actBadge) {
      actBadge.textContent = todayActs;
      actBadge.style.display = todayActs > 0 ? 'inline-block' : 'none';
    }
  }

  function renderDashboard() {
    const active = db.contracts.map((c) => ({ c, ev: evaluateContract(c), cus: getCustomer(c.customerId) }));
    const totalReceivable = active.reduce((s, x) => s + x.ev.balance, 0);
    const totalCollected = db.payments.reduce((s, p) => s + p.amount, 0) + db.contracts.reduce((s, c) => s + c.downPayment, 0);
    const totalStockValue = db.items.reduce((s, i) => s + i.purchasePrice * i.stock, 0);
    const totalExpectedProfit = db.contracts.reduce((s, c) => s + (c.sellingPrice - c.purchasePrice) + c.totalInterest, 0);

    const activePlansCount = active.filter((x) => x.ev.balance > 0).length;
    const totalPortfolio = totalCollected + totalReceivable || 1;
    const collectionPct = Math.min(100, Math.round((totalCollected / totalPortfolio) * 100));
    const totalPurchase = db.contracts.reduce((s, c) => s + c.purchasePrice, 0) || 1;
    const profitPct = Math.round((totalExpectedProfit / totalPurchase) * 100);
    const cntOnTimeAll = active.filter((x) => x.ev.status === 'on_time').length;
    const onTimePct = Math.round((cntOnTimeAll / (activePlansCount || 1)) * 100);

    const todayStr = todayISO();
    const todayPaid = db.payments.filter((p) => p.date === todayStr).reduce((s, p) => s + p.amount, 0);
    const todayDueList = active.filter((x) => x.ev.balance > 0 && x.ev.isExactDueToday && !hasPaidToday(x.c.id));
    const todayStillDue = todayDueList.reduce((s, x) => s + Math.min(x.ev.balance, x.c.monthlyInstallment), 0);
    const todayExpectedTotal = todayPaid + todayStillDue;
    const todayCollectionPct = todayExpectedTotal > 0 ? Math.min(100, Math.round((todayPaid / todayExpectedTotal) * 100)) : 0;

    const arrearsContracts = active.filter((x) => x.ev.balance > 0 && x.ev.daysOverdue > 0);
    const arrearsRemaining = arrearsContracts.reduce((s, x) => s + x.ev.balance, 0);
    const arrearsPaid = arrearsContracts.reduce((s, x) => s + x.c.paidAmount, 0);
    const arrearsTotal = arrearsPaid + arrearsRemaining;
    const arrearsCollectedPct = arrearsTotal > 0 ? Math.min(100, Math.round((arrearsPaid / arrearsTotal) * 100)) : 0;

    const heroCol = document.getElementById('heroBigCollected');
    const heroAct = document.getElementById('heroActiveCount');
    if (heroCol) heroCol.textContent = fmtMoney(totalCollected);
    if (heroAct) heroAct.innerHTML = `${activePlansCount} <span style="font-size:0.75rem;font-weight:700;padding:3px 9px;border-radius:999px;background:rgba(16,185,129,0.14);color:#059669;vertical-align:middle;margin-left:6px;">${onTimePct}% On-Time</span>`;

    // Cashflow Fintech Circular Progress Rings
    const chartWrap = document.getElementById('heroAreaChart');
    if (chartWrap) {
      const makeRing = (pct, label, sub, id, c1, c2, tintBg, tintBorder, trackColor) => {
        const clamped = Math.max(0, Math.min(100, pct));
        const r = 40;
        const circ = 2 * Math.PI * r;
        const offset = circ - (clamped / 100) * circ;
        return `
          <div class="ring-card" style="background:${tintBg};border:1px solid ${tintBorder};">
            <svg width="104" height="104" viewBox="0 0 104 104" style="filter:drop-shadow(0 4px 10px ${tintBorder});">
              <defs>
                <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="${c1}"/>
                  <stop offset="100%" stop-color="${c2}"/>
                </linearGradient>
              </defs>
              <circle cx="52" cy="52" r="${r}" fill="var(--surface)" stroke="${trackColor}" stroke-width="10"/>
              <circle cx="52" cy="52" r="${r}" fill="none" stroke="url(#${id})" stroke-width="10"
                stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}"
                transform="rotate(-90 52 52)"/>
              <text x="52" y="56" text-anchor="middle" font-size="18" font-weight="800" fill="var(--text)" font-family="Inter, sans-serif">${pct}<tspan font-size="12" font-weight="700" fill="var(--text-muted)">%</tspan></text>
            </svg>
            <div style="font-size:0.8rem;font-weight:700;color:var(--text);margin-top:8px;">${esc(label)}</div>
            <div style="font-size:0.71rem;color:var(--text-muted);margin-top:2px;">${esc(sub)}</div>
          </div>
        `;
      };

      const cappedProfitPct = Math.min(100, Math.max(0, profitPct));
      chartWrap.innerHTML = `
        <div class="rings-grid">
          ${makeRing(todayCollectionPct, "Today's Collection", `${fmtMoney(todayPaid)} / ${fmtMoney(todayExpectedTotal)}`, 'ringEmerald', '#34d399', '#059669', 'rgba(16,185,129,0.06)', 'rgba(16,185,129,0.22)', 'rgba(16,185,129,0.14)')}
          ${makeRing(arrearsCollectedPct, 'Arrears Collected', `${fmtMoney(arrearsPaid)} / ${fmtMoney(arrearsTotal)}`, 'ringSteel', '#8ab6d2', '#1d4466', 'rgba(102,155,188,0.08)', 'rgba(102,155,188,0.28)', 'rgba(102,155,188,0.18)')}
          ${makeRing(cappedProfitPct, 'Profit Margin', `+${profitPct}% est.`, 'ringAmber', '#fbbf24', '#d97706', 'rgba(245,158,11,0.06)', 'rgba(245,158,11,0.22)', 'rgba(245,158,11,0.15)')}
        </div>
      `;
    }

    // 4 Circular Icon Mini-Stats
    document.getElementById('dashboardKpis').innerHTML = `
      <div class="mini-stat">
        <div class="mini-icon mi-pink">⚡</div>
        <div><span class="mini-label">Receivable (${100 - collectionPct}%)</span><span class="mini-val">${fmtMoney(totalReceivable)}</span></div>
      </div>
      <div class="mini-stat">
        <div class="mini-icon mi-purple">📈</div>
        <div><span class="mini-label">Profit (+${profitPct}%)</span><span class="mini-val">${fmtMoney(totalExpectedProfit)}</span></div>
      </div>
      <div class="mini-stat">
        <div class="mini-icon mi-cyan">🪪</div>
        <div><span class="mini-label">NIC Customers</span><span class="mini-val">${db.customers.length}</span></div>
      </div>
      <div class="mini-stat">
        <div class="mini-icon mi-amber">📦</div>
        <div><span class="mini-label">Stock Value</span><span class="mini-val">${fmtMoney(totalStockValue)}</span></div>
      </div>
    `;

    // Donut Chart (On-Time vs Late vs 60+/90+/Non-Payer)
    const cntOnTime = active.filter((x) => x.ev.status === 'on_time').length;
    const cntLate = active.filter((x) => x.ev.status === 'late').length;
    const cnt60 = active.filter((x) => x.ev.status === 'over_60').length;
    const cnt90 = active.filter((x) => x.ev.status === 'over_90').length;
    const cntDef = active.filter((x) => x.ev.status === 'defaulter').length;
    const cntSevere = cnt60 + cnt90 + cntDef;
    const tot = cntOnTime + cntLate + cntSevere || 1;
    const pOn = Math.round((cntOnTime / tot) * 100);
    const pLate = Math.round((cntLate / tot) * 100);
    const pSev = Math.max(0, 100 - pOn - pLate);
    const C = 2 * Math.PI * 52;
    const dashOn = (pOn / 100) * C;
    const dashLate = (pLate / 100) * C;
    const dashSev = (pSev / 100) * C;

    const donutEl = document.getElementById('agingDonutChart');
    if (donutEl) {
      donutEl.innerHTML = `
        <div class="donut-wrap">
          <div class="donut-svg-box">
            <svg width="152" height="152" viewBox="0 0 144 144">
              <circle cx="72" cy="72" r="52" fill="none" stroke="var(--ring-track)" stroke-width="18"/>
              <circle cx="72" cy="72" r="52" fill="none" stroke="#10b981" stroke-width="18" stroke-dasharray="${dashOn} ${C}" transform="rotate(-90 72 72)"/>
              <circle cx="72" cy="72" r="52" fill="none" stroke="#f59e0b" stroke-width="18" stroke-dasharray="${dashLate} ${C}" stroke-dashoffset="${-dashOn}" transform="rotate(-90 72 72)"/>
              <circle cx="72" cy="72" r="52" fill="none" stroke="#1d4466" stroke-width="18" stroke-dasharray="${dashSev} ${C}" stroke-dashoffset="${-(dashOn + dashLate)}" transform="rotate(-90 72 72)"/>
            </svg>
            <div class="donut-center">
              <strong>${activePlansCount}</strong>
              <span>Active</span>
            </div>
          </div>
          <div class="donut-legend">
            <div class="donut-leg-item" style="cursor:pointer;" onclick="app.openDailyWithFilter('on_time')"><strong>${pOn}%</strong><span><i class="leg-dot" style="background:#10b981"></i>On-Time</span></div>
            <div class="donut-leg-item" style="cursor:pointer;" onclick="app.openDailyWithFilter('late')"><strong>${pLate}%</strong><span><i class="leg-dot" style="background:#f59e0b"></i>Late</span></div>
            <div class="donut-leg-item" style="cursor:pointer;" onclick="app.openDailyWithFilter('over_60')"><strong>${pSev}%</strong><span><i class="leg-dot" style="background:#1d4466"></i>60d+/Def</span></div>
          </div>
        </div>
      `;
    }

    // 4 Full-Gradient Cashflow Fintech Aging Cards (Emerald, Amber, Ocean Teal, Deep Slate/Coral)
    const gradCards = [
      { key: 'on_time', cls: 'gc-emerald', title: statusLabel('on_time'), count: cntOnTime, amt: active.filter((x) => x.ev.status === 'on_time').reduce((s, x) => s + x.ev.balance, 0), svg: `<svg width="54" height="36" viewBox="0 0 54 36"><rect x="2" y="20" width="5" height="14" rx="2" fill="#fff"/><rect x="11" y="12" width="5" height="22" rx="2" fill="#fff"/><rect x="20" y="16" width="5" height="18" rx="2" fill="#fff"/><rect x="29" y="6" width="5" height="28" rx="2" fill="#fff"/><rect x="38" y="14" width="5" height="20" rx="2" fill="#fff"/></svg>` },
      { key: 'late', cls: 'gc-amber', title: statusLabel('late'), count: cntLate, amt: active.filter((x) => x.ev.status === 'late').reduce((s, x) => s + x.ev.balance, 0), svg: `<svg width="64" height="36" viewBox="0 0 64 36"><path d="M0,28 Q16,12 32,20 T64,10 L64,36 L0,36 Z" fill="rgba(255,255,255,0.28)"/><path d="M0,28 Q16,12 32,20 T64,10" fill="none" stroke="#fff" stroke-width="2"/></svg>` },
      { key: 'over_60', cls: 'gc-teal', title: `${statusLabel('over_60')} & 90d`, count: cnt60 + cnt90, amt: active.filter((x) => x.ev.status === 'over_60' || x.ev.status === 'over_90').reduce((s, x) => s + x.ev.balance, 0), svg: `<svg width="64" height="36" viewBox="0 0 64 36"><polyline points="2,28 14,14 26,24 38,8 50,20 62,12" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>` },
      { key: 'defaulter', cls: 'gc-coral', title: statusLabel('defaulter'), count: cntDef, amt: active.filter((x) => x.ev.status === 'defaulter').reduce((s, x) => s + x.ev.balance, 0), svg: `<svg width="54" height="36" viewBox="0 0 54 36"><rect x="2" y="18" width="5" height="16" rx="2" fill="#fff"/><rect x="11" y="8" width="5" height="26" rx="2" fill="#fff"/><rect x="20" y="22" width="5" height="12" rx="2" fill="#fff"/><rect x="29" y="10" width="5" height="24" rx="2" fill="#fff"/><rect x="38" y="4" width="5" height="30" rx="2" fill="#fff"/></svg>` },
    ];
    document.getElementById('agingBucketsGrid').innerHTML = gradCards.map((g) => `
      <div class="grad-card ${g.cls}" onclick="app.openDailyWithFilter('${g.key}')">
        <div>
          <div class="gc-title">${esc(g.title)}</div>
          <div class="gc-count">${g.count}</div>
          <div class="gc-sub">${fmtMoney(g.amt)}</div>
        </div>
        <div class="gc-graphic">${g.svg}</div>
      </div>
    `).join('');

    // Today's Collections (Due Today only, excluding already paid today)
    const todayCollections = active
      .filter((x) => x.ev.balance > 0 && x.ev.isExactDueToday && !hasPaidToday(x.c.id));

    const todayTarget = todayCollections.reduce((s, x) => s + Math.min(x.ev.balance, x.c.monthlyInstallment), 0);
    const targetBadge = document.getElementById('todayCollectionBadge');
    if (targetBadge) targetBadge.textContent = `Target: ${fmtMoney(todayTarget)} (${todayCollections.length})`;

    const actionList = todayCollections.slice(0, 8);
    const paidTodayCount = db.payments.filter((p) => p.date === todayStr).length;
    const overdueCount = arrearsContracts.filter((x) => !hasPaidToday(x.c.id)).length;

    if (!actionList.length) {
      document.getElementById('dashboardDueList').innerHTML = `
        <div class="done-today-banner">
          <div class="done-today-left">
            <div class="done-check-circle">✓</div>
            <div>
              <strong style="display:block;font-size:0.94rem;color:var(--text);">All due-today collections are up to date!</strong>
              <span style="font-size:0.78rem;color:var(--text-muted);">
                Collected today: <strong style="color:var(--primary);">${fmtMoney(todayPaid)}</strong> (${paidTodayCount} ${paidTodayCount === 1 ? 'payment' : 'payments'})${overdueCount > 0 ? ` · <strong>${overdueCount}</strong> overdue` : ''}
              </span>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${paidTodayCount > 0 ? `<button class="btn btn-outline btn-xs" onclick="app.openDailyWithFilter('paid_today')">Paid Today (${paidTodayCount})</button>` : ''}
            ${overdueCount > 0 ? `<button class="btn btn-pink btn-xs" onclick="app.openDailyWithFilter('due_today')">Overdue (${overdueCount}) →</button>` : ''}
          </div>
        </div>
      `;
    } else {
      document.getElementById('dashboardDueList').innerHTML = `
        <table>
          <thead><tr><th>Customer &amp; Address</th><th>Item</th><th>Due Status</th><th>Collect Today</th><th>Action</th></tr></thead>
          <tbody>
            ${actionList.map(({ c, ev, cus }) => `
              <tr>
                <td><div class="cus-cell">${avatarBadge(cus.name)}<div><strong>${esc(cus.name)}</strong><br><small style="color:var(--text-muted)">${c.agreementCode ? `<span class="code-pill">${esc(c.agreementCode)}</span> · ` : ''}${esc(cus.phone)}<br>${esc(cus.address)}</small></div></div></td>
                <td>${esc(c.itemName)}<br><small style="color:var(--text-muted)">Bal: ${fmtMoney(ev.balance)}</small></td>
                <td>${ev.isExactDueToday ? `<span class="badge badge-on_time">Due Today</span>` : `<span class="badge ${STATUS_META[ev.status].badge}">${statusLabel(ev.status)} (${ev.daysOverdue}d)</span>`}</td>
                <td><strong style="color:var(--primary)">${fmtMoney(Math.min(ev.balance, c.monthlyInstallment))}</strong></td>
                <td style="white-space:nowrap;">
                  <button class="btn btn-success btn-xs" onclick="app.openPaymentModal('${c.id}')">Pay</button>
                  <a class="btn btn-outline btn-xs" href="${buildWhatsAppLink(cus, c, ev)}" target="_blank" rel="noopener">WA</a>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    // Cashflow & Profit Snapshot (Right Column Card 2)
    const cfWrap = document.getElementById('dashboardCashflowSummary');
    if (cfWrap) {
      const soldPurchaseCost = db.contracts.reduce((s, c) => s + (Number(c.purchasePrice) || 0), 0);
      const soldSellingVal = db.contracts.reduce((s, c) => s + (Number(c.sellingPrice) || 0), 0);
      const markupProfit = soldSellingVal - soldPurchaseCost;
      const totalInterestRev = db.contracts.reduce((s, c) => s + (Number(c.totalInterest) || 0), 0);
      cfWrap.innerHTML = `
        <div class="cashflow-summary-grid">
          <div class="cf-box">
            <span>Paid Today (${paidTodayCount})</span>
            <strong style="color:var(--primary);">${fmtMoney(todayPaid)}</strong>
          </div>
          <div class="cf-box">
            <span>Purchase Cost</span>
            <strong>${fmtMoney(soldPurchaseCost)}</strong>
          </div>
          <div class="cf-box">
            <span>Item Markup</span>
            <strong style="color:var(--primary);">+${fmtMoney(markupProfit)}</strong>
          </div>
          <div class="cf-box cf-box-accent">
            <span>4% / 5% Interest</span>
            <strong style="color:var(--primary);">+${fmtMoney(totalInterestRev)}</strong>
          </div>
        </div>
        <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:0.78rem;color:var(--text-muted);padding-top:10px;border-top:1px solid var(--border);">
          <span>Total Selling Value: <strong style="color:var(--text);">${fmtMoney(soldSellingVal)}</strong> · Overdue Unpaid: <strong style="color:var(--danger);">${fmtMoney(arrearsRemaining)}</strong></span>
          <a href="#" onclick="app.navigate('installments');return false;" style="color:var(--primary);font-weight:700;text-decoration:none;">View All Contracts →</a>
        </div>
      `;
    }

    // Today's Activities on Dashboard (show 5 compact recent items to keep left & right balanced)
    const todayActs = (db.activities || []).filter((a) => a.date === todayISO()).slice(0, 5);
    const dashFeed = document.getElementById('dashboardActivitiesFeed');
    if (dashFeed) {
      dashFeed.innerHTML = todayActs.length
        ? renderActivityFeedHTML(todayActs)
        : `<div class="empty-state">No activities recorded today yet.</div>`;
    }
  }

  function renderActivityFeedHTML(list) {
    const icons = { payment: '₨', sale: '⚡', customer: '🪪', item: '📦', flag: '⚠' };
    return `
      <div class="activity-feed">
        ${list.map((a) => `
          <div class="activity-item">
            <div class="activity-icon act-${a.type}">${icons[a.type] || '•'}</div>
            <div class="activity-body">
              <div class="activity-title">${esc(a.title)}</div>
              <div class="activity-detail">${esc(a.detail)}</div>
              <div class="activity-time">${esc(a.date)} · ${esc(a.time || '')}</div>
            </div>
            <div class="activity-meta">
              ${a.amount !== null && a.amount !== undefined ? `<span class="activity-amount">${fmtMoney(a.amount)}</span>` : ''}
              <button class="act-del-btn" onclick="app.deleteActivity('${a.id}')" title="Delete activity (Admin Password required)" aria-label="Delete activity">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderActivities() {
    const dateInput = document.getElementById('activityDateFilter');
    if (dateInput && dateInput.value !== activityDateFilter) {
      dateInput.value = activityDateFilter;
    }

    const q = searchQuery.toLowerCase();
    const byDate = (db.activities || []).filter((a) => !activityDateFilter || a.date === activityDateFilter);
    const filtered = byDate
      .filter((a) => activityTypeFilter === 'all' || a.type === activityTypeFilter)
      .filter((a) => !q || a.title.toLowerCase().includes(q) || a.detail.toLowerCase().includes(q));

    const payTotal = byDate.filter((a) => a.type === 'payment').reduce((s, a) => s + (Number(a.amount) || 0), 0);
    const payCount = byDate.filter((a) => a.type === 'payment').length;
    const saleCount = byDate.filter((a) => a.type === 'sale').length;
    const cusCount = byDate.filter((a) => a.type === 'customer').length;

    document.getElementById('activitiesSummaryKpis').innerHTML = `
      <div class="kpi-card">
        <span class="kpi-label">${activityDateFilter ? `Collected (${activityDateFilter})` : 'Total Collected (All Dates)'}</span>
        <span class="kpi-value" style="color:var(--success)">${fmtMoney(payTotal)}</span>
        <span class="kpi-meta">${payCount} payments recorded</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">New Installment Sales</span>
        <span class="kpi-value" style="color:var(--primary)">${saleCount}</span>
        <span class="kpi-meta">Contracts created</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Customers / NIC Activity</span>
        <span class="kpi-value">${cusCount}</span>
        <span class="kpi-meta">Registrations &amp; updates</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Total Activities</span>
        <span class="kpi-value">${byDate.length}</span>
        <span class="kpi-meta">${activityDateFilter ? 'On selected date' : 'Across all dates'}</span>
      </div>
    `;

    document.getElementById('dailyActivitiesList').innerHTML = filtered.length
      ? renderActivityFeedHTML(filtered)
      : `<div class="empty-state">No activities found for this date/filter.</div>`;
  }

  function renderDailyTracker() {
    const allEvaluated = db.contracts
      .map((c) => ({ c, ev: evaluateContract(c), cus: getCustomer(c.customerId), paidToday: hasPaidToday(c.id) }));

    const activeUnpaid = allEvaluated.filter((x) => x.ev.status !== 'completed' && !x.paidToday);
    const paidTodayList = allEvaluated.filter((x) => x.paidToday);

    const counts = { all: activeUnpaid.length, due_today: 0, paid_today: paidTodayList.length, on_time: 0, late: 0, over_60: 0, over_90: 0, defaulter: 0 };
    activeUnpaid.forEach((x) => {
      if (x.ev.isDueToday) counts.due_today++;
      if (counts[x.ev.status] !== undefined) counts[x.ev.status]++;
    });
    Object.keys(counts).forEach((k) => {
      const el = document.getElementById(`cnt-${k}`);
      if (el) el.textContent = counts[k];
    });

    const q = searchQuery.toLowerCase();
    const baseList = dailyFilter === 'paid_today' ? paidTodayList : activeUnpaid;
    const filtered = baseList
      .filter((x) => {
        if (dailyFilter === 'all' || dailyFilter === 'paid_today') return true;
        if (dailyFilter === 'due_today') return x.ev.isDueToday;
        return x.ev.status === dailyFilter;
      })
      .filter((x) => !q || x.cus.name.toLowerCase().includes(q) || x.cus.nic.toLowerCase().includes(q) || x.c.itemName.toLowerCase().includes(q) || (x.c.agreementCode || '').toLowerCase().includes(q) || (x.c.itemTrackingCode || '').toLowerCase().includes(q))
      .sort((a, b) => b.ev.daysOverdue - a.ev.daysOverdue);

    if (!filtered.length) {
      document.getElementById('dailyTrackerTable').innerHTML = `<div class="empty-state">No contracts match this status filter.</div>`;
      return;
    }

    document.getElementById('dailyTrackerTable').innerHTML = `
      <table>
        <thead>
          <tr>
            <th style="min-width:230px;">Customer &amp; Card</th>
            <th style="min-width:165px;">Electric Item</th>
            <th style="white-space:nowrap;">Due &amp; Overdue</th>
            <th>Status</th>
            <th style="white-space:nowrap;">Balance &amp; Installment</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${filtered.map(({ c, ev, cus, paidToday }) => {
            const unitLabel = c.paymentFrequency === 'weekly' ? 'wk' : 'mo';
            const schedLabel = formatContractSchedule(c);
            const payBtn = paidToday
              ? `<button class="btn btn-outline btn-xs" onclick="app.openPaymentModal('${c.id}')" style="color:var(--success);border-color:rgba(16,185,129,0.4);" title="Already paid today — click only to add an extra payment">Paid Today ✓</button>`
              : `<button class="btn btn-success btn-xs" onclick="app.openPaymentModal('${c.id}')">Pay</button>`;
            return `
            <tr>
              <td>
                <div class="cus-cell">
                  ${avatarBadge(cus.name)}
                  <div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                      <strong>${esc(cus.name)}</strong>
                      ${c.agreementCode ? `<span class="code-pill">${esc(c.agreementCode)}</span>` : ''}
                    </div>
                    <small style="color:var(--text-muted);display:block;margin-top:2px;">NIC: ${esc(cus.nic)} · ${esc(cus.phone)}</small>
                    <small style="color:var(--text-muted);display:block;">📍 ${esc(cus.address)}</small>
                  </div>
                </div>
              </td>
              <td>
                <strong>${esc(c.itemName)}</strong>
                <small style="color:var(--text-muted);display:block;margin-top:2px;">${c.interestRate}% · ${esc(schedLabel)}</small>
              </td>
              <td style="white-space:nowrap;">
                <div style="font-weight:600;">${ev.nextDueDate || '-'}</div>
                <small style="font-weight:700;color:${ev.daysOverdue > 0 ? 'var(--danger)' : 'var(--success)'};">
                  ${ev.daysOverdue > 0 ? `${ev.daysOverdue} days overdue` : (paidToday ? 'Paid today ✓' : 'On schedule')}
                </small>
              </td>
              <td>
                <span class="badge ${STATUS_META[ev.status].badge}">${statusLabel(ev.status)}</span>
                ${paidToday ? `<div style="margin-top:4px;"><span class="badge badge-completed">Paid Today ✓</span></div>` : ''}
              </td>
              <td style="white-space:nowrap;">
                <strong style="font-size:0.92rem;">${fmtMoney(ev.balance)}</strong>
                <small style="color:var(--text-muted);display:block;">${fmtMoney(c.monthlyInstallment)} / ${unitLabel}</small>
              </td>
              <td style="white-space:nowrap;">
                ${payBtn}
                <a class="btn btn-outline btn-xs" href="${buildWhatsAppLink(cus, c, ev)}" target="_blank" rel="noopener" style="color:#059669;border-color:rgba(5,150,105,0.35);">WhatsApp</a>
                <button class="btn btn-outline btn-xs" onclick="app.toggleDefaulter('${c.id}')" title="Toggle Non-Payer flag">${c.isDefaulter ? 'Unflag' : 'Flag'}</button>
              </td>
            </tr>
          `;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  function renderInstallments() {
    const statusFilter = document.getElementById('installmentStatusFilter').value;
    const q = searchQuery.toLowerCase();
    const list = db.contracts
      .map((c) => ({ c, ev: evaluateContract(c), cus: getCustomer(c.customerId) }))
      .filter((x) => {
        if (statusFilter === 'active') return x.ev.balance > 0 && x.ev.status !== 'defaulter';
        if (statusFilter === 'completed') return x.ev.status === 'completed';
        if (statusFilter === 'defaulter') return x.ev.status === 'defaulter';
        return true;
      })
      .filter((x) => !q || x.cus.name.toLowerCase().includes(q) || x.cus.nic.toLowerCase().includes(q) || x.c.itemName.toLowerCase().includes(q) || (x.c.agreementCode || '').toLowerCase().includes(q) || (x.c.itemTrackingCode || '').toLowerCase().includes(q));

    if (!list.length) {
      document.getElementById('installmentsTable').innerHTML = `<div class="empty-state">No installment contracts found.</div>`;
      return;
    }

    document.getElementById('installmentsTable').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Card Code</th>
            <th>Start Date</th>
            <th>Customer</th>
            <th>Item</th>
            <th>Selling / Down</th>
            <th>Rate &amp; Term</th>
            <th>Monthly</th>
            <th>Paid / Total</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(({ c, ev, cus }) => {
            const unitLabel = c.paymentFrequency === 'weekly' ? 'wk' : 'mo';
            const paidToday = hasPaidToday(c.id);
            const pctPaid = c.totalPayable > 0 ? Math.min(100, Math.round((c.paidAmount / c.totalPayable) * 100)) : 100;
            return `
            <tr>
              <td><span class="code-pill">${esc(c.agreementCode || '-')}</span></td>
              <td style="white-space:nowrap;">${c.startDate}</td>
              <td><div class="cus-cell">${avatarBadge(cus.name)}<div><strong>${esc(cus.name)}</strong><br><small style="color:var(--text-muted)">${esc(cus.nic)}</small></div></div></td>
              <td><strong>${esc(c.itemName)}</strong>${c.itemTrackingCode ? `<br><span class="code-pill code-pill-teal" style="margin-top:2px;">${esc(c.itemTrackingCode)}</span>` : ''}</td>
              <td style="white-space:nowrap;">${fmtMoney(c.sellingPrice)}<br><small style="color:var(--text-muted)">Down: ${fmtMoney(c.downPayment)}</small></td>
              <td style="white-space:nowrap;">${c.interestRate}% / ${c.months}m<br><small style="color:var(--text-muted)">${esc(formatContractSchedule(c))}</small></td>
              <td style="white-space:nowrap;"><strong>${fmtMoney(c.monthlyInstallment)}</strong> <small style="color:var(--text-muted)">/${unitLabel}</small></td>
              <td style="min-width:130px;">
                <div style="font-weight:600;font-size:0.8rem;">${fmtMoney(c.paidAmount)} / ${fmtMoney(c.totalPayable)}</div>
                <div style="height:5px;border-radius:999px;background:var(--ring-track);margin-top:4px;overflow:hidden;">
                  <div style="height:100%;width:${pctPaid}%;background:linear-gradient(90deg,#22c55e,#10b981);"></div>
                </div>
              </td>
              <td><span class="badge ${STATUS_META[ev.status].badge}">${statusLabel(ev.status)}</span></td>
              <td style="white-space:nowrap;">
                ${ev.balance > 0 ? (paidToday
                  ? `<button class="btn btn-outline btn-xs" onclick="app.openPaymentModal('${c.id}')" style="color:var(--success);border-color:rgba(16,185,129,0.4);">Paid ✓</button>`
                  : `<button class="btn btn-success btn-xs" onclick="app.openPaymentModal('${c.id}')">Pay</button>`) : ''}
                <button class="btn btn-outline btn-xs" onclick="app.openContractDetails('${c.id}')">Details</button>
                <button class="btn btn-outline btn-xs" onclick="app.openEditContractModal('${c.id}')">Edit</button>
                <button class="btn btn-danger-outline btn-xs" onclick="app.deleteContract('${c.id}')">Del</button>
              </td>
            </tr>
          `;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  function renderInventory() {
    const cat = document.getElementById('inventoryCategoryFilter').value;
    const q = searchQuery.toLowerCase();
    const list = db.items
      .filter((i) => cat === 'all' || i.category === cat)
      .filter((i) => !q || i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q) || (i.trackingCode || '').toLowerCase().includes(q));

    if (!list.length) {
      document.getElementById('inventoryTable').innerHTML = `<div class="empty-state">No electric items found. Click "+ Add Electric Item".</div>`;
      return;
    }

    document.getElementById('inventoryTable').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Tracking Code</th>
            <th>Item Name</th>
            <th>Category</th>
            <th>Purchase Price</th>
            <th>Selling Price</th>
            <th>Profit / Unit</th>
            <th>Stock</th>
            <th>Warranty</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list.map((i) => {
            const profit = i.sellingPrice - i.purchasePrice;
            const lowStock = i.stock <= 2;
            return `
              <tr>
                <td><span class="code-pill code-pill-teal">${esc(i.trackingCode || '-')}</span></td>
                <td><strong>${esc(i.name)}</strong></td>
                <td><span class="badge badge-neutral">${esc(i.category)}</span></td>
                <td>${fmtMoney(i.purchasePrice)}</td>
                <td><strong>${fmtMoney(i.sellingPrice)}</strong></td>
                <td style="color:var(--success);font-weight:600;">+${fmtMoney(profit)}</td>
                <td><span class="badge ${lowStock ? 'badge-over_90' : 'badge-on_time'}">${i.stock} pcs</span></td>
                <td>${i.warrantyMonths || 0} mos</td>
                <td style="white-space:nowrap;">
                  <button class="btn btn-outline btn-xs" onclick="app.openItemModal('${i.id}')">Edit</button>
                  <button class="btn btn-danger-outline btn-xs" onclick="app.deleteItem('${i.id}')">Del</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  }

  function renderCustomers() {
    const q = searchQuery.toLowerCase();
    const list = db.customers.filter((c) => !q || c.name.toLowerCase().includes(q) || c.nic.toLowerCase().includes(q) || c.phone.includes(q) || c.address.toLowerCase().includes(q));

    if (!list.length) {
      document.getElementById('customersTable').innerHTML = `<div class="empty-state">No customers registered yet.</div>`;
      return;
    }

    document.getElementById('customersTable').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>NIC Number</th>
            <th>Phone</th>
            <th>Address</th>
            <th>Guarantor</th>
            <th>NIC Photos</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list.map((c) => `
            <tr>
              <td><div class="cus-cell">${avatarBadge(c.name)}<strong>${esc(c.name)}</strong></div></td>
              <td><span class="code-pill">${esc(c.nic)}</span></td>
              <td style="white-space:nowrap;">${esc(c.phone)}</td>
              <td>${esc(c.address)}</td>
              <td>${esc(c.guarantorName || '-')}<br><small style="color:var(--text-muted)">${esc(c.guarantorPhone || '')}</small></td>
              <td>
                ${c.nicFront || c.nicBack ? `<button class="btn btn-outline btn-xs" onclick="app.viewNicPhotos('${c.id}')">View NIC</button>` : '<small style="color:var(--text-muted)">Not uploaded</small>'}
              </td>
              <td style="white-space:nowrap;">
                <button class="btn btn-outline btn-xs" onclick="app.openCustomerModal('${c.id}')">Edit</button>
                <button class="btn btn-danger-outline btn-xs" onclick="app.deleteCustomer('${c.id}')">Del</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function renderCloudAndAccessSettings() {
    const inCloud = cloudState.mode === 'cloud' && cloudState.user;
    const isAdmin = isCloudAdmin();
    const u = cloudState.user;

    const roleBadge = document.getElementById('settingsRoleBadge');
    if (roleBadge) {
      if (inCloud) {
        roleBadge.textContent = u.role === 'admin' ? 'Admin' : 'Staff';
        roleBadge.className = `role-pill ${u.role === 'admin' ? '' : 'staff'}`;
      } else {
        roleBadge.textContent = 'Offline Local';
        roleBadge.className = 'role-pill staff';
      }
    }

    const profBox = document.getElementById('accountProfileBox');
    if (profBox) {
      if (inCloud) {
        const lastUpdated = cloudState.updatedAt ? new Date(cloudState.updatedAt).toLocaleString() : 'Not synced yet';
        profBox.innerHTML = `
          <div><span>Signed In As</span><strong>${esc(u.name)}</strong></div>
          <div><span>Email Address</span><strong>${esc(u.email)}</strong></div>
          <div><span>Role &amp; Access</span><strong>${u.role === 'admin' ? 'Administrator (Full Access)' : 'Staff / Collector'}</strong></div>
          <div><span>Cloud Sync Revision</span><strong>#${cloudState.revision} · ${esc(lastUpdated)}</strong></div>
        `;
      } else {
        profBox.innerHTML = `
          <div><span>Current Mode</span><strong>Offline Browser Storage</strong></div>
          <div><span>Status</span><strong>Not connected to Cloud Login</strong></div>
        `;
      }
    }

    const pwdForm = document.getElementById('userPasswordForm');
    if (pwdForm) pwdForm.style.display = inCloud ? 'flex' : 'none';

    const syncNowBtn = document.getElementById('manualSyncNowBtn');
    const pushBtn = document.getElementById('pushLocalToCloudBtn');
    const signOutBtn = document.getElementById('settingsSignOutBtn');
    if (syncNowBtn) syncNowBtn.style.display = inCloud ? 'inline-flex' : 'none';
    if (pushBtn) pushBtn.style.display = inCloud && isAdmin ? 'inline-flex' : 'none';
    if (signOutBtn) signOutBtn.textContent = inCloud ? 'Sign Out' : 'Switch to Cloud Login →';

    const userMgmtCard = document.getElementById('userManagementCard');
    if (userMgmtCard) {
      userMgmtCard.style.display = inCloud && isAdmin ? 'block' : 'none';
    }

    const localPinCard = document.getElementById('localPinCard');
    if (localPinCard) {
      localPinCard.style.display = inCloud ? 'none' : 'block';
    }

    const urlInp = document.getElementById('setCloudApiUrl');
    if (urlInp && document.activeElement !== urlInp) {
      urlInp.value = cloudState.url;
    }

    const pinForm = document.getElementById('formSetQuickPin');
    const lockBtnTop = document.getElementById('lockScreenBtn');
    const lockBtnSet = document.getElementById('settingsLockNowBtn');
    const clearPinBtn = document.getElementById('btnClearQuickPin');
    const pinNote = document.getElementById('quickPinStatusNote');
    const hasQuickPin = inCloud && hasStoredQuickPin(u.id);
    if (pinForm) pinForm.style.display = inCloud ? 'flex' : 'none';
    if (lockBtnTop) lockBtnTop.style.display = hasQuickPin ? 'grid' : 'none';
    if (lockBtnSet) lockBtnSet.style.display = hasQuickPin ? 'inline-flex' : 'none';
    if (clearPinBtn) clearPinBtn.style.display = hasQuickPin ? 'inline-flex' : 'none';
    if (pinNote) {
      pinNote.textContent = hasQuickPin
        ? '✓ Quick PIN is active on this device. Screen auto-locks after idle timeout.'
        : 'Set a 4–6 digit PIN for fast screen unlock after 5-minute idle lock.';
    }

    const cloudMetaBox = document.getElementById('cloudSyncMetaBox');
    if (cloudMetaBox) {
      cloudMetaBox.innerHTML = `
        <div><span>Database Engine</span><strong>Cloudflare D1 (APAC)</strong></div>
        <div><span>Connection Mode</span><strong>${inCloud ? 'Live Multi-Device Sync' : 'Offline Local'}</strong></div>
        <div><span>Cloud Records</span><strong>${db.customers.length} Cus · ${db.items.length} Items · ${db.contracts.length} Plans</strong></div>
        <div><span>Last Updated By</span><strong>${esc(cloudState.updatedBy || (u?.email || 'local'))}</strong></div>
      `;
    }

    const pullBtn = document.getElementById('pullFromCloudBtn');
    const snapBtn = document.getElementById('saveCloudSnapshotBtn');
    if (pullBtn) pullBtn.style.display = inCloud ? 'inline-flex' : 'none';
    if (snapBtn) snapBtn.style.display = inCloud ? 'inline-flex' : 'none';

    const usersWrap = document.getElementById('usersListWrap');
    if (usersWrap && inCloud && isAdmin) {
      if (!cloudState.users.length) {
        usersWrap.innerHTML = `<div class="empty-state" style="padding:18px;">Loading users...</div>`;
      } else {
        usersWrap.innerHTML = cloudState.users.map((usr) => {
          const isSelf = usr.id === u.id;
          const lastLogin = usr.lastLoginAt ? new Date(usr.lastLoginAt).toLocaleString() : 'Never';
          return `
            <div class="user-row-card">
              <div class="user-row-main">
                <div class="user-row-name">
                  <span>${esc(usr.name)}</span>
                  <span class="role-pill ${usr.role === 'admin' ? '' : 'staff'}">${usr.role === 'admin' ? 'Admin' : 'Staff'}</span>
                  ${!usr.active ? '<span class="role-pill disabled">Pending / Disabled</span>' : ''}
                  ${isSelf ? '<small style="color:var(--primary-dark);font-weight:700;">(You)</small>' : ''}
                </div>
                <div class="user-row-email">${esc(usr.email)} · Last login: ${esc(lastLogin)}</div>
              </div>
              <div class="user-row-actions">
                <button type="button" class="btn btn-outline btn-xs" onclick="app.openResetUserPwdModal('${usr.id}')">Reset Pwd</button>
                ${!isSelf ? `<button type="button" class="btn ${usr.active ? 'btn-outline' : 'btn-success'} btn-xs" onclick="app.toggleUserActive('${usr.id}', ${!usr.active})">${usr.active ? 'Disable' : 'Approve / Enable'}</button>` : ''}
                ${!isSelf ? `<button type="button" class="btn btn-danger-outline btn-xs" onclick="app.deleteUserAccount('${usr.id}')">Del</button>` : ''}
              </div>
            </div>
          `;
        }).join('');
      }
    }

    const authLogsWrap = document.getElementById('recentAuthLogsWrap');
    if (authLogsWrap && inCloud && isAdmin) {
      const logs = (cloudState.authLogs || []).slice(0, 8);
      authLogsWrap.innerHTML = logs.length
        ? logs.map((l) => `
          <div class="auth-log-row">
            <div><strong>${esc(l.action)}</strong> · <span style="color:var(--text-muted)">${esc(l.actor_email || '')} — ${esc(l.detail || '')}</span></div>
            <small style="color:var(--text-muted);white-space:nowrap;">${esc(new Date(l.created_at).toLocaleString())}</small>
          </div>
        `).join('')
        : '<div style="font-size:0.78rem;color:var(--text-muted);">No login activity recorded yet.</div>';
    }

    const cloudBackupsWrap = document.getElementById('cloudBackupsListWrap');
    if (cloudBackupsWrap && inCloud) {
      const list = cloudState.cloudBackups || [];
      cloudBackupsWrap.innerHTML = list.length ? `
        <div class="snapshot-list">
          <div style="font-size:0.75rem;font-weight:700;color:var(--text-muted);margin-bottom:2px;">Daily Cloud Backups (Cloudflare D1)</div>
          ${list.map((b) => `
            <div class="snapshot-row">
              <div><strong>${esc(b.date)}</strong> <small style="color:var(--text-muted)">· ${b.contractsCount} plans (${esc(b.savedBy || '')})</small></div>
              ${isAdmin ? `
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-outline btn-xs" onclick="app.downloadCloudBackup('${esc(b.date)}')">Download</button>
                  <button type="button" class="btn btn-outline btn-xs" onclick="app.restoreCloudBackup('${esc(b.date)}')">Restore</button>
                </div>
              ` : '<small style="color:var(--text-muted)">Saved</small>'}
            </div>
          `).join('')}
        </div>
      ` : '<div style="font-size:0.76rem;color:var(--text-muted);margin-top:6px;">Cloud daily snapshot will auto-save once live business records exist.</div>';
    } else if (cloudBackupsWrap) {
      cloudBackupsWrap.innerHTML = '';
    }
  }

  function renderSettings() {
    document.getElementById('setBizName').value = db.settings.bizName || 'Japan Kade';
    document.getElementById('setBizAddress').value = db.settings.bizAddress || '';
    document.getElementById('setBizPhone').value = db.settings.bizPhone || '';
    document.getElementById('setDefaultRate').value = String(db.settings.defaultRate || 4);
    document.getElementById('setCurrency').value = db.settings.currency || 'Rs.';

    const remTime = document.getElementById('setReminderTime');
    const idleSel = document.getElementById('setIdleLockMinutes');
    const remStatus = document.getElementById('reminderStatusText');
    if (remTime) remTime.value = db.settings.reminderTime || '09:00';
    if (idleSel) idleSel.value = String(db.settings.idleLockMinutes ?? 5);
    if (remStatus) {
      const todayDueCount = db.contracts.filter((c) => {
        const ev = evaluateContract(c);
        return ev.balance > 0 && ev.isDueToday && !hasPaidToday(c.id);
      }).length;
      const perm = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
      const permText = perm === 'granted' ? 'Enabled' : (perm === 'denied' ? 'Blocked in browser' : 'Not enabled yet');
      remStatus.textContent = `Permission: ${permText} · ${todayDueCount} customer(s) due today · Alert at ${db.settings.reminderTime || '09:00'}`;
    }

    const autoChk = document.getElementById('autoBackupToggle');
    const autoStat = document.getElementById('autoBackupStatus');
    if (autoChk) autoChk.checked = db.settings.autoBackupEnabled !== false;
    if (autoStat) {
      if (db.settings.autoBackupEnabled === false) {
        autoStat.textContent = 'Automatic daily download is disabled.';
      } else if (db.settings.demoActive) {
        autoStat.textContent = 'Will start auto-downloading daily once you enter live business data.';
      } else if (db.settings.lastAutoBackupDate === todayISO()) {
        autoStat.textContent = `✓ Downloaded today (${db.settings.lastAutoBackupDate})`;
      } else {
        autoStat.textContent = db.settings.lastAutoBackupDate
          ? `Last auto-backup: ${db.settings.lastAutoBackupDate} · Ready for today`
          : 'Ready to auto-download today on next live check';
      }
    }

    const snapWrap = document.getElementById('dailySnapshotsList');
    if (snapWrap) {
      const snaps = loadDailySnapshots();
      snapWrap.innerHTML = snaps.length ? `
        <div class="snapshot-list">
          <div style="font-size:0.75rem;font-weight:700;color:var(--text-muted);margin-bottom:2px;">Saved Daily Snapshots (Browser Storage)</div>
          ${snaps.map((s) => `
            <div class="snapshot-row">
              <div><strong>${esc(s.date)}</strong> <small style="color:var(--text-muted)">(${esc(s.savedAt)}) · ${s.contractsCount} contracts</small></div>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-outline btn-xs" onclick="app.downloadSnapshot('${esc(s.date)}')">🔐 Save</button>
                <button type="button" class="btn btn-outline btn-xs" onclick="app.restoreSnapshot('${esc(s.date)}')">Restore</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : '';
    }

    renderCloudAndAccessSettings();
  }

  // Modals: Customer & NIC
  function openCustomerModal(editId = null) {
    const c = editId ? db.customers.find((x) => x.id === editId) : {};
    let nicFrontData = c?.nicFront || '';
    let nicBackData = c?.nicBack || '';

    openModal(editId ? 'Edit Customer & NIC' : 'Register New Customer (NIC)', `
      <form id="customerForm" class="form-stack">
        <div class="form-row">
          <div class="form-group">
            <label>Full Name *</label>
            <input type="text" id="cusName" value="${esc(c?.name || '')}" required placeholder="e.g. Kasun Perera" />
          </div>
          <div class="form-group">
            <label>NIC Number * (Old 9+V or New 12 digits)</label>
            <input type="text" id="cusNic" value="${esc(c?.nic || '')}" required placeholder="e.g. 921450821V or 199567801234" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Phone Number *</label>
            <input type="tel" id="cusPhone" value="${esc(c?.phone || '')}" required placeholder="0771234567" />
          </div>
          <div class="form-group">
            <label>Address *</label>
            <input type="text" id="cusAddress" value="${esc(c?.address || '')}" required placeholder="House No, Street, City" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Guarantor Name (Optional)</label>
            <input type="text" id="cusGName" value="${esc(c?.guarantorName || '')}" />
          </div>
          <div class="form-group">
            <label>Guarantor Phone (Optional)</label>
            <input type="tel" id="cusGPhone" value="${esc(c?.guarantorPhone || '')}" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>NIC Front Photo</label>
            <input type="file" id="cusNicFront" accept="image/*" />
            <div id="nicFrontPreview" class="nic-thumbs">${nicFrontData ? `<img src="${nicFrontData}" class="nic-thumb" alt="NIC Front"/>` : ''}</div>
          </div>
          <div class="form-group">
            <label>NIC Back Photo</label>
            <input type="file" id="cusNicBack" accept="image/*" />
            <div id="nicBackPreview" class="nic-thumbs">${nicBackData ? `<img src="${nicBackData}" class="nic-thumb" alt="NIC Back"/>` : ''}</div>
          </div>
        </div>
        <button type="submit" class="btn btn-primary">${editId ? 'Update Customer' : 'Register Customer'}</button>
      </form>
    `, (body) => {
      body.querySelector('#cusNicFront').addEventListener('change', async (e) => {
        if (e.target.files[0]) {
          nicFrontData = await compressImage(e.target.files[0]);
          body.querySelector('#nicFrontPreview').innerHTML = `<img src="${nicFrontData}" class="nic-thumb" alt="NIC Front"/>`;
        }
      });
      body.querySelector('#cusNicBack').addEventListener('change', async (e) => {
        if (e.target.files[0]) {
          nicBackData = await compressImage(e.target.files[0]);
          body.querySelector('#nicBackPreview').innerHTML = `<img src="${nicBackData}" class="nic-thumb" alt="NIC Back"/>`;
        }
      });
      body.querySelector('#customerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const nic = body.querySelector('#cusNic').value.trim().toUpperCase();
        if (!/^(\d{9}[VX]|\d{12})$/.test(nic)) {
          toast('Invalid Sri Lankan NIC format (use 9 digits + V/X or 12 digits)');
          return;
        }
        if (db.customers.some((x) => x.id !== editId && !(db.settings?.demoActive && x.isDemo) && String(x.nic || '').toUpperCase() === nic)) {
          toast(`Customer with NIC ${nic} is already registered!`);
          return;
        }
        const clearedDemo = !editId ? clearDemoDataIfNeeded() : false;
        const record = {
          id: editId || uid('cus'),
          name: body.querySelector('#cusName').value.trim(),
          nic,
          phone: body.querySelector('#cusPhone').value.trim(),
          address: body.querySelector('#cusAddress').value.trim(),
          guarantorName: body.querySelector('#cusGName').value.trim(),
          guarantorPhone: body.querySelector('#cusGPhone').value.trim(),
          nicFront: nicFrontData,
          nicBack: nicBackData,
          createdAt: c?.createdAt || todayISO(),
        };
        if (editId) {
          const idx = db.customers.findIndex((x) => x.id === editId);
          db.customers[idx] = record;
          logActivity('customer', 'Customer Updated', `${record.name} (NIC: ${record.nic})`);
        } else {
          db.customers.unshift(record);
          logActivity('customer', 'New Customer Registered (NIC)', `${record.name} (${record.nic}) — ${record.address}`);
        }
        saveDB();
        closeModal();
        renderAll();
        toast(clearedDemo ? 'Customer registered! Sample demo data cleared.' : (editId ? 'Customer updated!' : 'Customer registered with NIC!'));
      });
    });
  }

  function viewNicPhotos(customerId) {
    const c = getCustomer(customerId);
    openModal(`NIC Photos — ${c.name} (${c.nic})`, `
      <div class="form-stack">
        ${c.nicFront ? `<div><strong>NIC Front</strong><br><img src="${c.nicFront}" class="nic-preview-large" alt="NIC Front"/></div>` : ''}
        ${c.nicBack ? `<div><strong>NIC Back</strong><br><img src="${c.nicBack}" class="nic-preview-large" alt="NIC Back"/></div>` : ''}
      </div>
    `);
  }

  // Modals: Inventory Item
  function openItemModal(editId = null) {
    const itm = editId ? db.items.find((x) => x.id === editId) : {};
    const cats = ['TV & Audio', 'Refrigerator', 'Washing Machine', 'Kitchen Appliances', 'Fans & Cooling', 'Power Tools', 'Other'];
    openModal(editId ? 'Edit Electric Item' : 'Add New Electric Item', `
      <form id="itemForm" class="form-stack">
        <div class="form-row">
          <div class="form-group">
            <label>Tracking Code *</label>
            <input type="text" id="itmTrackCode" value="${esc(itm?.trackingCode || '')}" required placeholder="e.g. JK-TV-006" />
          </div>
          <div class="form-group">
            <label>Item Name &amp; Model *</label>
            <input type="text" id="itmName" value="${esc(itm?.name || '')}" required placeholder="e.g. Innovex 32 LED TV" />
          </div>
        </div>
        <div class="form-group">
          <label>Category</label>
          <select id="itmCat">
            ${cats.map((c) => `<option value="${c}" ${itm?.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Purchase Price (${db.settings.currency}) *</label>
            <input type="number" id="itmPurchase" min="0" value="${itm?.purchasePrice ?? ''}" required />
          </div>
          <div class="form-group">
            <label>Selling Price (${db.settings.currency}) *</label>
            <input type="number" id="itmSelling" min="0" value="${itm?.sellingPrice ?? ''}" required />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Stock Quantity *</label>
            <input type="number" id="itmStock" min="0" value="${itm?.stock ?? 1}" required />
          </div>
          <div class="form-group">
            <label>Warranty (Months)</label>
            <input type="number" id="itmWarranty" min="0" value="${itm?.warrantyMonths ?? 12}" />
          </div>
        </div>
        <button type="submit" class="btn btn-primary">${editId ? 'Update Item' : 'Add Item'}</button>
      </form>
    `, (body) => {
      body.querySelector('#itemForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const trackCode = body.querySelector('#itmTrackCode').value.trim().toUpperCase();
        if (db.items.some((x) => x.id !== editId && !(db.settings?.demoActive && x.isDemo) && String(x.trackingCode || '').toUpperCase() === trackCode)) {
          toast(`Tracking Code ${trackCode} already exists!`);
          return;
        }
        const clearedDemo = !editId ? clearDemoDataIfNeeded() : false;
        const record = {
          id: editId || uid('itm'),
          trackingCode: trackCode,
          name: body.querySelector('#itmName').value.trim(),
          category: body.querySelector('#itmCat').value,
          purchasePrice: Number(body.querySelector('#itmPurchase').value),
          sellingPrice: Number(body.querySelector('#itmSelling').value),
          stock: Number(body.querySelector('#itmStock').value),
          warrantyMonths: Number(body.querySelector('#itmWarranty').value),
        };
        if (editId) {
          const idx = db.items.findIndex((x) => x.id === editId);
          db.items[idx] = record;
          logActivity('item', 'Electric Item Updated', `${record.name} — Selling: ${fmtMoney(record.sellingPrice)} (Stock: ${record.stock})`);
        } else {
          db.items.unshift(record);
          logActivity('item', 'New Electric Item Added', `${record.name} (${record.category}) — ${record.stock} pcs`, record.sellingPrice);
        }
        saveDB();
        closeModal();
        renderAll();
        toast(clearedDemo ? 'Electric item added! Sample demo data cleared.' : (editId ? 'Item updated!' : 'Electric item added!'));
      });
    });
  }

  // Modals: New Installment Sale
  function openNewInstallmentModal() {
    if (!db.customers.length) {
      toast('Please register a customer first!');
      navigate('customers');
      return;
    }
    if (!db.items.length) {
      toast('Please add an electric item first!');
      navigate('inventory');
      return;
    }
    const defRate = db.settings?.defaultRate || 4;
    const todayStr = todayISO();
    const todayDateObj = new Date(todayStr + 'T00:00:00');
    const defDayOfMonth = todayDateObj.getDate();
    const defDayOfWeek = todayDateObj.getDay();

    const dayOfMonthOptions = Array.from({ length: 31 }, (_, idx) => {
      const d = idx + 1;
      return `<option value="${d}" ${d === defDayOfMonth ? 'selected' : ''}>${formatOrdinal(d)} of every month</option>`;
    }).join('');
    const dayOfWeekOptions = WEEKDAY_NAMES.map((name, idx) =>
      `<option value="${idx}" ${idx === defDayOfWeek ? 'selected' : ''}>Every ${name}</option>`
    ).join('');

    openModal('New Installment Sale (Gewanna Denawa)', `
      <form id="saleForm" class="form-stack">
        <div class="form-row">
          <div class="form-group">
            <label>Agreement Card Code * (Manual)</label>
            <input type="text" id="saleCardCode" required placeholder="e.g. CARD-1006" />
          </div>
          <div class="form-group">
            <label>Select Customer (NIC) *</label>
            <select id="saleCus" required>
              ${db.customers.map((c) => `<option value="${c.id}">${esc(c.name)} — ${esc(c.nic)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Select Electric Item *</label>
          <select id="saleItem" required>
            ${db.items.map((i) => `<option value="${i.id}">[${esc(i.trackingCode || 'NO-CODE')}] ${esc(i.name)} (${fmtMoney(i.sellingPrice)} · Stock: ${i.stock})</option>`).join('')}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Agreed Selling Price</label>
            <input type="number" id="salePrice" min="0" required />
          </div>
          <div class="form-group">
            <label>Down Payment (Advance)</label>
            <input type="number" id="saleDown" min="0" value="0" required />
          </div>
        </div>
        <div class="form-row-3">
          <div class="form-group">
            <label>Interest Rate (%)</label>
            <select id="saleRate">
              <option value="4" ${defRate === 4 ? 'selected' : ''}>4% Monthly</option>
              <option value="5" ${defRate === 5 ? 'selected' : ''}>5% Monthly</option>
              <option value="0">0% (No Interest)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Duration (Months)</label>
            <input type="number" id="saleMonths" min="1" max="48" value="6" required />
          </div>
          <div class="form-group">
            <label>Start Date</label>
            <input type="date" id="saleDate" value="${todayStr}" required />
          </div>
        </div>
        <div class="form-row-3">
          <div class="form-group">
            <label>Payment Schedule *</label>
            <select id="saleFrequency">
              <option value="monthly" selected>Monthly</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
          <div class="form-group" id="monthlyDueGroup">
            <label>Monthly Due Date *</label>
            <select id="saleDueDayOfMonth">${dayOfMonthOptions}</select>
          </div>
          <div class="form-group" id="weeklyDueGroup" style="display:none;">
            <label>Weekly Due Day *</label>
            <select id="saleDueDayOfWeek">${dayOfWeekOptions}</select>
          </div>
          <div class="form-group" id="weeklyCountGroup" style="display:none;">
            <label>Total Weekly Installments</label>
            <input type="number" id="saleWeeks" min="1" max="208" value="24" />
          </div>
        </div>
        <div class="calc-preview" id="salePreview"></div>
        <button type="submit" class="btn btn-primary" style="width:100%;padding:11px;">✓ Create Installment Contract</button>
      </form>
    `, (body) => {
      const selItem = body.querySelector('#saleItem');
      const inpPrice = body.querySelector('#salePrice');
      const inpDown = body.querySelector('#saleDown');
      const selRate = body.querySelector('#saleRate');
      const inpMonths = body.querySelector('#saleMonths');
      const inpDate = body.querySelector('#saleDate');
      const selFreq = body.querySelector('#saleFrequency');
      const selDueMonthDay = body.querySelector('#saleDueDayOfMonth');
      const selDueWeekDay = body.querySelector('#saleDueDayOfWeek');
      const inpWeeks = body.querySelector('#saleWeeks');
      const monthlyDueGroup = body.querySelector('#monthlyDueGroup');
      const weeklyDueGroup = body.querySelector('#weeklyDueGroup');
      const weeklyCountGroup = body.querySelector('#weeklyCountGroup');
      const preview = body.querySelector('#salePreview');

      let manualDueDay = false;
      let manualWeeks = false;

      const syncItemPrice = () => {
        const itm = getItem(selItem.value);
        if (itm) inpPrice.value = itm.sellingPrice;
        recalc();
      };

      const syncScheduleVisibility = () => {
        const isWeekly = selFreq.value === 'weekly';
        monthlyDueGroup.style.display = isWeekly ? 'none' : '';
        weeklyDueGroup.style.display = isWeekly ? '' : 'none';
        weeklyCountGroup.style.display = isWeekly ? '' : 'none';
        recalc();
      };

      const getFirstDuePreview = (startISO, isWeekly) => {
        if (isWeekly) return getFirstWeeklyDueISO(startISO, Number(selDueWeekDay.value));
        return addMonthsWithDayISO(startISO, 1, Number(selDueMonthDay.value));
      };

      const recalc = () => {
        const price = Number(inpPrice.value || 0);
        const down = Number(inpDown.value || 0);
        const rate = Number(selRate.value || 0);
        const months = Math.max(1, Number(inpMonths.value || 1));
        const isWeekly = selFreq.value === 'weekly';
        if (!manualWeeks) inpWeeks.value = months * 4;
        const totalInstallments = isWeekly ? Math.max(1, Number(inpWeeks.value || months * 4)) : months;
        const principal = Math.max(0, price - down);
        const totalInterest = Math.round(principal * (rate / 100) * months);
        const totalPayable = principal + totalInterest;
        const perInstallment = Math.ceil(totalPayable / totalInstallments);
        const firstDue = inpDate.value ? getFirstDuePreview(inpDate.value, isWeekly) : '-';
        preview.innerHTML = `
          <div>Financed Principal: <strong>${fmtMoney(principal)}</strong></div>
          <div>Total Interest (${rate}% × ${months}m): <strong>${fmtMoney(totalInterest)}</strong></div>
          <div>Total Payable: <strong>${fmtMoney(totalPayable)}</strong></div>
          <div>${isWeekly ? `Weekly Installment (${totalInstallments} wks)` : `Monthly Installment (${months}m)`}: <strong>${fmtMoney(perInstallment)}</strong></div>
          <div>Schedule: <strong>${isWeekly ? `Every ${WEEKDAY_NAMES[Number(selDueWeekDay.value)]}` : `${formatOrdinal(Number(selDueMonthDay.value))} monthly`}</strong></div>
          <div>First Due Date: <strong>${firstDue}</strong></div>
        `;
      };

      selItem.addEventListener('change', syncItemPrice);
      selFreq.addEventListener('change', syncScheduleVisibility);
      selDueMonthDay.addEventListener('change', () => { manualDueDay = true; recalc(); });
      selDueWeekDay.addEventListener('change', () => { manualDueDay = true; recalc(); });
      inpWeeks.addEventListener('input', () => { manualWeeks = true; recalc(); });
      inpDate.addEventListener('change', () => {
        if (!manualDueDay && inpDate.value) {
          const d = new Date(inpDate.value + 'T00:00:00');
          selDueMonthDay.value = String(d.getDate());
          selDueWeekDay.value = String(d.getDay());
        }
        recalc();
      });
      [inpPrice, inpDown, selRate, inpMonths].forEach((el) => el.addEventListener('input', recalc));
      syncItemPrice();

      body.querySelector('#saleForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const cardCode = body.querySelector('#saleCardCode').value.trim().toUpperCase();
        if (db.contracts.some((x) => !(db.settings?.demoActive && x.isDemo) && String(x.agreementCode || '').toUpperCase() === cardCode)) {
          toast(`Agreement Card Code ${cardCode} is already in use!`);
          return;
        }
        const itm = getItem(selItem.value);
        if (!itm || itm.stock <= 0) {
          toast('Selected electric item is out of stock! Please add stock first.');
          return;
        }
        const price = Number(inpPrice.value);
        const down = Number(inpDown.value);
        if (down > price) {
          toast('Down payment cannot exceed selling price!');
          return;
        }
        const rate = Number(selRate.value);
        const months = Math.max(1, Number(inpMonths.value));
        const isWeekly = selFreq.value === 'weekly';
        const totalInstallments = isWeekly ? Math.max(1, Number(inpWeeks.value || months * 4)) : months;
        const principal = Math.max(0, price - down);
        const totalInterest = Math.round(principal * (rate / 100) * months);
        const totalPayable = principal + totalInterest;
        const monthlyInstallment = Math.ceil(totalPayable / totalInstallments);
        const startDate = inpDate.value;
        const dueDayOfMonth = isWeekly ? null : Number(selDueMonthDay.value);
        const dueDayOfWeek = isWeekly ? Number(selDueWeekDay.value) : null;

        const selectedCusId = body.querySelector('#saleCus').value;
        const clearedDemo = clearDemoDataIfNeeded({ customerId: selectedCusId, itemId: itm.id });
        const activeItm = getItem(itm.id) || itm;

        const contract = {
          id: uid('con'),
          agreementCode: cardCode,
          customerId: selectedCusId,
          itemId: activeItm.id,
          itemTrackingCode: activeItm.trackingCode || '',
          itemName: activeItm.name,
          purchasePrice: activeItm.purchasePrice,
          sellingPrice: price,
          downPayment: down,
          principal,
          interestRate: rate,
          months,
          totalInstallments,
          paymentFrequency: isWeekly ? 'weekly' : 'monthly',
          dueDayOfMonth,
          dueDayOfWeek,
          totalInterest,
          totalPayable,
          monthlyInstallment,
          paidAmount: 0,
          startDate,
          isDefaulter: false,
          notes: '',
        };

        db.contracts.unshift(contract);
        if (activeItm.stock > 0) activeItm.stock -= 1;
        const saleCus = getCustomer(contract.customerId);
        const schedText = formatContractSchedule(contract);
        const unitLabel = isWeekly ? 'wk' : 'mo';
        logActivity('sale', `New Installment Sale (${rate}%)`, `${saleCus.name} — ${activeItm.name} (${schedText} @ ${fmtMoney(monthlyInstallment)}/${unitLabel})`, price, contract.startDate);
        saveDB();
        closeModal();
        renderAll();
        toast(clearedDemo ? 'Contract created! Sample demo data cleared.' : 'Installment contract created!');
      });
    });
  }

  // Modals: Record Payment & Receipt
  function openPaymentModal(contractId) {
    const c = db.contracts.find((x) => x.id === contractId);
    if (!c) return;
    const ev = evaluateContract(c);
    if (ev.balance <= 0) {
      toast('This contract is already fully paid!');
      return;
    }
    const cus = getCustomer(c.customerId);
    const suggested = Math.min(ev.balance, c.monthlyInstallment);
    const todayStr = todayISO();

    openModal(`Record Payment — ${cus.name}`, `
      <form id="payForm" class="form-stack">
        <div class="calc-preview">
          <div>Item: <strong>${esc(c.itemName)}</strong></div>
          <div>Schedule: <strong>${esc(formatContractSchedule(c))}</strong></div>
          <div>Next Due Date: <strong>${ev.nextDueDate || '-'}</strong></div>
          <div>Remaining Balance: <strong>${fmtMoney(ev.balance)}</strong></div>
        </div>
        <div id="payDuplicateWarn"></div>
        <div class="form-row">
          <div class="form-group">
            <label>Payment Amount (${db.settings.currency}) *</label>
            <input type="number" id="payAmt" min="1" max="${ev.balance}" value="${suggested}" required />
          </div>
          <div class="form-group">
            <label>Payment Date</label>
            <input type="date" id="payDate" value="${todayStr}" required />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Method</label>
            <select id="payMethod">
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Card">Card</option>
            </select>
          </div>
          <div class="form-group">
            <label>Note</label>
            <input type="text" id="payNote" placeholder="Installment #" />
          </div>
        </div>
        <div id="payConfirmWrap" style="display:none;">
          <label class="amber-check-box">
            <input type="checkbox" id="payConfirmDup" style="width:auto;" />
            <span>I confirm this is an additional payment (not a duplicate)</span>
          </label>
        </div>
        <button type="submit" id="paySubmitBtn" class="btn btn-success">Confirm Payment &amp; Print Receipt</button>
      </form>
    `, (body) => {
      const inpDate = body.querySelector('#payDate');
      const warnBox = body.querySelector('#payDuplicateWarn');
      const confirmWrap = body.querySelector('#payConfirmWrap');
      const confirmChk = body.querySelector('#payConfirmDup');
      const submitBtn = body.querySelector('#paySubmitBtn');
      let submitting = false;

      const checkDuplicates = () => {
        const selectedDate = inpDate.value || todayStr;
        const sameDatePays = getPaymentsOnDate(c.id, selectedDate);
        const notDueYet = ev.nextDueDate && ev.nextDueDate > todayStr;
        const warnings = [];
        if (sameDatePays.length > 0) {
          const totalSameDay = sameDatePays.reduce((s, p) => s + Number(p.amount || 0), 0);
          warnings.push(`⚠ Payment of <strong>${fmtMoney(totalSameDay)}</strong> (${sameDatePays.length} trx) already recorded on <strong>${esc(selectedDate)}</strong>.`);
        }
        if (notDueYet) {
          warnings.push(`ℹ Current installment is already paid. Next due date is <strong>${esc(ev.nextDueDate)}</strong>.`);
        }
        if (warnings.length) {
          warnBox.innerHTML = `<div class="warn-banner">${warnings.join('<br>')}</div>`;
          confirmWrap.style.display = 'block';
          confirmChk.required = true;
        } else {
          warnBox.innerHTML = '';
          confirmWrap.style.display = 'none';
          confirmChk.required = false;
          confirmChk.checked = false;
        }
      };

      inpDate.addEventListener('change', checkDuplicates);
      checkDuplicates();

      body.querySelector('#payForm').addEventListener('submit', (e) => {
        e.preventDefault();
        if (submitting) return;
        const amt = Number(body.querySelector('#payAmt').value);
        if (!Number.isFinite(amt) || amt <= 0 || amt > ev.balance) {
          toast(`Please enter a valid amount between 1 and ${fmtMoney(ev.balance)}.`);
          return;
        }
        const selectedDate = inpDate.value || todayStr;
        const sameDatePays = getPaymentsOnDate(c.id, selectedDate);
        const notDueYet = ev.nextDueDate && ev.nextDueDate > todayStr;
        if ((sameDatePays.length > 0 || notDueYet) && !confirmChk.checked) {
          toast('Please tick the confirmation box to record an additional payment.');
          return;
        }
        submitting = true;
        submitBtn.disabled = true;

        const payRecord = {
          id: uid('pay'),
          contractId: c.id,
          amount: amt,
          date: selectedDate,
          method: body.querySelector('#payMethod').value,
          note: body.querySelector('#payNote').value.trim(),
        };
        db.payments.unshift(payRecord);
        c.paidAmount += amt;
        if (c.paidAmount >= c.totalPayable) c.isDefaulter = false;
        logActivity('payment', 'Installment Payment Received', `${cus.name} — ${c.itemName} (${payRecord.method})`, amt, payRecord.date, { paymentId: payRecord.id });
        saveDB();
        renderAll();
        showReceiptModal(c, cus, payRecord);
        toast(`Payment of ${fmtMoney(amt)} recorded!`);
      });
    });
  }

  function showReceiptModal(c, cus, pay) {
    const newBal = Math.max(0, c.totalPayable - c.paidAmount);
    openModal('Payment Receipt — ' + (db.settings.bizName || 'Japan Kade'), `
      <div class="form-stack">
        <div style="text-align:center;border-bottom:1px dashed var(--border);padding-bottom:10px;">
          <h2 style="margin-bottom:2px;">${esc(db.settings.bizName || 'Japan Kade')}</h2>
          <small style="color:var(--text-muted)">${esc(db.settings.bizAddress || '')} · ${esc(db.settings.bizPhone || '')}</small>
        </div>
        <div class="stat-row"><span>Receipt ID</span><strong>${pay.id}</strong></div>
        <div class="stat-row"><span>Agreement Card Code</span><strong>${esc(c.agreementCode || '-')}</strong></div>
        <div class="stat-row"><span>Date</span><strong>${pay.date}</strong></div>
        <div class="stat-row"><span>Customer</span><strong>${esc(cus.name)} (${esc(cus.nic)})</strong></div>
        <div class="stat-row"><span>Item</span><strong>${esc(c.itemName)}</strong></div>
        <div class="stat-row"><span>Amount Paid (${pay.method})</span><strong style="color:var(--success);font-size:1.1rem;">${fmtMoney(pay.amount)}</strong></div>
        <div class="stat-row"><span>Remaining Balance</span><strong>${fmtMoney(newBal)}</strong></div>
        <div style="display:flex;gap:8px;margin-top:8px;">
          <button class="btn btn-primary" onclick="window.print()" style="flex:1;">🖨 Print Receipt</button>
          <button class="btn btn-outline" onclick="document.getElementById('modalCloseBtn').click()" style="flex:1;">Done</button>
        </div>
      </div>
    `);
  }

  function openContractDetails(contractId) {
    const c = db.contracts.find((x) => x.id === contractId);
    if (!c) return;
    const cus = getCustomer(c.customerId);
    const ev = evaluateContract(c);
    const pays = db.payments.filter((p) => p.contractId === contractId);
    openModal(`Contract Details — ${cus.name}`, `
      <div class="form-stack">
        <div class="calc-preview">
          <div>Card Code: <strong>${esc(c.agreementCode || '-')}</strong></div>
          <div>Item: <strong>${esc(c.itemName)}</strong></div>
          <div>Schedule: <strong>${esc(formatContractSchedule(c))}</strong></div>
          <div>Next Due Date: <strong>${ev.nextDueDate || '-'}</strong></div>
          <div>Status: <strong>${statusLabel(ev.status)}</strong></div>
          <div>Down Payment: <strong>${fmtMoney(c.downPayment)}</strong></div>
          <div>Total Payable: <strong>${fmtMoney(c.totalPayable)}</strong></div>
          <div>Balance: <strong>${fmtMoney(ev.balance)}</strong></div>
        </div>
        ${c.notes ? `<div style="padding:8px 12px;border-radius:8px;background:var(--surface-alt);border:1px solid var(--border);font-size:0.82rem;"><strong>Notes:</strong> ${esc(c.notes)}</div>` : ''}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <h4>Payment History (${pays.length})</h4>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-outline btn-xs" onclick="app.openEditContractModal('${c.id}')">✏ Edit Contract</button>
            ${ev.balance > 0 ? `<button type="button" class="btn btn-success btn-xs" onclick="app.openPaymentModal('${c.id}')">+ Record Pay</button>` : ''}
          </div>
        </div>
        ${pays.length ? `
          <table>
            <thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Note</th><th>Action</th></tr></thead>
            <tbody>${pays.map((p) => `<tr><td>${p.date}</td><td><strong>${fmtMoney(p.amount)}</strong></td><td>${p.method}</td><td>${esc(p.note)}</td><td><button class="btn btn-danger-outline btn-xs" onclick="app.deletePayment('${p.id}')">Void</button></td></tr>`).join('')}</tbody>
          </table>
        ` : '<p style="color:var(--text-muted);font-size:0.85rem;">No installment payments recorded yet.</p>'}
      </div>
    `);
  }

  function openEditContractModal(contractId) {
    const c = db.contracts.find((x) => x.id === contractId);
    if (!c) return;
    const cus = getCustomer(c.customerId);
    const isWeeklyInit = c.paymentFrequency === 'weekly';
    const initDayMonth = Number(c.dueDayOfMonth) || new Date(c.startDate + 'T00:00:00').getDate();
    const initDayWeek = Number.isInteger(Number(c.dueDayOfWeek)) ? Number(c.dueDayOfWeek) : new Date(c.startDate + 'T00:00:00').getDay();

    const dayOfMonthOptions = Array.from({ length: 31 }, (_, idx) => {
      const d = idx + 1;
      return `<option value="${d}" ${d === initDayMonth ? 'selected' : ''}>${formatOrdinal(d)} of every month</option>`;
    }).join('');
    const dayOfWeekOptions = WEEKDAY_NAMES.map((name, idx) =>
      `<option value="${idx}" ${idx === initDayWeek ? 'selected' : ''}>Every ${name}</option>`
    ).join('');

    openModal(`Edit Contract — ${cus.name}`, `
      <form id="editContractForm" class="form-stack">
        <div class="calc-preview">
          <div>Customer: <strong>${esc(cus.name)} (${esc(cus.nic)})</strong></div>
          <div>Item: <strong>${esc(c.itemName)}</strong></div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Agreement Card Code *</label>
            <input type="text" id="editCardCode" value="${esc(c.agreementCode || '')}" required placeholder="e.g. CARD-1006" />
          </div>
          <div class="form-group">
            <label>Payment Schedule</label>
            <select id="editFrequency">
              <option value="monthly" ${!isWeeklyInit ? 'selected' : ''}>Monthly</option>
              <option value="weekly" ${isWeeklyInit ? 'selected' : ''}>Weekly</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group" id="editMonthlyGroup" style="display:${isWeeklyInit ? 'none' : ''};">
            <label>Monthly Due Date</label>
            <select id="editDueMonthDay">${dayOfMonthOptions}</select>
          </div>
          <div class="form-group" id="editWeeklyGroup" style="display:${isWeeklyInit ? '' : 'none'};">
            <label>Weekly Due Day</label>
            <select id="editDueWeekDay">${dayOfWeekOptions}</select>
          </div>
          <div class="form-group">
            <label>Notes</label>
            <input type="text" id="editContractNotes" value="${esc(c.notes || '')}" placeholder="Optional contract remarks..." />
          </div>
        </div>
        <button type="submit" class="btn btn-primary">Save Contract Changes</button>
      </form>
    `, (body) => {
      const selFreq = body.querySelector('#editFrequency');
      const mGrp = body.querySelector('#editMonthlyGroup');
      const wGrp = body.querySelector('#editWeeklyGroup');
      selFreq.addEventListener('change', () => {
        const isWk = selFreq.value === 'weekly';
        mGrp.style.display = isWk ? 'none' : '';
        wGrp.style.display = isWk ? '' : 'none';
      });
      body.querySelector('#editContractForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const cardCode = body.querySelector('#editCardCode').value.trim().toUpperCase();
        if (db.contracts.some((x) => x.id !== c.id && String(x.agreementCode || '').toUpperCase() === cardCode)) {
          toast(`Agreement Card Code ${cardCode} is already in use!`);
          return;
        }
        const isWk = selFreq.value === 'weekly';
        c.agreementCode = cardCode;
        c.paymentFrequency = isWk ? 'weekly' : 'monthly';
        c.dueDayOfMonth = isWk ? null : Number(body.querySelector('#editDueMonthDay').value);
        c.dueDayOfWeek = isWk ? Number(body.querySelector('#editDueWeekDay').value) : null;
        c.notes = body.querySelector('#editContractNotes').value.trim();
        logActivity('sale', 'Contract Updated', `${cus.name} (${cardCode}) — ${formatContractSchedule(c)}`);
        saveDB();
        closeModal();
        renderAll();
        toast('Contract updated!');
      });
    });
  }

  // Export CSV for Daily Tracker (respects active filter tab & search)
  function exportDailyCSV() {
    const allEvaluated = db.contracts.map((c) => ({ c, ev: evaluateContract(c), cus: getCustomer(c.customerId), paidToday: hasPaidToday(c.id) }));
    const baseList = dailyFilter === 'paid_today'
      ? allEvaluated.filter((x) => x.paidToday)
      : allEvaluated.filter((x) => x.ev.status !== 'completed' && !x.paidToday);
    const q = searchQuery.toLowerCase();
    const list = baseList
      .filter((x) => {
        if (dailyFilter === 'all' || dailyFilter === 'paid_today') return true;
        if (dailyFilter === 'due_today') return x.ev.isDueToday;
        return x.ev.status === dailyFilter;
      })
      .filter((x) => !q || x.cus.name.toLowerCase().includes(q) || x.cus.nic.toLowerCase().includes(q) || x.c.itemName.toLowerCase().includes(q) || (x.c.agreementCode || '').toLowerCase().includes(q));

    const rows = [['Agreement Card Code', 'Customer', 'NIC', 'Phone', 'Address', 'Item', 'Schedule', 'Next Due', 'Days Overdue', 'Status', 'Installment', 'Balance']];
    list.forEach(({ c, ev, cus }) => {
      rows.push([
        c.agreementCode || '', cus.name, cus.nic, cus.phone, cus.address, c.itemName,
        formatContractSchedule(c), ev.nextDueDate || '-', ev.daysOverdue, statusLabel(ev.status),
        c.monthlyInstallment, ev.balance
      ]);
    });
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `japan-kade-daily-${dailyFilter}-${todayISO()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Exported ${list.length} records to CSV!`);
  }

  // Reports (Installment, Stock & System Log -> Excel .xls & Print/PDF)
  let currentReportPreview = 'installment';

  function getInstallmentReportData() {
    const filter = document.getElementById('repInstallmentFilter')?.value || 'all';
    return db.contracts
      .map((c) => ({ c, ev: evaluateContract(c), cus: getCustomer(c.customerId) }))
      .filter(({ c, ev }) => {
        if (filter === 'all') return true;
        if (filter === 'due_today') return ev.balance > 0 && ev.isDueToday && !hasPaidToday(c.id);
        if (filter === 'active') return ev.balance > 0;
        return ev.status === filter;
      });
  }

  function getStockReportData() {
    const filter = document.getElementById('repStockFilter')?.value || 'all';
    return db.items.filter((i) => {
      if (filter === 'low') return i.stock <= 2;
      if (filter === 'in_stock') return i.stock > 0;
      return true;
    });
  }

  function renderReports() {
    const instList = getInstallmentReportData();
    const totalPayable = instList.reduce((s, x) => s + x.c.totalPayable, 0);
    const totalBal = instList.reduce((s, x) => s + x.ev.balance, 0);
    const totalPaid = instList.reduce((s, x) => s + x.c.paidAmount, 0);

    document.getElementById('repInstallmentSummary').innerHTML = `
      <div>Contracts: <strong>${instList.length}</strong></div>
      <div>Total Payable: <strong>${fmtMoney(totalPayable)}</strong></div>
      <div>Total Paid: <strong style="color:var(--success)">${fmtMoney(totalPaid)}</strong></div>
      <div>Total Balance: <strong style="color:var(--danger)">${fmtMoney(totalBal)}</strong></div>
    `;

    const stockList = getStockReportData();
    const totalUnits = stockList.reduce((s, i) => s + i.stock, 0);
    const totalCost = stockList.reduce((s, i) => s + i.purchasePrice * i.stock, 0);
    const totalSell = stockList.reduce((s, i) => s + i.sellingPrice * i.stock, 0);

    document.getElementById('repStockSummary').innerHTML = `
      <div>Items / Units: <strong>${stockList.length} (${totalUnits} pcs)</strong></div>
      <div>Stock Cost Value: <strong>${fmtMoney(totalCost)}</strong></div>
      <div>Selling Value: <strong style="color:var(--primary)">${fmtMoney(totalSell)}</strong></div>
      <div>Est. Profit: <strong style="color:var(--success)">${fmtMoney(totalSell - totalCost)}</strong></div>
    `;

    const allLogs = getAllSystemLogsCombined();
    const adminLogs = allLogs.filter((l) => l.category === 'admin' || l.category === 'security').length;
    const payLogs = allLogs.filter((l) => l.category === 'payment').length;
    const sysSumEl = document.getElementById('repSysLogSummary');
    if (sysSumEl) {
      sysSumEl.innerHTML = `
        <div>Total Log Events: <strong>${allLogs.length}</strong></div>
        <div>Payments Logged: <strong style="color:var(--success)">${payLogs}</strong></div>
        <div>Admin &amp; Logins: <strong style="color:var(--danger)">${adminLogs}</strong></div>
        <div>Today's Events: <strong>${allLogs.filter((l) => l.date === todayISO()).length}</strong></div>
      `;
    }

    renderReportPreview();
  }

  function getAllSystemLogsCombined() {
    const base = Array.isArray(db.systemLogs) ? db.systemLogs.slice() : [];
    const authEntries = (cloudState.mode === 'cloud' && Array.isArray(cloudState.authLogs) ? cloudState.authLogs : []).map((a) => {
      const dt = new Date(a.created_at);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      const dateStr = Number.isNaN(y) ? todayISO() : `${y}-${m}-${d}`;
      const timeStr = Number.isNaN(dt.getTime()) ? '' : dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      return {
        id: a.id || uid('alog'),
        category: 'security',
        date: dateStr,
        time: timeStr,
        action: a.action,
        detail: `${a.actor_email || 'system'} — ${a.detail || ''}`,
        amount: null,
      };
    });
    return [...authEntries, ...base].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  function getFilteredSystemLogs(cat = 'all', date = '') {
    return getAllSystemLogsCombined().filter((l) => {
      if (date && l.date !== date) return false;
      if (cat === 'all') return true;
      if (cat === 'admin') return l.category === 'admin' || l.category === 'security';
      return l.category === cat;
    });
  }

  function exportSystemLogExcel(logs = getFilteredSystemLogs()) {
    const headers = ['Date', 'Time', 'Category', 'Action', 'Details', 'Amount'];
    const rows = logs.map((l) => [
      l.date, l.time || '', String(l.category || '').toUpperCase(), l.action, l.detail,
      l.amount !== null && l.amount !== undefined ? l.amount : '-'
    ]);
    downloadExcelReport(`japan-kade-system-log-${todayISO()}.xls`, 'System Log & Audit Report', headers, rows);
  }

  function exportSystemLogPdf(logs = getFilteredSystemLogs()) {
    const adminCnt = logs.filter((l) => l.category === 'admin' || l.category === 'security').length;
    const payAmt = logs.filter((l) => l.category === 'payment').reduce((s, l) => s + (Number(l.amount) || 0), 0);
    const headers = ['Date', 'Time', 'Category', 'Action', 'Details', 'Amount'];
    const rows = logs.map((l) => [
      l.date, l.time || '', String(l.category || '').toUpperCase(), l.action, l.detail,
      l.amount !== null && l.amount !== undefined ? fmtMoney(l.amount) : '-'
    ]);
    printPdfReport('System Log & Audit Report', [
      { label: 'Total Log Entries', value: String(logs.length) },
      { label: 'Admin & Security', value: String(adminCnt) },
      { label: 'Payments Logged', value: fmtMoney(payAmt) },
      { label: 'Report Date', value: todayISO() },
    ], headers, rows);
  }

  function openSystemLogReportModal() {
    let logCat = 'all';
    let logDate = '';
    openModal('🛡 System Log & Audit Report', `
      <div class="form-stack">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select id="sysLogCatFilter" class="input-sm">
              <option value="all">All Categories</option>
              <option value="payment">Payments</option>
              <option value="sale">Installment Sales</option>
              <option value="customer">Customers (NIC)</option>
              <option value="item">Inventory</option>
              <option value="admin">Admin Deletions &amp; Security</option>
            </select>
            <input type="date" id="sysLogDateFilter" class="input-sm" />
            <button type="button" class="btn btn-outline btn-xs" id="sysLogClearDate">All Dates</button>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-success btn-sm" id="sysLogExcelBtn">📊 Excel (.xls)</button>
            <button type="button" class="btn btn-primary btn-sm" id="sysLogPdfBtn">📄 Print / PDF</button>
          </div>
        </div>
        <div id="sysLogTableWrap" class="table-wrap" style="max-height:56vh;overflow-y:auto;"></div>
      </div>
    `, (body) => {
      const catSel = body.querySelector('#sysLogCatFilter');
      const dateInp = body.querySelector('#sysLogDateFilter');
      const wrap = body.querySelector('#sysLogTableWrap');

      const renderTable = () => {
        const logs = getFilteredSystemLogs(logCat, logDate);
        if (!logs.length) {
          wrap.innerHTML = `<div class="empty-state">No system log entries match this filter.</div>`;
          return;
        }
        wrap.innerHTML = `
          <table>
            <thead><tr><th>Date &amp; Time</th><th>Category</th><th>Action</th><th>Details</th><th>Amount</th></tr></thead>
            <tbody>
              ${logs.map((l) => `
                <tr>
                  <td style="white-space:nowrap;"><strong>${esc(l.date)}</strong><br><small style="color:var(--text-muted)">${esc(l.time || '')}</small></td>
                  <td><span class="badge ${l.category === 'admin' || l.category === 'security' ? 'badge-over_90' : (l.category === 'payment' ? 'badge-on_time' : 'badge-neutral')}">${esc(String(l.category || 'log').toUpperCase())}</span></td>
                  <td><strong>${esc(l.action)}</strong></td>
                  <td>${esc(l.detail)}</td>
                  <td style="white-space:nowrap;">${l.amount !== null && l.amount !== undefined ? `<strong style="color:var(--success)">${fmtMoney(l.amount)}</strong>` : '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      };

      catSel.addEventListener('change', () => { logCat = catSel.value; renderTable(); });
      dateInp.addEventListener('change', () => { logDate = dateInp.value; renderTable(); });
      body.querySelector('#sysLogClearDate').addEventListener('click', () => { logDate = ''; dateInp.value = ''; renderTable(); });
      body.querySelector('#sysLogExcelBtn').addEventListener('click', () => exportSystemLogExcel(getFilteredSystemLogs(logCat, logDate)));
      body.querySelector('#sysLogPdfBtn').addEventListener('click', () => exportSystemLogPdf(getFilteredSystemLogs(logCat, logDate)));
      renderTable();
    }, true);
  }

  function renderReportPreview() {
    const titleEl = document.getElementById('repPreviewTitle');
    const tableEl = document.getElementById('repPreviewTable');
    document.getElementById('previewInstBtn')?.classList.toggle('active-preview-btn', currentReportPreview === 'installment');
    document.getElementById('previewStockBtn')?.classList.toggle('active-preview-btn', currentReportPreview === 'stock');
    document.getElementById('previewSysLogBtn')?.classList.toggle('active-preview-btn', currentReportPreview === 'syslog');

    if (currentReportPreview === 'installment') {
      const list = getInstallmentReportData();
      titleEl.textContent = `Installment Loan Report Preview (${list.length} records)`;
      tableEl.innerHTML = list.length ? `
        <table>
          <thead><tr><th>Card Code</th><th>Customer</th><th>NIC</th><th>Item</th><th>Rate</th><th>Total Payable</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead>
          <tbody>
            ${list.map(({ c, ev, cus }) => `
              <tr>
                <td><span class="code-pill">${esc(c.agreementCode || '-')}</span></td>
                <td><strong>${esc(cus.name)}</strong></td>
                <td>${esc(cus.nic)}</td>
                <td>${esc(c.itemName)}</td>
                <td>${c.interestRate}% / ${c.months}m</td>
                <td>${fmtMoney(c.totalPayable)}</td>
                <td style="color:var(--success)">${fmtMoney(c.paidAmount)}</td>
                <td><strong>${fmtMoney(ev.balance)}</strong></td>
                <td><span class="badge ${STATUS_META[ev.status].badge}">${statusLabel(ev.status)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<div class="empty-state">No installment records match this filter.</div>';
    } else if (currentReportPreview === 'stock') {
      const list = getStockReportData();
      titleEl.textContent = `Electric Items Stock Report Preview (${list.length} items)`;
      tableEl.innerHTML = list.length ? `
        <table>
          <thead><tr><th>Tracking Code</th><th>Item Name</th><th>Category</th><th>Purchase</th><th>Selling</th><th>Profit/Unit</th><th>Stock</th><th>Stock Cost</th></tr></thead>
          <tbody>
            ${list.map((i) => `
              <tr>
                <td><span class="code-pill code-pill-teal">${esc(i.trackingCode || '-')}</span></td>
                <td><strong>${esc(i.name)}</strong></td>
                <td>${esc(i.category)}</td>
                <td>${fmtMoney(i.purchasePrice)}</td>
                <td>${fmtMoney(i.sellingPrice)}</td>
                <td style="color:var(--success)">+${fmtMoney(i.sellingPrice - i.purchasePrice)}</td>
                <td><strong>${i.stock} pcs</strong></td>
                <td>${fmtMoney(i.purchasePrice * i.stock)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<div class="empty-state">No stock items match this filter.</div>';
    } else {
      const logs = getFilteredSystemLogs();
      titleEl.textContent = `System Log & Audit Report Preview (${logs.length} events)`;
      tableEl.innerHTML = logs.length ? `
        <table>
          <thead><tr><th>Date &amp; Time</th><th>Category</th><th>Action</th><th>Details</th><th>Amount</th></tr></thead>
          <tbody>
            ${logs.map((l) => `
              <tr>
                <td style="white-space:nowrap;"><strong>${esc(l.date)}</strong> <small style="color:var(--text-muted)">${esc(l.time || '')}</small></td>
                <td><span class="badge ${l.category === 'admin' || l.category === 'security' ? 'badge-over_90' : (l.category === 'payment' ? 'badge-on_time' : 'badge-neutral')}">${esc(String(l.category || 'log').toUpperCase())}</span></td>
                <td><strong>${esc(l.action)}</strong></td>
                <td>${esc(l.detail)}</td>
                <td>${l.amount !== null && l.amount !== undefined ? `<strong style="color:var(--success)">${fmtMoney(l.amount)}</strong>` : '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<div class="empty-state">No system log events recorded yet.</div>';
    }
  }

  function downloadExcelReport(filename, title, headers, rows) {
    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8"></head>
      <body>
        <h2>${esc(db.settings.bizName || 'Japan Kade')} — ${esc(title)}</h2>
        <p>Generated on: ${todayISO()}</p>
        <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:12px;">
          <thead>
            <tr style="background:#0f2421;color:#ffffff;font-weight:bold;">
              ${headers.map((h) => `<th>${esc(h)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </body></html>
    `;
    const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Excel report downloaded: ${filename}`);
  }

  function printPdfReport(title, summaryItems, headers, rows) {
    const win = window.open('', '_blank', 'width=980,height=720');
    if (!win) {
      toast('Please allow popups to export PDF report.');
      return;
    }
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <title>${esc(title)} — ${esc(db.settings.bizName || 'Japan Kade')}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 28px; color: #0f172a; }
          .hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #10b981; padding-bottom: 12px; margin-bottom: 18px; }
          .hdr h1 { margin: 0; font-size: 22px; color: #0f2421; }
          .hdr p { margin: 4px 0 0; color: #64748b; font-size: 13px; }
          .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
          .sum-box { background: #f7faf9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; }
          .sum-box small { color: #64748b; display: block; font-size: 11px; }
          .sum-box strong { font-size: 15px; color: #0f172a; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background: #0f2421; color: #fff; text-align: left; padding: 8px; }
          td { border-bottom: 1px solid #e2e8f0; padding: 7px 8px; }
          tr:nth-child(even) td { background: #f8fafc; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="hdr">
          <div>
            <h1>${esc(db.settings.bizName || 'Japan Kade')} — ${esc(title)}</h1>
            <p>${esc(db.settings.bizAddress || '')} · ${esc(db.settings.bizPhone || '')}</p>
          </div>
          <div style="text-align:right;font-size:12px;color:#475569;">
            <strong>Report Date:</strong> ${todayISO()}<br/>
            <strong>Records:</strong> ${rows.length}
          </div>
        </div>
        <div class="summary">
          ${summaryItems.map((s) => `<div class="sum-box"><small>${esc(s.label)}</small><strong>${esc(s.value)}</strong></div>`).join('')}
        </div>
        <table>
          <thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
          <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
        <script>window.onload = () => { window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  }

  // Event Listeners
  function bindEvents() {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.view));
    });

    document.getElementById('openSidebarBtn').addEventListener('click', () => document.getElementById('sidebar').classList.add('open'));
    document.getElementById('closeSidebarBtn').addEventListener('click', () => document.getElementById('sidebar').classList.remove('open'));
    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    document.getElementById('modalBackdrop').addEventListener('click', (e) => { if (e.target.id === 'modalBackdrop') closeModal(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.getElementById('modalBackdrop').classList.contains('open')) closeModal();
    });

    const searchInp = document.getElementById('globalSearch');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    searchInp.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      if (clearSearchBtn) clearSearchBtn.style.display = searchQuery ? 'grid' : 'none';
      renderAll();
    });
    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', () => {
        searchInp.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        renderAll();
      });
    }

    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      db.settings.theme = db.settings.theme === 'dark' ? 'light' : 'dark';
      saveDB();
      applyTheme();
    });

    document.getElementById('langToggleBtn').addEventListener('click', () => {
      db.settings.lang = db.settings.lang === 'si' ? 'en' : 'si';
      saveDB();
      renderAll();
    });

    document.getElementById('systemLogReportBtn').addEventListener('click', openSystemLogReportModal);

    document.getElementById('quickSaleBtn').addEventListener('click', openNewInstallmentModal);
    document.getElementById('addInstallmentBtn').addEventListener('click', openNewInstallmentModal);
    document.getElementById('addItemBtn').addEventListener('click', () => openItemModal(null));
    document.getElementById('addCustomerBtn').addEventListener('click', () => openCustomerModal(null));

    document.querySelectorAll('#dailyFilterTabs .filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#dailyFilterTabs .filter-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        dailyFilter = tab.dataset.status;
        renderDailyTracker();
      });
    });

    document.getElementById('installmentStatusFilter').addEventListener('change', renderInstallments);
    document.getElementById('inventoryCategoryFilter').addEventListener('change', renderInventory);
    document.getElementById('exportDailyCsvBtn').addEventListener('click', exportDailyCSV);

    document.getElementById('repInstallmentFilter').addEventListener('change', () => { currentReportPreview = 'installment'; renderReports(); });
    document.getElementById('repStockFilter').addEventListener('change', () => { currentReportPreview = 'stock'; renderReports(); });
    document.getElementById('previewInstBtn').addEventListener('click', () => { currentReportPreview = 'installment'; renderReportPreview(); });
    document.getElementById('previewStockBtn').addEventListener('click', () => { currentReportPreview = 'stock'; renderReportPreview(); });
    document.getElementById('previewSysLogBtn')?.addEventListener('click', () => { currentReportPreview = 'syslog'; renderReportPreview(); });

    document.getElementById('exportInstExcelBtn').addEventListener('click', () => {
      const list = getInstallmentReportData();
      const headers = ['Card Code', 'Start Date', 'Customer', 'NIC', 'Phone', 'Item', 'Tracking Code', 'Rate %', 'Months', 'Total Payable', 'Paid', 'Balance', 'Overdue Days', 'Status'];
      const rows = list.map(({ c, ev, cus }) => [
        c.agreementCode || '-', c.startDate, cus.name, cus.nic, cus.phone, c.itemName, c.itemTrackingCode || '-',
        c.interestRate, c.months, c.totalPayable, c.paidAmount, ev.balance, ev.daysOverdue, statusLabel(ev.status)
      ]);
      downloadExcelReport(`japan-kade-installments-${todayISO()}.xls`, 'Installment Loan Report', headers, rows);
    });

    document.getElementById('exportInstPdfBtn').addEventListener('click', () => {
      const list = getInstallmentReportData();
      const totalPayable = list.reduce((s, x) => s + x.c.totalPayable, 0);
      const totalPaid = list.reduce((s, x) => s + x.c.paidAmount, 0);
      const totalBal = list.reduce((s, x) => s + x.ev.balance, 0);
      const headers = ['Card Code', 'Customer', 'NIC', 'Item', 'Rate', 'Total', 'Paid', 'Balance', 'Status'];
      const rows = list.map(({ c, ev, cus }) => [
        c.agreementCode || '-', cus.name, cus.nic, c.itemName, `${c.interestRate}% / ${c.months}m`,
        fmtMoney(c.totalPayable), fmtMoney(c.paidAmount), fmtMoney(ev.balance), statusLabel(ev.status)
      ]);
      printPdfReport('Installment Loan Report', [
        { label: 'Contracts', value: String(list.length) },
        { label: 'Total Payable', value: fmtMoney(totalPayable) },
        { label: 'Total Paid', value: fmtMoney(totalPaid) },
        { label: 'Total Balance', value: fmtMoney(totalBal) },
      ], headers, rows);
    });

    document.getElementById('exportStockExcelBtn').addEventListener('click', () => {
      const list = getStockReportData();
      const headers = ['Tracking Code', 'Item Name', 'Category', 'Purchase Price', 'Selling Price', 'Profit/Unit', 'Stock Qty', 'Total Stock Cost', 'Total Selling Value', 'Warranty (Months)'];
      const rows = list.map((i) => [
        i.trackingCode || '-', i.name, i.category, i.purchasePrice, i.sellingPrice, i.sellingPrice - i.purchasePrice,
        i.stock, i.purchasePrice * i.stock, i.sellingPrice * i.stock, i.warrantyMonths || 0
      ]);
      downloadExcelReport(`japan-kade-stock-${todayISO()}.xls`, 'Electric Items Stock Report', headers, rows);
    });

    document.getElementById('exportStockPdfBtn').addEventListener('click', () => {
      const list = getStockReportData();
      const totalUnits = list.reduce((s, i) => s + i.stock, 0);
      const totalCost = list.reduce((s, i) => s + i.purchasePrice * i.stock, 0);
      const totalSell = list.reduce((s, i) => s + i.sellingPrice * i.stock, 0);
      const headers = ['Tracking Code', 'Item Name', 'Category', 'Purchase', 'Selling', 'Profit/Unit', 'Stock', 'Stock Cost'];
      const rows = list.map((i) => [
        i.trackingCode || '-', i.name, i.category, fmtMoney(i.purchasePrice), fmtMoney(i.sellingPrice),
        fmtMoney(i.sellingPrice - i.purchasePrice), `${i.stock} pcs`, fmtMoney(i.purchasePrice * i.stock)
      ]);
      printPdfReport('Electric Items Stock Report', [
        { label: 'Total Items / Units', value: `${list.length} (${totalUnits} pcs)` },
        { label: 'Stock Cost Value', value: fmtMoney(totalCost) },
        { label: 'Selling Value', value: fmtMoney(totalSell) },
        { label: 'Expected Profit', value: fmtMoney(totalSell - totalCost) },
      ], headers, rows);
    });

    document.getElementById('exportSysLogExcelBtn').addEventListener('click', () => exportSystemLogExcel(getFilteredSystemLogs()));
    document.getElementById('exportSysLogPdfBtn').addEventListener('click', () => exportSystemLogPdf(getFilteredSystemLogs()));

    document.getElementById('activityDateFilter').addEventListener('change', (e) => {
      activityDateFilter = e.target.value;
      renderActivities();
    });
    document.getElementById('activityTodayBtn').addEventListener('click', () => {
      activityDateFilter = todayISO();
      renderActivities();
    });
    document.getElementById('activityAllDatesBtn').addEventListener('click', () => {
      activityDateFilter = '';
      renderActivities();
    });
    document.querySelectorAll('#activityTypeTabs .filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#activityTypeTabs .filter-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        activityTypeFilter = tab.dataset.type;
        renderActivities();
      });
    });

    document.getElementById('settingsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      db.settings.bizName = document.getElementById('setBizName').value.trim() || 'Japan Kade';
      db.settings.bizAddress = document.getElementById('setBizAddress').value.trim();
      db.settings.bizPhone = document.getElementById('setBizPhone').value.trim();
      db.settings.defaultRate = Number(document.getElementById('setDefaultRate').value);
      db.settings.currency = document.getElementById('setCurrency').value.trim() || 'Rs.';
      saveDB();
      renderAll();
      toast('Settings saved!');
    });

    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      requireAdminPassword(
        'Download Full Backup',
        'Enter your Admin Password to download a full backup (.json) of Japan Kade.',
        '',
        () => triggerBackupDownload('manual'),
        'Verify & Download',
        'btn-primary'
      );
    });

    document.getElementById('importJsonBtn').addEventListener('click', openRestoreBackupModal);

    document.getElementById('autoBackupToggle')?.addEventListener('change', (e) => {
      db.settings.autoBackupEnabled = e.target.checked;
      saveDB();
      renderSettings();
      toast(e.target.checked ? 'Automatic daily backup enabled!' : 'Automatic daily backup paused.');
      if (e.target.checked) checkDailyAutoBackup();
    });

    document.getElementById('dismissDemoBtn')?.addEventListener('click', () => {
      if (!isCloudAdmin()) {
        toast('Only Admin can clear demo data.');
        return;
      }
      clearDemoDataIfNeeded();
      saveDB({ replaceAll: true, force: true });
      renderAll();
      toast('Sample demo data cleared.');
    });

    document.getElementById('loadDemoBtn').addEventListener('click', () => {
      if (!isCloudAdmin()) {
        toast('Only Admin can load sample demo data.');
        return;
      }
      if (confirm('Load sample demo data? This will replace current records.')) {
        const prevPwd = String(db.settings?.adminPassword || '1234');
        const prevAuto = db.settings?.autoBackupEnabled !== false;
        const prevAutoDate = db.settings?.lastAutoBackupDate || '';
        db = createDemoData();
        db.settings.adminPassword = prevPwd;
        db.settings.autoBackupEnabled = prevAuto;
        db.settings.lastAutoBackupDate = prevAutoDate;
        saveDB({ replaceAll: true, force: true });
        renderAll();
        toast('Demo data loaded!');
      }
    });

    document.getElementById('clearAllDataBtn').addEventListener('click', () => {
      requireAdminPassword(
        'Reset All Data',
        'This will permanently delete ALL customers, items, contracts, and payments. Enter Admin Password to continue.',
        '',
        () => {
          logSystem('admin', 'All Data Reset by Admin', 'Cleared customers, items, contracts & payments');
          db = {
            settings: db.settings,
            items: [],
            customers: [],
            contracts: [],
            payments: [],
            activities: [],
            systemLogs: db.systemLogs || [],
          };
          saveDB({ replaceAll: true, force: true });
          renderAll();
          toast('All data cleared.');
        }
      );
    });

    document.getElementById('adminPasswordForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const cur = document.getElementById('curAdminPwd').value;
      const nw = document.getElementById('newAdminPwd').value;
      const cf = document.getElementById('confirmAdminPwd').value;
      const actual = String(db.settings?.adminPassword || '1234');
      if (cur !== actual) {
        toast('Current Local PIN is incorrect!');
        return;
      }
      if (nw !== cf) {
        toast('New PINs do not match!');
        return;
      }
      db.settings.adminPassword = nw;
      logSystem('security', 'Local PIN Changed', 'Updated local offline security PIN');
      saveDB();
      document.getElementById('adminPasswordForm').reset();
      toast('Local Security PIN updated!');
    });

    // Orbis Cashflow Auth & Quick PIN Event Bindings
    document.getElementById('btnOrbisLang')?.addEventListener('click', toggleOrbisLang);

    document.getElementById('toggleLoginPwdBtn')?.addEventListener('click', () => {
      const inp = document.getElementById('loginPassword');
      const btn = document.getElementById('toggleLoginPwdBtn');
      if (!inp) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      if (btn) btn.textContent = show ? 'Hide' : 'Show';
    });

    document.getElementById('toggleSetupPwdBtn')?.addEventListener('click', () => {
      const inp = document.getElementById('setupPassword');
      const btn = document.getElementById('toggleSetupPwdBtn');
      if (!inp) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      if (btn) btn.textContent = show ? 'Hide' : 'Show';
    });

    document.getElementById('btnOrbisToSignup')?.addEventListener('click', () => {
      showAuthOverlay('authSignupForm');
      setTimeout(() => document.getElementById('setupName')?.focus(), 80);
    });

    document.getElementById('btnOrbisToLogin')?.addEventListener('click', () => {
      if (!cloudState.initialized) return;
      showAuthOverlay('authLoginForm');
      setTimeout(() => document.getElementById('loginEmail')?.focus(), 80);
    });

    document.getElementById('btnSwitchToPin')?.addEventListener('click', () => {
      showAuthOverlay('formOrbisPin');
      setTimeout(() => document.getElementById('orbisPinInput')?.focus(), 80);
    });

    document.getElementById('btnOrbisPinToEmail')?.addEventListener('click', () => {
      sessionStorage.removeItem('japan_kade_pin_locked');
      showAuthOverlay('authLoginForm', 'Sign in with Email & Password');
      setTimeout(() => document.getElementById('loginEmail')?.focus(), 80);
    });

    document.getElementById('authSignupForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('authSetupError');
      const okEl = document.getElementById('authSetupSuccess');
      const btn = document.getElementById('setupSubmitBtn');
      errEl.style.display = 'none';
      if (okEl) okEl.style.display = 'none';

      const name = document.getElementById('setupName').value.trim();
      const email = document.getElementById('setupEmail').value.trim();
      const password = document.getElementById('setupPassword').value;

      btn.disabled = true;
      const isFirstSetup = !cloudState.initialized;
      btn.textContent = isFirstSetup ? 'Creating Admin Account...' : 'Submitting Account Request...';
      try {
        if (isFirstSetup) {
          const res = await apiFetch('/api/auth/setup', {
            method: 'POST',
            body: JSON.stringify({ name, email, password }),
          });
          setAuthToken(res.token, true);
          cloudState.initialized = true;
          await enterCloudSession();
          toast(`Welcome, ${res.user.name}! Cloud Admin account created.`);
        } else {
          const res = await apiFetch('/api/auth/register-request', {
            method: 'POST',
            body: JSON.stringify({ name, email, password }),
          });
          document.getElementById('authSignupForm').reset();
          if (okEl) {
            okEl.textContent = res.message || 'Account request created! Ask your Shop Admin to approve it in Settings.';
            okEl.style.display = 'block';
          }
        }
      } catch (err) {
        errEl.textContent = err.message || 'Could not complete signup.';
        errEl.style.display = 'block';
      } finally {
        btn.disabled = false;
        btn.textContent = orbisLang === 'si' ? 'ගිණුම සාදන්න' : 'Create Account';
      }
    });

    document.getElementById('authLoginForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('authLoginError');
      const btn = document.getElementById('loginSubmitBtn');
      errEl.style.display = 'none';

      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;
      const remember = document.getElementById('loginRemember')?.checked !== false;

      btn.disabled = true;
      btn.textContent = 'Signing in...';
      try {
        const res = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        sessionStorage.removeItem('japan_kade_pin_locked');
        setAuthToken(res.token, remember);
        document.getElementById('loginPassword').value = '';
        await enterCloudSession();
        toast(`Signed in as ${res.user.name}`);
      } catch (err) {
        errEl.textContent = err.message || 'Invalid email or password.';
        errEl.style.display = 'block';
      } finally {
        btn.disabled = false;
        btn.textContent = orbisLang === 'si' ? 'පිවිසෙන්න' : 'Sign in';
      }
    });

    document.getElementById('formOrbisPin')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('authPinError');
      const pinInp = document.getElementById('orbisPinInput');
      const btn = document.getElementById('pinSubmitBtn');
      errEl.style.display = 'none';
      const userId = cloudState.user?.id || cloudState.lockedUserId;
      if (!userId || !getAuthToken()) {
        showAuthOverlay('authLoginForm', 'Session expired — sign in with Email', true);
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Unlocking...';
      try {
        const ok = await verifyStoredQuickPin(userId, pinInp.value.trim());
        if (!ok) {
          errEl.textContent = 'Incorrect Quick PIN. Try again or use Email & Password.';
          errEl.style.display = 'block';
          pinInp.value = '';
          return;
        }
        sessionStorage.removeItem('japan_kade_pin_locked');
        pinInp.value = '';
        await enterCloudSession();
        toast(`Unlocked workspace (${cloudState.user?.name || 'User'})`);
      } catch (err) {
        if (err.status === 401) {
          handleSessionExpired('Session expired. Please sign in with Email.');
        } else {
          errEl.textContent = err.message || 'Could not unlock.';
          errEl.style.display = 'block';
        }
      } finally {
        btn.disabled = false;
        btn.textContent = 'Unlock Workspace →';
      }
    });

    document.getElementById('authRetryBtn')?.addEventListener('click', () => initializeAuthAndBoot());
    document.getElementById('authUseOfflineBtn')?.addEventListener('click', enterOfflineMode);
    document.getElementById('authOfflineBypassBtn')?.addEventListener('click', enterOfflineMode);

    document.getElementById('authSaveCloudUrlBtn')?.addEventListener('click', () => {
      const inp = document.getElementById('authCloudUrlInput');
      if (inp) setStoredCloudUrl(inp.value);
      initializeAuthAndBoot();
    });

    document.getElementById('sidebarLogoutBtn')?.addEventListener('click', signOutCloud);
    document.getElementById('settingsSignOutBtn')?.addEventListener('click', () => {
      if (cloudState.mode === 'cloud') signOutCloud();
      else initializeAuthAndBoot();
    });

    document.getElementById('lockScreenBtn')?.addEventListener('click', lockWorkspaceWithQuickPin);
    document.getElementById('settingsLockNowBtn')?.addEventListener('click', lockWorkspaceWithQuickPin);

    document.getElementById('reminderSettingsForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      db.settings.reminderTime = document.getElementById('setReminderTime')?.value || '09:00';
      db.settings.idleLockMinutes = Number(document.getElementById('setIdleLockMinutes')?.value ?? 5);
      saveDB();
      resetIdleTimer();
      renderSettings();
      toast('Reminder & idle lock settings saved!');
    });

    document.getElementById('btnEnableBrowserNotify')?.addEventListener('click', async () => {
      if (typeof Notification === 'undefined') {
        toast('Browser notifications are not supported in this browser.');
        return;
      }
      const res = await Notification.requestPermission();
      renderSettings();
      toast(res === 'granted' ? 'Browser collection alerts enabled!' : `Notification permission: ${res}`);
    });

    document.getElementById('btnTestReminderAlert')?.addEventListener('click', () => {
      sendDailyCollectionNotification(true);
    });

    document.getElementById('formSetQuickPin')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (cloudState.mode !== 'cloud' || !cloudState.user) return;
      const pin = document.getElementById('secQuickPin').value.trim();
      if (!/^\d{4,6}$/.test(pin)) {
        toast('Quick PIN must be 4 to 6 digits (numbers only).');
        return;
      }
      await saveStoredQuickPin(cloudState.user.id, pin);
      document.getElementById('formSetQuickPin').reset();
      renderCloudAndAccessSettings();
      toast('Quick PIN saved for this device!');
    });

    document.getElementById('btnClearQuickPin')?.addEventListener('click', () => {
      if (!cloudState.user) return;
      clearStoredQuickPin(cloudState.user.id);
      sessionStorage.removeItem('japan_kade_pin_locked');
      renderCloudAndAccessSettings();
      toast('Quick PIN removed from this device.');
    });

    document.getElementById('cloudSyncPill')?.addEventListener('click', () => {
      if (currentView === 'settings' && cloudState.mode === 'cloud') manualSyncNow();
      else navigate('settings');
    });

    document.getElementById('manualSyncNowBtn')?.addEventListener('click', manualSyncNow);
    document.getElementById('pullFromCloudBtn')?.addEventListener('click', manualSyncNow);
    document.getElementById('pushLocalToCloudBtn')?.addEventListener('click', pushLocalBackupDataToCloud);
    document.getElementById('saveCloudSnapshotBtn')?.addEventListener('click', async () => {
      if (cloudState.mode !== 'cloud') return;
      try {
        await syncQueue;
        const res = await apiFetch('/api/backups', {
          method: 'POST',
          body: JSON.stringify({ date: todayISO() }),
        });
        cloudState.cloudBackups = res.cloudBackups || [];
        renderCloudAndAccessSettings();
        toast('Cloud daily snapshot saved to Cloudflare D1!');
      } catch (err) {
        toast(err.message || 'Could not save cloud snapshot.');
      }
    });

    document.getElementById('userPasswordForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (cloudState.mode !== 'cloud') return;
      const curPwd = document.getElementById('curUserPwd').value;
      const newPwd = document.getElementById('newUserPwd').value;
      const confPwd = document.getElementById('confirmUserPwd').value;
      if (newPwd !== confPwd) {
        toast('New passwords do not match!');
        return;
      }
      try {
        await apiFetch('/api/auth/change-password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword: curPwd, newPassword: newPwd }),
        });
        document.getElementById('userPasswordForm').reset();
        await loadCloudUsersAndLogs();
        renderCloudAndAccessSettings();
        toast('Login password updated securely!');
      } catch (err) {
        toast(err.message || 'Could not update password.');
      }
    });

    document.getElementById('addUserBtn')?.addEventListener('click', openAddUserModal);
    document.getElementById('openFullAuditLogsBtn')?.addEventListener('click', openSystemLogReportModal);

    document.getElementById('cloudUrlSettingsForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = document.getElementById('setCloudApiUrl');
      const nextUrl = setStoredCloudUrl(inp?.value || DEFAULT_CLOUD_URL);
      try {
        const res = await apiFetch('/api/health');
        toast(`Connected to ${res.service} (${res.database}) at ${nextUrl}`);
        if (cloudState.mode === 'offline') initializeAuthAndBoot();
      } catch (err) {
        toast(`Saved URL, but connection check failed: ${err.message}`);
      }
    });

    ['mousemove', 'mousedown', 'keydown', 'touchstart'].forEach((evt) => {
      document.addEventListener(evt, resetIdleTimer, { passive: true });
    });
  }

  // Orbis Bilingual Helper & Quick PIN Helpers
  let orbisLang = 'en';
  const ORBIS_STRINGS = {
    en: {
      langBtn: '🌐 සිංහල',
      loginHeroTitle: 'WELCOME BACK',
      loginHeroSub: 'YOUR INSTALLMENT WORKSPACE, IN ONE PLACE',
      signupHeroTitle: 'HELLO, FRIEND',
      signupHeroSub: 'CREATE YOUR ACCOUNT',
      pinHeroTitle: 'QUICK UNLOCK',
      pinHeroSub: 'ENTER YOUR WORKSPACE PIN',
      signInTitle: 'Sign in',
      signInSub: 'Sign in to your Japan Kade cloud workspace',
      signInBtn: 'Sign in',
      keepSignedIn: 'Keep me signed in',
      newUserPrompt: 'New user?',
      createAccountLink: 'Create Account',
      createAccountTitle: 'Create Account',
      createAccountBtn: 'Create Account',
      haveAccountPrompt: 'Already have an account?',
      signInLink: 'Sign in',
    },
    si: {
      langBtn: '🌐 English',
      loginHeroTitle: 'ආයුබෝවන්',
      loginHeroSub: 'ඔබේ වාරික සහ විදුලි බඩු ව්‍යාපාර පද්ධතිය',
      signupHeroTitle: 'සාදරයෙන් පිළිගනිමු',
      signupHeroSub: 'නව ගිණුමක් සාදන්න',
      pinHeroTitle: 'ඉක්මන් පිවිසුම',
      pinHeroSub: 'ඔබේ රහස් PIN අංකය ඇතුළත් කරන්න',
      signInTitle: 'පිවිසෙන්න',
      signInSub: 'ඔබේ Japan Kade Cloud ගිණුමට පිවිසෙන්න',
      signInBtn: 'පිවිසෙන්න',
      keepSignedIn: 'මෙම උපාංගයේ පිවිසී සිටින්න',
      newUserPrompt: 'නව පරිශීලකයෙක්ද?',
      createAccountLink: 'ගිණුමක් සාදන්න',
      createAccountTitle: 'නව ගිණුමක්',
      createAccountBtn: 'ගිණුම සාදන්න',
      haveAccountPrompt: 'දැනටමත් ගිණුමක් තිබේද?',
      signInLink: 'පිවිසෙන්න',
    },
  };

  function applyOrbisLanguage(activePanel = null) {
    const dict = ORBIS_STRINGS[orbisLang] || ORBIS_STRINGS.en;
    const btn = document.getElementById('btnOrbisLang');
    if (btn) btn.textContent = dict.langBtn;
    document.querySelectorAll('[data-auth-i18n]').forEach((el) => {
      const k = el.getAttribute('data-auth-i18n');
      if (dict[k]) el.textContent = dict[k];
    });
    const card = document.getElementById('orbisCard');
    const isSignup = activePanel ? activePanel === 'authSignupForm' : card?.classList.contains('mode-signup');
    const isPin = activePanel === 'formOrbisPin';
    const titleEl = document.getElementById('orbisHeroTitle');
    const subEl = document.getElementById('orbisHeroSub');
    if (titleEl && subEl) {
      if (isPin) {
        titleEl.textContent = dict.pinHeroTitle;
        subEl.textContent = dict.pinHeroSub;
      } else if (isSignup) {
        titleEl.textContent = dict.signupHeroTitle;
        subEl.textContent = dict.signupHeroSub;
      } else {
        titleEl.textContent = dict.loginHeroTitle;
        subEl.textContent = dict.loginHeroSub;
      }
    }
  }

  function toggleOrbisLang() {
    orbisLang = orbisLang === 'en' ? 'si' : 'en';
    applyOrbisLanguage();
  }

  function quickPinStorageKey(userId) {
    return `japan_kade_quick_pin_${userId}`;
  }

  function hasStoredQuickPin(userId) {
    if (!userId) return false;
    try { return Boolean(localStorage.getItem(quickPinStorageKey(userId))); } catch { return false; }
  }

  async function sha256HexClient(str) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function saveStoredQuickPin(userId, pin) {
    const saltBytes = crypto.getRandomValues(new Uint8Array(8));
    const salt = Array.from(saltBytes).map((b) => b.toString(16).padStart(2, '0')).join('');
    const hash = await sha256HexClient(`${salt}:${userId}:${pin}`);
    localStorage.setItem(quickPinStorageKey(userId), JSON.stringify({ salt, hash }));
  }

  function clearStoredQuickPin(userId) {
    localStorage.removeItem(quickPinStorageKey(userId));
  }

  async function verifyStoredQuickPin(userId, pin) {
    const raw = localStorage.getItem(quickPinStorageKey(userId));
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    const actual = await sha256HexClient(`${parsed.salt}:${userId}:${pin}`);
    return actual === parsed.hash;
  }

  let idleLockTimerId = null;
  function resetIdleTimer() {
    if (idleLockTimerId) clearTimeout(idleLockTimerId);
    if (cloudState.mode !== 'cloud' || !cloudState.user) return;
    if (document.body.classList.contains('auth-locked')) return;
    const mins = Number(db.settings?.idleLockMinutes ?? 5);
    if (!mins || mins <= 0) return;
    if (!hasStoredQuickPin(cloudState.user.id)) return;
    idleLockTimerId = setTimeout(() => {
      lockWorkspaceWithQuickPin(true);
    }, mins * 60 * 1000);
  }

  function lockWorkspaceWithQuickPin(isIdle = false) {
    if (cloudState.mode !== 'cloud' || !cloudState.user) return;
    if (!hasStoredQuickPin(cloudState.user.id)) {
      toast('Set a 4–6 digit Quick PIN in Account & Security first.');
      return;
    }
    cloudState.lockedUserId = cloudState.user.id;
    sessionStorage.setItem('japan_kade_pin_locked', '1');
    const caption = document.getElementById('pinUserCaption');
    if (caption) caption.textContent = `Locked for ${cloudState.user.name} (${cloudState.user.email})`;
    showAuthOverlay('formOrbisPin', isIdle ? 'Auto-locked after idle timeout' : 'Workspace Locked with Quick PIN');
    setTimeout(() => document.getElementById('orbisPinInput')?.focus(), 80);
  }

  function sendDailyCollectionNotification(isTest = false) {
    const dueList = db.contracts.map((c) => ({ c, ev: evaluateContract(c), cus: getCustomer(c.customerId) }))
      .filter((x) => x.ev.balance > 0 && x.ev.isDueToday && !hasPaidToday(x.c.id));
    const totalAmt = dueList.reduce((s, x) => s + Math.min(x.ev.balance, x.c.monthlyInstallment), 0);
    const bodyText = dueList.length
      ? `${dueList.length} collection(s) due today — Target: ${fmtMoney(totalAmt)}`
      : 'All installment collections are up to date for today!';
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(`${db.settings?.bizName || 'Japan Kade'} — Daily Collections`, { body: bodyText });
    }
    if (isTest || typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      toast(`🔔 ${bodyText}`);
    }
  }

  // Cloud Session & Auth Overlay Controllers
  function showAuthOverlay(panelName, statusText = '', isError = false) {
    document.body.classList.add('auth-locked');
    const overlay = document.getElementById('authOverlay');
    if (overlay) overlay.classList.add('open');

    const card = document.getElementById('orbisCard');
    if (card) {
      card.classList.toggle('mode-login', panelName !== 'authSignupForm');
      card.classList.toggle('mode-signup', panelName === 'authSignupForm');
    }

    const urlInp = document.getElementById('authCloudUrlInput');
    if (urlInp) urlInp.value = cloudState.url;

    const pill = document.getElementById('authServerStatus');
    if (pill && statusText) {
      pill.innerHTML = `<span class="sync-dot ${isError ? 'error' : (panelName === 'authLoadingPanel' ? 'syncing' : 'synced')}"></span><span>${esc(statusText)}</span>`;
    }

    const subEl = document.getElementById('signupSubtitle');
    const loginRow = document.getElementById('signupToLoginRow');
    if (subEl) {
      subEl.textContent = cloudState.initialized
        ? 'Request staff login (Admin approval required in Settings)'
        : 'Create your private Shop Owner Admin account';
    }
    if (loginRow) {
      loginRow.style.display = cloudState.initialized ? '' : 'none';
    }

    const pinSwitch = document.getElementById('btnSwitchToPin');
    if (pinSwitch) {
      const canPin = Boolean(getAuthToken() && (cloudState.user?.id || cloudState.lockedUserId) && hasStoredQuickPin(cloudState.user?.id || cloudState.lockedUserId));
      pinSwitch.style.display = canPin ? 'inline-block' : 'none';
    }

    ['authLoadingPanel', 'authSignupForm', 'authLoginForm', 'formOrbisPin', 'authOfflinePanel'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.display = id === panelName ? '' : 'none';
    });

    applyOrbisLanguage(panelName);
  }

  function hideAuthOverlay() {
    document.body.classList.remove('auth-locked');
    const overlay = document.getElementById('authOverlay');
    if (overlay) overlay.classList.remove('open');
    resetIdleTimer();
  }

  function handleSessionExpired(msg) {
    setAuthToken('');
    sessionStorage.removeItem('japan_kade_pin_locked');
    cloudState.user = null;
    cloudState.users = [];
    cloudState.authLogs = [];
    cloudState.cloudBackups = [];
    cloudState.lastSyncedSnapshot = null;
    cloudState.syncStatus = 'idle';
    db = createEmptyDB();
    updateCloudSyncUI();
    showAuthOverlay('authLoginForm', msg || 'Session expired — sign in again', true);
    const errEl = document.getElementById('authLoginError');
    if (errEl && msg) {
      errEl.textContent = msg;
      errEl.style.display = 'block';
    }
  }

  function applyBootstrapPayload(data) {
    const cloudDb = data.db && typeof data.db === 'object' ? data.db : {};
    const prevLocalSettings = (() => {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}').settings || {}; } catch { return {}; }
    })();

    db = normalizeDB({
      settings: {
        ...cloudDb.settings,
        lastAutoBackupDate: cloudDb.settings?.lastAutoBackupDate || prevLocalSettings.lastAutoBackupDate || '',
      },
      items: Array.isArray(cloudDb.items) ? cloudDb.items : [],
      customers: Array.isArray(cloudDb.customers) ? cloudDb.customers : [],
      contracts: Array.isArray(cloudDb.contracts) ? cloudDb.contracts : [],
      payments: Array.isArray(cloudDb.payments) ? cloudDb.payments : [],
      activities: Array.isArray(cloudDb.activities) ? cloudDb.activities : [],
      systemLogs: Array.isArray(cloudDb.systemLogs) ? cloudDb.systemLogs : [],
    });

    cloudState.mode = 'cloud';
    cloudState.user = data.user || cloudState.user;
    cloudState.revision = Number(data.revision || 0);
    cloudState.updatedAt = data.updatedAt || null;
    cloudState.updatedBy = data.updatedBy || null;
    cloudState.cloudBackups = Array.isArray(data.cloudBackups) ? data.cloudBackups : [];
    if (Array.isArray(data.authLogs)) cloudState.authLogs = data.authLogs;
    cloudState.lastSyncedSnapshot = captureSnapshot(db);
    cloudState.pendingDirty = false;
    cloudState.syncStatus = 'synced';
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    updateCloudSyncUI();
    renderAll();
  }

  async function loadCloudUsersAndLogs() {
    if (cloudState.mode !== 'cloud' || cloudState.user?.role !== 'admin') return;
    try {
      const res = await apiFetch('/api/users');
      cloudState.users = res.users || [];
      cloudState.authLogs = res.authLogs || [];
    } catch {
      // Ignore transient errors
    }
  }

  async function ensureDailyCloudBackup() {
    if (cloudState.mode !== 'cloud' || !cloudState.user) return;
    if (db.settings?.demoActive) return;
    const hasData = db.customers.length > 0 || db.items.length > 0 || db.contracts.length > 0;
    if (!hasData) return;
    const today = todayISO();
    if ((cloudState.cloudBackups || []).some((b) => b.date === today)) return;
    try {
      const res = await apiFetch('/api/backups', {
        method: 'POST',
        body: JSON.stringify({ date: today }),
      });
      cloudState.cloudBackups = res.cloudBackups || cloudState.cloudBackups;
      if (currentView === 'settings') renderCloudAndAccessSettings();
    } catch {
      // Ignore non-fatal background snapshot error
    }
  }

  async function enterCloudSession() {
    const existingLocalReal = hasNonDemoLocalRecords();
    const data = await apiFetch('/api/bootstrap');
    applyBootstrapPayload(data);
    hideAuthOverlay();
    if (cloudState.user?.role === 'admin') {
      await loadCloudUsersAndLogs();
      if (currentView === 'settings') renderCloudAndAccessSettings();
    }
    if (cloudState.revision === 0 && existingLocalReal && isCloudAdmin() && !migrationPromptShown) {
      migrationPromptShown = true;
      promptLocalMigration(existingLocalReal);
    }
    setTimeout(ensureDailyCloudBackup, 1600);
    setTimeout(checkDailyAutoBackup, 1800);
  }

  function enterOfflineMode() {
    cloudState.mode = 'offline';
    cloudState.user = null;
    cloudState.syncStatus = 'offline';
    cloudState.lastSyncedSnapshot = null;
    db = normalizeDB(loadDB());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    hideAuthOverlay();
    updateCloudSyncUI();
    renderAll();
    setTimeout(checkDailyAutoBackup, 1200);
    toast('Opened in Local Offline Mode (data stays in this browser only).');
  }

  async function signOutCloud() {
    if (cloudState.mode === 'cloud' && getAuthToken()) {
      try {
        await syncQueue;
        await apiFetch('/api/auth/logout', { method: 'POST' });
      } catch {
        // Proceed with local cleanup even if network fails
      }
      if (!cloudState.pendingDirty) {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setAuthToken('');
    sessionStorage.removeItem('japan_kade_pin_locked');
    cloudState.user = null;
    cloudState.lockedUserId = null;
    cloudState.users = [];
    cloudState.authLogs = [];
    cloudState.cloudBackups = [];
    cloudState.lastSyncedSnapshot = null;
    cloudState.revision = 0;
    db = createEmptyDB();
    updateCloudSyncUI();
    renderAll();
    initializeAuthAndBoot();
  }

  async function manualSyncNow() {
    if (cloudState.mode !== 'cloud' || !cloudState.user) return;
    try {
      cloudState.syncStatus = 'syncing';
      updateCloudSyncUI();
      if (cloudState.pendingDirty) {
        await performCloudSync();
      }
      const fresh = await apiFetch('/api/bootstrap');
      applyBootstrapPayload(fresh);
      if (cloudState.user?.role === 'admin') await loadCloudUsersAndLogs();
      if (currentView === 'settings') renderCloudAndAccessSettings();
      toast(`Cloud synced! Revision #${cloudState.revision}`);
    } catch (err) {
      if (err.status === 401) {
        handleSessionExpired('Session expired. Please sign in again.');
        return;
      }
      cloudState.syncStatus = 'error';
      updateCloudSyncUI();
      toast(`Sync failed: ${err.message}`);
    }
  }

  async function pollCloudRevision() {
    if (cloudState.mode !== 'cloud' || !cloudState.user || isSyncInFlight || cloudState.pendingDirty) return;
    try {
      const rev = await apiFetch('/api/revision');
      if (rev.user) cloudState.user = rev.user;
      if (Number(rev.revision) > cloudState.revision) {
        const fresh = await apiFetch('/api/bootstrap');
        applyBootstrapPayload(fresh);
        if (cloudState.user?.role === 'admin') await loadCloudUsersAndLogs();
        toast(`↻ Cloud updated${rev.updatedBy ? ` by ${rev.updatedBy}` : ''}`);
      }
    } catch (err) {
      if (err.status === 401) {
        handleSessionExpired('Your session expired or access was disabled.');
      }
    }
  }

  function promptLocalMigration(localData) {
    openModal('☁ Local Business Data Detected', `
      <div class="form-stack">
        <p style="font-size:0.86rem;color:var(--text-muted);line-height:1.45;">
          Your Cloud Database is currently empty, and this browser already has saved business data:
        </p>
        <div class="calc-preview">
          <div>Customers: <strong>${localData.customers.length}</strong></div>
          <div>Electric Items: <strong>${localData.items.length}</strong></div>
          <div>Contracts: <strong>${localData.contracts.length}</strong></div>
          <div>Payments: <strong>${localData.payments.length}</strong></div>
        </div>
        <p style="font-size:0.82rem;color:var(--text-muted);">
          Upload these records to Cloudflare D1 so they sync across your PC and phone?
        </p>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-outline" style="flex:1;" onclick="document.getElementById('modalCloseBtn').click()">Keep Cloud Empty</button>
          <button type="button" class="btn btn-primary" id="confirmMigrateLocalBtn" style="flex:1;">↑ Upload to Cloud Now</button>
        </div>
      </div>
    `, (body) => {
      body.querySelector('#confirmMigrateLocalBtn').addEventListener('click', async () => {
        db = normalizeDB(localData);
        logSystem('admin', 'Local Browser Data Uploaded to Cloud', `${db.customers.length} customers, ${db.contracts.length} contracts`);
        closeModal();
        renderAll();
        await performCloudSync({ replaceAll: true, force: true });
        await ensureDailyCloudBackup();
        toast('Existing local business data uploaded to Cloudflare D1!');
      });
    });
  }

  function pushLocalBackupDataToCloud() {
    if (!isCloudAdmin() || cloudState.mode !== 'cloud') return;
    const localData = hasNonDemoLocalRecords();
    const targetData = localData || db;
    openModal('↑ Upload Data to Cloud Database', `
      <form id="pushLocalCloudForm" class="form-stack">
        <p style="font-size:0.85rem;color:var(--text-muted);">
          This will overwrite Cloudflare D1 with the current browser records (<strong>${targetData.customers.length}</strong> customers, <strong>${targetData.items.length}</strong> items, <strong>${targetData.contracts.length}</strong> contracts).
        </p>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-outline" style="flex:1;" onclick="document.getElementById('modalCloseBtn').click()">Cancel</button>
          <button type="submit" class="btn btn-primary" style="flex:1;">↑ Push to Cloud Now</button>
        </div>
      </form>
    `, (body) => {
      body.querySelector('#pushLocalCloudForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        db = normalizeDB(targetData);
        closeModal();
        renderAll();
        await performCloudSync({ replaceAll: true, force: true });
        await ensureDailyCloudBackup();
        toast('Cloud database updated!');
      });
    });
  }

  function openAddUserModal() {
    if (!isCloudAdmin() || cloudState.mode !== 'cloud') {
      toast('Admin access required.');
      return;
    }
    openModal('👤 Add Email Login User', `
      <form id="addUserForm" class="form-stack">
        <div class="form-group">
          <label>Full Name *</label>
          <input type="text" id="newUsrName" required placeholder="e.g. Kamal Collector" />
        </div>
        <div class="form-group">
          <label>Email Address *</label>
          <input type="email" id="newUsrEmail" required placeholder="staff@example.com" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Access Role *</label>
            <select id="newUsrRole">
              <option value="staff">Staff / Collector (View &amp; Record Payments)</option>
              <option value="admin">Admin (Full Control &amp; Deletes)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Initial Password * (min 6 chars)</label>
            <input type="password" id="newUsrPwd" required minlength="6" placeholder="Min 6 characters" />
          </div>
        </div>
        <div id="addUserErr" class="auth-error" style="display:none;"></div>
        <button type="submit" class="btn btn-primary" id="addUserSubmitBtn">Create User Account</button>
      </form>
    `, (body) => {
      const errEl = body.querySelector('#addUserErr');
      const btn = body.querySelector('#addUserSubmitBtn');
      body.querySelector('#addUserForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        errEl.style.display = 'none';
        btn.disabled = true;
        btn.textContent = 'Creating...';
        try {
          await apiFetch('/api/users', {
            method: 'POST',
            body: JSON.stringify({
              name: body.querySelector('#newUsrName').value.trim(),
              email: body.querySelector('#newUsrEmail').value.trim(),
              role: body.querySelector('#newUsrRole').value,
              password: body.querySelector('#newUsrPwd').value,
            }),
          });
          await loadCloudUsersAndLogs();
          closeModal();
          renderCloudAndAccessSettings();
          toast('User email login created!');
        } catch (err) {
          errEl.textContent = err.message || 'Could not create user.';
          errEl.style.display = 'block';
          btn.disabled = false;
          btn.textContent = 'Create User Account';
        }
      });
    });
  }

  async function initializeAuthAndBoot() {
    showAuthOverlay('authLoadingPanel', `Connecting to ${cloudState.url}...`);
    updateCloudSyncUI();
    try {
      const status = await apiFetch('/api/auth/status');
      cloudState.initialized = Boolean(status.initialized);
      if (status.authenticated && status.user) {
        cloudState.mode = 'cloud';
        cloudState.user = status.user;
        cloudState.lockedUserId = status.user.id;
        if (sessionStorage.getItem('japan_kade_pin_locked') === '1' && hasStoredQuickPin(status.user.id)) {
          const caption = document.getElementById('pinUserCaption');
          if (caption) caption.textContent = `Locked for ${status.user.name} (${status.user.email})`;
          showAuthOverlay('formOrbisPin', 'Workspace Locked · Enter Quick PIN');
          setTimeout(() => document.getElementById('orbisPinInput')?.focus(), 80);
          return;
        }
        await enterCloudSession();
        return;
      }
      cloudState.mode = 'cloud';
      cloudState.user = null;
      updateCloudSyncUI();
      if (!status.initialized) {
        showAuthOverlay('authSignupForm', 'Connected · Create First Admin Account');
        setTimeout(() => document.getElementById('setupName')?.focus(), 80);
      } else {
        showAuthOverlay('authLoginForm', 'Connected to Japan Kade Cloud (D1 APAC)');
        setTimeout(() => document.getElementById('loginEmail')?.focus(), 80);
      }
    } catch (err) {
      const offMsg = document.getElementById('authOfflineMsg');
      if (offMsg) {
        offMsg.textContent = `Could not reach ${cloudState.url} (${err.message}). Check your internet connection or use Offline Mode on this device.`;
      }
      showAuthOverlay('authOfflinePanel', 'Cloud Server Unreachable', true);
    }
  }

  // Public API for inline onclick handlers
  window.app = {
    navigate,
    openDailyWithFilter: (status) => {
      dailyFilter = status;
      navigate('daily');
      document.querySelectorAll('#dailyFilterTabs .filter-tab').forEach((t) => {
        t.classList.toggle('active', t.dataset.status === status);
      });
      renderDailyTracker();
    },
    openPaymentModal,
    openContractDetails,
    openEditContractModal,
    openItemModal,
    openCustomerModal,
    openSystemLogReportModal,
    viewNicPhotos,
    downloadSnapshot: (dateStr) => {
      const snap = loadDailySnapshots().find((s) => s.date === dateStr);
      if (!snap) return;
      requireAdminPassword(
        'Download Daily Snapshot',
        `Enter Admin Password to download snapshot for <strong>${esc(dateStr)}</strong>.`,
        '',
        () => {
          triggerBackupDownload('manual', JSON.parse(snap.data), snap.date);
        },
        'Verify & Download',
        'btn-primary'
      );
    },
    restoreSnapshot: (dateStr) => {
      const snap = loadDailySnapshots().find((s) => s.date === dateStr);
      if (!snap) return;
      requireAdminPassword(
        'Restore Daily Snapshot',
        `Restore snapshot from <strong>${esc(dateStr)}</strong> (${snap.contractsCount} contracts)? This replaces current records.`,
        '',
        () => {
          const parsed = JSON.parse(snap.data);
          const pwd = String(db.settings?.adminPassword || '1234');
          db = normalizeDB(parsed);
          if (!db.settings.adminPassword) db.settings.adminPassword = pwd;
          logSystem('admin', 'Snapshot Restored by Admin', `Restored snapshot from ${dateStr}`);
          saveDB({ replaceAll: true, force: true });
          renderAll();
          toast(`Snapshot from ${dateStr} restored!`);
        },
        'Verify & Restore',
        'btn-primary'
      );
    },
    openResetUserPwdModal: (userId) => {
      const target = (cloudState.users || []).find((u) => u.id === userId);
      if (!target) return;
      openModal(`🔑 Reset Password — ${target.name}`, `
        <form id="resetUsrPwdForm" class="form-stack">
          <p style="font-size:0.84rem;color:var(--text-muted);">Set a new password for <strong>${esc(target.email)}</strong>. They will be signed out of other devices.</p>
          <div class="form-group">
            <label>New Password * (min 6 chars)</label>
            <input type="password" id="resetUsrPwdInput" required minlength="6" placeholder="Min 6 characters" />
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-outline" style="flex:1;" onclick="document.getElementById('modalCloseBtn').click()">Cancel</button>
            <button type="submit" class="btn btn-primary" style="flex:1;">Reset Password</button>
          </div>
        </form>
      `, (body) => {
        body.querySelector('#resetUsrPwdForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await apiFetch(`/api/users/${encodeURIComponent(userId)}`, {
              method: 'PATCH',
              body: JSON.stringify({ newPassword: body.querySelector('#resetUsrPwdInput').value }),
            });
            await loadCloudUsersAndLogs();
            closeModal();
            renderCloudAndAccessSettings();
            toast(`Password reset for ${target.email}`);
          } catch (err) {
            toast(err.message || 'Could not reset password.');
          }
        });
      });
    },
    toggleUserActive: async (userId, nextActive) => {
      try {
        await apiFetch(`/api/users/${encodeURIComponent(userId)}`, {
          method: 'PATCH',
          body: JSON.stringify({ active: Boolean(nextActive) }),
        });
        await loadCloudUsersAndLogs();
        renderCloudAndAccessSettings();
        toast(nextActive ? 'User account enabled!' : 'User account disabled.');
      } catch (err) {
        toast(err.message || 'Could not update user status.');
      }
    },
    deleteUserAccount: (userId) => {
      const target = (cloudState.users || []).find((u) => u.id === userId);
      if (!target) return;
      requireAdminPassword(
        'Delete User Login',
        `Permanently remove email login access for <strong>${esc(target.name)}</strong> (${esc(target.email)})?`,
        '',
        async () => {
          try {
            await apiFetch(`/api/users/${encodeURIComponent(userId)}`, { method: 'DELETE' });
            await loadCloudUsersAndLogs();
            renderCloudAndAccessSettings();
            toast(`Deleted user ${target.email}`);
          } catch (err) {
            toast(err.message || 'Could not delete user.');
          }
        }
      );
    },
    downloadCloudBackup: (dateStr) => {
      requireAdminPassword(
        'Download Cloud Backup',
        `Enter your Admin Password to download cloud backup for <strong>${esc(dateStr)}</strong>.`,
        '',
        async () => {
          try {
            const res = await apiFetch(`/api/backups/${encodeURIComponent(dateStr)}`);
            triggerBackupDownload('manual', res.data, dateStr);
          } catch (err) {
            toast(err.message || 'Failed to download cloud backup.');
          }
        },
        'Verify & Download',
        'btn-primary'
      );
    },
    restoreCloudBackup: (dateStr) => {
      requireAdminPassword(
        'Restore Cloud Backup',
        `Restore cloud database snapshot from <strong>${esc(dateStr)}</strong> across all devices?`,
        '',
        async () => {
          try {
            const res = await apiFetch(`/api/backups/${encodeURIComponent(dateStr)}`);
            db = normalizeDB(res.data);
            logSystem('admin', 'Cloud Backup Restored', `Restored Cloudflare D1 backup from ${dateStr}`);
            await performCloudSync({ replaceAll: true, force: true });
            renderAll();
            toast(`Cloud backup from ${dateStr} restored!`);
          } catch (err) {
            toast(err.message || 'Failed to restore cloud backup.');
          }
        },
        'Verify & Restore',
        'btn-primary'
      );
    },
    toggleDefaulter: (id) => {
      const c = db.contracts.find((x) => x.id === id);
      if (c) {
        c.isDefaulter = !c.isDefaulter;
        const cus = getCustomer(c.customerId);
        logActivity('flag', c.isDefaulter ? 'Flagged as Non-Payer' : 'Removed Non-Payer Flag', `${cus.name} — ${c.itemName}`);
        saveDB();
        renderAll();
        toast(c.isDefaulter ? 'Marked as Non-Payer' : 'Removed Non-Payer flag');
      }
    },
    deleteActivity: (actId) => {
      const act = (db.activities || []).find((a) => a.id === actId);
      if (!act) return;
      const isPay = act.type === 'payment';
      const extraHtml = isPay ? `
        <label style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);font-size:0.84rem;font-weight:600;cursor:pointer;">
          <input type="checkbox" id="voidLinkedPayChk" checked style="width:auto;" />
          <span>Also void linked payment (${fmtMoney(act.amount)}) &amp; restore balance</span>
        </label>
      ` : '';

      requireAdminPassword(
        'Delete Activity Entry',
        `Delete <strong>${esc(act.title)}</strong> (${esc(act.detail)})?`,
        extraHtml,
        (body) => {
          let voidedNote = '';
          if (isPay && body.querySelector('#voidLinkedPayChk')?.checked) {
            let payIdx = act.paymentId ? db.payments.findIndex((p) => p.id === act.paymentId) : -1;
            if (payIdx === -1) {
              payIdx = db.payments.findIndex((p) => {
                const c = db.contracts.find((x) => x.id === p.contractId);
                const cus = c ? getCustomer(c.customerId) : null;
                return p.date === act.date && Number(p.amount) === Number(act.amount) && (!cus || act.detail.includes(cus.name));
              });
            }
            if (payIdx !== -1) {
              const p = db.payments[payIdx];
              db.payments.splice(payIdx, 1);
              const c = db.contracts.find((x) => x.id === p.contractId);
              if (c) c.paidAmount = Math.max(0, c.paidAmount - Number(p.amount || 0));
              voidedNote = ' & voided linked payment';
            }
          }
          db.activities = db.activities.filter((a) => a.id !== actId);
          logSystem('admin', 'Activity Deleted by Admin', `${act.title}: ${act.detail}${voidedNote}`, act.amount ?? null);
          saveDB();
          renderAll();
          toast('Activity deleted' + voidedNote + '.');
        }
      );
    },
    deletePayment: (paymentId) => {
      const p = db.payments.find((x) => x.id === paymentId);
      if (!p) return;
      requireAdminPassword(
        'Void Payment',
        `Void payment of <strong>${fmtMoney(p.amount)}</strong> on <strong>${esc(p.date)}</strong>? This will restore the contract balance.`,
        '',
        () => {
          db.payments = db.payments.filter((x) => x.id !== paymentId);
          const c = db.contracts.find((x) => x.id === p.contractId);
          const cus = c ? getCustomer(c.customerId) : null;
          if (c) c.paidAmount = Math.max(0, c.paidAmount - Number(p.amount || 0));
          if (Array.isArray(db.activities)) {
            let idx = db.activities.findIndex((a) => a.paymentId === paymentId);
            if (idx === -1 && cus) {
              idx = db.activities.findIndex(
                (a) => a.type === 'payment' && a.date === p.date && Number(a.amount) === Number(p.amount) && a.detail.includes(cus.name)
              );
            }
            if (idx !== -1) db.activities.splice(idx, 1);
          }
          logSystem('admin', 'Payment Voided by Admin', `${cus ? cus.name : 'Contract'} — ${c ? c.itemName : p.contractId}`, p.amount, p.date);
          saveDB();
          renderAll();
          if (c) openContractDetails(c.id);
          toast('Payment voided and removed from Cash Collection.');
        }
      );
    },
    deleteContract: (id) => {
      const c = db.contracts.find((x) => x.id === id);
      if (!c) return;
      const cus = getCustomer(c.customerId);
      const itm = getItem(c.itemId);
      const stockChkHtml = itm ? `
        <label class="amber-check-box">
          <input type="checkbox" id="restoreStockChk" checked style="width:auto;" />
          <span>Also restore 1 unit back to <strong>${esc(itm.name)}</strong> stock</span>
        </label>
      ` : '';
      requireAdminPassword(
        'Delete Installment Contract',
        `Permanently delete contract <strong>${esc(c.agreementCode || c.id)}</strong> (${esc(cus.name)} — ${esc(c.itemName)})?`,
        stockChkHtml,
        (body) => {
          let stockNote = '';
          if (itm && body.querySelector('#restoreStockChk')?.checked) {
            itm.stock = Number(itm.stock || 0) + 1;
            stockNote = ' & restored 1 stock unit';
          }
          db.contracts = db.contracts.filter((x) => x.id !== id);
          db.payments = db.payments.filter((p) => p.contractId !== id);
          logSystem('admin', 'Contract Deleted by Admin', `${c.agreementCode || c.id}: ${cus.name} — ${c.itemName}${stockNote}`);
          saveDB();
          renderAll();
          toast('Contract deleted' + stockNote + '.');
        }
      );
    },
    deleteItem: (id) => {
      const itm = db.items.find((x) => x.id === id);
      if (!itm) return;
      requireAdminPassword(
        'Delete Electric Item',
        `Delete item <strong>${esc(itm.name)}</strong> (${esc(itm.trackingCode || '-')}) from inventory?`,
        '',
        () => {
          db.items = db.items.filter((x) => x.id !== id);
          logSystem('admin', 'Inventory Item Deleted by Admin', `${itm.trackingCode || ''} ${itm.name}`);
          saveDB();
          renderAll();
          toast('Item deleted.');
        }
      );
    },
    deleteCustomer: (id) => {
      const cus = db.customers.find((x) => x.id === id);
      if (!cus) return;
      const linkedContracts = db.contracts.filter((c) => c.customerId === id);
      if (linkedContracts.length > 0) {
        toast(`Cannot delete ${cus.name}: ${linkedContracts.length} contract(s) still linked. Delete contracts first.`);
        return;
      }
      requireAdminPassword(
        'Delete Customer',
        `Delete customer <strong>${esc(cus.name)}</strong> (NIC: ${esc(cus.nic)})?`,
        '',
        () => {
          db.customers = db.customers.filter((x) => x.id !== id);
          logSystem('admin', 'Customer Deleted by Admin', `${cus.name} (NIC: ${cus.nic})`);
          saveDB();
          renderAll();
          toast('Customer deleted.');
        }
      );
    },
  };

  function checkScheduledCollectionReminder() {
    if (document.body.classList.contains('auth-locked')) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const remTime = db.settings?.reminderTime || '09:00';
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const today = todayISO();
    if (hhmm >= remTime && localStorage.getItem('japan_kade_reminded_date') !== today) {
      localStorage.setItem('japan_kade_reminded_date', today);
      sendDailyCollectionNotification(false);
    }
  }

  // Init & Cloud Auth Boot
  bindEvents();
  initializeAuthAndBoot();
  setInterval(pollCloudRevision, 25000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pollCloudRevision();
  });
  window.addEventListener('focus', () => pollCloudRevision());
  setInterval(() => {
    checkDailyAutoBackup();
    checkScheduledCollectionReminder();
  }, 60000);
})();
