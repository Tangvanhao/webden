(function () {
  const Hub = window.GameHub;
  if (!Hub) return;

  const SUITS = ["♠", "♥", "♦", "♣"];
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

  function createDeck() {
    const deck = [];
    for (const s of SUITS) for (const r of RANKS) deck.push({ suit: s, rank: r, red: s === "♥" || s === "♦" });
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function cardHtml(c, peek = false) {
    const isRoyal = ["A", "K", "Q", "J"].includes(c.rank);
    const royalMark = c.rank === "K" ? "♚" : c.rank === "Q" ? "♛" : c.rank === "J" ? "♞" : c.rank === "A" ? "✦" : "";
    const inner = `<div class="playing-card ${c.red ? "red" : ""} ${isRoyal ? "face-card" : ""}">
      <div class="card-corner">${c.rank}${c.suit}</div>
      <div class="card-center">${c.suit}${royalMark ? `<div class="card-royal-badge">${royalMark}</div>` : ""}</div>
      <div class="card-corner bottom">${c.rank}${c.suit}</div>
    </div>`;
    if (!peek) return inner;
    return `<div class="peek-wrap">${inner}<div class="peek-cover">KÉO NẶN</div></div>`;
  }

  function chipButtonsHtml(attr) {
    return `
      <button class="chip" ${attr}="1000">1K</button>
      <button class="chip selected" ${attr}="5000">5K</button>
      <button class="chip" ${attr}="10000">10K</button>
      <button class="chip" ${attr}="50000">50K</button>
      <button class="chip" ${attr}="100000">100K</button>
      <button class="chip" ${attr}="500000">500K</button>
      <button class="chip" ${attr}="1000000">1M</button>
      <button class="chip" ${attr}="5000000">5M</button>
      <button class="chip" ${attr}="10000000">10M</button>
      <button class="chip" ${attr}="allin" style="border-color:rgba(239,68,68,0.55);color:#fca5a5;">ALL IN</button>
    `;
  }

  /* 1. BACCARAT */
  function initBaccarat() {
    const root = document.getElementById("view-baccarat");
    let betAmt = 5000, busy = false;
    let bacBets = { player: 0, tie: 0, banker: 0 };
    root.innerHTML = `
      <section class="stage">
        <div class="vip-table-crest"><div class="dealer-cam-pill" style="background-image:url('/static/img/card-xocdia.jpg');"></div><div class="vip-crest-text"><strong>BACCARAT HOÀNG GIA VIP</strong><span>Nặn bài 3D · Không hoa hồng</span></div></div>
        <div class="status-banner" id="bac-status">Đặt cược Player / Banker / Hòa — Tự động chia bài khi hết 30s!</div>
        <div class="bac-table">
          <div class="bac-hand" style="border-color:rgba(59,130,246,0.55);"><div class="bac-label" style="color:#60a5fa;">🔵 PLAYER (<span id="bac-p-score">0</span> điểm)</div><div class="card-row" id="bac-p-cards"></div></div>
          <div class="bac-hand" style="border-color:rgba(239,68,68,0.55);"><div class="bac-label" style="color:#f87171;">🔴 BANKER (<span id="bac-b-score">0</span> điểm)</div><div class="card-row" id="bac-b-cards"></div></div>
        </div>
        <div class="actions"><button class="btn" id="bac-reveal-btn" style="display:none;">Mở Hết Bài</button></div>
        <div class="result-readout" id="bac-result"></div>
      </section>
      <section class="sub-board">
        <div class="sub-card" data-bac="player"><div class="sub-title" style="color:var(--xiu)">PLAYER</div><div class="sub-odd">Thưởng 1:1</div><div class="sub-amt" id="bac-amt-player">Cược: 0</div></div>
        <div class="sub-card" data-bac="tie"><div class="sub-title" style="color:var(--green)">HÒA (TIE)</div><div class="sub-odd">Thưởng 1:8</div><div class="sub-amt" id="bac-amt-tie">Cược: 0</div></div>
        <div class="sub-card" data-bac="banker"><div class="sub-title" style="color:var(--tai)">BANKER</div><div class="sub-odd">Thưởng 1:0.95</div><div class="sub-amt" id="bac-amt-banker">Cược: 0</div></div>
      </section>
      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-bval")}</div>
      </section>`;

    const syncBac = () => ["player", "tie", "banker"].forEach((k) => {
      document.getElementById(`bac-amt-${k}`).textContent = `Cược: ${Hub.fmt(bacBets[k])}`;
      root.querySelector(`[data-bac="${k}"]`).classList.toggle("active", bacBets[k] > 0);
    });
    root.querySelectorAll("[data-bac]").forEach((el) => {
      el.onclick = () => {
        if (busy) return;
        const k = el.dataset.bac;
        if ((k === "player" && bacBets.banker > 0) || (k === "banker" && bacBets.player > 0)) {
          document.getElementById("bac-status").textContent = "Chỉ được chọn Player hoặc Banker!"; return;
        }
        const amt = betAmt === "allin" ? Hub.getBalance() : betAmt;
        if (amt <= 0 || !Hub.spend(amt)) { document.getElementById("bac-status").textContent = "Không đủ xu!"; return; }
        bacBets[k] += amt; Hub.playBeep(740, 0.04); syncBac();
      };
    });
    root.querySelectorAll("[data-bval]").forEach((btn) => {
      btn.onclick = () => { root.querySelectorAll("[data-bval]").forEach((b) => b.classList.remove("selected")); btn.classList.add("selected"); betAmt = btn.dataset.bval === "allin" ? "allin" : Number(btn.dataset.bval); };
    });
    const bacVal = (c) => (c.rank === "A" ? 1 : ["10", "J", "Q", "K"].includes(c.rank) ? 0 : Number(c.rank));
    const handScore = (cards) => cards.reduce((s, c) => s + bacVal(c), 0) % 10;

    async function runBaccarat() {
      if (busy) return;
      busy = true;
      const wager = bacBets.player + bacBets.banker + bacBets.tie;
      let pCards, bCards, pScore, bScore;
      try {
        const live = await Hub.getLiveRound("baccarat");
        ({ pCards, bCards, pScore, bScore } = live.outcome);
      } catch (_) {
        const deck = createDeck();
        pCards = [deck.pop(), deck.pop()]; bCards = [deck.pop(), deck.pop()];
        pScore = handScore(pCards); bScore = handScore(bCards);
        if (pScore < 8 && bScore < 8) {
          let pThird = null;
          if (pScore <= 5) { pThird = deck.pop(); pCards.push(pThird); }
          if (!pThird) { if (bScore <= 5) bCards.push(deck.pop()); }
          else {
            const tv = bacVal(pThird);
            if (bScore <= 2 || (bScore === 3 && tv !== 8) || (bScore === 4 && tv >= 2 && tv <= 7) || (bScore === 5 && tv >= 4 && tv <= 7) || (bScore === 6 && (tv === 6 || tv === 7))) bCards.push(deck.pop());
          }
        }
        pScore = handScore(pCards); bScore = handScore(bCards);
      }
      const usePeek = Hub.isPeekEnabled();
      document.getElementById("bac-p-cards").innerHTML = pCards.map((c) => cardHtml(c, usePeek)).join("");
      document.getElementById("bac-b-cards").innerHTML = bCards.map((c) => cardHtml(c, usePeek)).join("");
      Hub.playSfx("card");
      document.getElementById("bac-p-score").textContent = usePeek ? "?" : pScore;
      document.getElementById("bac-b-score").textContent = usePeek ? "?" : bScore;
      document.getElementById("bac-result").textContent = "";
      const revBtn = document.getElementById("bac-reveal-btn");
      revBtn.style.display = usePeek ? "inline-block" : "none";

      let settled = false;
      const settleBac = () => {
        if (settled) return;
        settled = true;
        revBtn.style.display = "none";
        document.getElementById("bac-p-score").textContent = pScore;
        document.getElementById("bac-b-score").textContent = bScore;
        const winner = pScore > bScore ? "player" : bScore > pScore ? "banker" : "tie";
        let payout = 0;
        if (winner === "player") payout = bacBets.player * 2;
        else if (winner === "banker") payout = Math.floor(bacBets.banker * 1.95);
        else payout = bacBets.tie * 9 + bacBets.player + bacBets.banker;

        Hub.win(payout);
        const net = payout - wager;
        const badge = winner === "player" ? "P" : winner === "banker" ? "B" : "H";
        Hub.recordRound("baccarat", wager, payout, `${winner.toUpperCase()} (${pScore} vs ${bScore})`, badge, winner);
        if (net >= 50000) Hub.sendComment(`Baccarat về ${winner.toUpperCase()} (${pScore}-${bScore}), thắng +${Hub.fmt(net)} xu!`, true, "baccarat");
        document.getElementById("bac-result").innerHTML = `${winner.toUpperCase()} (${pScore} vs ${bScore}) · ${net >= 0 ? `<span style="color:var(--green)">+${Hub.fmt(net)} xu</span>` : `<span style="color:var(--tai)">${Hub.fmt(net)} xu</span>`}`;
        document.getElementById("bac-status").textContent = "Đặt cược cho phiên mới!";
        Hub.playSfx(net > 0 ? (payout >= wager * 4 ? "bigwin" : "win") : wager > 0 ? "lose" : "card");
        bacBets = { player: 0, tie: 0, banker: 0 }; syncBac();
        busy = false;
      };
      if (!usePeek) { settleBac(); return; }
      document.getElementById("bac-status").textContent = "Kéo từng lá cả 2 bên để nặn bài!";
      revBtn.onclick = () => { root.querySelectorAll(".peek-cover").forEach((c) => c.classList.add("revealed")); settleBac(); };
      Hub.attachPeek(root, settleBac);
    }
    Hub.autoHandlers.baccarat = {
      roll: () => runBaccarat(),
      reveal: () => { const b = document.getElementById("bac-reveal-btn"); if (b && b.style.display !== "none") b.click(); },
    };
  }

  /* 2. LÁI MÁY BAY / SUN PHỤNG AVIATOR */
  function initAviator() {
    const root = document.getElementById("view-aviator");
    let state = "idle", betAmt = 5000, activeWager = 0, cashedOut = false, mult = 1.0, crashAt = 2.0, startTs = 0;
    let avHistory = [1.82, 1.50, 6.24, 54.73, 1.64, 1.42, 1.04, 1.17];
    let avJackpot = 33841494;
    let totalFlyBet = 4540000, totalFlyWin = 11290000;

    root.innerHTML = `
      <section class="stage">
        <div class="av-top-strip">
          <div class="av-hist-pills" id="av-hist-pills"></div>
          <span style="color:var(--gold);flex-shrink:0;">🔥 PHỤNG HOÀNG</span>
        </div>
        <div class="av-canvas-wrap" id="av-stage">
          <div class="av-stats-mini">
            <span>CƯỢC: <strong id="av-tot-bet" style="color:#fff">4.54M</strong></span>
            <span>👁️ <strong id="av-players">35</strong></span>
            <span>THẮNG: <strong id="av-tot-win" style="color:#4ade80">11.29M</strong></span>
          </div>
          <div class="av-jackpot-orb">
            <div class="lbl">🔥 JACKPOT</div>
            <div class="val" id="av-jp-val">33,841,494</div>
          </div>
          <canvas id="av-canvas" width="1200" height="320"></canvas>
          <div class="av-mult" id="av-mult">x1.00</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
          <button type="button" class="btn-hex-green" id="av-bet-btn">ĐẶT CƯỢC <span style="display:block;font-size:10px;font-weight:600;opacity:0.9;">Phiên Sau</span></button>
          <button type="button" class="btn btn-gold" id="av-action-btn" style="display:none;padding:10px 28px;border-radius:999px;font-size:15px;">RÚT TIỀN</button>
          <div style="font-size:12px;color:#fde68a;font-weight:700;" id="av-status">Rút tiền - trước khi phụng chết!</div>
        </div>
      </section>
      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-aval")}</div>
      </section>`;

    const canvas = document.getElementById("av-canvas"), ctx = canvas.getContext("2d");
    const multEl = document.getElementById("av-mult"), statusEl = document.getElementById("av-status");
    const actionBtn = document.getElementById("av-action-btn"), betBtn = document.getElementById("av-bet-btn");
    let queuedWager = 0;

    function renderAvPills() {
      document.getElementById("av-hist-pills").innerHTML = avHistory.slice(-9).reverse().map((v) => {
        const cls = v >= 10 ? "av-pill-hi" : v >= 2 ? "av-pill-mid" : "av-pill-lo";
        return `<span class="${cls}">x${v.toFixed(2)}</span>`;
      }).join("");
    }
    renderAvPills();

    setInterval(() => {
      avJackpot += Math.floor(Math.random() * 4200);
      const jEl = document.getElementById("av-jp-val");
      if (jEl) jEl.textContent = Hub.fmt(avJackpot);
      if (state === "flying") {
        totalFlyWin += Math.floor(Math.random() * 140000);
        const wEl = document.getElementById("av-tot-win");
        if (wEl) wEl.textContent = (totalFlyWin / 1000000).toFixed(2) + "M";
      }
    }, 900);

    root.querySelectorAll("[data-aval]").forEach((btn) => {
      btn.onclick = () => { if (state === "flying") return; root.querySelectorAll("[data-aval]").forEach((b) => b.classList.remove("selected")); btn.classList.add("selected"); betAmt = btn.dataset.aval === "allin" ? "allin" : Number(btn.dataset.aval); };
    });

    betBtn.onclick = () => {
      if (state === "flying") return;
      const w = betAmt === "allin" ? Hub.getBalance() : betAmt;
      if (w <= 0 || !Hub.spend(w)) { statusEl.textContent = "Không đủ xu!"; return; }
      queuedWager += w;
      Hub.flyCoin(betBtn);
      statusEl.textContent = `Đã đặt ${Hub.fmt(queuedWager)} xu — Phụng chuẩn bị bay!`;
    };

    function drawFlight(progress, crashed) {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Panoramic radar gridlines
      ctx.save();
      ctx.strokeStyle = "rgba(245, 158, 11, 0.08)";
      ctx.lineWidth = 1;
      for (let gx = 80; gx < w; gx += 100) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 55; gy < h; gy += 55) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }
      ctx.restore();

      // Volcanic mountain silhouette at bottom (full width)
      ctx.fillStyle = "rgba(18, 4, 6, 0.88)";
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h - 42);
      ctx.lineTo(w * 0.16, h - 76);
      ctx.lineTo(w * 0.34, h - 32);
      ctx.lineTo(w * 0.56, h - 68);
      ctx.lineTo(w * 0.78, h - 34);
      ctx.lineTo(w, h - 78);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      const endX = Math.min(w - 110, 100 + progress * (w - 250));
      const endY = Math.max(66, h - 62 - Math.pow(progress, 1.25) * (h - 150));

      // Glowing fire aura under curve
      ctx.beginPath();
      ctx.moveTo(40, h - 42);
      ctx.quadraticCurveTo(endX * 0.52, endY + 28, endX, endY);
      ctx.lineTo(endX, h);
      ctx.lineTo(40, h);
      ctx.closePath();
      const areaGrad = ctx.createLinearGradient(0, endY, 0, h);
      areaGrad.addColorStop(0, crashed ? "rgba(239, 68, 68, 0.25)" : "rgba(249, 115, 22, 0.24)");
      areaGrad.addColorStop(1, "rgba(18, 4, 6, 0)");
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // Glowing fire trail
      const grad = ctx.createLinearGradient(40, h - 40, endX, endY);
      grad.addColorStop(0, "rgba(239, 68, 68, 0.14)");
      grad.addColorStop(0.6, "rgba(249, 115, 22, 0.65)");
      grad.addColorStop(1, "rgba(253, 224, 71, 0.98)");
      ctx.beginPath();
      ctx.moveTo(40, h - 42);
      ctx.quadraticCurveTo(endX * 0.52, endY + 28, endX, endY);
      ctx.strokeStyle = crashed ? "#ef4444" : grad;
      ctx.lineWidth = 6;
      ctx.stroke();

      // Animated 3D Glowing Fire Phoenix with Flapping Wings & Ember Trail
      ctx.save();
      ctx.translate(endX, endY - 4);
      const tFlap = performance.now() * 0.015;
      const wingY = Math.sin(tFlap) * 14;
      if (crashed) {
        const boomG = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
        boomG.addColorStop(0, "#fffbeb");
        boomG.addColorStop(0.35, "#f97316");
        boomG.addColorStop(0.75, "rgba(220, 38, 38, 0.7)");
        boomG.addColorStop(1, "rgba(220, 38, 38, 0)");
        ctx.fillStyle = boomG;
        ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.rotate(-0.14);
        // Trailing glowing fire embers
        for (let e = 0; e < 7; e++) {
          const ex = -22 - e * 11 - ((tFlap * 18 + e * 9) % 14);
          const ey = Math.sin(tFlap + e * 1.4) * 9 + e * 1.8;
          ctx.fillStyle = e % 2 === 0 ? "rgba(254, 240, 138, 0.85)" : "rgba(249, 115, 22, 0.75)";
          ctx.beginPath(); ctx.arc(ex, ey, Math.max(1.5, 4.5 - e * 0.45), 0, Math.PI * 2); ctx.fill();
        }
        // Tail fire plumes
        const tailG = ctx.createLinearGradient(-56, 8, -6, 0);
        tailG.addColorStop(0, "rgba(239, 68, 68, 0)");
        tailG.addColorStop(0.5, "rgba(249, 115, 22, 0.85)");
        tailG.addColorStop(1, "#fef08a");
        ctx.strokeStyle = tailG;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-8, 2); ctx.quadraticCurveTo(-30, -6 + wingY * 0.3, -58, 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-8, 4); ctx.quadraticCurveTo(-28, 12 - wingY * 0.2, -52, 16); ctx.stroke();

        // Upper & lower flaming wings
        const wingG = ctx.createLinearGradient(0, -28, 0, 22);
        wingG.addColorStop(0, "#fffbeb");
        wingG.addColorStop(0.45, "#fbbf24");
        wingG.addColorStop(1, "#dc2626");
        ctx.shadowColor = "#f97316";
        ctx.shadowBlur = 24;
        ctx.fillStyle = wingG;
        ctx.beginPath();
        ctx.moveTo(8, -2);
        ctx.quadraticCurveTo(-10, -34 + wingY, -34, -18 + wingY * 0.8);
        ctx.quadraticCurveTo(-18, -6, -8, 2);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(6, 3);
        ctx.quadraticCurveTo(-8, 26 - wingY * 0.7, -28, 14 - wingY * 0.5);
        ctx.quadraticCurveTo(-14, 6, -6, 1);
        ctx.closePath();
        ctx.fill();

        // Radiant Phoenix body & head crest
        ctx.fillStyle = "#fef08a";
        ctx.beginPath(); ctx.ellipse(4, 0, 18, 8, -0.08, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(18, -2); ctx.lineTo(30, 1); ctx.lineTo(18, 5); ctx.closePath(); ctx.fillStyle = "#f97316"; ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(15, -2, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    async function launchFlight() {
      if (state === "flying") return;
      activeWager = queuedWager; queuedWager = 0; cashedOut = false; mult = 1.0;
      totalFlyBet = 3200000 + Math.floor(Math.random() * 3500000);
      totalFlyWin = Math.floor(totalFlyBet * 0.4);
      document.getElementById("av-tot-bet").textContent = (totalFlyBet / 1000000).toFixed(2) + "M";
      document.getElementById("av-players").textContent = String(24 + Math.floor(Math.random() * 28));
      try {
        const live = await Hub.getLiveRound("aviator");
        crashAt = live.outcome.crashAt;
      } catch (_) {
        const r = Math.random();
        crashAt = r < 0.05 ? 1.0 : Math.max(1.05, Math.floor((0.96 / Math.max(1e-6, 1 - r)) * 100) / 100);
      }
      state = "flying"; startTs = performance.now(); multEl.style.color = "#a78bfa";
      Hub.playSfx("spin");
      if (activeWager > 0) {
        betBtn.style.display = "none";
        actionBtn.style.display = "inline-block";
        actionBtn.disabled = false;
        actionBtn.textContent = "RÚT TIỀN";
      }
      statusEl.textContent = activeWager > 0 ? "Rút tiền - trước khi phụng chết!" : "Phụng đang bay — Đặt cược cho phiên sau!";
      tick();
    }

    actionBtn.onclick = () => {
      if (state === "flying" && !cashedOut && activeWager > 0) {
        cashedOut = true;
        const payout = Math.floor(activeWager * mult);
        Hub.win(payout);
        Hub.recordRound("aviator", activeWager, payout, `Rút ở x${mult.toFixed(2)}`, `x${mult.toFixed(1)}`, "win");
        statusEl.innerHTML = `Khoe thắng <strong style="color:#4ade80">x${mult.toFixed(2)}</strong> (+${Hub.fmt(payout - activeWager)} xu)!`;
        actionBtn.disabled = true; Hub.playSfx(mult >= 5 ? "bigwin" : "coin");
      }
    };

    function tick() {
      if (state !== "flying") return;
      const elapsed = (performance.now() - startTs) / 1000;
      mult = Math.exp(0.16 * elapsed);
      if (mult >= crashAt) {
        mult = crashAt; state = "crashed"; multEl.textContent = `x${crashAt.toFixed(2)}`; multEl.style.color = "#ef4444";
        drawFlight(Math.min(1, elapsed / 12), true);
        avHistory.push(crashAt);
        renderAvPills();
        if (!cashedOut) {
          Hub.recordRound("aviator", activeWager, 0, `Phụng nổ ở x${crashAt.toFixed(2)}`, `x${crashAt.toFixed(1)}`, "lose");
          statusEl.textContent = `Phụng chết ở x${crashAt.toFixed(2)}! Bấm ĐẶT CƯỢC cho phiên sau.`; Hub.playSfx("boom");
        }
        actionBtn.style.display = "none";
        betBtn.style.display = "inline-block";
        return;
      }
      multEl.textContent = `x${mult.toFixed(2)}`;
      if (!cashedOut && activeWager > 0) actionBtn.textContent = `RÚT TIỀN (${Hub.fmt(Math.floor(activeWager * mult))} xu)`;
      drawFlight(Math.min(1, elapsed / 12), false);
      requestAnimationFrame(tick);
    }
    drawFlight(0.25, false);
    Hub.autoHandlers.aviator = { roll: launchFlight };
  }

  /* 3. POKER */
  function initPoker() {
    const root = document.getElementById("view-poker");
    let phase = "idle", betAmt = 5000, activeWager = 0, deck = [], hand = [], held = [false, false, false, false, false];
    root.innerHTML = `
      <section class="stage">
        <div class="pk-paytable">
          <span>Royal Flush<strong>250x</strong></span>
          <span>Straight Flush<strong>50x</strong></span>
          <span>Tứ Quý<strong>25x</strong></span>
          <span>Cù Lũ<strong>9x</strong></span>
          <span>Thùng<strong>6x</strong></span>
          <span>Sảnh<strong>4x</strong></span>
          <span>Sám Cô<strong>3x</strong></span>
          <span>Hai Đôi<strong>2x</strong></span>
          <span>Đôi J+<strong>1x</strong></span>
        </div>
        <div class="status-banner" id="pk-status">Chọn mức cược và nhấn Chia 5 Lá (Jacks or Better)</div>
        <div class="card-row" id="pk-cards"></div>
        <div class="result-readout" id="pk-result"></div>
      </section>
      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-pval")}</div>
        <div class="actions"><button class="btn btn-gold" id="pk-btn">Chia Bài</button></div>
      </section>`;

    const cardsEl = document.getElementById("pk-cards"), statusEl = document.getElementById("pk-status"), resultEl = document.getElementById("pk-result"), btnEl = document.getElementById("pk-btn");
    root.querySelectorAll("[data-pval]").forEach((btn) => {
      btn.onclick = () => { if (phase === "holding") return; root.querySelectorAll("[data-pval]").forEach((b) => b.classList.remove("selected")); btn.classList.add("selected"); betAmt = btn.dataset.pval === "allin" ? "allin" : Number(btn.dataset.pval); };
    });

    function renderHand() {
      cardsEl.innerHTML = hand.map((c, idx) => `<div class="pk-slot ${held[idx] ? "held" : ""}" data-idx="${idx}"><div class="pk-hold-tag">${held[idx] ? "GIỮ" : "ĐỔI"}</div>${cardHtml(c)}</div>`).join("");
      if (phase === "holding") cardsEl.querySelectorAll(".pk-slot").forEach((s) => (s.onclick = () => { const i = Number(s.dataset.idx); held[i] = !held[i]; renderHand(); }));
    }

    function evalPoker(cards) {
      const rankNum = (r) => (r === "A" ? 14 : r === "K" ? 13 : r === "Q" ? 12 : r === "J" ? 11 : Number(r));
      const nums = cards.map((c) => rankNum(c.rank)).sort((a, b) => a - b);
      const isFlush = new Set(cards.map((c) => c.suit)).size === 1;
      const isStraight = JSON.stringify(nums) === "[2,3,4,5,14]" || nums.every((v, i) => i === 0 || v === nums[i - 1] + 1);
      const counts = {}; nums.forEach((n) => (counts[n] = (counts[n] || 0) + 1));
      const freqs = Object.values(counts).sort((a, b) => b - a);
      if (isFlush && JSON.stringify(nums) === "[10,11,12,13,14]") return { name: "Royal Flush", badge: "RF", mult: 250 };
      if (isFlush && isStraight) return { name: "Straight Flush", badge: "SF", mult: 50 };
      if (freqs[0] === 4) return { name: "Tứ Quý", badge: "4K", mult: 25 };
      if (freqs[0] === 3 && freqs[1] === 2) return { name: "Cù Lũ", badge: "FH", mult: 9 };
      if (isFlush) return { name: "Thùng", badge: "FL", mult: 6 };
      if (isStraight) return { name: "Sảnh", badge: "ST", mult: 4 };
      if (freqs[0] === 3) return { name: "Sám Cô", badge: "3K", mult: 3 };
      if (freqs[0] === 2 && freqs[1] === 2) return { name: "Hai Đôi", badge: "2P", mult: 2 };
      if (freqs[0] === 2 && Number(Object.keys(counts).find((k) => counts[k] === 2)) >= 11) return { name: "Đôi J+", badge: "J+", mult: 1 };
      return { name: "Không thưởng", badge: "0", mult: 0 };
    }

    btnEl.onclick = () => {
      if (phase === "idle") {
        const wager = betAmt === "allin" ? Hub.getBalance() : betAmt;
        if (wager <= 0 || !Hub.spend(wager)) { statusEl.textContent = "Không đủ xu!"; return; }
        activeWager = wager; deck = createDeck(); hand = [0,1,2,3,4].map(() => deck.pop()); held = [false,false,false,false,false];
        phase = "holding"; resultEl.textContent = ""; btnEl.textContent = "Đổi Bài & Xét Thưởng"; statusEl.textContent = "Nhấn vào các lá muốn GIỮ lại rồi bấm Đổi Bài!"; Hub.playSfx("card"); renderHand();
      } else {
        for (let i = 0; i < 5; i++) if (!held[i]) hand[i] = deck.pop();
        phase = "idle"; btnEl.textContent = "Chia Bài"; renderHand();
        const res = evalPoker(hand); const payout = res.mult > 0 ? activeWager * (res.mult + 1) : 0;
        Hub.win(payout);
        Hub.recordRound("poker", activeWager, payout, res.name, res.badge, res.mult > 0 ? "win" : "lose");
        const net = payout - activeWager;
        resultEl.innerHTML = `<strong>${res.name}</strong> · ${net >= 0 ? `<span style="color:var(--green)">+${Hub.fmt(net)} xu</span>` : `<span style="color:var(--tai)">${Hub.fmt(net)} xu</span>`}`;
        Hub.playSfx("card"); Hub.playSfx(res.mult >= 9 ? "bigwin" : res.mult > 0 ? "win" : "lose");
      }
    };
  }

  /* 4. BẦU CUA (XOAY XÚC XẮC + NẶN BÁT) */
  function initBauCua() {
    const root = document.getElementById("view-baucua");
    const FACES = [{id:"nai",name:"Nai",icon:"🦌"},{id:"bau",name:"Bầu",icon:"🍐"},{id:"ga",name:"Gà",icon:"🐓"},{id:"ca",name:"Cá",icon:"🐟"},{id:"cua",name:"Cua",icon:"🦀"},{id:"tom",name:"Tôm",icon:"🦐"}];
    let chip = 5000, phase = "betting", pendingRes = [], bcBets = {nai:0,bau:0,ga:0,ca:0,cua:0,tom:0};
    root.innerHTML = `
      <section class="stage">
        <div class="status-banner" id="bc-status">Chọn linh vật đặt cược rồi nhấn Lắc Bầu Cua</div>
        <div class="bowl-area" id="bc-bowl">
          <div class="bc-dice-row" id="bc-dice"><div class="bc-die">🦌</div><div class="bc-die">🦀</div><div class="bc-die">🦐</div></div>
          <div class="bowl-lid open" id="bc-lid"><span>KÉO ĐỂ NẶN BÁT</span></div>
        </div>
        <div class="result-readout" id="bc-result"></div>
      </section>
      <section class="bc-grid">${FACES.map((f) => `<div class="sub-card" data-bc="${f.id}"><div style="font-size:34px;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.55));">${f.icon}</div><div class="sub-title" style="margin-top:4px;">${f.name}</div><div class="sub-odd">Trúng 1:1 · 1:2 · 1:3</div><div class="sub-amt" id="bc-amt-${f.id}">Cược: 0</div></div>`).join("")}</section>
      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-bcval")}</div>
      </section>`;

    const lid = document.getElementById("bc-lid"), bowl = document.getElementById("bc-bowl");
    const syncBC = () => FACES.forEach((f) => { document.getElementById(`bc-amt-${f.id}`).textContent = `Cược: ${Hub.fmt(bcBets[f.id])}`; root.querySelector(`[data-bc="${f.id}"]`).classList.toggle("active", bcBets[f.id] > 0); });
    root.querySelectorAll("[data-bcval]").forEach((btn) => (btn.onclick = () => { root.querySelectorAll("[data-bcval]").forEach((b) => b.classList.remove("selected")); btn.classList.add("selected"); chip = btn.dataset.bcval === "allin" ? "allin" : Number(btn.dataset.bcval); }));
    root.querySelectorAll("[data-bc]").forEach((c) => (c.onclick = () => {
      if (phase !== "betting") return;
      const amt = chip === "allin" ? Hub.getBalance() : chip;
      if (amt <= 0 || !Hub.spend(amt)) return;
      bcBets[c.dataset.bc] += amt; Hub.playBeep(740, 0.04); syncBC();
    }));

    function openBC() {
      if (phase !== "covered") return;
      lid.classList.remove("dragging"); lid.style.transform = ""; lid.classList.add("open");
      phase = "betting";
      const total = Object.values(bcBets).reduce((a, b) => a + b, 0);
      let payout = 0; const counts = {}; pendingRes.forEach((f) => (counts[f.id] = (counts[f.id] || 0) + 1));
      for (const [id, hits] of Object.entries(counts)) if (bcBets[id] > 0) payout += bcBets[id] * (hits + 1);
      Hub.win(payout);
      const net = payout - total;
      Hub.recordRound("baucua", total, payout, pendingRes.map((f) => f.name).join("-"), pendingRes.map((f) => f.icon).join(""), net >= 0 ? "win" : "lose");
      document.getElementById("bc-result").innerHTML = `${pendingRes.map((f) => f.name).join(" · ")} · ${net >= 0 ? `<span style="color:var(--green)">+${Hub.fmt(net)} xu</span>` : `<span style="color:var(--tai)">${Hub.fmt(net)} xu</span>`}`;
      document.getElementById("bc-status").textContent = "Đặt cược cho phiên mới!";
      Hub.playSfx(net > 0 ? (payout >= total * 3 ? "bigwin" : "win") : total > 0 ? "lose" : "dice");
      bcBets = {nai:0,bau:0,ga:0,ca:0,cua:0,tom:0}; syncBC();
    }

    async function runBC() {
      if (phase === "covered") { openBC(); return; }
      if (phase !== "betting") return;
      phase = "shaking";
      if (Hub.isPeekEnabled()) lid.classList.remove("open");
      bowl.classList.add("shaking");
      document.querySelectorAll("#bc-dice .bc-die").forEach((d) => d.classList.add("spinning"));
      document.getElementById("bc-status").textContent = "Đang lắc Bầu Cua...";
      Hub.playSfx("dice");
      try {
        const live = await Hub.getLiveRound("baucua");
        pendingRes = live.outcome.faces.map((idx) => FACES[idx]);
      } catch (_) {
        pendingRes = [0,1,2].map(() => FACES[Math.floor(Math.random() * 6)]);
      }
      setTimeout(() => {
        bowl.classList.remove("shaking");
        document.getElementById("bc-dice").innerHTML = pendingRes.map((f) => `<div class="bc-die">${f.icon}</div>`).join("");
        phase = "covered"; lid.style.transform = "";
        if (!Hub.isPeekEnabled()) openBC();
        else document.getElementById("bc-status").textContent = "Kéo nắp bát để nặn (tự mở khi hết 6s)!";
      }, 900);
    }

    Hub.autoHandlers.baucua = { roll: runBC, reveal: openBC };

    let drag = null;
    lid.addEventListener("pointerdown", (e) => { if (phase !== "covered") return; drag = { x: e.clientX, y: e.clientY }; lid.classList.add("dragging"); lid.setPointerCapture(e.pointerId); });
    lid.addEventListener("pointermove", (e) => { if (!drag || phase !== "covered") return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; lid.style.transform = `translate(${dx}px,${dy}px)`; if (Math.hypot(dx, dy) >= 110) { drag = null; openBC(); } });
    const stop = () => { if (!drag) return; drag = null; lid.classList.remove("dragging"); if (phase === "covered") lid.style.transform = ""; };
    lid.addEventListener("pointerup", stop); lid.addEventListener("pointercancel", stop);
  }

  /* 5. VÒNG QUAY */
  function initWheel() {
    const root = document.getElementById("view-wheel");
    let betAmt = 5000, spinning = false, angle = 0;
    let whBets = { red: 0, green: 0, black: 0 };
    root.innerHTML = `
      <section class="stage">
        <div class="status-banner" id="wh-status">Chọn Đỏ (1:1), Đen (1:1) hoặc Xanh 0 (1:14) — Tự quay khi hết 30s!</div>
        <div class="wh-wrap"><div class="wh-pointer" style="top:-16px;font-size:26px;text-shadow:0 3px 8px #000;">▼</div><canvas id="wh-canvas" width="320" height="320"></canvas></div>
        <div class="result-readout" id="wh-result"></div>
      </section>
      <section class="sub-board">
        <div class="sub-card" data-wh="red"><div class="sub-title" style="color:var(--tai)">ĐỎ</div><div class="sub-odd">Thưởng 1:1</div><div class="sub-amt" id="wh-amt-red">Cược: 0</div></div>
        <div class="sub-card" data-wh="green"><div class="sub-title" style="color:var(--green)">XANH (0)</div><div class="sub-odd">Thưởng 1:14</div><div class="sub-amt" id="wh-amt-green">Cược: 0</div></div>
        <div class="sub-card" data-wh="black"><div class="sub-title">ĐEN</div><div class="sub-odd">Thưởng 1:1</div><div class="sub-amt" id="wh-amt-black">Cược: 0</div></div>
      </section>
      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-wval")}</div>
      </section>`;

    const syncWH = () => ["red", "green", "black"].forEach((k) => {
      document.getElementById(`wh-amt-${k}`).textContent = `Cược: ${Hub.fmt(whBets[k])}`;
      root.querySelector(`[data-wh="${k}"]`).classList.toggle("active", whBets[k] > 0);
    });
    root.querySelectorAll("[data-wh]").forEach((el) => (el.onclick = () => {
      if (spinning) return;
      const amt = betAmt === "allin" ? Hub.getBalance() : betAmt;
      if (amt <= 0 || !Hub.spend(amt)) return;
      whBets[el.dataset.wh] += amt; Hub.playBeep(740, 0.04); syncWH();
    }));
    root.querySelectorAll("[data-wval]").forEach((btn) => (btn.onclick = () => { root.querySelectorAll("[data-wval]").forEach((b) => b.classList.remove("selected")); btn.classList.add("selected"); betAmt = btn.dataset.wval === "allin" ? "allin" : Number(btn.dataset.wval); }));
    async function runWheel() {
      if (spinning) return;
      spinning = true;
      const wager = whBets.red + whBets.green + whBets.black;
      let slot, outcome;
      try {
        const live = await Hub.getLiveRound("wheel");
        slot = live.outcome.slot;
        outcome = live.outcome.outcome;
      } catch (_) {
        slot = Math.floor(Math.random() * 15);
        outcome = slot === 0 ? "green" : slot % 2 === 1 ? "red" : "black";
      }
      const segAngle = 360 / 15;
      const startAng = angle;
      const targetAng = angle + 1080 + (360 - ((angle % 360) + slot * segAngle + segAngle / 2));
      const t0 = performance.now();
      const spinAnim = (now) => {
        const p = Math.min(1, (now - t0) / 1800);
        const ease = 1 - Math.pow(1 - p, 3.2);
        angle = startAng + (targetAng - startAng) * ease;
        drawRoulette(angle, p);
        if (p < 1) requestAnimationFrame(spinAnim);
      };
      requestAnimationFrame(spinAnim);
      [0, 120, 260, 420, 620, 860, 1140, 1450].forEach((ms) => setTimeout(() => Hub.playSfx("spin"), ms));
      setTimeout(() => {
        spinning = false;
        const payout = outcome === "green" ? whBets.green * 15 : whBets[outcome] * 2;
        Hub.win(payout);
        const net = payout - wager;
        const badge = outcome === "green" ? "0" : outcome === "red" ? "Đ" : "X";
        Hub.recordRound("wheel", wager, payout, `Về ô ${outcome}`, badge, outcome);
        document.getElementById("wh-result").innerHTML = `Về ô: <strong>${outcome.toUpperCase()}</strong> · ${net >= 0 ? `<span style="color:var(--green)">+${Hub.fmt(net)} xu</span>` : `<span style="color:var(--tai)">${Hub.fmt(net)} xu</span>`}`;
        Hub.playSfx(outcome === "green" && whBets.green > 0 ? "bigwin" : net > 0 ? "win" : wager > 0 ? "lose" : "reelStop");
        whBets = { red: 0, green: 0, black: 0 }; syncWH();
      }, 1850);
    }
    function drawRoulette(deg, ballProg = 1) {
      const cv = document.getElementById("wh-canvas");
      if (!cv) return;
      const ctx = cv.getContext("2d");
      const w = cv.width, h = cv.height, cx = w / 2, cy = h / 2, r = w / 2 - 12;
      ctx.clearRect(0, 0, w, h);

      // Outer mahogany & brass bezel
      const rimG = ctx.createRadialGradient(cx, cy, r - 18, cx, cy, r + 10);
      rimG.addColorStop(0, "#3b1c0a");
      rimG.addColorStop(0.55, "#8b5228");
      rimG.addColorStop(0.85, "#fde68a");
      rimG.addColorStop(1, "#451a03");
      ctx.fillStyle = rimG;
      ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, Math.PI * 2); ctx.fill();

      // Rotating 15-pocket wheel
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((deg * Math.PI) / 180);
      const seg = (Math.PI * 2) / 15;
      for (let i = 0; i < 15; i++) {
        const a0 = i * seg - Math.PI / 2;
        const a1 = a0 + seg;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r - 12, a0, a1);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? "#059669" : (i % 2 === 1 ? "#b91c1c" : "#111827");
        ctx.fill();
        ctx.strokeStyle = "#f6d38b";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Pocket number
        ctx.save();
        ctx.rotate(a0 + seg / 2);
        ctx.fillStyle = "#fef3c7";
        ctx.font = "900 13px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i), r - 30, 0);
        ctx.restore();
      }
      // Inner brass fret ring
      ctx.beginPath(); ctx.arc(0, 0, r - 48, 0, Math.PI * 2);
      ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();

      // Orbiting 3D Ivory Ball
      const ballRad = r - 18 - ballProg * 20;
      const ballAng = -Math.PI / 2 - (1 - ballProg) * Math.PI * 8;
      const bx = cx + Math.cos(ballAng) * ballRad;
      const by = cy + Math.sin(ballAng) * ballRad;
      const ballG = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, 7);
      ballG.addColorStop(0, "#ffffff");
      ballG.addColorStop(0.6, "#e2e8f0");
      ballG.addColorStop(1, "#64748b");
      ctx.fillStyle = ballG;
      ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();

      // 3D Center Brass Turret Hub
      const hubG = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 38);
      hubG.addColorStop(0, "#fffbeb");
      hubG.addColorStop(0.45, "#f59e0b");
      hubG.addColorStop(0.85, "#78350f");
      hubG.addColorStop(1, "#291204");
      ctx.fillStyle = hubG;
      ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fef3c7"; ctx.lineWidth = 2.5; ctx.stroke();
    }
    drawRoulette(0, 1);
    Hub.autoHandlers.wheel = { roll: runWheel };
  }

  /* 6. XÓC ĐĨA (4 ĐỒNG XU + NẶN BÁT) */
  function initXocDia() {
    const root = document.getElementById("view-xocdia");
    let chip = 5000, phase = "betting", pendingCoins = [0, 0, 1, 1];
    let xdBets = { chan: 0, le: 0, red4: 0, white4: 0, red3: 0, white3: 0 };

    root.innerHTML = `
      <section class="stage">
        <div class="vip-table-crest"><div class="dealer-cam-pill" style="background-image:url('/static/img/card-xocdia.jpg');"></div><div class="vip-crest-text"><strong>XÓC ĐĨA TỨ LINH 3D</strong><span>Dealer Live · 4 Quân Vị Gốm</span></div></div>
        <div class="status-banner" id="xd-status">Đặt cửa Chẵn/Lẻ hoặc Tứ tử rồi nhấn Xóc Đĩa</div>
        <div class="bowl-area" id="xd-bowl">
          <div class="xd-coins" id="xd-coins">
            <div class="xd-coin red"></div><div class="xd-coin white"></div>
            <div class="xd-coin red"></div><div class="xd-coin white"></div>
          </div>
          <div class="bowl-lid open" id="xd-lid"><span>KÉO ĐỂ NẶN BÁT</span></div>
        </div>
        <div class="result-readout" id="xd-result"></div>
      </section>
      <section class="board">
        <div class="bet-card tai" data-xd="chan"><div class="bet-name">CHẴN</div><div class="bet-rule">4 Đỏ / 4 Trắng / 2-2 (1:1)</div><div class="bet-amount" id="xd-amt-chan">Cược: 0</div></div>
        <div class="bet-card xiu" data-xd="le"><div class="bet-name">LẺ</div><div class="bet-rule">3 Đỏ 1 Trắng / 3 Trắng 1 Đỏ (1:1)</div><div class="bet-amount" id="xd-amt-le">Cược: 0</div></div>
      </section>
      <section class="sub-board" style="grid-template-columns:repeat(4,1fr);">
        <div class="sub-card" data-xd="red4"><div class="sub-title" style="color:var(--tai)">4 ĐỎ</div><div class="sub-odd">1:12</div><div class="sub-amt" id="xd-amt-red4">0</div></div>
        <div class="sub-card" data-xd="white4"><div class="sub-title">4 TRẮNG</div><div class="sub-odd">1:12</div><div class="sub-amt" id="xd-amt-white4">0</div></div>
        <div class="sub-card" data-xd="red3"><div class="sub-title" style="color:var(--tai)">3 ĐỎ 1 TRẮNG</div><div class="sub-odd">1:2.6</div><div class="sub-amt" id="xd-amt-red3">0</div></div>
        <div class="sub-card" data-xd="white3"><div class="sub-title">3 TRẮNG 1 ĐỎ</div><div class="sub-odd">1:2.6</div><div class="sub-amt" id="xd-amt-white3">0</div></div>
      </section>
      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-xval")}</div>
      </section>`;

    const lid = document.getElementById("xd-lid"), bowl = document.getElementById("xd-bowl");
    const syncXD = () => Object.keys(xdBets).forEach((k) => {
      document.getElementById(`xd-amt-${k}`).textContent = (k === "chan" || k === "le" ? "Cược: " : "") + Hub.fmt(xdBets[k]);
      root.querySelector(`[data-xd="${k}"]`).classList.toggle("active", xdBets[k] > 0);
    });
    root.querySelectorAll("[data-xval]").forEach((b) => (b.onclick = () => {
      root.querySelectorAll("[data-xval]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      chip = b.dataset.xval === "allin" ? "allin" : Number(b.dataset.xval);
    }));
    root.querySelectorAll("[data-xd]").forEach((c) => (c.onclick = () => {
      if (phase !== "betting") return;
      const k = c.dataset.xd;
      if ((k === "chan" && xdBets.le > 0) || (k === "le" && xdBets.chan > 0)) {
        document.getElementById("xd-status").textContent = "Chỉ được chọn Chẵn hoặc Lẻ!"; return;
      }
      const amt = chip === "allin" ? Hub.getBalance() : chip;
      if (amt <= 0 || !Hub.spend(amt)) return;
      xdBets[k] += amt; Hub.playBeep(740, 0.04); syncXD();
    }));

    async function runXD() {
      if (phase === "covered") { openXD(); return; }
      if (phase !== "betting") return;
      phase = "shaking";
      if (Hub.isPeekEnabled()) lid.classList.remove("open");
      bowl.classList.add("shaking");
      Hub.playSfx("dice");
      try {
        const live = await Hub.getLiveRound("xocdia");
        pendingCoins = live.outcome.coins;
      } catch (_) {
        pendingCoins = [0, 1, 2, 3].map(() => (Math.random() < 0.5 ? 0 : 1));
      }
      setTimeout(() => {
        bowl.classList.remove("shaking");
        document.getElementById("xd-coins").innerHTML = pendingCoins.map((c) => `<div class="xd-coin ${c ? "red" : "white"}"></div>`).join("");
        phase = "covered"; lid.style.transform = "";
        if (!Hub.isPeekEnabled()) openXD();
        else document.getElementById("xd-status").textContent = "Kéo nắp bát để nặn (tự mở khi hết 6s)!";
      }, 850);
    }

    function openXD() {
      if (phase !== "covered") return;
      lid.classList.remove("dragging"); lid.style.transform = ""; lid.classList.add("open");
      phase = "betting";
      const reds = pendingCoins.filter((x) => x === 1).length;
      const isEven = reds % 2 === 0;
      let payout = 0;
      if (isEven) payout += xdBets.chan * 2; else payout += xdBets.le * 2;
      if (reds === 4) payout += xdBets.red4 * 13;
      if (reds === 0) payout += xdBets.white4 * 13;
      if (reds === 3) payout += Math.floor(xdBets.red3 * 3.6);
      if (reds === 1) payout += Math.floor(xdBets.white3 * 3.6);
      const total = Object.values(xdBets).reduce((a, b) => a + b, 0);
      Hub.win(payout);
      const net = payout - total;
      const label = `${reds} Đỏ ${4 - reds} Trắng (${isEven ? "Chẵn" : "Lẻ"})`;
      Hub.recordRound("xocdia", total, payout, label, isEven ? "C" : "L", isEven ? "chan" : "le");
      document.getElementById("xd-result").innerHTML = `${label} · ${net >= 0 ? `<span style="color:var(--green)">+${Hub.fmt(net)} xu</span>` : `<span style="color:var(--tai)">${Hub.fmt(net)} xu</span>`}`;
      document.getElementById("xd-status").textContent = "Đặt cược cho phiên mới!";
      Hub.playSfx((reds === 4 || reds === 0) && payout > 0 ? "bigwin" : net > 0 ? "win" : total > 0 ? "lose" : "dice");
      xdBets = { chan: 0, le: 0, red4: 0, white4: 0, red3: 0, white3: 0 }; syncXD();
    }

    Hub.autoHandlers.xocdia = { roll: runXD, reveal: openXD };

    let drag = null;
    lid.addEventListener("pointerdown", (e) => { if (phase !== "covered") return; drag = { x: e.clientX, y: e.clientY }; lid.classList.add("dragging"); lid.setPointerCapture(e.pointerId); });
    lid.addEventListener("pointermove", (e) => { if (!drag || phase !== "covered") return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; lid.style.transform = `translate(${dx}px,${dy}px)`; if (Math.hypot(dx, dy) >= 110) { drag = null; openXD(); } });
    const stopDrag = () => { if (!drag) return; drag = null; lid.classList.remove("dragging"); if (phase === "covered") lid.style.transform = ""; };
    lid.addEventListener("pointerup", stopDrag); lid.addEventListener("pointercancel", stopDrag);
  }

  /* 7. RỒNG HỔ */
  function initRongHo() {
    const root = document.getElementById("view-rongho");
    let betAmt = 5000, busy = false;
    let rhBets = { rong: 0, tie: 0, ho: 0 };
    root.innerHTML = `
      <section class="stage">
        <div class="vip-table-crest"><div class="dealer-cam-pill" style="background-image:url('/static/img/card-rongho.jpg');"></div><div class="vip-crest-text"><strong>HỔ RỒNG ĐẠI CHIẾN 3D</strong><span>Rồng Vàng vs Bạch Hổ · 1:1 / Hòa 1:8</span></div></div>
        <div class="status-banner" id="rh-status">Đặt cược Rồng / Hổ / Hòa — Tự chia bài khi hết 30s!</div>
        <div class="bac-table">
          <div class="bac-hand"><div class="bac-label" style="color:var(--tai);font-size:15px;">🐉 RỒNG</div><div class="card-row" id="rh-r"></div></div>
          <div class="bac-hand"><div class="bac-label" style="color:var(--xiu);font-size:15px;">🐯 HỔ</div><div class="card-row" id="rh-h"></div></div>
        </div>
        <div class="actions"><button class="btn" id="rh-reveal" style="display:none;">Mở Bài</button></div>
        <div class="result-readout" id="rh-result"></div>
      </section>
      <section class="sub-board">
        <div class="sub-card" data-rh="rong"><div class="sub-title" style="color:var(--tai)">RỒNG</div><div class="sub-odd">1:1</div><div class="sub-amt" id="rh-amt-rong">Cược: 0</div></div>
        <div class="sub-card" data-rh="tie"><div class="sub-title" style="color:var(--green)">HÒA</div><div class="sub-odd">1:8</div><div class="sub-amt" id="rh-amt-tie">Cược: 0</div></div>
        <div class="sub-card" data-rh="ho"><div class="sub-title" style="color:var(--xiu)">HỔ</div><div class="sub-odd">1:1</div><div class="sub-amt" id="rh-amt-ho">Cược: 0</div></div>
      </section>
      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-rhv")}</div>
      </section>`;

    const syncRH = () => ["rong", "tie", "ho"].forEach((k) => {
      document.getElementById(`rh-amt-${k}`).textContent = `Cược: ${Hub.fmt(rhBets[k])}`;
      root.querySelector(`[data-rh="${k}"]`).classList.toggle("active", rhBets[k] > 0);
    });
    root.querySelectorAll("[data-rh]").forEach((el) => (el.onclick = () => {
      if (busy) return;
      const k = el.dataset.rh;
      if ((k === "rong" && rhBets.ho > 0) || (k === "ho" && rhBets.rong > 0)) {
        document.getElementById("rh-status").textContent = "Chỉ được chọn Rồng hoặc Hổ!"; return;
      }
      const amt = betAmt === "allin" ? Hub.getBalance() : betAmt;
      if (amt <= 0 || !Hub.spend(amt)) return;
      rhBets[k] += amt; Hub.playBeep(740, 0.04); syncRH();
    }));
    root.querySelectorAll("[data-rhv]").forEach((b) => (b.onclick = () => { root.querySelectorAll("[data-rhv]").forEach((x) => x.classList.remove("selected")); b.classList.add("selected"); betAmt = b.dataset.rhv === "allin" ? "allin" : Number(b.dataset.rhv); }));
    const val = (r) => (r === "A" ? 1 : r === "J" ? 11 : r === "Q" ? 12 : r === "K" ? 13 : Number(r));

    async function runRongHo() {
      if (busy) return;
      busy = true;
      const wager = rhBets.rong + rhBets.tie + rhBets.ho;
      let cR, cH;
      try {
        const live = await Hub.getLiveRound("rongho");
        cR = live.outcome.cR;
        cH = live.outcome.cH;
      } catch (_) {
        const deck = createDeck();
        cR = deck.pop(); cH = deck.pop();
      }
      const usePeek = Hub.isPeekEnabled();
      document.getElementById("rh-r").innerHTML = cardHtml(cR, usePeek);
      document.getElementById("rh-h").innerHTML = cardHtml(cH, usePeek);
      Hub.playSfx("card");
      document.getElementById("rh-result").textContent = "";
      const revBtn = document.getElementById("rh-reveal");
      revBtn.style.display = usePeek ? "inline-block" : "none";
      let done = false;
      const settleRH = () => {
        if (done) return; done = true; revBtn.style.display = "none";
        const vR = val(cR.rank), vH = val(cH.rank);
        const winSide = vR > vH ? "rong" : vH > vR ? "ho" : "tie";
        let payout = 0;
        if (winSide === "rong") payout = rhBets.rong * 2;
        else if (winSide === "ho") payout = rhBets.ho * 2;
        else payout = rhBets.tie * 9 + Math.floor((rhBets.rong + rhBets.ho) * 0.5);
        Hub.win(payout);
        const net = payout - wager;
        Hub.recordRound("rongho", wager, payout, `${cR.rank} vs ${cH.rank}`, winSide === "rong" ? "R" : winSide === "ho" ? "H" : "Hòa", winSide);
        document.getElementById("rh-result").innerHTML = `${winSide.toUpperCase()} (${cR.rank} vs ${cH.rank}) · ${net >= 0 ? `<span style="color:var(--green)">+${Hub.fmt(net)} xu</span>` : `<span style="color:var(--tai)">${Hub.fmt(net)} xu</span>`}`;
        document.getElementById("rh-status").textContent = "Đặt cược cho phiên mới!";
        Hub.playSfx(net > 0 ? (payout >= wager * 4 ? "bigwin" : "win") : wager > 0 ? "lose" : "card");
        rhBets = { rong: 0, tie: 0, ho: 0 }; syncRH();
        busy = false;
      };
      if (!usePeek) { settleRH(); return; }
      document.getElementById("rh-status").textContent = "Kéo lá Rồng & Hổ để nặn bài!";
      revBtn.onclick = () => { root.querySelectorAll(".peek-cover").forEach((c) => c.classList.add("revealed")); settleRH(); };
      Hub.attachPeek(root, settleRH);
    }
    Hub.autoHandlers.rongho = {
      roll: runRongHo,
      reveal: () => { const b = document.getElementById("rh-reveal"); if (b && b.style.display !== "none") b.click(); },
    };
  }

  /* 8. XÌ DÁCH (BLACKJACK) */
  function initBlackjack() {
    const root = document.getElementById("view-blackjack");
    let phase = "idle", betAmt = 5000, wager = 0, deck = [], pHand = [], dHand = [];
    root.innerHTML = `
      <section class="stage">
        <div style="font-size:11px;font-weight:900;letter-spacing:0.15em;color:rgba(250,204,21,0.82);border-bottom:1px solid rgba(250,204,21,0.28);padding-bottom:4px;">♠️ BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON ALL 17 ♥️</div>
        <div class="status-banner" id="bj-status">Đặt cược và nhấn Chia Bài (Mục tiêu 21 điểm)</div>
        <div class="bac-table">
          <div class="bac-hand"><div class="bac-label">🎩 NHÀ CÁI (<span id="bj-d-score">0</span>)</div><div class="card-row" id="bj-d-cards"></div></div>
          <div class="bac-hand"><div class="bac-label">🃏 BẠN (<span id="bj-p-score">0</span>)</div><div class="card-row" id="bj-p-cards"></div></div>
        </div>
        <div class="result-readout" id="bj-result"></div>
      </section>
      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-bjv")}</div>
        <div class="actions">
          <button class="btn" id="bj-hit" disabled>Rút Bài</button>
          <button class="btn" id="bj-double" disabled>Nhân Đôi (x2)</button>
          <button class="btn" id="bj-stand" disabled>Dằn (Dừng)</button>
          <button class="btn btn-gold" id="bj-deal">Chia Bài</button>
        </div>
      </section>`;

    const score = (cards) => {
      let s = 0, aces = 0;
      for (const c of cards) {
        if (c.rank === "A") { aces++; s += 11; }
        else if (["K", "Q", "J", "10"].includes(c.rank)) s += 10;
        else s += Number(c.rank);
      }
      while (s > 21 && aces > 0) { s -= 10; aces--; }
      return s;
    };
    const renderBJ = (reveal = false) => {
      document.getElementById("bj-p-cards").innerHTML = pHand.map(cardHtml).join("");
      document.getElementById("bj-p-score").textContent = score(pHand);
      document.getElementById("bj-d-cards").innerHTML = reveal ? dHand.map(cardHtml).join("") : cardHtml(dHand[0]) + `<div class="playing-card" style="background:#1e293b;color:#f5b942;align-items:center;justify-content:center;font-size:22px;">?</div>`;
      document.getElementById("bj-d-score").textContent = reveal ? score(dHand) : "?";
    };
    root.querySelectorAll("[data-bjv]").forEach((b) => (b.onclick = () => { if (phase !== "idle") return; root.querySelectorAll("[data-bjv]").forEach((x) => x.classList.remove("selected")); b.classList.add("selected"); betAmt = b.dataset.bjv === "allin" ? "allin" : Number(b.dataset.bjv); }));

    function finishBJ() {
      phase = "idle";
      document.getElementById("bj-hit").disabled = true;
      document.getElementById("bj-double").disabled = true;
      document.getElementById("bj-stand").disabled = true;
      document.getElementById("bj-deal").disabled = false;
      const ps = score(pHand);
      if (ps <= 21) {
        while (score(dHand) < 17) dHand.push(deck.pop());
      }
      const usePeek = Hub.isPeekEnabled();
      document.getElementById("bj-p-cards").innerHTML = pHand.map((c, idx) => cardHtml(c, usePeek && idx === pHand.length - 1)).join("");
      document.getElementById("bj-d-cards").innerHTML = dHand.map((c, idx) => cardHtml(c, usePeek && idx > 0)).join("");
      document.getElementById("bj-d-score").textContent = usePeek ? "?" : score(dHand);
      document.getElementById("bj-status").textContent = usePeek ? "Kéo bài cả 2 bên để nặn!" : "Đã mở bài!";
      const settleBJ = () => {
        renderBJ(true);
        const ds = score(dHand);
        let payout = 0, msg = "Thua";
        if (ps <= 21) {
          if (ps === 21 && pHand.length === 2 && !(ds === 21 && dHand.length === 2)) { payout = Math.floor(wager * 2.5); msg = "XÌ DÁCH!"; }
          else if (ds > 21 || ps > ds) { payout = wager * 2; msg = "Thắng!"; }
          else if (ps === ds) { payout = wager; msg = "Hòa!"; }
        } else msg = "Quắc (>21)!";
        Hub.win(payout);
        const net = payout - wager;
        Hub.recordRound("blackjack", wager, payout, `${msg} (${ps} vs ${ds})`, String(ps), net > 0 ? "win" : net === 0 ? "tie" : "lose");
        document.getElementById("bj-result").innerHTML = `<strong>${msg}</strong> (${ps} vs ${ds}) · ${net >= 0 ? `<span style="color:var(--green)">+${Hub.fmt(net)} xu</span>` : `<span style="color:var(--tai)">${Hub.fmt(net)} xu</span>`}`;
        document.getElementById("bj-status").textContent = net > 0 ? "Chúc mừng bạn thắng!" : "Sẵn sàng ván mới!";
        Hub.playSfx(msg === "XÌ DÁCH!" ? "bigwin" : net > 0 ? "win" : net === 0 ? "coin" : "lose");
      };
      if (!usePeek) settleBJ();
      else Hub.attachPeek(root, settleBJ);
    }

    document.getElementById("bj-deal").onclick = () => {
      const w = betAmt === "allin" ? Hub.getBalance() : betAmt;
      if (w <= 0 || !Hub.spend(w)) { document.getElementById("bj-status").textContent = "Không đủ xu!"; return; }
      wager = w; deck = createDeck(); pHand = [deck.pop(), deck.pop()]; dHand = [deck.pop(), deck.pop()];
      phase = "playing"; document.getElementById("bj-result").textContent = "";
      document.getElementById("bj-hit").disabled = false;
      document.getElementById("bj-double").disabled = false;
      document.getElementById("bj-stand").disabled = false;
      document.getElementById("bj-deal").disabled = true;
      Hub.playSfx("card");
      renderBJ(false);
      if (score(pHand) === 21) finishBJ();
    };
    document.getElementById("bj-hit").onclick = () => {
      if (phase !== "playing") return;
      document.getElementById("bj-double").disabled = true;
      pHand.push(deck.pop());
      Hub.playSfx("card");
      renderBJ(false);
      if (score(pHand) >= 21) finishBJ();
    };
    document.getElementById("bj-double").onclick = () => {
      if (phase !== "playing" || pHand.length !== 2) return;
      if (!Hub.spend(wager)) { document.getElementById("bj-status").textContent = "Không đủ xu để Nhân Đôi!"; return; }
      wager *= 2;
      pHand.push(deck.pop());
      finishBJ();
    };
    document.getElementById("bj-stand").onclick = () => { if (phase === "playing") finishBJ(); };
  }

  /* 9. ĐÀO MÌN (MINES 5x5) */
  function initMines() {
    const root = document.getElementById("view-mines");
    let active = false, betAmt = 5000, wager = 0, bombCount = 5, bombs = new Set(), opened = new Set();
    root.innerHTML = `
      <section class="stage">
        <div class="status-banner" id="mn-status">Chọn số bom và nhấn Bắt Đầu — Mở kim cương, tránh bom!</div>
        <div class="mines-grid" id="mn-grid"></div>
        <div class="result-readout" id="mn-result"></div>
      </section>
      <section class="controls">
        <div class="chips">
          <button class="chip" data-mnv="1000">1K</button><button class="chip selected" data-mnv="5000">5K</button>
          <button class="chip" data-mnv="10000">10K</button><button class="chip" data-mnv="50000">50K</button>
          <button class="chip" data-mnv="100000">100K</button><button class="chip" data-mnv="500000">500K</button>
          <button class="chip" data-mnv="1000000">1M</button><button class="chip" data-mnv="5000000">5M</button>
          <select id="mn-bombs" class="btn" style="padding:6px 10px;"><option value="3">3 Bom</option><option value="5" selected>5 Bom</option><option value="10">10 Bom</option></select>
        </div>
        <div class="actions"><button class="btn btn-gold" id="mn-btn">Bắt Đầu</button></div>
      </section>`;

    const grid = document.getElementById("mn-grid"), btn = document.getElementById("mn-btn");
    const calcMult = () => {
      let m = 1.0;
      for (let i = 0; i < opened.size; i++) m *= (25 - i) / (25 - bombCount - i);
      return Math.max(1, Math.floor(m * 96) / 100);
    };
    function renderGrid(reveal = false) {
      grid.innerHTML = "";
      for (let i = 0; i < 25; i++) {
        const t = document.createElement("div");
        const isBomb = bombs.has(i), isOpen = opened.has(i);
        t.className = "mine-tile" + (isOpen ? " safe" : reveal && isBomb ? " boom" : "");
        const GEM_SVG = `<svg viewBox="0 0 64 64"><defs><linearGradient id="mg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a7f3d0"/><stop offset="50%" stop-color="#10b981"/><stop offset="100%" stop-color="#064e3b"/></linearGradient></defs><polygon points="18,12 46,12 58,26 32,56 6,26" fill="url(#mg1)" stroke="#ecfdf5" stroke-width="2"/><polygon points="18,12 32,26 46,12" fill="#d1fae5" opacity="0.75"/><polygon points="6,26 32,26 32,56" fill="#047857" opacity="0.55"/></svg>`;
        const BOMB_SVG = `<svg viewBox="0 0 64 64"><defs><radialGradient id="mb1" cx="38%" cy="32%" r="65%"><stop offset="0%" stop-color="#64748b"/><stop offset="55%" stop-color="#1e293b"/><stop offset="100%" stop-color="#020617"/></radialGradient></defs><circle cx="32" cy="36" r="19" fill="url(#mb1)" stroke="#ef4444" stroke-width="2"/><path d="M36 18q6-8 14-6" stroke="#f59e0b" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="51" cy="12" r="5" fill="#fde047"/><circle cx="25" cy="30" r="4" fill="#ffffff" opacity="0.28"/></svg>`;
        t.innerHTML = isOpen ? GEM_SVG : reveal && isBomb ? BOMB_SVG : "";
        t.onclick = () => {
          if (!active || isOpen) return;
          if (isBomb) {
            active = false; renderGrid(true);
            Hub.recordRound("mines", wager, 0, `Dính bom (${opened.size}💎)`, "💣", "lose");
            document.getElementById("mn-result").innerHTML = `<span style="color:var(--tai)">💥 Dính bom! Mất ${Hub.fmt(wager)} xu</span>`;
            btn.textContent = "Bắt Đầu"; Hub.playSfx("boom");
          } else {
            opened.add(i); renderGrid(false);
            const mult = calcMult();
            btn.textContent = `Rút (${Hub.fmt(Math.floor(wager * mult))} xu · ${mult}x)`;
            Hub.playBeep(620 + opened.size * 55, 0.08); Hub.playSfx("coin");
          }
        };
        grid.appendChild(t);
      }
    }
    root.querySelectorAll("[data-mnv]").forEach((b) => (b.onclick = () => { if (active) return; root.querySelectorAll("[data-mnv]").forEach((x) => x.classList.remove("selected")); b.classList.add("selected"); betAmt = Number(b.dataset.mnv); }));

    btn.onclick = () => {
      if (!active) {
        if (!Hub.spend(betAmt)) { document.getElementById("mn-status").textContent = "Không đủ xu!"; return; }
        wager = betAmt; bombCount = Number(document.getElementById("mn-bombs").value);
        bombs = new Set(); opened = new Set();
        while (bombs.size < bombCount) bombs.add(Math.floor(Math.random() * 25));
        active = true; document.getElementById("mn-result").textContent = "";
        btn.textContent = "Rút Tiền (1.00x)"; renderGrid(false);
      } else {
        if (opened.size === 0) return;
        const mult = calcMult(), payout = Math.floor(wager * mult);
        active = false; renderGrid(true); Hub.win(payout);
        Hub.recordRound("mines", wager, payout, `Đào ${opened.size}💎 (${mult}x)`, `${mult}x`, "win");
        document.getElementById("mn-result").innerHTML = `<span style="color:var(--green)">💎 Chốt lời +${Hub.fmt(payout - wager)} xu (${mult}x)!</span>`;
        btn.textContent = "Bắt Đầu"; Hub.playSfx("bigwin");
      }
    };
    renderGrid(false);
  }

  /* 10. HẠ CÁNH TÀU SÂN BAY (ĂN SỐ X & NÉ BOM) */
  function initCarrier() {
    const root = document.getElementById("view-carrier");
    let betAmt = 5000, active = false, wager = 0, mult = 1.0, rafId = null;
    let plane = { x: 58, y: 110, vx: 2.8, vy: 0 };
    let keys = { up: false, down: false, left: false, right: false };
    let items = [];
    let ship = { x: 960, y: 235, w: 185, h: 28 };

    root.innerHTML = `
      <section class="stage">
        <div class="status-banner" id="cr-status">Dùng nút điều khiển (hoặc phím mũi tên/WASD) ăn số X, né 💣 và hạ cánh lên thuyền!</div>
        <div class="av-canvas-wrap">
          <canvas id="cr-canvas" width="1200" height="310" style="touch-action:none;"></canvas>
          <div class="av-mult" id="cr-mult" style="font-size:28px;">1.00x</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;width:100%;max-width:620px;">
          <button type="button" class="btn" id="cr-left" style="padding:14px 6px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;">⬅️ Chậm</button>
          <button type="button" class="btn btn-gold" id="cr-up" style="padding:14px 6px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;">⬆️ Bay Lên</button>
          <button type="button" class="btn btn-gold" id="cr-down" style="padding:14px 6px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;">⬇️ Hạ Xuống</button>
          <button type="button" class="btn" id="cr-right" style="padding:14px 6px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;">➡️ Nhanh</button>
        </div>
        <div class="result-readout" id="cr-result"></div>
      </section>
      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-crv")}</div>
        <div class="actions"><button class="btn btn-gold" id="cr-start">Cất Cánh</button></div>
      </section>`;

    const canvas = document.getElementById("cr-canvas"), ctx = canvas.getContext("2d");
    const multEl = document.getElementById("cr-mult"), statusEl = document.getElementById("cr-status"), resEl = document.getElementById("cr-result"), startBtn = document.getElementById("cr-start");

    root.querySelectorAll("[data-crv]").forEach((b) => (b.onclick = () => {
      if (active) return;
      root.querySelectorAll("[data-crv]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      betAmt = b.dataset.crv === "allin" ? "allin" : Number(b.dataset.crv);
    }));

    function bindHold(id, dir) {
      const el = document.getElementById(id);
      const on = (e) => { e.preventDefault(); keys[dir] = true; };
      const off = () => { keys[dir] = false; };
      el.addEventListener("pointerdown", on);
      el.addEventListener("pointerup", off);
      el.addEventListener("pointerleave", off);
      el.addEventListener("pointercancel", off);
      el.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    bindHold("cr-up", "up"); bindHold("cr-down", "down"); bindHold("cr-left", "left"); bindHold("cr-right", "right");

    // Touch/drag directly on canvas for smooth mobile steering
    let touchSteer = null;
    canvas.addEventListener("pointerdown", (e) => {
      if (!active) return;
      e.preventDefault();
      touchSteer = { y: e.clientY, x: e.clientX };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!active || !touchSteer) return;
      const dy = e.clientY - touchSteer.y;
      const dx = e.clientX - touchSteer.x;
      keys.up = dy < -10;
      keys.down = dy > 10;
      keys.left = dx < -18;
      keys.right = dx > 18;
    });
    const endTouchSteer = () => {
      touchSteer = null;
      keys.up = keys.down = keys.left = keys.right = false;
    };
    canvas.addEventListener("pointerup", endTouchSteer);
    canvas.addEventListener("pointercancel", endTouchSteer);

    window.addEventListener("keydown", (e) => {
      if (!active) return;
      if (["ArrowUp", "w", "W"].includes(e.key)) { keys.up = true; e.preventDefault(); }
      if (["ArrowDown", "s", "S"].includes(e.key)) { keys.down = true; e.preventDefault(); }
      if (["ArrowLeft", "a", "A"].includes(e.key)) { keys.left = true; e.preventDefault(); }
      if (["ArrowRight", "d", "D"].includes(e.key)) { keys.right = true; e.preventDefault(); }
    });
    window.addEventListener("keyup", (e) => {
      if (["ArrowUp", "w", "W"].includes(e.key)) keys.up = false;
      if (["ArrowDown", "s", "S"].includes(e.key)) keys.down = false;
      if (["ArrowLeft", "a", "A"].includes(e.key)) keys.left = false;
      if (["ArrowRight", "d", "D"].includes(e.key)) keys.right = false;
    });

    function spawnLevel() {
      items = [];
      const bonuses = [
        { val: 0.5, label: "+0.5x" },
        { val: 1.0, label: "+1.0x" },
        { val: 1.5, label: "+1.5x" },
        { val: 2.0, label: "+2.0x" },
      ];
      for (let i = 0; i < 6; i++) {
        const b = bonuses[Math.floor(Math.random() * bonuses.length)];
        items.push({ type: "x", x: 190 + i * 118 + Math.random() * 45, y: 45 + Math.random() * 170, r: 17, val: b.val, label: b.label, taken: false });
      }
      for (let i = 0; i < 5; i++) {
        items.push({ type: "bomb", x: 215 + i * 130 + Math.random() * 45, y: 42 + Math.random() * 180, r: 16, taken: false });
      }
    }

    function drawScene(crashMsg = null) {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Sky & Ocean (translucent overlay so 3D twilight ocean backdrop shines through)
      const sky = ctx.createLinearGradient(0, 0, 0, h - 42);
      sky.addColorStop(0, "rgba(11, 21, 40, 0.28)");
      sky.addColorStop(1, "rgba(22, 42, 71, 0.08)");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h - 42);

      const sea = ctx.createLinearGradient(0, h - 42, 0, h);
      sea.addColorStop(0, "rgba(14, 58, 92, 0.72)");
      sea.addColorStop(1, "rgba(6, 28, 48, 0.92)");
      ctx.fillStyle = sea;
      ctx.fillRect(0, h - 42, w, 42);

      // Aircraft carrier ship + Glowing Landing Target (Điểm Tiếp Đáp)
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y + ship.h);
      ctx.lineTo(ship.x + 14, ship.y);
      ctx.lineTo(ship.x + ship.w - 10, ship.y);
      ctx.lineTo(ship.x + ship.w, ship.y + ship.h);
      ctx.closePath();
      ctx.fill();

      // Approach glide path guide
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "rgba(16, 185, 129, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ship.x - 140, ship.y - 65);
      ctx.lineTo(ship.x + 25, ship.y);
      ctx.stroke();
      ctx.restore();

      // Glowing Landing Zone Pad
      const padX = ship.x + 16, padW = ship.w - 60;
      ctx.fillStyle = "rgba(16, 185, 129, 0.32)";
      ctx.fillRect(padX, ship.y - 8, padW, 8);
      ctx.fillStyle = "#10b981";
      ctx.fillRect(padX, ship.y - 4, padW, 4);
      // Beacon dot
      ctx.beginPath(); ctx.arc(padX + padW / 2, ship.y - 6, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#34d399"; ctx.fill();

      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(ship.x + ship.w - 40, ship.y - 24, 24, 24);
      ctx.fillStyle = "#6ee7b7";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🎯 ĐIỂM TIẾP ĐÁP", ship.x + ship.w / 2 - 8, ship.y + 16);

      // Items (x multipliers & bombs)
      for (const it of items) {
        if (it.taken) continue;
        if (it.type === "x") {
          ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(16, 185, 129, 0.25)"; ctx.fill();
          ctx.strokeStyle = "#10b981"; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = "#6ee7b7"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(it.label, it.x, it.y);
        } else {
          // 3D Spiked Naval Sea Mine
          ctx.save();
          ctx.translate(it.x, it.y);
          const mg = ctx.createRadialGradient(-4, -4, 2, 0, 0, it.r);
          mg.addColorStop(0, "#94a3b8"); mg.addColorStop(0.6, "#1e293b"); mg.addColorStop(1, "#020617");
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(0, 0, it.r - 2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = "#ef4444";
          ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      // Sleek 3D Metallic Fighter Jet with Glowing Afterburner
      ctx.save();
      ctx.translate(plane.x, plane.y);
      if (crashMsg) {
        const bg = ctx.createRadialGradient(0, 0, 3, 0, 0, 34);
        bg.addColorStop(0, "#fffbeb"); bg.addColorStop(0.45, "#f97316"); bg.addColorStop(1, "rgba(220,38,38,0)");
        ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.rotate(Math.atan2(plane.vy, plane.vx) * 0.55);
        // Afterburner flame
        const fl = 14 + Math.random() * 10;
        const fg = ctx.createLinearGradient(-16 - fl, 0, -14, 0);
        fg.addColorStop(0, "rgba(56, 189, 248, 0)");
        fg.addColorStop(0.5, "#38bdf8");
        fg.addColorStop(1, "#fef08a");
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(-16 - fl, 0); ctx.lineTo(-14, 4); ctx.closePath(); ctx.fill();
        // Metallic fuselage & swept delta wings
        const jg = ctx.createLinearGradient(0, -12, 0, 12);
        jg.addColorStop(0, "#f8fafc"); jg.addColorStop(0.5, "#94a3b8"); jg.addColorStop(1, "#334155");
        ctx.fillStyle = jg;
        ctx.beginPath();
        ctx.moveTo(26, 0); ctx.lineTo(6, -5); ctx.lineTo(-8, -15); ctx.lineTo(-15, -14);
        ctx.lineTo(-10, -4); ctx.lineTo(-18, -8); ctx.lineTo(-20, 0);
        ctx.lineTo(-18, 8); ctx.lineTo(-10, 4); ctx.lineTo(-15, 14); ctx.lineTo(-8, 15); ctx.lineTo(6, 5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1.2; ctx.stroke();
        // Tinted cockpit canopy
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath(); ctx.ellipse(9, 0, 6, 2.6, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    function endRound(win, msg) {
      active = false;
      cancelAnimationFrame(rafId);
      startBtn.disabled = false;
      const payout = win ? Math.floor(wager * mult) : 0;
      Hub.win(payout);
      const net = payout - wager;
      Hub.recordRound("carrier", wager, payout, `${msg} (${mult.toFixed(2)}x)`, `${mult.toFixed(1)}x`, win ? "win" : "lose");
      resEl.innerHTML = `<strong>${msg}</strong> · ${net >= 0 ? `<span style="color:var(--green)">+${Hub.fmt(net)} xu</span>` : `<span style="color:var(--tai)">${Hub.fmt(net)} xu</span>`}`;
      statusEl.textContent = win ? `Hạ cánh thành công với ${mult.toFixed(2)}x!` : msg;
      Hub.playSfx(win ? (mult >= 3 ? "bigwin" : "win") : "boom");
    }

    function loop() {
      if (!active) return;
      if (keys.up) plane.vy -= 0.28;
      if (keys.down) plane.vy += 0.28;
      if (keys.left) plane.vx = Math.max(1.2, plane.vx - 0.12);
      if (keys.right) plane.vx = Math.min(4.8, plane.vx + 0.12);

      plane.vy += 0.09; // gentle gravity
      plane.vy *= 0.94;
      plane.x += plane.vx;
      plane.y = Math.max(20, plane.y + plane.vy);

      // Collect items / hit bombs
      for (const it of items) {
        if (it.taken) continue;
        if (Math.hypot(plane.x - it.x, plane.y - it.y) < it.r + 14) {
          it.taken = true;
          if (it.type === "x") {
            mult = Math.round((mult + it.val) * 100) / 100;
            multEl.textContent = `${mult.toFixed(2)}x`;
            Hub.playSfx("coin");
          } else {
            drawScene("💥");
            endRound(false, "💥 Đâm trúng bom!");
            return;
          }
        }
      }

      // Check landing on carrier deck
      if (plane.x >= ship.x + 8 && plane.x <= ship.x + ship.w - 8 && plane.y >= ship.y - 16 && plane.y <= ship.y + 16) {
        drawScene();
        endRound(true, `🛬 Hạ cánh chuẩn xác (${mult.toFixed(2)}x)`);
        return;
      }

      // Check ocean crash or overshoot
      if (plane.y >= canvas.height - 42 || plane.x > canvas.width - 12) {
        drawScene("💥");
        endRound(false, "🌊 Rơi xuống biển / Trượt tàu!");
        return;
      }

      drawScene();
      rafId = requestAnimationFrame(loop);
    }

    startBtn.onclick = () => {
      if (active) return;
      const w = betAmt === "allin" ? Hub.getBalance() : betAmt;
      if (w <= 0 || !Hub.spend(w)) { statusEl.textContent = "Không đủ xu!"; return; }
      wager = w; mult = 1.0; multEl.textContent = "1.00x"; resEl.textContent = "";
      plane = { x: 58, y: 110, vx: 2.8, vy: 0 };
      keys = { up: false, down: false, left: false, right: false };
      spawnLevel();
      active = true;
      startBtn.disabled = true;
      statusEl.textContent = "Đang bay! Ăn số X, né 💣 và đáp xuống tàu sân bay!";
      Hub.playSfx("spin");
      loop();
    };

    spawnLevel();
    drawScene();
  }

  /* 11. QUAY HŨ JACKPOT (3D SLOT MACHINE) */
  function initSlots() {
    const root = document.getElementById("view-slots");
    const SYMS = [
      { icon: "🍒", mult: 8 },
      { icon: "🍋", mult: 8 },
      { icon: "🔔", mult: 15 },
      { icon: "💎", mult: 25 },
      { icon: "7️⃣", mult: 50 },
      { icon: "👑", mult: 100 },
    ];
    let betAmt = 5000, spinning = false, jackpot = 88450000;

    root.innerHTML = `
      <section class="stage">
        <div style="font-size:11px;font-weight:900;letter-spacing:0.18em;color:#fde047;">★ LAS VEGAS JACKPOT ROYALE 777 ★</div>
        <div class="jackpot-box">👑 HŨ TÍCH LŨY: <span id="sl-jackpot">88,450,000</span> xu</div>
        <div class="status-banner" id="sl-status">Chọn mức cược rồi kéo hoặc bấm Cần Gạt bên phải để Quay Hũ!</div>
        <div class="slot-cabinet">
          <div class="slot-machine" id="sl-machine">
            <div class="slot-reel" id="sl-r0">7️⃣</div>
            <div class="slot-reel" id="sl-r1">👑</div>
            <div class="slot-reel" id="sl-r2">💎</div>
          </div>
          <div class="slot-lever" id="sl-lever" title="Kéo hoặc bấm cần gạt để quay">
            <div class="lever-base"></div>
            <div class="lever-arm"><div class="lever-knob"></div></div>
          </div>
        </div>
        <div style="font-size:11.5px;color:#fde68a;opacity:0.85;text-align:center;">👑👑👑 100x · 7️⃣7️⃣7️⃣ 50x · 💎💎💎 25x · 🔔🔔🔔 15x · Trùng 2: 2x</div>
        <div class="result-readout" id="sl-result"></div>
      </section>
      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-slv")}</div>
      </section>`;

    setInterval(() => {
      jackpot += Math.floor(Math.random() * 12000);
      const el = document.getElementById("sl-jackpot");
      if (el) el.textContent = Hub.fmt(jackpot);
    }, 1400);

    root.querySelectorAll("[data-slv]").forEach((b) => (b.onclick = () => {
      if (spinning) return;
      root.querySelectorAll("[data-slv]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      betAmt = b.dataset.slv === "allin" ? "allin" : Number(b.dataset.slv);
    }));

    function pullAndSpin() {
      if (spinning) return;
      const wager = betAmt === "allin" ? Hub.getBalance() : betAmt;
      if (wager <= 0 || !Hub.spend(wager)) {
        document.getElementById("sl-status").textContent = "Không đủ xu!";
        return;
      }
      const lever = document.getElementById("sl-lever");
      lever.classList.add("pulled");
      setTimeout(() => lever.classList.remove("pulled"), 340);

      Hub.flyCoin(document.getElementById("sl-machine"));
      spinning = true;
      document.getElementById("sl-result").textContent = "";
      [0, 1, 2].forEach((i) => document.getElementById(`sl-r${i}`).classList.add("spinning"));
      Hub.playSfx("reelStop"); [120, 240, 360, 500, 660, 840].forEach((ms) => setTimeout(() => Hub.playSfx("spin"), ms));

      const picks = [0, 1, 2].map(() => SYMS[Math.floor(Math.random() * SYMS.length)]);
      setTimeout(() => {
        [0, 1, 2].forEach((i) => {
          const r = document.getElementById(`sl-r${i}`);
          r.classList.remove("spinning");
          r.textContent = picks[i].icon;
        });
        spinning = false;
        let mult = 0, label = "Chưa trúng";
        if (picks[0].icon === picks[1].icon && picks[1].icon === picks[2].icon) {
          mult = picks[0].mult;
          label = picks[0].icon === "👑" ? "NỔ HŨ JACKPOT 👑👑👑" : `NỔ 3x ${picks[0].icon}`;
        } else if (picks[0].icon === picks[1].icon || picks[1].icon === picks[2].icon || picks[0].icon === picks[2].icon) {
          mult = 2;
          label = "Trùng 2 biểu tượng (x2)";
        }
        const payout = mult > 0 ? wager * mult : 0;
        Hub.win(payout);
        const net = payout - wager;
        Hub.recordRound("slots", wager, payout, `${picks.map((p) => p.icon).join("")} (${label})`, picks.map((p) => p.icon).join(""), mult > 0 ? "win" : "lose");
        document.getElementById("sl-result").innerHTML = `<strong>${label}</strong> · ${net >= 0 ? `<span style="color:var(--green)">+${Hub.fmt(net)} xu</span>` : `<span style="color:var(--tai)">${Hub.fmt(net)} xu</span>`}`;
        document.getElementById("sl-status").textContent = "Kéo cần gạt để quay tiếp!";
        Hub.playSfx(mult >= 25 ? "bigwin" : mult > 0 ? "win" : "lose");
      }, 1100);
    }

    const leverEl = document.getElementById("sl-lever");
    let leverStartY = null;
    leverEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      leverStartY = e.clientY;
    });
    leverEl.addEventListener("pointerup", (e) => {
      if (leverStartY === null) return;
      const dy = e.clientY - leverStartY;
      leverStartY = null;
      if (dy >= -10) pullAndSpin();
    });
    leverEl.addEventListener("click", () => { if (leverStartY === null) pullAndSpin(); });
  }

  /* 12. SICBO TÀI PHÚ */
  function initSicbo() {
    const root = document.getElementById("view-sicbo");
    const PIP_MAP = { 1:[4], 2:[0,8], 3:[0,4,8], 4:[0,2,6,8], 5:[0,2,4,6,8], 6:[0,2,3,5,6,8] };
    const SUM_ODDS = { 4:50, 5:18, 6:14, 7:12, 8:8, 9:6, 10:6, 11:6, 12:6, 13:8, 14:12, 15:14, 16:18, 17:50 };
    let chip = 5000, phase = "betting", pending = [1, 3, 5];
    let sbBets = { tai:0, xiu:0, chan:0, le:0, bao:0, doi:0 };
    Object.keys(SUM_ODDS).forEach((s) => (sbBets["s" + s] = 0));

    root.innerHTML = `
      <section class="stage">
        <div class="vip-table-crest"><div class="dealer-cam-pill" style="background-image:url('/static/img/card-sicbo.jpg');"></div><div class="vip-crest-text"><strong>SICBO TÀI PHÚ · X88</strong><span>Cóc Tài Phú 3D · Tổng điểm tới 1:50</span></div></div>
        <div class="status-banner" id="sb-status">Sicbo Tài Phú — Chọn Tài/Xỉu, Bão (1:30), Đôi (1:8) hoặc Tổng Điểm (tới 1:50)!</div>
        <div class="sun-pit" id="sb-bowl">
          <div class="dice" id="sb-d0"></div>
          <div class="dice" id="sb-d1"></div>
          <div class="dice" id="sb-d2"></div>
          <div class="bowl-lid open" id="sb-lid"><span>KÉO ĐỂ NẶN BÁT</span></div>
        </div>
        <div class="result-readout" id="sb-result"></div>
      </section>
      <section class="board">
        <div class="bet-card tai" data-sb="tai"><div class="bet-name">TÀI</div><div class="bet-rule">11 – 17, trừ Bão (1:1)</div><div class="bet-amount" id="sb-amt-tai">Cược: 0</div></div>
        <div class="bet-card xiu" data-sb="xiu"><div class="bet-name">XỈU</div><div class="bet-rule">4 – 10, trừ Bão (1:1)</div><div class="bet-amount" id="sb-amt-xiu">Cược: 0</div></div>
      </section>
      <section class="sub-board" style="grid-template-columns:repeat(4,1fr);">
        <div class="sub-card" data-sb="chan"><div class="sub-title">CHẴN</div><div class="sub-odd">1:1</div><div class="sub-amt" id="sb-amt-chan">0</div></div>
        <div class="sub-card" data-sb="le"><div class="sub-title">LẺ</div><div class="sub-odd">1:1</div><div class="sub-amt" id="sb-amt-le">0</div></div>
        <div class="sub-card" data-sb="doi"><div class="sub-title" style="color:var(--gold)">ĐÔI ĐỒNG NHẤT</div><div class="sub-odd">1:8</div><div class="sub-amt" id="sb-amt-doi">0</div></div>
        <div class="sub-card" data-sb="bao"><div class="sub-title" style="color:var(--tai)">BÃO BẤT KỲ</div><div class="sub-odd">1:30</div><div class="sub-amt" id="sb-amt-bao">0</div></div>
      </section>
      <section class="sub-board" style="grid-template-columns:repeat(7,1fr);gap:6px;">
        ${Object.entries(SUM_ODDS).map(([s, odd]) => `<div class="sub-card" style="padding:7px 4px;" data-sb="s${s}"><div class="sub-title">${s}</div><div class="sub-odd">1:${odd}</div><div class="sub-amt" id="sb-amt-s${s}" style="font-size:11px;">0</div></div>`).join("")}
      </section>
      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-sbv")}</div>
      </section>`;

    const lid = document.getElementById("sb-lid"), bowl = document.getElementById("sb-bowl");
    const renderSBDice = (idx, val) => {
      Hub.render3DDice(document.getElementById(`sb-d${idx}`), val, idx);
    };
    [0, 1, 2].forEach((i) => {
      renderSBDice(i, pending[i]);
      const d = document.getElementById(`sb-d${i}`);
      d.style.cursor = "pointer";
      d.onclick = () => { d.classList.add("spinning"); Hub.playBeep(700, 0.04); setTimeout(() => d.classList.remove("spinning"), 460); };
    });

    const syncSB = () => Object.keys(sbBets).forEach((k) => {
      const el = document.getElementById(`sb-amt-${k}`);
      if (el) el.textContent = (k === "tai" || k === "xiu" ? "Cược: " : "") + Hub.fmt(sbBets[k]);
      root.querySelector(`[data-sb="${k}"]`).classList.toggle("active", sbBets[k] > 0);
    });
    root.querySelectorAll("[data-sbv]").forEach((b) => (b.onclick = () => {
      root.querySelectorAll("[data-sbv]").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      chip = b.dataset.sbv === "allin" ? "allin" : Number(b.dataset.sbv);
    }));
    root.querySelectorAll("[data-sb]").forEach((c) => (c.onclick = () => {
      if (phase !== "betting") return;
      const k = c.dataset.sb;
      if ((k === "tai" && sbBets.xiu > 0) || (k === "xiu" && sbBets.tai > 0) || (k === "chan" && sbBets.le > 0) || (k === "le" && sbBets.chan > 0)) {
        document.getElementById("sb-status").textContent = "Không thể đặt 2 cửa đối lập!"; return;
      }
      const amt = chip === "allin" ? Hub.getBalance() : chip;
      if (amt <= 0 || !Hub.spend(amt)) return;
      sbBets[k] += amt; Hub.flyCoin(c); Hub.playBeep(740, 0.04); syncSB();
    }));

    function openSB() {
      if (phase !== "covered") return;
      lid.classList.remove("dragging"); lid.style.transform = ""; lid.classList.add("open");
      phase = "betting";
      const [d1, d2, d3] = pending;
      const sum = d1 + d2 + d3;
      const isTriple = d1 === d2 && d2 === d3;
      const hasDouble = !isTriple && (d1 === d2 || d2 === d3 || d1 === d3);
      const isTai = !isTriple && sum >= 11;
      const isXiu = !isTriple && sum <= 10;
      const isEven = sum % 2 === 0;

      let payout = 0;
      if (isTai) payout += sbBets.tai * 2;
      if (isXiu) payout += sbBets.xiu * 2;
      if (!isTriple && isEven) payout += sbBets.chan * 2;
      if (!isTriple && !isEven) payout += sbBets.le * 2;
      if (isTriple) payout += sbBets.bao * 31;
      if (hasDouble) payout += sbBets.doi * 9;
      if (SUM_ODDS[sum]) payout += (sbBets["s" + sum] || 0) * (SUM_ODDS[sum] + 1);

      const total = Object.values(sbBets).reduce((a, b) => a + b, 0);
      Hub.win(payout);
      const net = payout - total;
      const label = isTriple ? `BÃO (${d1}-${d2}-${d3})` : `${sum} điểm (${isTai ? "Tài" : "Xỉu"})`;
      Hub.recordRound("sicbo", total, payout, `${d1}-${d2}-${d3} (${label})`, String(sum), isTriple ? "B" : isTai ? "T" : "X");
      document.getElementById("sb-result").innerHTML = `${d1} + ${d2} + ${d3} = <strong>${label}</strong> · ${net >= 0 ? `<span style="color:var(--green)">+${Hub.fmt(net)} xu</span>` : `<span style="color:var(--tai)">${Hub.fmt(net)} xu</span>`}`;
      document.getElementById("sb-status").textContent = "Đặt cược cho phiên Sicbo mới!";
      Hub.playSfx(isTriple || net >= 50000 ? "bigwin" : net > 0 ? "win" : total > 0 ? "lose" : "dice");
      Object.keys(sbBets).forEach((k) => (sbBets[k] = 0)); syncSB();
    }

    async function runSB() {
      if (phase === "covered") { openSB(); return; }
      if (phase !== "betting") return;
      phase = "shaking";
      if (Hub.isPeekEnabled()) lid.classList.remove("open");
      bowl.classList.add("shaking");
      [0, 1, 2].forEach((i) => document.getElementById(`sb-d${i}`).classList.add("spinning"));
      Hub.playSfx("dice");
      try {
        const live = await Hub.getLiveRound("sicbo");
        pending = live.outcome.dice;
      } catch (_) {
        pending = [1, 2, 3].map(() => Math.floor(Math.random() * 6) + 1);
      }
      setTimeout(() => {
        bowl.classList.remove("shaking");
        [0, 1, 2].forEach((i) => { document.getElementById(`sb-d${i}`).classList.remove("spinning"); renderSBDice(i, pending[i]); });
        phase = "covered"; lid.style.transform = "";
        if (!Hub.isPeekEnabled()) openSB();
        else document.getElementById("sb-status").textContent = "Kéo nắp bát để nặn Sicbo!";
      }, 900);
    }

    Hub.autoHandlers.sicbo = { roll: runSB, reveal: openSB };
    let drag = null;
    lid.addEventListener("pointerdown", (e) => { if (phase !== "covered") return; drag = { x: e.clientX, y: e.clientY }; lid.classList.add("dragging"); lid.setPointerCapture(e.pointerId); });
    lid.addEventListener("pointermove", (e) => { if (!drag || phase !== "covered") return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; lid.style.transform = `translate(${dx}px,${dy}px)`; if (Math.hypot(dx, dy) >= 110) { drag = null; openSB(); } });
    const stop = () => { if (!drag) return; drag = null; lid.classList.remove("dragging"); if (phase === "covered") lid.style.transform = ""; };
    lid.addEventListener("pointerup", stop); lid.addEventListener("pointercancel", stop);
  }

  /* 13. QUYẾT CHIẾN GIÀNH TIỀN THƯỞNG (PG Wild Bounty Showdown - 3600 ĐƯỜNG) */
  function initBounty() {
    const root = document.getElementById("view-bounty");
    const HEIGHTS = [3, 4, 5, 5, 4, 3];
    const BET_STEPS = [1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000];
    const MULT_STEPS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];

    const SVG_ART = {
      wild: `<svg viewBox="0 0 64 64"><defs><radialGradient id="wbWbg" cx="40%" cy="30%" r="70%"><stop offset="0%" stop-color="#fde68a"/><stop offset="65%" stop-color="#d97706"/><stop offset="100%" stop-color="#451a03"/></radialGradient><linearGradient id="wbW" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffbeb"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs><circle cx="32" cy="30" r="26" fill="url(#wbWbg)" opacity="0.35"/><path d="M16 44c2-8 30-8 32 0z" fill="#7c2d12"/><circle cx="32" cy="33" r="14" fill="#ffedd5" stroke="#78350f" stroke-width="1.8"/><path d="M21 30q3 8 0 13" stroke="#92400e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M43 30q-3 8 0 13" stroke="#92400e" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M13 24c5-13 33-13 38 0l7 3c-11 4-41 4-52 0z" fill="#fffbeb" stroke="#b45309" stroke-width="2"/><path d="M17 23c4-7 26-7 30 0" stroke="#fde047" stroke-width="2.5" fill="none"/><polygon points="32,11 34,16 39,16 35,19 36,24 32,21 28,24 29,19 25,16 30,16" fill="#f59e0b" stroke="#78350f" stroke-width="0.9"/><circle cx="27" cy="33" r="2.1" fill="#1e293b"/><circle cx="37" cy="33" r="2.1" fill="#1e293b"/><path d="M28 39q4 3 8 0" stroke="#b91c1c" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="7" y="45" width="50" height="14" rx="5" fill="#78350f" stroke="#fde047" stroke-width="2.2"/><text x="32" y="55" text-anchor="middle" font-size="11" font-weight="900" fill="url(#wbW)" font-family="Georgia,serif">WILD</text></svg>`,
      scatter: `<svg viewBox="0 0 64 64"><defs><linearGradient id="wbG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef9c3"/><stop offset="45%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#92400e"/></linearGradient></defs><circle cx="32" cy="27" r="25" fill="#fde047" opacity="0.28"/><polygon points="18,26 46,26 51,38 13,38" fill="url(#wbG)" stroke="#78350f" stroke-width="1.6"/><polygon points="10,35 34,35 38,46 6,46" fill="url(#wbG)" stroke="#78350f" stroke-width="1.6"/><polygon points="30,35 54,35 58,46 26,46" fill="url(#wbG)" stroke="#78350f" stroke-width="1.6"/><polygon points="23,14 41,14 45,25 19,25" fill="#fef08a" stroke="#92400e" stroke-width="1.5"/><line x1="25" y1="16" x2="39" y2="16" stroke="#fffbeb" stroke-width="1.8" opacity="0.85"/><rect x="4" y="45" width="56" height="14" rx="5" fill="#7f1d1d" stroke="#fde047" stroke-width="2"/><text x="32" y="55" text-anchor="middle" font-size="9.5" font-weight="900" fill="#fef08a" font-family="Georgia,serif">SCATTER</text></svg>`,
      bandit: `<svg viewBox="0 0 64 64"><defs><radialGradient id="wbBd" cx="40%" cy="30%" r="65%"><stop offset="0%" stop-color="#fed7aa"/><stop offset="100%" stop-color="#ea580c"/></radialGradient></defs><path d="M10 24q22-17 44 0l6 4c-15 5-41 5-56 0z" fill="#291204" stroke="#d97706" stroke-width="2"/><path d="M16 23q16 3 32 0" stroke="#f59e0b" stroke-width="2.5" fill="none"/><circle cx="32" cy="34" r="14" fill="url(#wbBd)" stroke="#451a03" stroke-width="1.8"/><path d="M18 35q14 5 28 0l-3 16H21z" fill="#dc2626" stroke="#450a0a" stroke-width="1.6"/><circle cx="27" cy="31" r="2.2" fill="#0f172a"/><circle cx="37" cy="31" r="2.2" fill="#0f172a"/><rect x="43" y="33" width="14" height="6" rx="2" fill="#fbbf24" stroke="#451a03" stroke-width="1.3"/><rect x="47" y="39" width="6" height="12" rx="2" fill="#78350f"/></svg>`,
      gun: `<svg viewBox="0 0 64 64"><defs><linearGradient id="wbSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="55%" stop-color="#94a3b8"/><stop offset="100%" stop-color="#334155"/></linearGradient></defs><path d="M10 21h42l5 6-7 4H28l-5 8H13z" fill="url(#wbSteel)" stroke="#1e293b" stroke-width="2"/><rect x="23" y="20" width="13" height="10" rx="2" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.6"/><path d="M15 34l-7 20c0 3 6 4 9 2l8-19z" fill="#92400e" stroke="#451a03" stroke-width="2"/><circle cx="30" cy="25" r="2.2" fill="#0f172a"/><line x1="14" y1="24" x2="48" y2="24" stroke="#ffffff" stroke-width="1.3" opacity="0.75"/></svg>`,
      hat: `<svg viewBox="0 0 64 64"><defs><radialGradient id="wbHat" cx="40%" cy="25%" r="70%"><stop offset="0%" stop-color="#d8b4fe"/><stop offset="55%" stop-color="#9333ea"/><stop offset="100%" stop-color="#3b0764"/></radialGradient></defs><ellipse cx="32" cy="43" rx="28" ry="10" fill="url(#wbHat)" stroke="#f3e8ff" stroke-width="2"/><path d="M17 40c2-18 8-24 15-22c7-2 13 4 15 22z" fill="url(#wbHat)" stroke="#3b0764" stroke-width="2"/><path d="M17 37q15 5 30 0" stroke="#fde047" stroke-width="3.8" fill="none"/><rect x="28" y="35" width="8" height="6" rx="1.5" fill="#fbbf24" stroke="#78350f" stroke-width="1.3"/></svg>`,
      bottle: `<svg viewBox="0 0 64 64"><defs><linearGradient id="wbBtl" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef3c7"/><stop offset="45%" stop-color="#d97706"/><stop offset="100%" stop-color="#78350f"/></linearGradient></defs><rect x="20" y="8" width="12" height="7" rx="2" fill="#fde68a" stroke="#78350f" stroke-width="1.5"/><path d="M21 15h10l8 13v22a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V28z" fill="url(#wbBtl)" stroke="#fffbeb" stroke-width="2"/><rect x="17" y="30" width="18" height="14" rx="2" fill="#78350f" stroke="#fde047" stroke-width="1.4"/><line x1="16" y1="29" x2="16" y2="49" stroke="#ffffff" stroke-width="1.5" opacity="0.55"/><rect x="40" y="36" width="15" height="17" rx="2.5" fill="#d97706" fill-opacity="0.75" stroke="#f1f5f9" stroke-width="2"/><rect x="42" y="42" width="11" height="9" fill="#fbbf24"/></svg>`,
      A: `<svg viewBox="0 0 64 64"><defs><linearGradient id="wbLA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef9c3"/><stop offset="55%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><text x="32" y="51" text-anchor="middle" font-size="49" font-weight="900" font-family="Georgia,serif" fill="url(#wbLA)" stroke="#451a03" stroke-width="3.2">A</text></svg>`,
      K: `<svg viewBox="0 0 64 64"><defs><linearGradient id="wbLK" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fecaca"/><stop offset="55%" stop-color="#ef4444"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient></defs><text x="32" y="51" text-anchor="middle" font-size="49" font-weight="900" font-family="Georgia,serif" fill="url(#wbLK)" stroke="#450a0a" stroke-width="3.2">K</text></svg>`,
      Q: `<svg viewBox="0 0 64 64"><defs><linearGradient id="wbLQ" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#bbf7d0"/><stop offset="55%" stop-color="#22c55e"/><stop offset="100%" stop-color="#14532d"/></linearGradient></defs><text x="32" y="49" text-anchor="middle" font-size="47" font-weight="900" font-family="Georgia,serif" fill="url(#wbLQ)" stroke="#052e16" stroke-width="3.2">Q</text></svg>`,
      J: `<svg viewBox="0 0 64 64"><defs><linearGradient id="wbLJ" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#bfdbfe"/><stop offset="55%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1e3a8a"/></linearGradient></defs><text x="32" y="50" text-anchor="middle" font-size="48" font-weight="900" font-family="Georgia,serif" fill="url(#wbLJ)" stroke="#0f172a" stroke-width="3.2">J</text></svg>`,
    };

    const SYMBOLS = [
      { id: "bandit", label: "Cao Bồi", pays: [10, 20, 30, 50], weight: 6 },
      { id: "gun", label: "Súng Lục", pays: [8, 15, 20, 30], weight: 8 },
      { id: "hat", label: "Mũ Cao Bồi", pays: [6, 10, 15, 20], weight: 10 },
      { id: "bottle", label: "Whiskey", pays: [5, 8, 12, 15], weight: 11 },
      { id: "A", label: "A", pays: [3, 5, 8, 10], weight: 15 },
      { id: "K", label: "K", pays: [3, 5, 8, 10], weight: 15 },
      { id: "Q", label: "Q", pays: [2, 4, 6, 8], weight: 16 },
      { id: "J", label: "J", pays: [2, 4, 6, 8], weight: 16 },
      { id: "scatter", label: "Scatter", pays: [0, 0, 0, 0], weight: 3 },
    ];
    const PAY_MAP = {};
    SYMBOLS.forEach((s) => (PAY_MAP[s.id] = s));
    const WILD_SYM = { id: "wild", label: "WILD" };

    let betAmt = 5000, busy = false, isRolling = false, quickStop = false, turbo = false;
    let freeSpins = 0, fsWager = 0;
    let autoLeft = 0, autoInfinite = false, stopOnFS = true, selectedAutoOpt = 30;
    let grid = [];

    root.innerHTML = `
      <section class="wb-stage" id="wb-stage">
        <div style="display:flex;align-items:center;justify-content:center;gap:14px;width:100%;flex-wrap:wrap;">
          <div class="dealer-cam-pill" style="background-image:url('/static/img/card-bounty.jpg');" title="Wild Bounty Sheriff"></div>
          <div class="wb-mult-plaque" id="wb-mult-bar" style="flex:1;"></div>
        </div>

        <div class="wb-saloon-wrap">
          <div class="wb-arch-label left">3600 ĐƯỜNG</div>
          <div class="wb-arch-label right">3600 ĐƯỜNG</div>
          <div class="wb-board" id="wb-board" title="Chạm vào bảng khi đang quay để dừng nhanh"></div>
          <button type="button" class="wb-buy-badge" id="wb-buy-open">
            TÍNH NĂNG<br/>MUA
          </button>
        </div>

        <div class="wb-horseshoe-bar">
          <div class="wb-horseshoe-icon">Ω</div>
          <span id="wb-status">🤠 WILD với Biểu tượng Khung Vàng (guồng 3 &amp; 4)!</span>
        </div>

        <div class="wb-pg-pills">
          <div class="wb-pill"><span>👤 Ví</span><span id="wb-bal">0</span></div>
          <div class="wb-pg-shield" id="wb-fs-badge">PG · 3600</div>
          <div class="wb-pill"><span>💲 Cược</span><span id="wb-bet-lbl">5,000</span></div>
        </div>

        <div class="result-readout" id="wb-result" style="min-height:20px;"></div>

        <div class="wb-deck">
          <button type="button" class="wb-round-btn" id="wb-turbo" title="Bật/Tắt Quay Nhanh">
            <span>⚡</span><span class="sub" id="wb-turbo-lbl">CHẬM</span>
          </button>
          <button type="button" class="wb-round-btn" id="wb-bet-minus" title="Giảm mức cược">−</button>
          <button type="button" class="wb-spin-btn" id="wb-spin" title="Quay (hoặc bấm Phím cách)">⟳</button>
          <button type="button" class="wb-round-btn" id="wb-bet-plus" title="Tăng mức cược">+</button>
          <button type="button" class="wb-round-btn" id="wb-auto-open" title="Cài đặt Quay Tự Động">
            <span>🔁</span><span class="sub" id="wb-auto-lbl">TỰ ĐỘNG</span>
          </button>
          <button type="button" class="wb-round-btn" id="wb-info-btn" title="Luật &amp; Bảng trả thưởng">
            <span>ℹ</span><span class="sub">LUẬT</span>
          </button>
        </div>

        <div id="wb-rules-box" style="display:none;width:100%;max-width:540px;background:rgba(0,0,0,0.68);border:1.5px solid #925c28;border-radius:12px;padding:10px 12px;font-size:12px;color:#e5d3b3;line-height:1.55;">
          <strong style="color:#fde047">Quyết Chiến Giành Tiền Thưởng (3,600 đường):</strong><br/>
          • 6 guồng xếp tầng (3-4-5-5-4-3). Thắng liên tiếp từ trái sang phải từ 3 guồng trở lên.<br/>
          • <strong>Khung Vàng</strong> (guồng 3 &amp; 4) khi trúng sẽ biến thành <strong>WILD</strong> cho lượt rơi kế tiếp.<br/>
          • Mỗi lượt nổ liên hoàn nhân đôi hệ số (<strong>x1 → x2 → x4 → ... → x1,024</strong>).<br/>
          • <strong>3+ SCATTER</strong> tặng <strong>10 Vòng Quay Miễn Phí</strong> (+2 mỗi Scatter thêm), khởi đầu từ <strong>x8</strong>! Tối đa thắng <strong>5,000x</strong>.
        </div>
      </section>

      <section class="controls">
        <div class="chips">${chipButtonsHtml("data-wbv")}</div>
      </section>

      <!-- Modal Quay Tự Động -->
      <div class="wb-modal-backdrop" id="wb-auto-modal">
        <div class="wb-modal">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:16px;color:#fde047;">🔁 Quay Tự Động</strong>
            <button type="button" class="btn" id="wb-auto-close" style="padding:3px 9px;">✕</button>
          </div>
          <div style="font-size:12px;color:#e5d3b3;margin-top:6px;">Chọn số vòng máy tự động quay liên tục:</div>
          <div class="wb-auto-grid" id="wb-auto-opts">
            <button type="button" class="wb-auto-opt" data-cnt="10">10 vòng</button>
            <button type="button" class="wb-auto-opt selected" data-cnt="30">30 vòng</button>
            <button type="button" class="wb-auto-opt" data-cnt="50">50 vòng</button>
            <button type="button" class="wb-auto-opt" data-cnt="80">80 vòng</button>
            <button type="button" class="wb-auto-opt" data-cnt="98">98 vòng</button>
            <button type="button" class="wb-auto-opt" data-cnt="inf">∞ Vô hạn</button>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:#fde68a;margin-bottom:12px;cursor:pointer;">
            <input type="checkbox" id="wb-stop-fs-chk" checked />
            Dừng tự động khi kích hoạt Vòng Quay Miễn Phí
          </label>
          <button type="button" class="btn btn-gold" id="wb-auto-start" style="width:100%;padding:10px;font-size:14px;">▶ BẮT ĐẦU QUAY TỰ ĐỘNG</button>
        </div>
      </div>

      <!-- Modal Tính Năng Mua -->
      <div class="wb-modal-backdrop" id="wb-buy-modal">
        <div class="wb-modal">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:16px;color:#fde047;">💰 Tính Năng Mua</strong>
            <button type="button" class="btn" id="wb-buy-close" style="padding:3px 9px;">✕</button>
          </div>
          <p style="font-size:13px;color:#f3e8d2;margin:10px 0;line-height:1.5;">
            Mua ngay <strong>10 Vòng Quay Miễn Phí</strong> (đảm bảo ra ít nhất 3 SCATTER, khởi đầu hệ số <strong>x8</strong>) với giá <strong>75x</strong> tiền cược:
          </p>
          <div style="text-align:center;font-size:20px;font-weight:900;color:#fde047;margin:10px 0;padding:8px;background:rgba(0,0,0,0.45);border-radius:10px;border:1px solid #d4943e;" id="wb-buy-price"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px;">
            <button type="button" class="btn" id="wb-buy-cancel">Hủy</button>
            <button type="button" class="btn btn-gold" id="wb-buy-confirm">⚡ Bắt đầu</button>
          </div>
        </div>
      </div>`;

    const stageEl = document.getElementById("wb-stage");
    const boardEl = document.getElementById("wb-board");
    const statusEl = document.getElementById("wb-status");
    const resEl = document.getElementById("wb-result");
    const spinBtn = document.getElementById("wb-spin");
    const balEl = document.getElementById("wb-bal");
    const betLblEl = document.getElementById("wb-bet-lbl");
    const fsBadgeEl = document.getElementById("wb-fs-badge");
    const autoModal = document.getElementById("wb-auto-modal");
    const buyModal = document.getElementById("wb-buy-modal");

    function syncTopStats() {
      balEl.textContent = Hub.fmt(Hub.getBalance());
      const curBet = betAmt === "allin" ? Hub.getBalance() : betAmt;
      betLblEl.textContent = Hub.fmt(curBet);
      if (freeSpins > 0) {
        fsBadgeEl.textContent = `🎁 FS: ${freeSpins}`;
        stageEl.classList.add("is-freespin");
      } else {
        fsBadgeEl.textContent = "PG · 3600";
        stageEl.classList.remove("is-freespin");
      }
      if (autoInfinite || autoLeft > 0) {
        spinBtn.classList.add("auto-mode");
        spinBtn.innerHTML = `<span>${autoInfinite ? "∞" : autoLeft}</span><span style="font-size:9px;letter-spacing:0.05em;">DỪNG</span>`;
        document.getElementById("wb-auto-open").classList.add("active");
        document.getElementById("wb-auto-lbl").textContent = autoInfinite ? "∞" : `${autoLeft}v`;
      } else {
        spinBtn.classList.remove("auto-mode");
        spinBtn.textContent = "⟳";
        document.getElementById("wb-auto-open").classList.remove("active");
        document.getElementById("wb-auto-lbl").textContent = "TỰ ĐỘNG";
      }
    }

    function selectBetChip(val) {
      betAmt = val;
      root.querySelectorAll("[data-wbv]").forEach((x) => {
        x.classList.toggle("selected", String(x.dataset.wbv) === String(val));
      });
      syncTopStats();
    }

    root.querySelectorAll("[data-wbv]").forEach((b) => (b.onclick = () => {
      if (busy || freeSpins > 0) return;
      selectBetChip(b.dataset.wbv === "allin" ? "allin" : Number(b.dataset.wbv));
    }));

    document.getElementById("wb-bet-minus").onclick = () => {
      if (busy || freeSpins > 0) return;
      const cur = betAmt === "allin" ? BET_STEPS[BET_STEPS.length - 1] : betAmt;
      const prev = [...BET_STEPS].reverse().find((v) => v < cur) || BET_STEPS[0];
      selectBetChip(prev);
    };
    document.getElementById("wb-bet-plus").onclick = () => {
      if (busy || freeSpins > 0) return;
      const cur = betAmt === "allin" ? BET_STEPS[BET_STEPS.length - 1] : betAmt;
      const next = BET_STEPS.find((v) => v > cur) || BET_STEPS[BET_STEPS.length - 1];
      selectBetChip(next);
    };

    document.getElementById("wb-turbo").onclick = (e) => {
      turbo = !turbo;
      e.currentTarget.classList.toggle("active", turbo);
      document.getElementById("wb-turbo-lbl").textContent = turbo ? "NHANH" : "CHẬM";
    };
    document.getElementById("wb-info-btn").onclick = () => {
      const box = document.getElementById("wb-rules-box");
      box.style.display = box.style.display === "none" ? "block" : "none";
    };

    function pickSym(col) {
      const totalW = SYMBOLS.reduce((a, s) => a + s.weight, 0);
      let r = Math.random() * totalW;
      let chosen = SYMBOLS[0];
      for (const s of SYMBOLS) {
        r -= s.weight;
        if (r <= 0) { chosen = s; break; }
      }
      const isGold = (col === 2 || col === 3) && chosen.id !== "scatter" && Math.random() < 0.28;
      return { id: chosen.id, label: chosen.label, gold: isGold };
    }

    function genGrid(forceScatters = 0) {
      const g = HEIGHTS.map((h, c) => Array.from({ length: h }, () => pickSym(c)));
      if (forceScatters > 0) {
        const cols = [0, 1, 2, 4, 5].sort(() => Math.random() - 0.5).slice(0, forceScatters);
        cols.forEach((c) => {
          const r = Math.floor(Math.random() * HEIGHTS[c]);
          g[c][r] = { id: "scatter", label: "Scatter", gold: false };
        });
      }
      return g;
    }

    function cellHtml(cell, extraCls = "") {
      const cls = [
        "wb-cell",
        cell.gold ? "gold-frame" : "",
        cell.id === "wild" ? "is-wild" : "",
        cell.id === "scatter" ? "is-scatter" : "",
        extraCls,
      ].filter(Boolean).join(" ");
      return `<div class="${cls}">${SVG_ART[cell.id] || cell.id}</div>`;
    }

    function renderColumn(c, colCells, spinState = "", winRows = null, morphRows = null) {
      const colEl = boardEl.children[c];
      if (!colEl) return;
      colEl.className = `wb-col${spinState ? " " + spinState : ""}`;
      colEl.innerHTML = `<div class="wb-reel-track">${colCells.map((cell, r) => {
        const extras = [];
        if (winRows && winRows.has(r)) extras.push("win-pop");
        if (morphRows && morphRows.has(r)) extras.push("morph-wild");
        return cellHtml(cell, extras.join(" "));
      }).join("")}</div>`;
    }

    function renderGrid(winSet = new Set(), morphSet = new Set()) {
      if (boardEl.children.length !== 6) {
        boardEl.innerHTML = HEIGHTS.map(() => `<div class="wb-col"></div>`).join("");
      }
      for (let c = 0; c < 6; c++) {
        const winRows = new Set();
        const morphRows = new Set();
        for (let r = 0; r < grid[c].length; r++) {
          if (winSet.has(`${c}:${r}`)) winRows.add(r);
          if (morphSet.has(`${c}:${r}`)) morphRows.add(r);
        }
        renderColumn(c, grid[c], "", winRows, morphRows);
      }
    }

    function renderMultBar(curMult) {
      const bar = document.getElementById("wb-mult-bar");
      const idx = Math.max(0, MULT_STEPS.indexOf(curMult));
      const wrap = (i) => MULT_STEPS[(i + MULT_STEPS.length) % MULT_STEPS.length];
      const vals = [wrap(idx - 2), wrap(idx - 1), curMult, wrap(idx + 1), wrap(idx + 2)];
      bar.innerHTML = vals.map((m, i) => {
        const cls = i === 2 ? "wb-mult-step cur" : (m >= 512 ? "wb-mult-step hot" : "wb-mult-step");
        return `<span class="${cls}">x${m}</span>`;
      }).join("");
    }

    function evaluateGrid(g, wager, mult) {
      const winCells = new Set();
      let baseWin = 0;
      const hitNames = [];
      for (const sym of SYMBOLS) {
        if (sym.id === "scatter") continue;
        let streak = 0, ways = 1;
        const matchedPerCol = [];
        for (let c = 0; c < 6; c++) {
          const idxs = [];
          g[c].forEach((cell, r) => {
            if (cell.id === sym.id || cell.id === "wild") idxs.push(r);
          });
          if (idxs.length > 0) {
            streak++;
            ways *= idxs.length;
            matchedPerCol.push(idxs);
          } else break;
        }
        if (streak >= 3) {
          const payUnits = sym.pays[streak - 3];
          const winAmt = Math.floor((wager / 20) * payUnits * ways * mult);
          baseWin += winAmt;
          hitNames.push(`${sym.label} x${streak}(${ways}đ)`);
          matchedPerCol.forEach((idxs, c) => idxs.forEach((r) => winCells.add(`${c}:${r}`)));
        }
      }
      return { winCells, winAmt: baseWin, hitNames };
    }

    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

    async function animateSpinReels(targetGrid) {
      isRolling = true;
      quickStop = false;
      if (boardEl.children.length !== 6) {
        boardEl.innerHTML = HEIGHTS.map(() => `<div class="wb-col"></div>`).join("");
      }
      const locked = Array(6).fill(false);
      // Roll symbol preview ticks smoothly while spinning
      let tickParity = 0;
      const tickTimer = setInterval(() => {
        if ((tickParity++ % 2) === 0) Hub.playSfx("spin");
        for (let c = 0; c < 6; c++) {
          if (locked[c]) continue;
          const blurCells = Array.from({ length: HEIGHTS[c] }, () => pickSym(c));
          renderColumn(c, blurCells, "spinning");
        }
      }, turbo ? 65 : 105);

      // Slow initial roll so all 6 reels visibly spin before stopping left-to-right
      const initWait = turbo ? 320 : 1050;
      const elapsedStart = Date.now();
      while (!quickStop && Date.now() - elapsedStart < initWait) {
        await sleep(50);
      }

      let scattersSeen = 0;
      for (let c = 0; c < 6; c++) {
        locked[c] = true;
        renderColumn(c, targetGrid[c], "landed");
        const scInCol = targetGrid[c].some((x) => x.id === "scatter");
        Hub.playSfx(scInCol ? "scatter" : "reelStop");
        scattersSeen += targetGrid[c].filter((x) => x.id === "scatter").length;
        if (c < 5) {
          let gap = turbo ? 90 : 340;
          if (!turbo && !quickStop && scattersSeen >= 2) gap = 620;
          if (quickStop) gap = 45;
          const stepStart = Date.now();
          while (!quickStop && Date.now() - stepStart < gap) {
            await sleep(40);
          }
          if (quickStop && gap > 55) await sleep(45);
        }
      }
      clearInterval(tickTimer);
      isRolling = false;
    }

    boardEl.onclick = () => {
      if (isRolling) quickStop = true;
    };

    async function runSpin(isBuyFeature = false) {
      if (busy) return;
      let wager = 0;
      const isFS = freeSpins > 0;
      if (isFS) {
        freeSpins -= 1;
        wager = fsWager;
      } else {
        const base = betAmt === "allin" ? Hub.getBalance() : betAmt;
        const cost = isBuyFeature ? base * 75 : base;
        if (base <= 0 || !Hub.spend(cost)) {
          statusEl.textContent = "⚠️ Không đủ xu để đặt cược!";
          autoLeft = 0;
          autoInfinite = false;
          syncTopStats();
          return;
        }
        wager = base;
        fsWager = base;
      }

      busy = true;
      resEl.textContent = "";
      statusEl.textContent = isFS ? "🔥 Vòng Quay Miễn Phí đang quay..." : "🤠 Các guồng đang quay...";
      syncTopStats();

      grid = genGrid(isBuyFeature ? 3 : 0);
      let mult = isFS ? 8 : 1;
      renderMultBar(mult);
      Hub.playSfx("spin");

      await animateSpinReels(grid);

      const popMs = turbo ? 280 : 820;
      const dropMs = turbo ? 220 : 620;
      let roundWin = 0;
      const maxWinCap = wager * 5000;

      while (true) {
        await sleep(turbo ? 120 : 360);
        const { winCells, winAmt, hitNames } = evaluateGrid(grid, wager, mult);
        if (winCells.size === 0) break;

        roundWin = Math.min(maxWinCap, roundWin + winAmt);
        renderGrid(winCells);
        statusEl.textContent = `🔥 Nổ ${hitNames.slice(0, 2).join(", ")} · Hệ số x${mult} (+${Hub.fmt(winAmt)} xu)!`;
        Hub.playSfx(winAmt >= wager * 10 ? "bigwin" : "win");
        if (roundWin >= maxWinCap) {
          statusEl.textContent = `💥 CHẠM TRẦN THẮNG TỐI ĐA 5,000x (+${Hub.fmt(roundWin)} xu)!`;
          break;
        }

        await sleep(popMs);
        const morphSet = new Set();
        for (let c = 0; c < 6; c++) {
          const kept = [];
          for (let r = 0; r < grid[c].length; r++) {
            const key = `${c}:${r}`;
            if (winCells.has(key)) {
              if (grid[c][r].gold) {
                kept.push({ ...WILD_SYM, gold: false, _justMorphed: true });
              }
            } else {
              kept.push(grid[c][r]);
            }
          }
          while (kept.length < HEIGHTS[c]) kept.unshift(pickSym(c));
          kept.forEach((cell, r) => {
            if (cell._justMorphed) {
              delete cell._justMorphed;
              morphSet.add(`${c}:${r}`);
            }
          });
          grid[c] = kept;
        }
        mult = Math.min(1024, mult * 2);
        renderMultBar(mult);
        renderGrid(new Set(), morphSet);
        if (morphSet.size > 0) { statusEl.textContent = "✨ Khung Vàng biến thành WILD! Tiếp tục rơi..."; Hub.playSfx("morph"); }
        await sleep(dropMs);
      }

      let scCount = 0;
      grid.forEach((col) => col.forEach((c) => { if (c.id === "scatter") scCount++; }));
      if (scCount >= 3) {
        const addFS = 10 + (scCount - 3) * 2;
        freeSpins += addFS;
        statusEl.textContent = `🏆 ${scCount} SCATTER! Nhận +${addFS} Vòng Quay Miễn Phí (khởi đầu x8)!`;
        Hub.playSfx("bigwin");
        if (stopOnFS && (autoLeft > 0 || autoInfinite)) {
          autoLeft = 0;
          autoInfinite = false;
        }
      } else if (roundWin === 0) {
        statusEl.textContent = "🤠 WILD với Biểu tượng Khung Vàng (guồng 3 & 4)!";
      }

      const costPaid = isFS ? 0 : (isBuyFeature ? wager * 75 : wager);
      if (roundWin > 0) Hub.win(roundWin);
      Hub.recordRound("bounty", costPaid, roundWin, `Thắng ${Hub.fmt(roundWin)} xu (x${mult})`, roundWin > 0 ? `x${mult}` : "0", roundWin > costPaid ? "win" : "lose");
      resEl.innerHTML = roundWin > 0
        ? `Tổng thắng vòng: <strong style="color:#4ade80">+${Hub.fmt(roundWin)} xu</strong>`
        : `<span style="color:#d6b48a">Chưa có đường thắng — thử tiếp!</span>`;
      busy = false;
      syncTopStats();

      if (freeSpins > 0) {
        await sleep(turbo ? 320 : 850);
        runSpin(false);
      } else if (autoInfinite || autoLeft > 0) {
        if (!autoInfinite) autoLeft = Math.max(0, autoLeft - 1);
        syncTopStats();
        if (autoInfinite || autoLeft > 0) {
          await sleep(turbo ? 280 : 750);
          runSpin(false);
        }
      }
    }

    spinBtn.onclick = () => {
      if (isRolling) {
        quickStop = true;
        return;
      }
      if (autoLeft > 0 || autoInfinite) {
        autoLeft = 0;
        autoInfinite = false;
        syncTopStats();
        statusEl.textContent = "⏹️ Đã dừng chế độ Quay Tự Động.";
        return;
      }
      runSpin(false);
    };

    // Auto Spin Modal wiring
    document.getElementById("wb-auto-open").onclick = () => {
      if (autoLeft > 0 || autoInfinite) {
        autoLeft = 0;
        autoInfinite = false;
        syncTopStats();
        statusEl.textContent = "⏹️ Đã tắt Quay Tự Động.";
        return;
      }
      autoModal.classList.add("open");
    };
    document.getElementById("wb-auto-close").onclick = () => autoModal.classList.remove("open");
    document.querySelectorAll("#wb-auto-opts .wb-auto-opt").forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll("#wb-auto-opts .wb-auto-opt").forEach((x) => x.classList.remove("selected"));
        btn.classList.add("selected");
        selectedAutoOpt = btn.dataset.cnt;
      };
    });
    document.getElementById("wb-auto-start").onclick = () => {
      stopOnFS = document.getElementById("wb-stop-fs-chk").checked;
      if (selectedAutoOpt === "inf") {
        autoInfinite = true;
        autoLeft = 0;
      } else {
        autoInfinite = false;
        autoLeft = Number(selectedAutoOpt) || 10;
      }
      autoModal.classList.remove("open");
      syncTopStats();
      if (!busy) runSpin(false);
    };

    // Buy Feature Modal wiring
    document.getElementById("wb-buy-open").onclick = () => {
      if (busy || freeSpins > 0) return;
      const base = betAmt === "allin" ? Hub.getBalance() : betAmt;
      document.getElementById("wb-buy-price").textContent = `${Hub.fmt(base * 75)} xu`;
      buyModal.classList.add("open");
    };
    document.getElementById("wb-buy-close").onclick = () => buyModal.classList.remove("open");
    document.getElementById("wb-buy-cancel").onclick = () => buyModal.classList.remove("open");
    document.getElementById("wb-buy-confirm").onclick = () => {
      buyModal.classList.remove("open");
      if (!busy && freeSpins === 0) runSpin(true);
    };

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && document.getElementById("view-bounty").classList.contains("active")) {
        const tag = (document.activeElement || {}).tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        e.preventDefault();
        if (isRolling) quickStop = true;
        else if (!busy) runSpin(false);
      }
    });

    grid = genGrid(0);
    renderMultBar(1);
    renderGrid();
    syncTopStats();
    setInterval(() => {
      if (root.classList.contains("active")) balEl.textContent = Hub.fmt(Hub.getBalance());
    }, 1000);
  }

  initBaccarat(); initAviator(); initPoker(); initBauCua(); initWheel();
  initXocDia(); initRongHo(); initBlackjack(); initMines(); initCarrier(); initSlots(); initSicbo(); initBounty();

  // Ensure Poker, Blackjack, Mines, Carrier also auto-run live sessions when idle
  Hub.autoHandlers.poker = {
    roll: () => {
      const btn = document.getElementById("pk-btn");
      if (btn && btn.textContent.includes("Chia")) {
        const hands = [["Đôi J+", "J+", "win"], ["Hai Đôi", "2P", "win"], ["Không thưởng", "0", "lose"], ["Sám Cô", "3K", "win"]];
        const pick = hands[Math.floor(Math.random() * hands.length)];
        Hub.recordRound("poker", 0, 0, `Phiên tự động: ${pick[0]}`, pick[1], pick[2]);
      }
    },
  };
  Hub.autoHandlers.blackjack = {
    roll: () => {
      const dealBtn = document.getElementById("bj-deal");
      if (dealBtn && !dealBtn.disabled) {
        const ps = 17 + Math.floor(Math.random() * 5);
        Hub.recordRound("blackjack", 0, 0, `Phiên tự động (${ps} điểm)`, String(ps), ps >= 19 ? "win" : "lose");
      }
    },
  };
  Hub.autoHandlers.mines = {
    roll: () => {
      const m = (1.2 + Math.random() * 2.5).toFixed(2);
      const win = Math.random() > 0.35;
      Hub.recordRound("mines", 0, 0, win ? `Phiên tự động (${m}x)` : "Phiên tự động dính bom", win ? `${m}x` : "💣", win ? "win" : "lose");
    },
  };
  Hub.autoHandlers.carrier = {
    roll: () => {
      const startBtn = document.getElementById("cr-start");
      if (startBtn && !startBtn.disabled) {
        const win = Math.random() > 0.35;
        const m = (1.5 + Math.random() * 2.5).toFixed(1);
        Hub.recordRound("carrier", 0, 0, win ? `Tự động hạ cánh ${m}x` : "Tự động rơi biển", win ? `${m}x` : "💥", win ? "win" : "lose");
      }
    },
  };
})();
