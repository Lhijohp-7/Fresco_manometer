"use strict";

// FRESCO MANOMETER
// Commit 32: Renaissance Environments & Animated Master Guide

const Game = {
  currentLevel: 1,
  timer: 90,
  score: 0,
  leftPressure: 30,
  rightPressure: 70,
  running: false,
  interval: null,
  soundOn: true,
  audio: null,
  transferRatio: 1,
  lastActionMessage: "",
  warningLimit: 75,
  criticalLimit: 90,
  plasterStage: "FRESH",

  sentryPosition: 8,
  sentryDirection: 1,
  noiseLevel: 0,
  detectionLevel: 0,

  levels: [
    { name: "THE RENAISSANCE DOME", time: 90, target: 50, description: "Restore the balance beneath the great Renaissance dome." },
    { name: "THE GRAND SCAFFOLD", time: 85, target: 50, description: "Maintain stability while working high above the grand hall." },
    { name: "THE MOSAIC GALLERY", time: 80, target: 50, description: "Protect the delicate mosaic gallery with precise pressure control." },
    { name: "THE ROYAL FRESCO HALL", time: 75, target: 50, description: "Restore the royal hall under increasing time pressure." },
    { name: "THE MASTERPIECE CHAMBER", time: 70, target: 50, description: "Complete the final restoration with master-level precision." }
  ],

  // RENAISSANCE ENVIRONMENTS
  environmentMarkup() {
    const scenes = [
      { name: "THE GREAT DOME", detail: "SUNLIT RESTORATION WORKSHOP", symbol: "✦" },
      { name: "THE GRAND SCAFFOLD", detail: "THE HIGH GALLERY", symbol: "♜" },
      { name: "THE MOSAIC GALLERY", detail: "THE ARTISAN'S PASSAGE", symbol: "❖" },
      { name: "THE ROYAL FRESCO HALL", detail: "THE PALACE RESTORATION", symbol: "♛" },
      { name: "THE MASTERPIECE CHAMBER", detail: "THE FINAL MASTERWORK", symbol: "✧" }
    ];

    const scene = scenes[this.currentLevel - 1] || scenes[0];

    return `
      <style>
        .renaissance-scene {
          --scene-glow: rgba(222, 185, 119, .28);
          position:relative;
          height:145px;
          margin:18px 0 20px;
          overflow:hidden;
          border:1px solid rgba(216,184,121,.34);
          border-radius:10px;
          background:
            radial-gradient(ellipse at 50% 15%,var(--scene-glow),transparent 58%),
            linear-gradient(180deg,#42504a 0%,#293c39 58%,#18292c 100%);
          box-shadow:inset 0 0 35px rgba(0,0,0,.35);
        }

        .renaissance-scene.scene-2 {
          --scene-glow:rgba(194,164,112,.24);
          background:linear-gradient(180deg,#4a4c43,#293735 60%,#17272b);
        }

        .renaissance-scene.scene-3 {
          --scene-glow:rgba(105,175,171,.25);
          background:linear-gradient(180deg,#344b4b,#20383a 60%,#14272b);
        }

        .renaissance-scene.scene-4 {
          --scene-glow:rgba(190,137,94,.28);
          background:linear-gradient(180deg,#51443b,#342f2d 60%,#1c292b);
        }

        .renaissance-scene.scene-5 {
          --scene-glow:rgba(220,190,133,.34);
          background:linear-gradient(180deg,#555044,#303a35 60%,#17272b);
        }

        .scene-arch {
          position:absolute;
          left:50%;
          bottom:-48px;
          width:210px;
          height:175px;
          border:8px solid rgba(218,190,139,.34);
          border-bottom:0;
          border-radius:115px 115px 0 0;
          transform:translateX(-50%);
          box-shadow:0 0 0 8px rgba(20,29,28,.18),inset 0 0 24px rgba(244,213,158,.08);
        }

        .scene-arch:before {
          content:"";
          position:absolute;
          inset:12px 12px 0;
          border:2px solid rgba(238,211,163,.2);
          border-bottom:0;
          border-radius:100px 100px 0 0;
        }

        .scene-column {
          position:absolute;
          bottom:0;
          width:34px;
          height:105px;
          border:1px solid rgba(231,202,151,.3);
          background:linear-gradient(90deg,rgba(20,28,27,.55),rgba(215,187,136,.2),rgba(20,28,27,.55));
        }

        .scene-column:before,
        .scene-column:after {
          content:"";
          position:absolute;
          left:-7px;
          width:46px;
          height:8px;
          border:1px solid rgba(231,202,151,.3);
          background:rgba(175,146,99,.35);
        }

        .scene-column:before { top:0; }
        .scene-column:after { bottom:0; }
        .scene-column.left { left:13%; }
        .scene-column.right { right:13%; }

        .scene-light {
          position:absolute;
          top:-35px;
          left:50%;
          width:180px;
          height:180px;
          background:radial-gradient(circle,var(--scene-glow),transparent 70%);
          transform:translateX(-50%);
          animation:sceneLight 4s ease-in-out infinite alternate;
        }

        .scene-dust {
          position:absolute;
          inset:0;
          background-image:radial-gradient(circle,rgba(245,218,165,.8) 1px,transparent 2px);
          background-size:47px 39px;
          opacity:.24;
          animation:dustDrift 12s linear infinite;
        }

        .scene-caption {
          position:absolute;
          right:15px;
          bottom:12px;
          z-index:2;
          color:#ead5ad;
          font:bold .58rem Arial,sans-serif;
          letter-spacing:2px;
          text-shadow:0 2px 6px #10191b;
        }

        @keyframes sceneLight {
          from { opacity:.45; }
          to { opacity:1; }
        }

        @keyframes dustDrift {
          from { background-position:0 0; }
          to { background-position:47px -78px; }
        }

        /* MASTER LORENZO GUIDE */

        .master-guide {
          display:flex;
          align-items:center;
          gap:15px;
          margin:17px 0;
          padding:13px 16px;
          border:1px solid rgba(216,184,121,.38);
          border-radius:10px;
          text-align:left;
          background:linear-gradient(110deg,rgba(74,61,43,.72),rgba(25,39,39,.9));
          box-shadow:0 8px 22px rgba(0,0,0,.18);
        }

        .guide-portrait {
          position:relative;
          flex:0 0 68px;
          width:68px;
          height:68px;
          display:grid;
          place-items:center;
          border-radius:50%;
          border:2px solid #c5a66f;
          background:radial-gradient(circle,#d7bb83 0 43%,#776344 45% 60%,#293b37 62%);
          box-shadow:0 0 18px rgba(216,184,121,.17);
          animation:guideBreath 3.5s ease-in-out infinite;
        }

        .guide-face {
          position:relative;
          width:29px;
          height:34px;
          margin-top:7px;
          border-radius:45% 45% 42% 42%;
          background:linear-gradient(110deg,#d8a77e,#f0c79c 55%,#b77e5e);
          box-shadow:inset -4px -2px 0 rgba(91,48,35,.12);
        }

        .guide-face:before {
          content:"";
          position:absolute;
          top:-11px;
          left:-5px;
          width:39px;
          height:14px;
          border-radius:50% 50% 20% 20%;
          background:#49372b;
          border-bottom:3px solid #d6b575;
        }

        .guide-face:after {
          content:"";
          position:absolute;
          left:7px;
          bottom:8px;
          width:15px;
          height:3px;
          border-bottom:1px solid #754d3c;
          border-radius:50%;
        }

        .guide-robe {
          position:absolute;
          bottom:4px;
          width:43px;
          height:24px;
          border-radius:18px 18px 10px 10px;
          background:linear-gradient(90deg,#344b43,#a88b58,#344b43);
          border-top:2px solid #e1c58d;
        }

        .guide-copy { min-width:0; }

        .guide-name {
          margin-bottom:5px;
          color:#f0d49b;
          font:bold .68rem Arial,sans-serif;
          letter-spacing:1.8px;
        }

        #guideMessage {
          margin:0;
          color:#e1d4bb;
          font-size:.88rem;
          line-height:1.55;
        }

        @keyframes guideBreath {
          0%,100% { transform:translateY(0); }
          50% { transform:translateY(-4px); }
        }

        @media(max-width:520px) {
          .renaissance-scene { height:118px; }
          .master-guide { gap:11px; padding:11px; }
          .guide-portrait {
            flex-basis:58px;
            width:58px;
            height:58px;
          }
          #guideMessage { font-size:.8rem; }
        }
      </style>

      <div class="renaissance-scene scene-${this.currentLevel}" aria-label="${scene.name}">
        <div class="scene-light"></div>
        <div class="scene-arch"></div>
        <div class="scene-column left"></div>
        <div class="scene-column right"></div>
        <div class="scene-dust"></div>
        <div class="scene-caption">${scene.symbol} ${scene.detail}</div>
      </div>`;
  },

  guideMarkup(message) {
    return `
      <section class="master-guide" aria-label="Master restorer's guidance">
        <div class="guide-portrait" aria-hidden="true">
          <div class="guide-face"></div>
          <div class="guide-robe"></div>
        </div>
        <div class="guide-copy">
          <div class="guide-name">MASTER LORENZO · YOUR GUIDE</div>
          <p id="guideMessage">${message}</p>
        </div>
      </section>`;
  },

  setGuideMessage(message) {
    const guide = document.getElementById("guideMessage");
    if (guide) guide.textContent = message;
  },

  initAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!this.audio) this.audio = new AudioContextClass();
    if (this.audio.state === "suspended") this.audio.resume();
  },

  playTone(frequency, duration, type = "sine", volume = 0.07) {
    if (!this.soundOn) return;

    this.initAudio();
    if (!this.audio) return;

    const oscillator = this.audio.createOscillator();
    const gain = this.audio.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, this.audio.currentTime);
    gain.gain.setValueAtTime(volume, this.audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audio.currentTime + duration);

    oscillator.connect(gain);
    gain.connect(this.audio.destination);
    oscillator.start();
    oscillator.stop(this.audio.currentTime + duration);
  },

  playValveSound() {
    this.playTone(420, 0.09, "triangle", 0.035);
  },

  playTransferSound() {
    this.playTone(560, 0.13, "sine", 0.045);
  },

  playSuccessSound() {
    this.playTone(523, 0.2);
    setTimeout(() => this.playTone(659, 0.2), 180);
    setTimeout(() => this.playTone(784, 0.35), 360);
  },

  playFailureSound() {
    this.playTone(300, 0.3, "sawtooth", 0.045);
    setTimeout(() => this.playTone(220, 0.5, "sawtooth", 0.04), 250);
  },

  playWarningSound() {
    this.playTone(190, 0.18, "triangle", 0.035);
  },

  toggleSound() {
    this.soundOn = !this.soundOn;
    const button = document.getElementById("soundButton");

    if (button) {
      button.textContent = this.soundOn ? "SOUND: ON" : "SOUND: OFF";
    }

    if (this.soundOn) {
      this.initAudio();
      this.playTone(600, 0.12);
    }
  },

  showLevels() {
    this.stopTimer();

    document.getElementById("game-screen").innerHTML = `
      <div class="game-panel">
        <p class="game-eyebrow">THE MASTER'S EXPEDITION</p>
        <h1>FIVE GREAT CHALLENGES</h1>
        <p>Select a chamber to begin your restoration.</p>
        <button id="soundButton" class="secondary-button">
          SOUND: ${this.soundOn ? "ON" : "OFF"}
        </button>
        <div id="levelList" class="level-list"></div>
        <button id="levelBack" class="secondary-button">MAIN MENU</button>
      </div>`;

    document.getElementById("soundButton").addEventListener(
      "click", () => this.toggleSound()
    );

    this.levels.forEach((level, index) => {
      const button = document.createElement("button");
      button.className = "level-button";

      button.innerHTML = `
        <span>LEVEL 0${index + 1}</span>
        <strong>${level.name}</strong>
        <small>${["BEGINNER", "EASY", "INTERMEDIATE", "ADVANCED", "MASTER"][index]}</small>`;

      button.addEventListener("click", () => {
        this.currentLevel = index + 1;
        this.initAudio();
        this.showBriefing();
      });

      document.getElementById("levelList").appendChild(button);
    });

    document.getElementById("levelBack").addEventListener(
      "click", () => location.reload()
    );
  },

  showBriefing() {
    const level = this.levels[this.currentLevel - 1];

    document.getElementById("game-screen").innerHTML = `
      <div class="game-panel">
        <p class="game-eyebrow">RESTORATION BRIEFING · LEVEL 0${this.currentLevel}</p>
        <h1>${level.name}</h1>

        ${this.environmentMarkup()}

        ${this.guideMarkup("Welcome, apprentice. Study the pressure gauges, work carefully, and preserve this masterpiece.")}

        <p>${level.description}</p>

        <div class="game-stats">
          <div>DRYING TIME<strong>${level.time}s</strong></div>
          <div>TARGET<strong>${level.target}</strong></div>
          <div>CHAMBERS<strong>02</strong></div>
        </div>

        <p class="instruction">
          Balance both connected chambers within 5 points of the target.
        </p>
        <p class="instruction">
          Complete the restoration before the lime plaster dries.
        </p>
        <p class="instruction">
          WATCH THE PATROLLING SENTRIES. Loud valve work can attract their attention.
        </p>

        <button id="beginLevelButton" class="primary-button">BEGIN RESTORATION</button>
        <button id="briefingBackButton" class="secondary-button">LEVEL SELECTION</button>
      </div>`;

    document.getElementById("beginLevelButton").addEventListener(
      "click", () => this.startLevel()
    );

    document.getElementById("briefingBackButton").addEventListener(
      "click", () => this.showLevels()
    );
  },

  startLevel() {
    const level = this.levels[this.currentLevel - 1];

    this.stopTimer();
    this.timer = level.time;
    this.score = 0;
    this.leftPressure = 30;
    this.rightPressure = 70;
    this.lastActionMessage = "";
    this.plasterStage = "FRESH";
    this.sentryPosition = 8;
    this.sentryDirection = 1;
    this.noiseLevel = 0;
    this.detectionLevel = 0;
    this.running = true;

    document.getElementById("game-screen").innerHTML = `
      <style>
        .sentry-panel {
          margin:18px 0;
          padding:15px;
          border:1px solid rgba(196,165,105,.45);
          border-radius:12px;
          background:linear-gradient(135deg,rgba(30,35,39,.96),rgba(67,53,39,.94));
          color:#f0dfbd;
          text-align:left;
        }

        .sentry-heading {
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:10px;
          font-size:.82rem;
          letter-spacing:1.4px;
          font-weight:bold;
        }

        .patrol-track {
          position:relative;
          height:58px;
          margin:14px 0;
          border-top:4px solid #9b8056;
          border-bottom:4px solid #9b8056;
          border-radius:5px;
          background:repeating-linear-gradient(90deg,#44382d 0 28px,#594733 28px 31px);
          overflow:hidden;
        }

        .patrol-sentry {
          position:absolute;
          top:4px;
          left:8%;
          font-size:34px;
          line-height:42px;
          transform:translateX(-50%);
          transition:left .85s linear;
          filter:drop-shadow(0 0 7px rgba(255,205,115,.65));
        }

        .patrol-zone {
          position:absolute;
          left:30%;
          width:40%;
          height:100%;
          background:rgba(190,65,50,.12);
          border-left:1px dashed rgba(255,160,120,.6);
          border-right:1px dashed rgba(255,160,120,.6);
        }

        .meter-track {
          height:10px;
          margin:7px 0 12px;
          background:rgba(255,255,255,.13);
          border-radius:20px;
          overflow:hidden;
        }

        .meter-fill {
          width:0%;
          height:100%;
          border-radius:20px;
          transition:width .3s ease,background .3s ease;
          background:#75b98b;
        }

        .sentry-caption {
          margin:4px 0;
          font-size:.82rem;
          color:#d7c7a8;
        }

        .sentry-alert {
          color:#ffb27c !important;
          animation:sentryPulse .8s infinite alternate;
        }

        @keyframes sentryPulse {
          from { opacity:.65; }
          to { opacity:1; }
        }
      </style>

      <div class="game-panel">
        <p class="game-eyebrow">LEVEL 0${this.currentLevel} · RESTORATION IN PROGRESS</p>
        <h1>${level.name}</h1>

        ${this.environmentMarkup()}

        ${this.guideMarkup("I shall guide you. Keep both chambers near 50, and watch the sentry before touching the valves.")}

        <div class="game-stats">
          <div>PLASTER TIME<strong id="timerValue">${this.timer}</strong></div>
          <div>SCORE<strong id="scoreValue">0</strong></div>
          <div>TARGET<strong>${level.target}</strong></div>
        </div>

        <div class="plaster-panel" id="plasterPanel">
          <div class="plaster-heading">
            <span>LIME PLASTER CONDITION</span>
            <strong id="plasterStage">FRESH</strong>
          </div>
          <div class="plaster-track">
            <div id="plasterBar" class="plaster-bar"></div>
          </div>
          <p id="plasterMessage" class="instruction">
            Fresh plaster — begin the restoration promptly.
          </p>
        </div>

        <div class="sentry-panel">
          <div class="sentry-heading">
            <span>THE GUARD PATROL</span>
            <strong id="sentryStatus">PATROLLING</strong>
          </div>

          <div class="patrol-track">
            <div class="patrol-zone"></div>
            <div id="patrolSentry" class="patrol-sentry">🛡️</div>
          </div>

          <p class="sentry-caption">NOISE LEVEL: <strong id="noiseValue">0%</strong></p>
          <div class="meter-track">
            <div id="noiseBar" class="meter-fill"></div>
          </div>

          <p class="sentry-caption">SENTRY DETECTION: <strong id="detectionValue">0%</strong></p>
          <div class="meter-track">
            <div id="detectionBar" class="meter-fill"></div>
          </div>

          <p id="sentryMessage" class="sentry-caption">
            Work quietly. Watch the guard's patrol.
          </p>
        </div>

        <p class="instruction">
          Balance both chambers. Adjusting one chamber transfers pressure to the other.
        </p>
        <p class="instruction">
          SAFE: BELOW 75 · WARNING: 75–89 · CRITICAL: 90
        </p>
        <p class="instruction">
          KEYBOARD: ← / → for Chamber A · ↓ / ↑ for Chamber B
        </p>

        <div class="chambers">
          <div class="chamber" id="leftChamber">
            <h3>CHAMBER A</h3>
            <div class="instrument-gauge">
              <div class="gauge-ticks">0&nbsp;&nbsp;&nbsp;&nbsp; 50&nbsp;&nbsp;&nbsp;&nbsp;100</div>
              <div class="gauge-dial">
                <div id="leftNeedle" class="dial-needle"></div>
                <div class="dial-pin"></div>
                <span class="dial-unit">PRESSURE</span>
              </div>
            </div>
            <div class="pressure-tank">
              <div id="leftLiquid" class="liquid"></div>
            </div>
            <strong id="leftValue">30</strong>
            <p id="leftWarning" class="pressure-warning">NORMAL PRESSURE</p>
          </div>

          <div class="pipe">⇄</div>

          <div class="chamber" id="rightChamber">
            <h3>CHAMBER B</h3>
            <div class="instrument-gauge">
              <div class="gauge-ticks">0&nbsp;&nbsp;&nbsp;&nbsp; 50&nbsp;&nbsp;&nbsp;&nbsp;100</div>
              <div class="gauge-dial">
                <div id="rightNeedle" class="dial-needle"></div>
                <div class="dial-pin"></div>
                <span class="dial-unit">PRESSURE</span>
              </div>
            </div>
            <div class="pressure-tank">
              <div id="rightLiquid" class="liquid"></div>
            </div>
            <strong id="rightValue">70</strong>
            <p id="rightWarning" class="pressure-warning">NORMAL PRESSURE</p>
          </div>
        </div>

        <p id="statusMessage" class="status-message">
          Adjust the valves carefully.
        </p>

        <div class="valve-controls">
          <button id="leftDown">− A</button>
          <button id="leftUp">+ A</button>
          <button id="rightDown">− B</button>
          <button id="rightUp">+ B</button>
        </div>

        <button id="soundButton" class="secondary-button">
          SOUND: ${this.soundOn ? "ON" : "OFF"}
        </button>
        <button id="pauseButton" class="secondary-button">PAUSE</button>
        <button id="exitButton" class="secondary-button">EXIT LEVEL</button>
      </div>`;

    this.bindControls();
    this.updateDisplay();
    this.updatePlasterDisplay();
    this.updateSentryDisplay();

    this.interval = setInterval(() => {
      if (!this.running) return;

      this.timer--;

      const timerElement = document.getElementById("timerValue");
      if (timerElement) timerElement.textContent = this.timer;

      this.updatePlasterDisplay();
      this.updateSentry();

      if (!this.running) return;

      if (this.timer <= 0) {
        this.finishLevel(false, false, true);
      }
    }, 1000);
  },

  updatePlasterDisplay() {
    const percentage = Math.max(
      0,
      (this.timer / this.levels[this.currentLevel - 1].time) * 100
    );

    const bar = document.getElementById("plasterBar");
    const stage = document.getElementById("plasterStage");
    const message = document.getElementById("plasterMessage");
    const panel = document.getElementById("plasterPanel");

    if (!bar || !stage || !message || !panel) return;

    bar.style.width = percentage + "%";
    panel.classList.remove("plaster-warning", "plaster-critical");

    if (percentage > 60) {
      this.plasterStage = "FRESH";
      stage.textContent = "FRESH";
      message.textContent = "Fresh plaster — begin the restoration promptly.";
    } else if (percentage > 30) {
      this.plasterStage = "DRYING";
      stage.textContent = "DRYING";
      message.textContent = "The lime plaster is beginning to dry. Work efficiently.";
      panel.classList.add("plaster-warning");
    } else {
      this.plasterStage = "ALMOST DRY";
      stage.textContent = "ALMOST DRY";
      message.textContent = "Urgent! The plaster is nearly dry. Finish the restoration!";
      panel.classList.add("plaster-critical");
    }
  },

  updateSentry() {
    this.sentryPosition += this.sentryDirection * 14;

    if (this.sentryPosition >= 94) {
      this.sentryPosition = 94;
      this.sentryDirection = -1;
    } else if (this.sentryPosition <= 6) {
      this.sentryPosition = 6;
      this.sentryDirection = 1;
    }

    this.noiseLevel = Math.max(0, this.noiseLevel - 9);

    const sentryNearby =
      this.sentryPosition >= 30 && this.sentryPosition <= 70;

    if (sentryNearby && this.noiseLevel >= 25) {
      this.detectionLevel = Math.min(100, this.detectionLevel + 22);
    } else {
      this.detectionLevel = Math.max(0, this.detectionLevel - 20);
    }

    this.updateSentryDisplay();

    if (this.detectionLevel >= 100) {
      this.finishLevel(false, false, false, true);
    }
  },

  updateSentryDisplay() {
    const sentry = document.getElementById("patrolSentry");
    const noiseBar = document.getElementById("noiseBar");
    const detectionBar = document.getElementById("detectionBar");
    const noiseValue = document.getElementById("noiseValue");
    const detectionValue = document.getElementById("detectionValue");
    const status = document.getElementById("sentryStatus");
    const message = document.getElementById("sentryMessage");

    if (!sentry || !noiseBar || !detectionBar) return;

    sentry.style.left = this.sentryPosition + "%";

    noiseBar.style.width = this.noiseLevel + "%";
    detectionBar.style.width = this.detectionLevel + "%";

    noiseValue.textContent = Math.round(this.noiseLevel) + "%";
    detectionValue.textContent = Math.round(this.detectionLevel) + "%";

    noiseBar.style.background =
      this.noiseLevel >= 60 ? "#d77c55" : "#75b98b";

    detectionBar.style.background =
      this.detectionLevel >= 65 ? "#e05245" :
      this.detectionLevel >= 30 ? "#d9a34e" : "#75b98b";

    const nearby =
      this.sentryPosition >= 30 && this.sentryPosition <= 70;

    if (this.detectionLevel >= 65) {
      this.setGuideMessage("The guard is suspicious! Stop operating the valves until the patrol moves away.");
      status.textContent = "ALERT!";
      status.classList.add("sentry-alert");
      message.textContent = "The guard is suspicious! Stop making noise!";
      message.classList.add("sentry-alert");
    } else if (nearby && this.noiseLevel >= 25) {
      this.setGuideMessage("The sentry heard the valves. Be patient and let the noise fade before working again.");
      status.textContent = "SUSPICIOUS";
      status.classList.remove("sentry-alert");
      message.textContent = "The guard heard something. Stay quiet!";
      message.classList.remove("sentry-alert");
    } else if (nearby) {
      this.setGuideMessage("The guard is passing nearby. Wait for a safer moment before adjusting pressure.");
      status.textContent = "NEARBY";
      status.classList.remove("sentry-alert");
      message.textContent = "A guard is passing nearby. Wait before operating valves.";
      message.classList.remove("sentry-alert");
    } else {
      this.setGuideMessage("The walkway is clear. Transfer pressure gently and bring both chambers close to 50.");
      status.textContent = "PATROLLING";
      status.classList.remove("sentry-alert");
      message.textContent = "The guard is away from the central work area.";
      message.classList.remove("sentry-alert");
    }
  },

  adjustPressure(side, amount) {
    if (!this.running) return;

    let actualChange;

    if (side === "left") {
      actualChange = Math.max(
        -this.leftPressure,
        Math.min(this.rightPressure, amount)
      );

      this.leftPressure += actualChange;
      this.rightPressure -= actualChange;
    } else {
      actualChange = Math.max(
        -this.rightPressure,
        Math.min(this.leftPressure, amount)
      );

      this.rightPressure += actualChange;
      this.leftPressure -= actualChange;
    }

    if (actualChange === 0) return;

    this.lastActionMessage =
      `Pressure transferred: ${Math.abs(actualChange)} units.`;

    const higherPressure = Math.max(this.leftPressure, this.rightPressure);

    this.setGuideMessage(
      higherPressure >= this.warningLimit
        ? "Careful! One chamber is approaching a dangerous pressure. Reduce it before continuing."
        : "Good work. Each adjustment moves pressure between the linked chambers. Aim for 50 in both."
    );

    this.score += 2;
    this.noiseLevel = Math.min(100, this.noiseLevel + 18);

    this.playValveSound();
    this.playTransferSound();
    this.updateSentryDisplay();

    if (
      this.leftPressure >= this.criticalLimit ||
      this.rightPressure >= this.criticalLimit
    ) {
      this.updateDisplay();
      this.finishLevel(false, true);
      return;
    }

    if (
      this.leftPressure >= this.warningLimit ||
      this.rightPressure >= this.warningLimit
    ) {
      this.playWarningSound();
    }

    this.updateDisplay();
  },

  bindControls() {
    document.getElementById("leftDown").addEventListener(
      "click", () => this.adjustPressure("left", -3)
    );

    document.getElementById("leftUp").addEventListener(
      "click", () => this.adjustPressure("left", 3)
    );

    document.getElementById("rightDown").addEventListener(
      "click", () => this.adjustPressure("right", -3)
    );

    document.getElementById("rightUp").addEventListener(
      "click", () => this.adjustPressure("right", 3)
    );

    document.getElementById("soundButton").addEventListener(
      "click", () => this.toggleSound()
    );

    document.getElementById("pauseButton").addEventListener("click", () => {
      this.running = !this.running;

      document.getElementById("pauseButton").textContent =
        this.running ? "PAUSE" : "RESUME";

      document.getElementById("statusMessage").textContent =
        this.running ? "Restoration resumed." : "Restoration paused.";
    });

    document.getElementById("exitButton").addEventListener("click", () => {
      this.running = false;
      this.stopTimer();
      this.showLevels();
    });
  },

  updateWarning(side, pressure, target) {
    const warning = document.getElementById(side + "Warning");
    const chamber = document.getElementById(side + "Chamber");

    chamber.classList.remove("pressure-alert", "pressure-high");

    if (pressure >= this.criticalLimit) {
      warning.textContent = "CRITICAL PRESSURE";
      warning.className = "pressure-warning warning-high";
      chamber.classList.add("pressure-alert", "pressure-high");
    } else if (pressure >= this.warningLimit) {
      warning.textContent = "DANGER — REDUCE PRESSURE";
      warning.className = "pressure-warning warning-high";
      chamber.classList.add("pressure-alert", "pressure-high");
    } else if (Math.abs(pressure - target) <= 5) {
      warning.textContent = "TARGET REACHED";
      warning.className = "pressure-warning warning-balanced";
    } else if (pressure <= 15) {
      warning.textContent = "LOW PRESSURE";
      warning.className = "pressure-warning warning-low";
      chamber.classList.add("pressure-alert");
    } else {
      warning.textContent = "NORMAL PRESSURE";
      warning.className = "pressure-warning";
    }
  },

  updateDisplay() {
    document.getElementById("leftValue").textContent = this.leftPressure;
    document.getElementById("rightValue").textContent = this.rightPressure;

    document.getElementById("leftLiquid").style.height =
      this.leftPressure + "%";

    document.getElementById("rightLiquid").style.height =
      this.rightPressure + "%";

    document.getElementById("scoreValue").textContent = this.score;

    document.getElementById("leftNeedle").style.transform =
      `rotate(${this.leftPressure * 1.8 - 90}deg)`;

    document.getElementById("rightNeedle").style.transform =
      `rotate(${this.rightPressure * 1.8 - 90}deg)`;

    const target = this.levels[this.currentLevel - 1].target;

    this.updateWarning("left", this.leftPressure, target);
    this.updateWarning("right", this.rightPressure, target);

    const balanced =
      Math.abs(this.leftPressure - target) <= 5 &&
      Math.abs(this.rightPressure - target) <= 5;

    const danger =
      this.leftPressure >= this.warningLimit ||
      this.rightPressure >= this.warningLimit;

    document.getElementById("statusMessage").textContent =
      balanced
        ? "PRESSURE BALANCED — MASTERFUL WORK!"
        : danger
          ? "PRESSURE WARNING — REDUCE THE HIGH CHAMBER!"
          : this.lastActionMessage ||
            "Adjust both chambers until they reach the target.";

    if (balanced && this.running) {
      this.finishLevel(true);
    }
  },

  finishLevel(success, blowout = false, dryingExpired = false, guardDetected = false) {
    if (!this.running) return;

    this.stopTimer();
    this.running = false;

    if (success) {
      this.playSuccessSound();
    } else {
      this.playFailureSound();
    }

    const finalLevel =
      success && this.currentLevel === this.levels.length;

    const level = this.levels[this.currentLevel - 1];

    document.getElementById("game-screen").innerHTML = `
      <div class="game-panel">
        <p class="game-eyebrow">RESTORATION REPORT · LEVEL 0${this.currentLevel}</p>

        <h1>
          ${finalLevel
            ? "MASTER RESTORER!"
            : success
              ? "MISSION ACCOMPLISHED"
              : guardDetected
                ? "THE SENTRY FOUND YOU!"
                : blowout
                  ? "PRESSURE BLOWOUT!"
                  : "THE PLASTER HAS DRIED"}
        </h1>

        <p>
          ${finalLevel
            ? "All five chambers have been successfully restored."
            : success
              ? `${level.name} has been restored. The pressure is balanced.`
              : guardDetected
                ? "The sentry detected too much noise near the restoration area. The mission has been interrupted."
                : blowout
                  ? "The critical pressure limit was exceeded. The restoration system became unstable."
                  : dryingExpired
                    ? "The lime plaster dried before the restoration could be completed."
                    : "The restoration could not be completed."}
        </p>

        <div class="game-stats">
          <div>FINAL SCORE<strong>${this.score}</strong></div>
          <div>TIME LEFT<strong>${this.timer}s</strong></div>
          <div>LEVEL<strong>0${this.currentLevel}</strong></div>
        </div>

        <p class="instruction">
          ${success
            ? "A successful restoration. Your precision has protected the fresco."
            : guardDetected
              ? "Watch the patrol, keep noise low, and operate the valves when the guard is farther away."
              : blowout
                ? "Monitor the warning indicators and reduce pressure before reaching the critical limit."
                : "Manage your time carefully and finish before the plaster dries."}
        </p>

        <button id="retryButton" class="primary-button">
          ${finalLevel ? "LEVEL SELECTION" : success ? "CONTINUE" : "TRY AGAIN"}
        </button>

        <button id="levelsButton" class="secondary-button">
          LEVEL SELECTION
        </button>
      </div>`;

    document.getElementById("retryButton").addEventListener("click", () => {
      if (finalLevel) {
        this.showLevels();
      } else {
        if (success) this.currentLevel++;
        this.showBriefing();
      }
    });

    document.getElementById("levelsButton").addEventListener(
      "click", () => this.showLevels()
    );
  },

  stopTimer() {
    if (this.interval) clearInterval(this.interval);
    this.interval = null;
  }
};

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("startButton")?.addEventListener(
    "click", () => Game.showLevels()
  );

  document.addEventListener("keydown", (event) => {
    if (!Game.running) return;

    const controls = {
      ArrowLeft: ["left", -3],
      ArrowRight: ["left", 3],
      ArrowDown: ["right", -3],
      ArrowUp: ["right", 3]
    };

    const action = controls[event.key];
    if (!action) return;

    event.preventDefault();
    Game.adjustPressure(action[0], action[1]);
  });
});
