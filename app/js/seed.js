/* Kaizen United FC — Club Manager
   Seed database. Everything is stored in localStorage on-device (offline-first,
   no server, no cost). "Reset demo" restores exactly this data. */
'use strict';

const KUFC_SEED_VERSION = 4;

/* Deterministic PRNG so the demo looks identical on every reset. */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261210);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const iso = (d) => d.toISOString().slice(0, 10);
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const monthLabel = (d) => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

/* ───────────────────────── COACHES ───────────────────────── */
const COACHES = [
  { id: 'c_jerry', name: 'Jerry', fullName: 'Jerry (Head Coach)', role: 'Head Coach — Junior & Youth', license: 'AIFF D License · ISF Youth Diploma', spec: 'Technical development, Dribbling & finishing', phone: '9822001101', salary: 18000, matchFee: 1000, joined: '2024-06-01', batches: ['bt_futuresix', 'bt_u18'], rating: 4.8, review: 'Parents love the personal feedback. Kids run to his sessions.' },
  { id: 'c_avishkar', name: 'Avishkar', fullName: 'Avishkar (Youth Coach)', role: 'Youth Coach — Elite Squads', license: 'AIFF D License', spec: '5-a-side systems, press & transition', phone: '9822001102', salary: 14000, matchFee: 750, joined: '2024-07-15', batches: ['bt_elite5s', 'bt_openage'], rating: 4.6, review: 'High-energy sessions. Built Elite 5s into champions.' },
  { id: 'c_amol', name: 'Amol', fullName: 'Amol (Fitness Coach)', role: 'Fitness & Recovery Coach', license: 'NSCA-CPT · SAI Fitness', spec: 'S&C, speed, agility, injury prevention', phone: '9822001103', salary: 8000, matchFee: 0, joined: '2025-01-10', batches: ['bt_openage', 'bt_sunday'], rating: 4.4, review: 'The beep-test numbers have jumped since he joined.' },
];

/* ───────────────────────── GROUNDS ───────────────────────── */
const GROUNDS = [
  { id: 'g_alphaloop', name: 'Alphaloop Sports Complex', address: 'Sector 32A, Nigdi, Pimpri-Chinchwad 412101', contact: 'Club office — 918788676665', rentPerSession: 700, rentPerMonth: 12000, booking: 'Mon–Sat · 5:30–22:00', surface: 'Artificial turf 5s/6s', notes: 'Home ground. Floodlights till 10 PM. Parking available.' },
  { id: 'g_ravet', name: 'Ravet Sports Arena', address: 'Ravet, Pimpri-Chinchwad 412101', contact: 'Arena office — 9028007765', rentPerSession: 600, rentPerMonth: 7500, booking: 'Tue · Thu · Sun · 6:00–23:00', surface: 'Natural grass 8-a-side', notes: 'Used by Open Age for evenings & tournament finals.' },
  { id: 'g_pcmc', name: 'PCMC Maidan', address: 'Pimpri, Pimpri-Chinchwad 411018', contact: 'Maidan caretaker — 9373002211', rentPerSession: 300, rentPerMonth: 4000, booking: 'Sundays · 5:00–11:00', surface: 'Open ground (morning slot)', notes: 'Sunday League home. Free before 7 AM; we pay from 7 AM.' },
];

/* ───────────────────────── BATCHES ───────────────────────── */
const BATCHES = [
  { id: 'bt_futuresix', name: 'Future Six U13 — Morning', ageGroup: 'U13 (2013–14)', days: 'Mon · Wed · Fri', time: '06:30 – 07:30', groundId: 'g_alphaloop', coachIds: ['c_jerry'], capacity: 16, fee: 1500, squad: 'Future Six' },
  { id: 'bt_u18', name: 'U18 Youth — Morning', ageGroup: 'U18 (2008–10)', days: 'Tue · Thu · Sat', time: '07:00 – 08:15', groundId: 'g_alphaloop', coachIds: ['c_jerry'], capacity: 18, fee: 1800, squad: 'Crusaders / U18' },
  { id: 'bt_elite5s', name: 'Elite 5s — Evening', ageGroup: 'Open Age (5-a-side)', days: 'Tue · Thu · Sat', time: '19:00 – 20:00', groundId: 'g_alphaloop', coachIds: ['c_avishkar'], capacity: 10, fee: 1800, squad: 'Elite 5s' },
  { id: 'bt_openage', name: 'Open Age 8-a-side — Evening', ageGroup: 'Open Age (8-a-side)', days: 'Mon · Wed · Fri', time: '20:00 – 21:00', groundId: 'g_ravet', coachIds: ['c_avishkar', 'c_amol'], capacity: 12, fee: 2000, squad: 'GD Premier / Open Age' },
  { id: 'bt_sunday', name: 'Sunday League — Open', ageGroup: 'Open Age (Sunday League)', days: 'Sunday', time: '07:00 – 08:30', groundId: 'g_pcmc', coachIds: ['c_amol'], capacity: 14, fee: 1200, squad: 'Sunday League' },
];

/* ───────────────────────── PLAYERS ───────────────────────── */
/* photoSeed drives avatar colour; skills are /100. */
const P = (id, name, dob, batchId, position, foot, parent, phone, area, joined, goals, assists, motm, cleanSheets, skills) => ({
  id, name, dob, ageGroup: BATCHES.find(b => b.id === batchId).ageGroup, batchId, squad: BATCHES.find(b => b.id === batchId).squad,
  position, foot, parent, phone, address: area + ', PCMC', joined,
  goals, assists, motm, cleanSheets,
  medical: { injuries: '', allergies: 'None known', emergency: parent + ' · ' + phone },
  docs: { aadhaar: 'Yes', birthCert: 'Yes', fitness: 'Fit — 01/07/2026' },
  skills, photoSeed: Math.floor(rand() * 360),
});

const sk = (d, p, s, df, f) => ({ dribbling: d, passing: p, shooting: s, defending: df, fitness: f });

const PLAYERS = [
  P('p01', 'Abhinay Galve', '2013-03-14', 'bt_futuresix', 'Striker', 'Right', 'Deepak Galve', '9890111001', 'Nigdi', '2024-06-10', 14, 6, 3, 0, sk(88, 74, 92, 48, 80)),
  P('p02', 'Shaunak Pawar', '2013-07-22', 'bt_futuresix', 'Goalkeeper', 'Right', 'Suhas Pawar', '9890111002', 'Ravet', '2024-06-10', 0, 1, 2, 9, sk(40, 62, 22, 88, 72)),
  P('p03', 'Vihaan Deshmukh', '2014-01-09', 'bt_futuresix', 'Central Mid', 'Left', 'Anil Deshmukh', '9890111003', 'Akurdi', '2024-08-02', 6, 11, 1, 0, sk(78, 84, 66, 62, 78)),
  P('p04', 'Samarth Joshi', '2013-11-30', 'bt_futuresix', 'Right Back', 'Right', 'Mahesh Joshi', '9890111004', 'Thergaon', '2025-01-12', 2, 5, 0, 0, sk(64, 72, 45, 76, 74)),
  P('p05', 'Atharva Kulkarni', '2014-05-17', 'bt_futuresix', 'Centre Back', 'Right', 'Nitin Kulkarni', '9890111005', 'Nigdi', '2025-01-12', 3, 2, 1, 0, sk(48, 66, 52, 82, 71)),
  P('p06', 'Rudra Patil', '2014-09-05', 'bt_futuresix', 'Left Wing', 'Left', 'Sachin Patil', '9890111006', 'Pimpri', '2025-06-21', 8, 7, 1, 0, sk(84, 70, 74, 40, 82)),
  P('p07', 'Shaurya Nair', '2013-02-27', 'bt_futuresix', 'Defensive Mid', 'Right', 'Rajesh Nair', '9890111007', 'Chinchwad', '2024-06-10', 4, 9, 0, 0, sk(66, 80, 58, 74, 79)),
  P('p08', 'Arnav Deshpande', '2009-04-11', 'bt_u18', 'Central Mid', 'Right', 'Pravin Deshpande', '9890111008', 'Wakad', '2024-06-15', 9, 14, 2, 0, sk(80, 86, 71, 70, 84)),
  P('p09', 'Vedant Joshi', '2008-12-08', 'bt_u18', 'Striker', 'Right', 'Kiran Joshi', '9890111009', 'Nigdi', '2024-06-15', 16, 5, 4, 0, sk(82, 70, 90, 44, 85)),
  P('p10', 'Ishank Pawar', '2010-08-19', 'bt_u18', 'Centre Back', 'Right', 'Ganesh Pawar', '9890111010', 'Ravet', '2025-02-08', 2, 3, 0, 0, sk(45, 64, 38, 84, 77)),
  P('p11', 'Sarthak Naik', '2009-10-25', 'bt_u18', 'Goalkeeper', 'Right', 'Ashok Naik', '9890111011', 'Akurdi', '2024-09-14', 0, 0, 1, 7, sk(38, 58, 15, 85, 73)),
  P('p12', 'Aditya Khade', '2001-06-30', 'bt_elite5s', 'Striker', 'Right', 'Self-managed', '9890111012', 'Nigdi', '2023-09-01', 21, 8, 5, 0, sk(86, 74, 89, 42, 88)),
  P('p13', 'Amit Sharma', '2003-03-02', 'bt_elite5s', 'Goalkeeper', 'Right', 'Vinod Sharma', '9890111013', 'Thergaon', '2023-09-01', 0, 0, 3, 12, sk(42, 60, 18, 90, 80)),
  P('p14', 'Omkar Shinde', '2004-11-12', 'bt_elite5s', 'Central Mid', 'Left', 'Dattatray Shinde', '9890111014', 'Pimpri', '2024-01-20', 7, 12, 1, 0, sk(77, 83, 68, 65, 82)),
  P('p15', 'Krishna Verma', '2002-08-21', 'bt_elite5s', 'Right Back', 'Right', 'Sunil Verma', '9890111015', 'Chinchwad', '2023-09-01', 3, 6, 0, 0, sk(63, 75, 47, 79, 81)),
  P('p16', 'Arya Jadhav', '2005-05-29', 'bt_elite5s', 'Left Wing', 'Left', 'Santosh Jadhav', '9890111016', 'Wakad', '2025-03-15', 9, 9, 2, 0, sk(85, 71, 77, 38, 83)),
  P('p17', 'Sushad Kundale', '1999-04-18', 'bt_openage', 'Centre Back', 'Right', 'Self-managed', '9890111017', 'Nigdi', '2022-10-01', 4, 3, 2, 0, sk(43, 68, 35, 90, 84)),
  P('p18', 'Neev Mehta', '2000-09-09', 'bt_openage', 'Centre Back', 'Left', 'Self-managed', '9890111018', 'Ravet', '2022-10-01', 2, 5, 2, 0, sk(47, 72, 30, 88, 82)),
  P('p19', 'Rohit Yadav', '2006-01-15', 'bt_openage', 'Defensive Mid', 'Right', 'Mohan Yadav', '9890111019', 'Akurdi', '2024-05-05', 5, 11, 1, 0, sk(65, 82, 55, 76, 80)),
  P('p20', 'Pratik Sawant', '2001-12-25', 'bt_openage', 'Striker', 'Right', 'Self-managed', '9890111020', 'Pimpri', '2023-11-11', 15, 6, 3, 0, sk(80, 65, 85, 40, 86)),
  P('p21', 'Yash Chavan', '2004-07-07', 'bt_sunday', 'Central Mid', 'Right', 'Self-managed', '9890111021', 'Nigdi', '2025-06-01', 6, 10, 1, 0, sk(70, 78, 62, 68, 76)),
  P('p22', 'Manthan Kale', '2002-02-13', 'bt_sunday', 'Striker', 'Left', 'Self-managed', '9890111022', 'Thergaon', '2025-06-01', 11, 4, 2, 0, sk(74, 62, 79, 36, 74)),
  P('p23', 'Prajwal Bhosale', '2007-03-28', 'bt_sunday', 'Goalkeeper', 'Right', 'Sharad Bhosale', '9890111023', 'Nigdi', '2025-07-13', 0, 0, 0, 4, sk(30, 52, 12, 78, 70)),
  P('p24', 'Swaroop Kane', '2003-09-17', 'bt_sunday', 'Left Back', 'Left', 'Self-managed', '9890111024', 'Wakad', '2025-06-01', 1, 6, 0, 0, sk(58, 71, 40, 73, 75)),
  P('p25', 'Farhan Sheikh', '2010-06-23', 'bt_u18', 'Winger', 'Left', 'Imran Sheikh', '9890111025', 'Chinchwad', '2026-06-20', 7, 8, 1, 0, sk(81, 69, 70, 35, 78)),
];

/* ───────────────────────── TRANSACTIONS ───────────────────────── */
let _tx = 1000;
const tx = (date, type, category, amount, mode, note, playerId) => ({ id: 'tx' + (_tx++), date, type, category, amount, mode, note: note || '', playerId: playerId || null });

const TRANSACTIONS = [];
const feeBook = [
  // playerId -> months paid (2026). December payers handled explicitly below.
  ['p01', [7, 8, 9, 10, 11]], ['p02', [7, 8, 9, 10, 11]], ['p03', [7, 8, 10, 11]], ['p04', [7, 8, 9, 11]], ['p05', [7, 9, 10, 11]],
  ['p06', [8, 9, 10, 11]], ['p07', [7, 8, 9, 10, 11]], ['p08', [7, 8, 9, 10, 11]], ['p09', [7, 8, 9, 10, 11]], ['p10', [7, 8, 9, 11]],
  ['p11', [7, 8, 9, 10, 11]], ['p12', [7, 8, 9, 10, 11]], ['p13', [7, 8, 9, 10, 11]], ['p14', [7, 8, 9, 10]], ['p15', [7, 8, 9, 10, 11]],
  ['p16', [8, 9, 10, 11]], ['p17', [7, 8, 9, 10, 11]], ['p18', [7, 8, 9, 10, 11]], ['p19', [7, 8, 9, 11]], ['p20', [7, 8, 9, 10, 11]],
  ['p21', [8, 9, 10, 11]], ['p22', [7, 8, 9, 10, 11]], ['p23', [9, 10, 11]], ['p24', [8, 9, 10, 11]], ['p25', [9, 10, 11]],
];
const PLAYER_INDEX = Object.fromEntries(PLAYERS.map(p => [p.id, p]));
const BATCH_INDEX = Object.fromEntries(BATCHES.map(b => [b.id, b]));
const feeOf = (pid) => BATCH_INDEX[PLAYER_INDEX[pid].batchId].fee;
const MODES = ['UPI', 'Cash', 'Bank Transfer'];

feeBook.forEach(([pid, months]) => {
  months.forEach(m => {
    const day = 1 + Math.floor(rand() * 7);
    const d = new Date(2026, m - 1, day);
    TRANSACTIONS.push(tx(iso(d), 'income', 'Fees', feeOf(pid), pick(MODES), `Monthly fee — ${MONTHS[m - 1]} 2026`, pid));
  });
});

/* Bulk income/expense for Jul–Nov so the 6-month chart has shape. */
const BULK = [
  ['2026-07-05', 'expense', 'Ground rent', 9500, 'Bank Transfer', 'Alphaloop — Jul rent'],
  ['2026-07-08', 'expense', 'Ground rent', 6000, 'Bank Transfer', 'Ravet — Jul rent'],
  ['2026-07-31', 'expense', 'Salaries', 40000, 'Bank Transfer', 'Coach salaries — Jul (Jerry 18k, Avishkar 14k, Amol 8k)'],
  ['2026-07-12', 'income', 'Kit sales', 4500, 'Cash', 'Match jerseys & training tees — Jul'],
  ['2026-08-05', 'expense', 'Ground rent', 9500, 'Bank Transfer', 'Alphaloop — Aug rent'],
  ['2026-08-08', 'expense', 'Ground rent', 6000, 'Bank Transfer', 'Ravet — Aug rent'],
  ['2026-08-02', 'income', 'Tournament prize', 8000, 'Cash', 'Ravet Sports Arena Cup — champions prize'],
  ['2026-08-31', 'expense', 'Salaries', 40000, 'Bank Transfer', 'Coach salaries — Aug'],
  ['2026-08-20', 'expense', 'Equipment', 6200, 'UPI', 'Cones, bibs & 2 size-4 balls'],
  ['2026-08-15', 'expense', 'Tournament entry', 1500, 'UPI', 'GD Premier League — entry fee'],
  ['2026-08-05', 'income', 'Trial fees', 3000, 'Cash', 'Open trial — 12 kids × ₹250'],
  ['2026-09-04', 'expense', 'Ground rent', 9500, 'Bank Transfer', 'Alphaloop — Sep rent'],
  ['2026-09-07', 'expense', 'Ground rent', 6000, 'Bank Transfer', 'Ravet — Sep rent'],
  ['2026-09-30', 'expense', 'Salaries', 40000, 'Bank Transfer', 'Coach salaries — Sep'],
  ['2026-09-18', 'expense', 'Travel', 2800, 'Cash', 'Away match — GD Premier (Tempo + tolls)'],
  ['2026-09-10', 'expense', 'Marketing', 3500, 'UPI', 'Flex banners ×2 — Nigdi & Ravet'],
  ['2026-10-06', 'expense', 'Ground rent', 9500, 'Bank Transfer', 'Alphaloop — Oct rent'],
  ['2026-10-08', 'expense', 'Ground rent', 6000, 'Bank Transfer', 'Ravet — Oct rent'],
  ['2026-10-17', 'income', 'Tournament prize', 11000, 'Cash', 'Elite 5s — champions prize'],
  ['2026-10-31', 'expense', 'Salaries', 40000, 'Bank Transfer', 'Coach salaries — Oct'],
  ['2026-10-24', 'expense', 'Tournament entry', 2500, 'UPI', 'Chaos Cup 2026 — entry fee'],
  ['2026-10-24', 'expense', 'Travel', 3400, 'Cash', 'Chaos Cup — away travel'],
  ['2026-11-05', 'expense', 'Ground rent', 9500, 'Bank Transfer', 'Alphaloop — Nov rent'],
  ['2026-11-07', 'expense', 'Ground rent', 6000, 'Bank Transfer', 'Ravet — Nov rent'],
  ['2026-11-22', 'income', 'Tournament prize', 9000, 'Cash', 'Future Six U13 — Future Six Trophy champions'],
  ['2026-11-30', 'expense', 'Salaries', 40000, 'Bank Transfer', 'Coach salaries — Nov'],
  ['2026-11-22', 'expense', 'Equipment', 4800, 'UPI', 'Winning cup, medals & first-aid restock'],
  ['2026-11-15', 'income', 'Kit sales', 7200, 'UPI', 'Winners tee pre-order — Future Six squad'],
  ['2026-11-29', 'expense', 'Medical', 1200, 'Cash', 'Ankle wrap & spray — U13 camp'],
  ['2026-07-19', 'income', 'Sponsorship', 5000, 'Bank Transfer', 'Decathlon Nigdi — kit sponsor (Jul)'],
  ['2026-09-19', 'income', 'Sponsorship', 5000, 'Bank Transfer', 'Decathlon Nigdi — kit sponsor (Sep)'],
];
BULK.forEach(([date, type, category, amount, mode, note]) => TRANSACTIONS.push(tx(date, type, category, amount, mode, note)));

/* December 2026 — current month. Some paid today, some pending, some overdue. */
const DEC_PAID = [ // playerId, [day, mode]
  ['p01', [1, 'UPI']], ['p02', [2, 'Cash']], ['p03', [4, 'UPI']], ['p05', [5, 'Bank Transfer']], ['p07', [3, 'UPI']],
  ['p08', [6, 'UPI']], ['p09', [7, 'Cash']], ['p11', [8, 'UPI']], ['p12', [10, 'UPI']], ['p13', [10, 'Bank Transfer']],
  ['p15', [9, 'UPI']], ['p17', [5, 'UPI']], ['p18', [4, 'Cash']], ['p20', [10, 'UPI']], ['p22', [2, 'UPI']], ['p25', [6, 'UPI']],
];
DEC_PAID.forEach(([pid, [day, mode]]) => {
  TRANSACTIONS.push(tx(iso(new Date(2026, 11, day)), 'income', 'Fees', feeOf(pid), mode, `Monthly fee — Dec 2026`, pid));
});
TRANSACTIONS.push(tx('2026-12-05', 'expense', 'Ground rent', 9500, 'Bank Transfer', 'Alphaloop — Dec rent'));
TRANSACTIONS.push(tx('2026-12-07', 'expense', 'Ground rent', 6000, 'Bank Transfer', 'Ravet — Dec rent'));
TRANSACTIONS.push(tx('2026-12-10', 'expense', 'Equipment', 3200, 'UPI', 'Winter training bibs & cones'));
TRANSACTIONS.push(tx('2026-12-08', 'income', 'Trial fees', 2500, 'Cash', 'December open trial — 10 kids'));

/* ───────────────────────── MATCHES ───────────────────────── */
const MATCHES = [
  { id: 'm01', date: '2026-08-02', time: '19:00', opponent: 'Chaos XI', venue: 'Ravet Sports Arena', batchId: 'bt_openage', competition: 'Ravet Sports Arena Cup — Final', status: 'completed', ourGoals: 3, oppGoals: 2, scorers: ['p20', 'p17', 'p20'], motm: 'p20', result: 'W' },
  { id: 'm02', date: '2026-08-15', time: '17:00', opponent: 'Dynamo PCMC', venue: 'Alphaloop, Nigdi', batchId: 'bt_openage', competition: 'GD Premier League — Final', status: 'completed', ourGoals: 1, oppGoals: 2, scorers: ['p20'], motm: 'p20', result: 'L' },
  { id: 'm03', date: '2026-09-12', time: '16:30', opponent: 'Chakan Warriors', venue: 'Alphaloop, Nigdi', batchId: 'bt_elite5s', competition: 'Elite 5s League', status: 'completed', ourGoals: 5, oppGoals: 1, scorers: ['p12', 'p12', 'p16', 'p16', 'p14'], motm: 'p12', result: 'W' },
  { id: 'm04', date: '2026-10-17', time: '20:30', opponent: 'Chakan Warriors', venue: 'Alphaloop, Nigdi', batchId: 'bt_elite5s', competition: 'Elite 5s — Final', status: 'completed', ourGoals: 4, oppGoals: 2, scorers: ['p12', 'p12', 'p16', 'p14'], motm: 'p12', result: 'W' },
  { id: 'm05', date: '2026-10-25', time: '18:00', opponent: 'FC Scholars', venue: 'PCMC Maidan, Pimpri', batchId: 'bt_openage', competition: 'Chaos Cup 2026 — Final', status: 'completed', ourGoals: 1, oppGoals: 1, scorers: ['p18'], motm: 'p17', result: 'D' },
  { id: 'm06', date: '2026-11-22', time: '08:00', opponent: 'FC Scholars', venue: 'Ravet Sports Arena', batchId: 'bt_futuresix', competition: 'Future Six Trophy — Final', status: 'completed', ourGoals: 2, oppGoals: 0, scorers: ['p01', 'p06'], motm: 'p01', result: 'W' },
  { id: 'm07', date: '2026-12-06', time: '08:00', opponent: 'Tathawade Dynamos', venue: 'Alphaloop, Nigdi', batchId: 'bt_u18', competition: 'Friendly', status: 'completed', ourGoals: 2, oppGoals: 0, scorers: ['p09', 'p09'], motm: 'p09', result: 'W' },
  { id: 'm08', date: '2026-12-13', time: '06:30', opponent: 'Vibrant Cosmos', venue: 'Alphaloop, Nigdi', batchId: 'bt_futuresix', competition: 'Friendly', status: 'scheduled' },
  { id: 'm09', date: '2026-12-14', time: '07:00', opponent: 'Wakad FC', venue: 'PCMC Maidan, Pimpri', batchId: 'bt_sunday', competition: 'Sunday League', status: 'scheduled' },
  { id: 'm10', date: '2026-12-20', time: '20:00', opponent: 'Chaos XI', venue: 'Ravet Sports Arena', batchId: 'bt_openage', competition: 'GD Premier League', status: 'scheduled' },
  { id: 'm11', date: '2027-01-03', time: '19:30', opponent: 'Chakan Warriors', venue: 'Chakan', batchId: 'bt_elite5s', competition: 'Elite 5s — League', status: 'scheduled' },
];

/* ───────────────────────── TOURNAMENTS & HONOURS ───────────────────────── */
const TOURNAMENTS = [
  { id: 't01', name: 'Ravet Sports Arena Cup', date: '2026-08-02', ageGroup: 'Open Age', result: 'Winners', note: 'Final 3–2 vs Chaos XI' },
  { id: 't02', name: 'GD Premier League (8-a-side)', date: '2026-08-15', ageGroup: 'Open Age', result: 'Runners-up', note: 'Final 1–2 vs Dynamo PCMC' },
  { id: 't03', name: 'Elite 5s', date: '2026-10-17', ageGroup: 'Open Age · 5-a-side', result: 'Winners', note: 'Final 4–2 vs Chakan Warriors' },
  { id: 't04', name: 'Chaos Cup 2026', date: '2026-10-25', ageGroup: 'Open Age', result: 'Runners-up', note: 'Final 1–1 (pens 3–4) vs FC Scholars' },
  { id: 't05', name: 'Future Six U13 — Future Six Trophy', date: '2026-11-22', ageGroup: 'U13', result: 'Winners', note: 'Final 2–0 vs FC Scholars' },
  { id: 't06', name: 'Crusaders Premier League', date: '2025-10-04', ageGroup: 'Open Age', result: 'Winners', note: '2025/26 season' },
  { id: 't07', name: 'Sunday League', date: '2025-06-08', ageGroup: 'Open Age', result: 'Runners-up', note: '2025 season' },
  { id: 't08', name: 'Wakad Premier League', date: '2025-04-14', ageGroup: 'Open Age', result: 'Runners-up', note: '2025 season' },
];

const INDIVIDUAL_AWARDS = [
  { id: 'a01', playerName: 'Abhinay Galve', playerId: 'p01', award: 'Best Striker', event: 'Future Six U13 · 22.11.2026' },
  { id: 'a02', playerName: 'Shaunak Pawar', playerId: 'p02', award: 'Best Goalkeeper', event: 'Future Six U13 · 22.11.2026' },
  { id: 'a03', playerName: 'Aditya Khade', playerId: 'p12', award: 'Best Player', event: 'Elite 5s · 17.10.2026' },
  { id: 'a04', playerName: 'Aditya Khade', playerId: 'p12', award: 'Best Player', event: 'GD Premier League · 15.08.2026' },
  { id: 'a05', playerName: 'Amit Sharma', playerId: 'p13', award: 'Best Goalkeeper', event: 'Elite 5s · 17.10.2026' },
  { id: 'a06', playerName: 'Amit Sharma', playerId: 'p13', award: 'Best Goalkeeper', event: 'Sunday League · 08.06.2025' },
  { id: 'a07', playerName: 'Sushad Kundale', playerId: 'p17', award: 'Best Defender', event: 'Wakad Premier League · 14.04.2025' },
  { id: 'a08', playerName: 'Neev Mehta', playerId: 'p18', award: 'Best Defender', event: 'Crusaders Premier League · 04.10.2025' },
];

/* ───────────────────────── LEAVES ───────────────────────── */
const LEAVES = [
  { id: 'l01', playerId: 'p03', from: '2026-12-12', to: '2026-12-13', reason: 'Family function — out of station', status: 'pending', appliedOn: '2026-12-09' },
  { id: 'l02', playerId: 'p09', from: '2026-12-08', to: '2026-12-09', reason: 'Exam — school unit test', status: 'approved', appliedOn: '2026-12-06' },
  { id: 'l03', playerId: 'p06', from: '2026-11-28', to: '2026-11-29', reason: 'Travelling with parents', status: 'approved', appliedOn: '2026-11-24' },
  { id: 'l04', playerId: 'p22', from: '2026-11-15', to: '2026-11-15', reason: 'Not feeling well', status: 'rejected', appliedOn: '2026-11-14' },
];

/* ───────────────────────── INVENTORY ───────────────────────── */
const INVENTORY = [
  { id: 'i01', name: 'Match ball — Size 4', category: 'Balls', stock: 8, unit: 'pcs', lowAt: 4, vendor: 'Decathlon Nigdi', cost: 1650, lastPurchase: '2026-09-10' },
  { id: 'i02', name: 'Match ball — Size 5', category: 'Balls', stock: 5, unit: 'pcs', lowAt: 3, vendor: 'Decathlon Nigdi', cost: 1950, lastPurchase: '2026-09-10' },
  { id: 'i03', name: 'Training ball — Size 4', category: 'Balls', stock: 12, unit: 'pcs', lowAt: 6, vendor: 'Decathlon Nigdi', cost: 750, lastPurchase: '2026-08-20' },
  { id: 'i04', name: 'Bibs — set of 10 (mixed)', category: 'Training', stock: 2, unit: 'sets', lowAt: 2, vendor: 'SportsKart (online)', cost: 900, lastPurchase: '2026-08-20' },
  { id: 'i05', name: 'Agility cones (50 pc)', category: 'Training', stock: 30, unit: 'pcs', lowAt: 15, vendor: 'SportsKart (online)', cost: 600, lastPurchase: '2026-08-20' },
  { id: 'i06', name: 'Portable goal — 6×4 ft', category: 'Goals', stock: 2, unit: 'pcs', lowAt: 1, vendor: 'Arena Sports, Ravet', cost: 14000, lastPurchase: '2025-11-02' },
  { id: 'i07', name: 'Pop-up training goal', category: 'Goals', stock: 4, unit: 'pcs', lowAt: 2, vendor: 'Arena Sports, Ravet', cost: 2200, lastPurchase: '2026-03-11' },
  { id: 'i08', name: 'First-aid kit — full', category: 'Medical', stock: 3, unit: 'kits', lowAt: 2, vendor: 'Local pharmacy, Nigdi', cost: 1800, lastPurchase: '2026-11-22' },
  { id: 'i09', name: 'Jersey set — Home (Kids M)', category: 'Kit', stock: 9, unit: 'sets', lowAt: 5, vendor: 'Kickster (custom)', cost: 850, lastPurchase: '2026-07-25' },
  { id: 'i10', name: 'Jersey set — Home (Adult L)', category: 'Kit', stock: 7, unit: 'sets', lowAt: 5, vendor: 'Kickster (custom)', cost: 1100, lastPurchase: '2026-07-25' },
  { id: 'i11', name: 'Winners tee — Future Six 2026', category: 'Kit', stock: 22, unit: 'pcs', lowAt: 8, vendor: 'Kickster (custom)', cost: 350, lastPurchase: '2026-11-15' },
  { id: 'i12', name: 'Agility ladder', category: 'Training', stock: 2, unit: 'pcs', lowAt: 1, vendor: 'SportsKart (online)', cost: 1400, lastPurchase: '2025-12-18' },
  { id: 'i13', name: 'Ball pump + needles', category: 'Training', stock: 3, unit: 'pcs', lowAt: 2, vendor: 'Decathlon Nigdi', cost: 350, lastPurchase: '2026-02-14' },
  { id: 'i14', name: 'Whistle', category: 'Coaching', stock: 5, unit: 'pcs', lowAt: 2, vendor: 'Decathlon Nigdi', cost: 120, lastPurchase: '2024-11-30' },
  { id: 'i15', name: 'Water crate (24 bottles)', category: 'Operations', stock: 1, unit: 'crate', lowAt: 1, vendor: 'Local store, Nigdi', cost: 480, lastPurchase: '2026-12-08' },
];
const INVENTORY_ISSUES = [
  { id: 'is01', date: '2026-12-06', itemId: 'i03', batchId: 'bt_futuresix', qty: 6, note: 'Morning session balls' },
  { id: 'is02', date: '2026-12-03', itemId: 'i11', batchId: 'bt_futuresix', qty: 22, note: 'Issued to squad after final win' },
  { id: 'is03', date: '2026-11-30', itemId: 'i04', batchId: 'bt_u18', qty: 1, note: 'Set of 10 bibs issued' },
];

/* ───────────────────────── MATERIALS ───────────────────────── */
const MATERIALS = [
  { id: 'mat01', title: 'Rondo 4v2 — build-up through pressure', skill: 'Passing', type: 'video', url: 'https://www.youtube.com/results?search_query=rondo+4v2+football+drill', batchId: 'bt_futuresix', assignedOn: '2026-11-25', note: '15 min at start of session. Focus: first touch away from pressure.' },
  { id: 'mat02', title: 'Finishing circuit — 6 stations', skill: 'Shooting', type: 'video', url: 'https://www.youtube.com/results?search_query=football+finishing+circuit+drills', batchId: 'bt_u18', assignedOn: '2026-11-18', note: 'Stations: near-post, far-post, volley, 1v1, cut-back, rebound.' },
  { id: 'mat03', title: 'Beep test protocol & scoring sheet (PDF)', skill: 'Fitness', type: 'pdf', url: '', batchId: 'bt_openage', assignedOn: '2026-10-30', note: 'Run on 1 Dec. Results logged under Assessments.' },
  { id: 'mat04', title: 'Pressing triggers — U13 session plan', skill: 'Tactics', type: 'pdf', url: '', batchId: 'bt_futuresix', assignedOn: '2026-11-08', note: 'When to press: bad touch, back to goal, sideline trap.' },
  { id: 'mat05', title: 'GK positioning — angle & depth', skill: 'Goalkeeping', type: 'video', url: 'https://www.youtube.com/results?search_query=goalkeeper+positioning+angle+depth+drill', batchId: 'bt_futuresix', assignedOn: '2026-11-12', note: 'Shaunak to watch twice before Sunday.' },
  { id: 'mat06', title: 'Weak-foot wall passing — 10 min daily', skill: 'Passing', type: 'link', url: 'https://www.youtube.com/results?search_query=weak+foot+passing+wall+drill', batchId: '', assignedOn: '2026-10-12', note: 'Homework for all squads. Log in home diary.' },
  { id: 'mat07', title: '1v1 defending — body shape & jockey', skill: 'Defending', type: 'video', url: 'https://www.youtube.com/results?search_query=1v1+defending+body+shape+jockey+football', batchId: 'bt_futuresix', assignedOn: '2026-11-20', note: 'Pair with cone channel. No diving in.' },
  { id: 'mat08', title: 'Nutrition for young footballers (PDF)', skill: 'Fitness', type: 'pdf', url: '', batchId: '', assignedOn: '2026-09-14', note: 'Shared with all parents. No fried food on match day.' },
  { id: 'mat09', title: 'Dribbling box — close control ladder', skill: 'Dribbling', type: 'video', url: 'https://www.youtube.com/results?search_query=close+control+dribbling+ladder+drills', batchId: 'bt_u18', assignedOn: '2026-11-27', note: 'Use before technical block. Both feet.' },
  { id: 'mat10', title: 'Set-pieces — near-post flick routine', skill: 'Tactics', type: 'pdf', url: '', batchId: 'bt_openage', assignedOn: '2026-12-02', note: 'For the GD Premier League return fixture.' },
];

/* ───────────────────────── ASSESSMENTS ───────────────────────── */
const ASSESSMENTS = [];
{
  let aid = 5000;
  // Match ratings for completed matches
  MATCHES.filter(m => m.status === 'completed').forEach(m => {
    const scorers = m.scorers || [];
    PLAYERS.filter(p => p.batchId === m.batchId).forEach(p => {
      const g = scorers.filter(s => s === p.id).length;
      const base = 5 + rand() * 3 + (g > 0 ? Math.min(g * 1.2, 2) : 0) + (m.motm === p.id ? 1.5 : 0);
      ASSESSMENTS.push({
        id: 'as' + (aid++), playerId: p.id, date: m.date, type: 'Match rating',
        test: `vs ${m.opponent}`, value: Math.round(Math.min(base, 10) * 10) / 10, unit: '/10',
        note: g > 0 ? `${g} goal${g > 1 ? 's' : ''}${m.motm === p.id ? ' · MOTM' : ''}` : (m.motm === p.id ? 'MOTM' : ''),
      });
    });
  });
  // Fitness timeline — 30m sprint (seconds, lower better) and beep test (level)
  const fitnessFocus = ['p01', 'p08', 'p09', 'p12', 'p20', 'p25'];
  fitnessFocus.forEach(pid => {
    let sprint = 5.1 + rand() * 0.8, beep = 6.5 + rand() * 1.5;
    ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].forEach((month, i) => {
      sprint -= 0.06 + rand() * 0.08; beep += 0.15 + rand() * 0.2;
      ASSESSMENTS.push({ id: 'as' + (aid++), playerId: pid, date: month + '-15', type: 'Fitness', test: '30m sprint', value: Math.round(sprint * 100) / 100, unit: 's', note: '' });
      ASSESSMENTS.push({ id: 'as' + (aid++), playerId: pid, date: month + '-15', type: 'Fitness', test: 'Beep test', value: Math.round(beep * 10) / 10, unit: 'level', note: '' });
    });
  });
}

/* ───────────────────────── ANNOUNCEMENTS ───────────────────────── */
const ANNOUNCEMENTS = [
  { id: 'n01', date: '2026-12-09', audience: 'Future Six U13', message: 'Match vs Vibrant Cosmos on Sunday 13 Dec, 6:30 AM at Alphaloop. Bring boots, shin pads and water. Warm-up starts 6:15.', via: 'WhatsApp' },
  { id: 'n02', date: '2026-12-07', audience: 'All batches', message: 'December fees are due by the 5th. UPI: kaizenunited@okhdfcbank. Late fee ₹50 after 10th.', via: 'WhatsApp' },
  { id: 'n03', date: '2026-12-04', audience: 'Open Age', message: 'GD Premier League return fixture vs Chaos XI on 20 Dec, 8 PM at Ravet Sports Arena. Block your Sunday.', via: 'WhatsApp' },
  { id: 'n04', date: '2026-11-23', audience: 'All batches', message: '🏆 Future Six are champions! Training on Monday as usual — belts back on, standards up.', via: 'WhatsApp' },
  { id: 'n05', date: '2026-11-21', audience: 'Parents', message: 'Gurpurab Mubarak to all Kaizen families. Remember: seva, humility, and hard work — on and off the pitch.', via: 'WhatsApp' },
];

/* ───────────────────────── SETTINGS ───────────────────────── */
const SETTINGS = {
  clubName: 'Kaizen United FC',
  tagline: 'Player Development Academy · Believe & Achieve',
  whatsapp: '918788676665',
  upiId: 'kaizenunited@okhdfcbank',
  venue: 'Alphaloop Sports Complex, Sector 32A, Nigdi, PCMC 412101',
  feeDueDay: 5,
  season: '2026/27',
};

/* ───────────────────────── ASSEMBLY ───────────────────────── */
function buildSeed() {
  return {
    version: KUFC_SEED_VERSION,
    seededAt: new Date().toISOString(),
    settings: { ...SETTINGS },
    coaches: JSON.parse(JSON.stringify(COACHES)),
    grounds: JSON.parse(JSON.stringify(GROUNDS)),
    batches: JSON.parse(JSON.stringify(BATCHES)),
    players: JSON.parse(JSON.stringify(PLAYERS)),
    transactions: JSON.parse(JSON.stringify(TRANSACTIONS)),
    matches: JSON.parse(JSON.stringify(MATCHES)),
    tournaments: JSON.parse(JSON.stringify(TOURNAMENTS)),
    awards: JSON.parse(JSON.stringify(INDIVIDUAL_AWARDS)),
    leaves: JSON.parse(JSON.stringify(LEAVES)),
    inventory: JSON.parse(JSON.stringify(INVENTORY)),
    inventoryIssues: JSON.parse(JSON.stringify(INVENTORY_ISSUES)),
    materials: JSON.parse(JSON.stringify(MATERIALS)),
    assessments: JSON.parse(JSON.stringify(ASSESSMENTS)),
    announcements: JSON.parse(JSON.stringify(ANNOUNCEMENTS)),
    attendance: {}, // filled by user; demo starts empty for current week
  };
}
