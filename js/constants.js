export const RESOURCES = ["wood", "stone", "brick", "papyrus", "glass"];
export const SCIENCE_SYMBOLS = ["compass", "gear", "tablet"];

export const RESOURCE_ICON = {
  wood: "🗝️",
  stone: "🧱",
  brick: "🔌",
  papyrus: "📄",
  paper: "📄",
  glass: "🔎",
  coin: "🪙"
};

export const SCIENCE_ICON = {
  compass: "📡",
  gear: "🎛️",
  tablet: "💾"
};

export const CONFLICT_TOKENS_BY_PLAYERS = {
  2: 3,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 6
};

// 7 Casino Sectors (5 raid checkpoints each)
export const WONDERS = [
  {
    id: "giza",
    name: "VIP High-Roller Pyramid",
    code: "SEC-01",
    accent: "#f59e0b",
    stages: [
      { id: 0, count: 2, type: "same", vp: 4, effect: null },
      { id: 1, count: 2, type: "diff", vp: 5, effect: null },
      { id: 2, count: 3, type: "same", vp: 6, effect: null },
      { id: 3, count: 3, type: "diff", vp: 7, effect: null },
      { id: 4, count: 4, type: "same", vp: 8, effect: null }
    ]
  },
  {
    id: "rhodes",
    name: "Main Gate & Bouncers",
    code: "SEC-02",
    accent: "#ef4444",
    stages: [
      { id: 0, count: 2, type: "same", vp: 4, effect: null },
      { id: 1, count: 2, type: "diff", vp: 4, effect: "shield" },
      { id: 2, count: 3, type: "same", vp: 5, effect: null },
      { id: 3, count: 3, type: "diff", vp: 6, effect: "shield" },
      { id: 4, count: 4, type: "same", vp: 7, effect: null }
    ]
  },
  {
    id: "alexandria",
    name: "CCTV Control Tower",
    code: "SEC-03",
    accent: "#3b82f6",
    stages: [
      { id: 0, count: 2, type: "same", vp: 4, effect: null },
      { id: 1, count: 2, type: "diff", vp: 3, effect: "any_deck" },
      { id: 2, count: 3, type: "same", vp: 5, effect: null },
      { id: 3, count: 3, type: "diff", vp: 6, effect: "any_deck" },
      { id: 4, count: 4, type: "same", vp: 7, effect: null }
    ]
  },
  {
    id: "ephesus",
    name: "Grand Roulette Hall",
    code: "SEC-04",
    accent: "#ec4899",
    stages: [
      { id: 0, count: 2, type: "same", vp: 3, effect: null },
      { id: 1, count: 2, type: "diff", vp: 3, effect: "center_top" },
      { id: 2, count: 3, type: "same", vp: 4, effect: "center_top" },
      { id: 3, count: 3, type: "diff", vp: 5, effect: "center_top" },
      { id: 4, count: 4, type: "same", vp: 7, effect: null }
    ]
  },
  {
    id: "babylon",
    name: "Sky Lounge & Bar",
    code: "SEC-05",
    accent: "#22c55e",
    stages: [
      { id: 0, count: 2, type: "same", vp: 3, effect: null },
      { id: 1, count: 2, type: "diff", vp: 3, effect: "progress" },
      { id: 2, count: 3, type: "same", vp: 5, effect: null },
      { id: 3, count: 3, type: "diff", vp: 5, effect: "progress" },
      { id: 4, count: 4, type: "same", vp: 7, effect: null }
    ]
  },
  {
    id: "olympia",
    name: "Poker Arena Pit",
    code: "SEC-06",
    accent: "#eab308",
    stages: [
      { id: 0, count: 2, type: "same", vp: 3, effect: null },
      { id: 1, count: 2, type: "diff", vp: 3, effect: "neighbors_top" },
      { id: 2, count: 3, type: "same", vp: 5, effect: null },
      { id: 3, count: 3, type: "diff", vp: 5, effect: "neighbors_top" },
      { id: 4, count: 4, type: "same", vp: 7, effect: null }
    ]
  },
  {
    id: "halicarnassus",
    name: "Subterranean Cash Vault",
    code: "SEC-07",
    accent: "#a855f7",
    stages: [
      { id: 0, count: 2, type: "same", vp: 3, effect: null },
      { id: 1, count: 2, type: "diff", vp: 3, effect: "pick_from_5" },
      { id: 2, count: 3, type: "same", vp: 5, effect: null },
      { id: 3, count: 3, type: "diff", vp: 6, effect: "pick_from_5" },
      { id: 4, count: 4, type: "same", vp: 7, effect: null }
    ]
  }
];

export const PROGRESS_TOKENS = [
  { id: "urbanism", name: "Urbanism", desc: "โบนัสเมื่อเก็บอุปกรณ์หรือชิป" },
  { id: "arts", name: "Arts", desc: "+4 แต้ม (ไม่ครบ 5 ด่าน) / +6 (ครบ 5 ด่าน)" },
  { id: "engineering", name: "Engineering", desc: "ข้ามเงื่อนไขชุดอุปกรณ์ซ้ำ/ต่าง" },
  { id: "tactics", name: "Tactics", desc: "+2 กำลังจู่โจมตอนปะทะ" },
  { id: "politics", name: "Politics", desc: "+1 แต้มต่อการ์ดสายข่าวแมว" },
  { id: "strategy", name: "Strategy", desc: "+1 แต้มต่อเหรียญจู่โจม" },
  { id: "education", name: "Education", desc: "+2 แต้มต่อทักษะที่มี" },
  { id: "culture", name: "Culture", desc: "+4 แต้มท้ายภารกิจ" },
  { id: "economy", name: "Economy", desc: "ชิปติดสินบนนับเป็น 2 พลังอุปกรณ์" },
  { id: "law", name: "Law", desc: "เพิ่มพลังถอดรหัส 1 แต้ม" },
  { id: "architecture", name: "Architecture", desc: "+2 แต้มต่อด่านที่ปิดสำเร็จ" }
];

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildSharedPool(playerCount) {
  const n = Math.min(7, Math.max(2, playerCount));
  const pool = [];

  const greyPerType = Math.max(4, n * 2);
  RESOURCES.forEach((res) => {
    for (let i = 0; i < greyPerType; i++) {
      pool.push({ color: "grey", resource: res });
    }
  });

  const yellowCount = n * 4;
  for (let i = 0; i < yellowCount; i++) {
    pool.push({ color: "yellow", resource: "coin" });
  }

  const greenPerSymbol = Math.max(3, Math.ceil(n * 1.5));
  SCIENCE_SYMBOLS.forEach((sym) => {
    for (let i = 0; i < greenPerSymbol; i++) {
      pool.push({ color: "green", symbol: sym });
    }
  });

  const blueSets = Math.max(2, n);
  for (let i = 0; i < blueSets; i++) {
    pool.push({ color: "blue", vp: 3, cat: false });
    pool.push({ color: "blue", vp: 2, cat: true });
    pool.push({ color: "blue", vp: 2, cat: true });
  }

  const redSets = Math.max(2, n);
  for (let i = 0; i < redSets; i++) {
    pool.push({ color: "red", shields: 1, horns: 0 });
    pool.push({ color: "red", shields: 1, horns: 1 });
    pool.push({ color: "red", shields: 1, horns: 2 });
  }

  return shuffle(pool);
}

export function dealGameDecks(playerCount, perPlayerCount = 25, centerCount = 36) {
  const n = Math.min(7, Math.max(2, playerCount));
  const needed = n * perPlayerCount + centerCount;
  const pool = [];

  while (pool.length < needed) {
    pool.push(...buildSharedPool(n));
  }

  const shuffled = shuffle(pool).slice(0, needed);
  const decks = {};

  for (let seat = 0; seat < n; seat++) {
    decks[seat] = shuffled.splice(0, perPlayerCount);
  }

  return {
    decks,
    centerDeck: shuffled.splice(0, centerCount)
  };
}
