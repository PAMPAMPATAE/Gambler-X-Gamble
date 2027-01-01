import { WONDERS, RESOURCE_ICON } from "./constants.js?v=27";
import {
  CASINO_ZONE_TH,
  CASINO_TAG_TH,
  CASINO_ABILITY_TH,
  EVIDENCE_TH,
  PROGRESS_TH
} from "./i18n.js?v=27";
import { getDeckIndicesForSeat, canFinalizeDraft } from "./game-engine.js?v=27";

let inspectedPlayerId = null;

const PROGRESS_CATEGORIES = [
  { id: "architecture", icon: "📐", label: "วางผัง" },
  { id: "strategy", icon: "🚨", label: "คุมเกม" },
  { id: "law", icon: "⚖️", label: "หมายจับ" },
  { id: "economy", icon: "🪙", label: "ฟอกชิป" }
];

const SCIENCE_SYMBOLS = [
  { key: "compass", icon: "🧭", label: "เข็มทิศ" },
  { key: "gear", icon: "⚙️", label: "เฟือง" },
  { key: "tablet", icon: "📄", label: "แฟ้ม" }
];

const ZONE_META = {
  rhodes: { color: "#ef4444", wood: "#7c5836", glow: "rgba(239, 68, 68, 0.35)" },
  halicarnassus: { color: "#a855f7", wood: "#7c5836", glow: "rgba(168, 85, 247, 0.35)" },
  giza: { color: "#f97316", wood: "#8a623a", glow: "rgba(249, 115, 22, 0.35)" },
  ephesus: { color: "#f43f5e", wood: "#7c5836", glow: "rgba(244, 63, 94, 0.35)" },
  olympia: { color: "#eab308", wood: "#855e36", glow: "rgba(234, 179, 8, 0.35)" },
  babylon: { color: "#22c55e", wood: "#6e5235", glow: "rgba(34, 197, 94, 0.35)" },
  alexandria: { color: "#3b82f6", wood: "#755537", glow: "rgba(59, 130, 246, 0.35)" }
};

function renderZoneSilhouettePaths(zoneId, fill = "currentColor") {
  switch (zoneId) {
    case "rhodes":
      return `
        <rect x="26" y="182" width="66" height="22" rx="2" fill="${fill}" />
        <rect x="168" y="182" width="66" height="22" rx="2" fill="${fill}" />
        <circle cx="130" cy="30" r="16" fill="${fill}" />
        <path d="M98,66 Q130,48 162,66 L176,104 Q166,118 152,110 L146,92 L146,136 L160,192 L136,192 L128,144 L120,192 L96,192 L112,136 L112,92 L104,112 Q88,118 82,102 Z" fill="${fill}" />
      `;
    case "halicarnassus":
      return `
        <rect x="44" y="180" width="172" height="24" rx="2" fill="${fill}" />
        <polygon points="130,14 206,78 54,78" fill="${fill}" />
        <rect x="52" y="92" width="156" height="88" fill="${fill}" />
      `;
    case "giza":
      return `<polygon points="130,14 242,202 18,202" fill="${fill}" />`;
    case "ephesus":
      return `
        <rect x="30" y="184" width="200" height="20" rx="2" fill="${fill}" />
        <polygon points="130,16 238,76 22,76" fill="${fill}" />
        <rect x="60" y="90" width="20" height="94" fill="${fill}" />
        <rect x="120" y="90" width="20" height="94" fill="${fill}" />
        <rect x="180" y="90" width="20" height="94" fill="${fill}" />
      `;
    case "olympia":
      return `
        <rect x="36" y="182" width="188" height="22" rx="2" fill="${fill}" />
        <rect x="46" y="24" width="168" height="158" rx="6" fill="${fill}" />
      `;
    case "babylon":
      return `
        <rect x="26" y="168" width="208" height="36" rx="3" fill="${fill}" />
        <rect x="40" y="138" width="180" height="30" rx="3" fill="${fill}" />
        <rect x="54" y="108" width="152" height="30" rx="3" fill="${fill}" />
      `;
    case "alexandria":
    default:
      return `
        <rect x="24" y="186" width="212" height="18" rx="2" fill="${fill}" />
        <polygon points="62,186 78,128 182,128 198,186" fill="${fill}" />
        <rect x="110" y="34" width="40" height="34" rx="4" fill="${fill}" />
        <polygon points="130,10 156,34 104,34" fill="${fill}" />
      `;
  }
}

function renderScaffoldingFrame(zoneId, woodColor) {
  const baseBeam = `<rect x="16" y="172" width="228" height="28" rx="4" fill="${woodColor}" opacity="0.86" />`;
  const roofPediment = `<polygon points="130,12 246,72 14,72" fill="${woodColor}" opacity="0.88" />`;

  if (zoneId === "giza") {
    return `<polygon points="130,10 246,202 14,202" fill="${woodColor}" opacity="0.72" />`;
  }
  if (zoneId === "babylon") {
    return `
      <rect x="22" y="154" width="216" height="46" rx="4" fill="${woodColor}" opacity="0.8" />
      <rect x="42" y="114" width="176" height="40" rx="4" fill="${woodColor}" opacity="0.76" />
      <rect x="64" y="74" width="132" height="40" rx="4" fill="${woodColor}" opacity="0.72" />
    `;
  }
  return `
    ${roofPediment}
    <rect x="34" y="72" width="24" height="102" fill="${woodColor}" opacity="0.68" />
    <rect x="118" y="72" width="24" height="102" fill="${woodColor}" opacity="0.68" />
    <rect x="202" y="72" width="24" height="102" fill="${woodColor}" opacity="0.68" />
    ${baseBeam}
  `;
}

export function renderZoneDraftSvg(zoneId) {
  const meta = ZONE_META[zoneId] || { color: "#eab308", glow: "rgba(234, 179, 8, 0.25)" };
  return `
    <svg viewBox="0 0 260 212" class="wonder-svg" style="color:${meta.color};filter:drop-shadow(0 4px 10px ${meta.glow});" aria-hidden="true">
      ${renderZoneSilhouettePaths(zoneId, "currentColor")}
    </svg>
  `;
}

function formatCard(card, hidden = false) {
  if (!card) return "ว่าง";
  if (hidden) return "❓ คว่ำอยู่";
  if (card.color === "grey") {
    const label = EVIDENCE_TH[card.resource] || card.resource;
    return `${RESOURCE_ICON[card.resource] || "⚙️"}<br>${label}`;
  }
  if (card.color === "yellow") return `🪙<br>ชิปติดสินบน`;
  if (card.color === "blue") return `🏆 ${card.vp} แต้ม${card.cat ? "<br>🐈 สายข่าว" : ""}`;
  if (card.color === "green") return `🕵️<br>${card.symbol.toUpperCase()}`;
  if (card.color === "red") return `🚨 ${card.shields}<br>${"📯".repeat(card.horns)}`;
  return card.color;
}

function stageEffectBadge(effect) {
  if (effect === "shield") return "🚨";
  if (effect === "science") return "🕵️";
  if (effect === "cat") return "🐈";
  if (effect === "coin") return "🪙";
  return "🎰";
}

function stageConditionSign(stage) {
  const op = stage.type === "same" ? "=" : "≠";
  return `${stage.count}${op}`;
}

function getMonumentTiles(zoneId) {
  if (zoneId === "giza") {
    return [
      { x: 46, y: 146, w: 46, h: 42 },
      { x: 107, y: 146, w: 46, h: 42 },
      { x: 168, y: 146, w: 46, h: 42 },
      { x: 84, y: 98, w: 92, h: 38 },
      { x: 102, y: 42, w: 56, h: 44 }
    ];
  }
  return [
    { x: 34, y: 94, w: 54, h: 62 },
    { x: 103, y: 94, w: 54, h: 62 },
    { x: 172, y: 94, w: 54, h: 62 },
    { x: 94, y: 164, w: 72, h: 36 },
    { x: 98, y: 26, w: 64, h: 44 }
  ];
}

function renderZoneMonumentSvg(wonder, player) {
  const tiles = getMonumentTiles(wonder?.id);
  const stages = wonder?.stages || [];
  const meta = ZONE_META[wonder?.id] || { color: "#eab308", wood: "#7c5836", glow: "rgba(234, 179, 8, 0.25)" };
  const tagText = CASINO_TAG_TH[wonder?.id] || wonder?.id || "";

  const slotMarkup = stages
    .map((s, idx) => {
      const tile = tiles[idx] || tiles[tiles.length - 1];
      const built = idx < player.stagesBuilt;
      const cond = stageConditionSign(s);
      const badge = stageEffectBadge(s.effect);
      const midX = tile.x + tile.w / 2;

      return `
        <g class="wonder-slot-shape ${built ? "built" : ""}">
          <rect x="${tile.x}" y="${tile.y}" width="${tile.w}" height="${tile.h}" rx="6" fill="${built ? "#eab308" : "#18181b"}" stroke="${built ? "#fef08a" : "#d6d3d1"}" stroke-width="2" />
          <text x="${midX}" y="${tile.y + tile.h * 0.38}" text-anchor="middle" fill="${built ? "#1c1917" : "#fafaf9"}" font-size="13" font-weight="900">${cond}</text>
          <text x="${midX}" y="${tile.y + tile.h * 0.82}" text-anchor="middle" fill="${built ? "#292524" : "#fde047"}" font-size="12" font-weight="800">${s.vp} ${badge}</text>
        </g>
      `;
    })
    .join("");

  return `
    <div class="wonder-monument-frame">
      <div class="wonder-graffiti-bg">${tagText}</div>
      <svg viewBox="0 0 260 212" class="wonder-monument-svg" aria-label="${CASINO_ZONE_TH[wonder?.id] || wonder?.name}">
        <g opacity="0.22" style="color:${meta.color};filter:drop-shadow(0 0 6px ${meta.glow});">
          ${renderZoneSilhouettePaths(wonder?.id, "currentColor")}
        </g>
        ${renderScaffoldingFrame(wonder?.id, meta.wood)}
        ${slotMarkup}
      </svg>
    </div>
  `;
}

function countResources(player) {
  const counts = { wood: 0, brick: 0, stone: 0, paper: 0, papyrus: 0, glass: 0 };
  (player.resources || []).forEach((r) => {
    const key = typeof r === "string" ? r : r?.resource || r?.type;
    if (key && Object.prototype.hasOwnProperty.call(counts, key)) counts[key] += 1;
  });
  return counts;
}

function countScience(player) {
  const counts = { compass: 0, gear: 0, tablet: 0 };
  (player.science || []).forEach((s) => {
    const key = String(typeof s === "string" ? s : s?.symbol || s?.type || "").toLowerCase();
    if (Object.prototype.hasOwnProperty.call(counts, key)) counts[key] += 1;
  });
  return counts;
}

function getOwnedProgressIds(player) {
  const set = new Set();
  (player.progressTokens || []).forEach((t) => {
    const id = typeof t === "string" ? t : t?.id;
    if (id) set.add(id);
  });
  return set;
}

function renderPlayerDeck(deckCards, sourceRole, canDrawThisDeck) {
  const topCard = deckCards?.[0];
  const count = deckCards?.length || 0;
  const cls = topCard ? topCard.color : "empty";
  const label = topCard ? formatCard(topCard, false) : "หมดกอง";
  const roleTag = sourceRole === "left" ? " (ซ้าย)" : sourceRole === "right" ? " (ขวา)" : "";

  return `
    <div class="player-deck-slot" title="กองไพ่${roleTag} (${count} ใบ)">
      <div class="player-deck-label">กองไพ่${roleTag}</div>
      <button type="button" class="player-deck-btn ${cls} ${canDrawThisDeck ? "drawable" : ""}" ${canDrawThisDeck ? "" : "disabled"}>${label}</button>
      <div class="player-deck-count">${count} ใบ</div>
    </div>
  `;
}

function renderSideDock(player) {
  const res = countResources(player);
  const sci = countScience(player);
  const soldiers = player.redCards || [];
  const ownedProgress = getOwnedProgressIds(player);
  const docsTotal = res.paper + res.papyrus + res.glass;

  const scienceHtml = SCIENCE_SYMBOLS.map((sym) => {
    const n = sci[sym.key] || 0;
    return `<div class="science-chip ${n > 0 ? "" : "empty"}" title="${sym.label}: ${n}"><span>${sym.icon}</span><span>${n}</span></div>`;
  }).join("");

  const soldierHtml = soldiers.length
    ? soldiers.map((c) => `<span class="soldier-card-mini">🚨${c.shields || 1}${"📯".repeat(c.horns || 0)}</span>`).join("")
    : `<span class="dock-empty">ไม่มี</span>`;

  const progressCatsHtml = PROGRESS_CATEGORIES.map((cat) => {
    const active = ownedProgress.has(cat.id);
    const th = PROGRESS_TH[cat.id];
    return `<div class="progress-cat-chip ${active ? "buff-active" : ""}" title="${th ? `${th.name}: ${th.desc}` : cat.label}"><span>${cat.icon}</span><span>${active ? "✓" : "0"}</span></div>`;
  }).join("");

  return `
    <aside class="seat-side-dock">
      <div class="dock-section-title">อุปกรณ์ปิดบ่อน</div>
      <div class="material-grid">
        <div class="material-chip" title="กุญแจผี"><span>🗝️</span><span>${res.wood}</span></div>
        <div class="material-chip" title="สายตัดไฟ"><span>🔌</span><span>${res.brick}</span></div>
        <div class="material-chip" title="บล็อกปิดทาง"><span>🧱</span><span>${res.stone}</span></div>
        <div class="material-chip" title="บัญชีลับ/เลนส์แฮ็ก"><span>📄</span><span>${docsTotal}</span></div>
        <div class="material-chip coin" style="grid-column: span 2;" title="ชิปติดสินบน"><span>🪙</span><span>${player.coins}</span></div>
      </div>
      <div class="dock-section-title">ถอดรหัส (${(player.science || []).length})</div>
      <div class="science-grid">${scienceHtml}</div>
      <div class="dock-section-title">กำลังจู่โจม ${soldiers.length ? `(${soldiers.length})` : ""}</div>
      <div class="soldier-strip">${soldierHtml}</div>
      <div class="dock-section-title">ทักษะ (${ownedProgress.size}/4)</div>
      <div class="progress-category-grid">${progressCatsHtml}</div>
    </aside>
  `;
}

export function renderLobby(room, roomId, myId) {
  document.getElementById("lobby-view").classList.remove("hidden");
  document.getElementById("draft-view").classList.add("hidden");
  document.getElementById("game-view").classList.add("hidden");
  document.getElementById("room-badge").classList.add("hidden");

  const waiting = document.getElementById("waiting-room");
  if (!room) return waiting.classList.add("hidden");

  waiting.classList.remove("hidden");
  document.getElementById("display-room-code").textContent = roomId;
  const list = document.getElementById("player-list");
  list.innerHTML = "";
  const members = Object.entries(room.members || {});
  members.forEach(([id, m]) => {
    const li = document.createElement("li");
    li.textContent = `${m.name}${id === room.hostId ? " (หัวหน้าชุด)" : ""}${id === myId ? " — คุณ" : ""}`;
    list.appendChild(li);
  });

  const startBtn = document.getElementById("btn-start");
  startBtn.classList.toggle("hidden", !(room.hostId === myId && members.length >= 2));
}

export function renderDraft(room, roomId, myId, onClaimWonder, onHostProceed) {
  document.getElementById("lobby-view").classList.add("hidden");
  document.getElementById("draft-view").classList.remove("hidden");
  document.getElementById("game-view").classList.add("hidden");

  const badge = document.getElementById("room-badge");
  badge.textContent = `ห้อง: ${roomId}`;
  badge.classList.remove("hidden");

  const draft = room.draftState;
  const picks = draft.picks || {};
  const myPick = picks[myId] || null;
  const pickedCount = draft.playerOrder.filter((pid) => Boolean(picks[pid])).length;

  document.getElementById("draft-status").textContent =
    `เลือกโซนแล้ว ${pickedCount} / ${draft.playerOrder.length} คน — ${
      myPick ? `คุณเลือก ${CASINO_ZONE_TH[myPick] || myPick} แล้ว` : "เลือกโซนเป้าหมาย (1 คนต่อ 1 โซน)"
    }`;

  const grid = document.getElementById("wonder-draft-grid");
  grid.innerHTML = "";

  WONDERS.forEach((wonder) => {
    const ownerEntry = Object.entries(picks).find(([, wId]) => wId === wonder.id);
    const ownerId = ownerEntry?.[0] || null;
    const isMine = ownerId === myId;
    const isTaken = Boolean(ownerId);

    const card = document.createElement("div");
    card.className = `wonder-pick-card ${isMine ? "picked-me" : isTaken ? "picked-other" : ""}`;
    const ownerName = ownerId ? draft.playerNames?.[ownerId] || room.members?.[ownerId]?.name || "สายลับ" : null;
    const totalVp = wonder.stages.reduce((sum, s) => sum + s.vp, 0);

    card.innerHTML = `
      <div>
        <div class="wonder-shape-box">${renderZoneDraftSvg(wonder.id)}</div>
        <div class="wonder-pick-title">🎰 ${CASINO_ZONE_TH[wonder.id] || wonder.name}</div>
        <div class="wonder-pick-meta">5 ด่าน • แต้มรวม ${totalVp}</div>
        <div class="wonder-pick-ability">${CASINO_ABILITY_TH[wonder.id] || ""}</div>
      </div>
      <div>
        ${
          ownerId
            ? `<div class="wonder-picked-by">${isMine ? "✓ โซนของคุณ" : `ถูกเลือกโดย: ${ownerName}`}</div>`
            : `<button class="btn primary" ${myPick ? "disabled" : ""}>เลือกโซนนี้</button>`
        }
      </div>
    `;
    const btn = card.querySelector("button");
    if (btn && !myPick && !isTaken) btn.onclick = () => onClaimWonder(wonder.id);
    grid.appendChild(card);
  });

  const hostBtn = document.getElementById("btn-host-proceed");
  if (room.hostId === myId && canFinalizeDraft(draft)) {
    hostBtn.classList.remove("hidden");
    hostBtn.onclick = onHostProceed;
  } else {
    hostBtn.classList.add("hidden");
  }
}

function positionSeatsAroundTable(gridEl, count) {
  const clusters = Array.from(gridEl.querySelectorAll(".seat-cluster"));
  const radiusX = count <= 2 ? 430 : count <= 4 ? 500 : 550;
  const radiusY = count <= 2 ? 260 : count <= 4 ? 405 : 435;
  clusters.forEach((cluster, idx) => {
    const angle = Math.PI / 2 + (idx / count) * Math.PI * 2;
    const x = Math.round(Math.cos(angle) * radiusX);
    const y = Math.round(Math.sin(angle) * radiusY);
    cluster.style.setProperty("--x", `${x}px`);
    cluster.style.setProperty("--y", `${y}px`);
    cluster.classList.toggle("dock-outside-left", x < -40);
  });
}

function renderPeaceTokens(state) {
  const container = document.getElementById("peace-tokens");
  if (!container) return;
  const max = state.conflictMax || 3;
  const flipped = state.conflictFlipped || 0;
  container.innerHTML = Array.from({ length: max }, (_, idx) => {
    const isWar = idx < flipped;
    return `<div class="peace-token ${isWar ? "active" : ""}">${isWar ? "🚨" : "🕊️"}</div>`;
  }).join("");
}

function updateCatTokenPosition(state, gridEl) {
  const token = document.getElementById("cat-token");
  const stage = document.querySelector(".table-stage");
  const homeLabel = document.getElementById("cat-home-slot");
  if (!token || !stage) return;

  const ownerId = state.catOwnerId;
  if (!ownerId || !state.players[ownerId]) {
    token.style.left = "50%";
    token.style.top = "calc(50% - 175px)";
    if (homeLabel) homeLabel.textContent = "🐈 กองกลาง";
    return;
  }

  const ownerName = state.players[ownerId].name;
  if (homeLabel) homeLabel.textContent = `🐈 ${ownerName}`;

  const cluster = gridEl?.querySelector(`.seat-cluster[data-pid="${ownerId}"]`);
  if (!cluster || window.innerWidth <= 1120) {
    token.style.left = "50%";
    token.style.top = "calc(50% - 175px)";
    return;
  }

  const stageRect = stage.getBoundingClientRect();
  const rect = cluster.getBoundingClientRect();
  token.style.left = `${Math.round(rect.right - stage.scrollLeft - stageRect.left - 14)}px`;
  token.style.top = `${Math.round(rect.top - stage.scrollTop - stageRect.top + 14)}px`;
}

function renderPlayerInspector(state) {
  const panel = document.getElementById("player-inspector");
  if (!panel) return;
  if (!inspectedPlayerId || !state.players[inspectedPlayerId]) return panel.classList.add("hidden");

  const p = state.players[inspectedPlayerId];
  const wonder = WONDERS.find((w) => w.id === p.wonderId);
  const zoneName = CASINO_ZONE_TH[p.wonderId] || p.wonderName;

  panel.classList.remove("hidden");
  panel.innerHTML = `
    <div class="player-header">
      <strong>${p.name} — ${zoneName}</strong>
      <button id="btn-close-inspector" class="btn secondary" style="flex:0 0 auto;padding:4px 10px;">ปิด</button>
    </div>
    <div class="wonder-stages">
      ${wonder.stages.map((s, idx) => `<div class="stage ${idx < p.stagesBuilt ? "built" : ""}"><span>${stageConditionSign(s)} (${stageEffectBadge(s.effect)})</span><span>${idx < p.stagesBuilt ? "✓ " : ""}${s.vp}</span></div>`).join("")}
    </div>
  `;
  document.getElementById("btn-close-inspector")?.addEventListener("click", () => {
    inspectedPlayerId = null;
    panel.classList.add("hidden");
  });
}

export function renderGame(state, roomId, myId, handlers) {
  document.getElementById("lobby-view").classList.add("hidden");
  document.getElementById("draft-view").classList.add("hidden");
  document.getElementById("game-view").classList.remove("hidden");

  const badge = document.getElementById("room-badge");
  badge.textContent = `ห้อง: ${roomId}`;
  badge.classList.remove("hidden");

  const activeId = state.playerOrder[state.turnIndex];
  const isMyTurn = activeId === myId && !state.pendingProgressPickerId && state.phase === "playing";
  const myPlayer = state.players[myId] || state.players[activeId];
  const { left, right } = getDeckIndicesForSeat(myPlayer.seat, state.playerOrder.length);

  document.getElementById("turn-indicator").textContent = isMyTurn ? "🟢 ตาของคุณ" : `ตา: ${state.players[activeId].name}`;
  renderPeaceTokens(state);

  const centerCard = state.centerDeck?.[0];
  const canPeekCenter = state.catOwnerId === myId;
  const centerBtn = document.getElementById("btn-draw-center");
  centerBtn.className = "card-btn " + (canPeekCenter ? (centerCard?.color || "card-back") : "card-back");
  centerBtn.innerHTML = formatCard(centerCard, !canPeekCenter);
  centerBtn.disabled = !isMyTurn || !centerCard;
  centerBtn.onclick = () => handlers.onDraw("center");

  const centerCountEl = document.getElementById("center-deck-count");
  if (centerCountEl) {
    const remaining = state.centerDeck?.length || 0;
    centerCountEl.textContent = canPeekCenter ? `${remaining} ใบ • แอบดูได้` : `${remaining} ใบ`;
  }

  const pool = document.getElementById("progress-pool");
  pool.innerHTML = state.progressVisible.map((t) => {
    const th = PROGRESS_TH[t.id] || { icon: "🕵️", name: t.name, desc: t.desc };
    return `<div class="progress-disc" title="${th.name}: ${th.desc}"><span class="progress-disc-icon">${th.icon}</span><span class="progress-disc-label">${th.name}</span></div>`;
  }).join("");

  const startIdx = Math.max(0, state.playerOrder.indexOf(myPlayer.id));
  const orderedIds = [...state.playerOrder.slice(startIdx), ...state.playerOrder.slice(0, startIdx)];
  const grid = document.getElementById("players-grid");
  grid.innerHTML = "";

  orderedIds.forEach((pid) => {
    const p = state.players[pid];
    const wonder = WONDERS.find((w) => w.id === p.wonderId);
    const zoneName = CASINO_ZONE_TH[p.wonderId] || p.wonderName;
    const deckCards = state.decks[p.seat] || [];
    const isMe = pid === myId;
    const sourceRole = p.seat === left ? "left" : p.seat === right ? "right" : null;
    const canDrawThisDeck = isMyTurn && Boolean(sourceRole) && deckCards.length > 0;

    const cluster = document.createElement("div");
    cluster.className = `seat-cluster ${pid === activeId ? "active-turn" : ""} ${isMe ? "me" : ""}`;
    cluster.dataset.pid = pid;
    cluster.innerHTML = `
      <div class="seat-pod">
        <div class="seat-header">
          <div style="min-width:0;">
            <div class="seat-name">${p.name}${isMe ? " ★" : ""}</div>
            <div class="seat-wonder-tag">${zoneName} • ${p.stagesBuilt}/5</div>
          </div>
          <div class="seat-scores"><span>🚨${p.militaryTokens} 🏆${p.blueVp}</span></div>
        </div>
        <div class="seat-board-body">
          ${renderPlayerDeck(deckCards, sourceRole, canDrawThisDeck)}
          ${renderZoneMonumentSvg(wonder, p)}
        </div>
      </div>
      ${renderSideDock(p)}
    `;

    const deckBtn = cluster.querySelector(".player-deck-btn");
    if (deckBtn && canDrawThisDeck) deckBtn.onclick = () => handlers.onDraw(sourceRole);
    cluster.querySelector(".seat-pod").onclick = () => {
      inspectedPlayerId = inspectedPlayerId === pid ? null : pid;
      renderPlayerInspector(state);
    };
    grid.appendChild(cluster);
  });

  positionSeatsAroundTable(grid, orderedIds.length);
  updateCatTokenPosition(state, grid);
  renderPlayerInspector(state);

  document.getElementById("game-log").innerHTML = state.log.slice(0, 12).map((l) => `<div>• ${l}</div>`).join("");

  const overlay = document.getElementById("modal-overlay");
  const box = document.getElementById("modal-content");
  if (state.pendingProgressPickerId === myId) {
    overlay.classList.remove("hidden");
    box.innerHTML = `<h3>🕵️ เลือกทักษะปิดบ่อน</h3><div class="modal-actions"></div>`;
    const actions = box.querySelector(".modal-actions");
    state.progressVisible.forEach((t, idx) => {
      const th = PROGRESS_TH[t.id] || { icon: "🕵️", name: t.name, desc: t.desc };
      const b = document.createElement("button");
      b.className = "btn primary modal-progress-btn";
      b.innerHTML = `<span style="font-size:1.3rem;">${th.icon}</span><span><strong>${th.name}</strong> — ${th.desc}</span>`;
      b.onclick = () => handlers.onPickProgress(idx);
      actions.appendChild(b);
    });
  } else if (state.phase === "gameover" && state.finalScores) {
    overlay.classList.remove("hidden");
    const rows = Object.values(state.finalScores)
      .sort((a, b) => b.vp - a.vp)
      .map((s) => `<div><strong>${s.name}</strong>: ${s.vp} แต้ม (ปิด ${s.stages} ด่าน)</div>`)
      .join("");
    box.innerHTML = `<h3>🏁 สรุปคะแนนภารกิจปิดคาสิโน</h3>${rows}`;
  } else {
    overlay.classList.add("hidden");
  }
}
