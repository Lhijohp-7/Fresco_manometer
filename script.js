
"use strict";

// FRESCO MANOMETER
// Commit 29: Lime Plaster Drying System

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

  levels: [
    { name: "THE RENAISSANCE DOME", time: 90, target: 50, description: "Restore the balance beneath the great Renaissance dome." },
    { name: "THE GRAND SCAFFOLD", time: 85, target: 50, description: "Maintain stability while working high above the grand hall." },
    { name: "THE MOSAIC GALLERY", time: 80, target: 50, description: "Protect the delicate mosaic gallery with precise pressure control." },
    { name: "THE ROYAL FRESCO HALL", time: 75, target: 50, description: "Restore the royal hall under increasing time pressure." },
    { name: "THE MASTERPIECE CHAMBER", time: 70, target: 50, description: "Complete the final restoration with master-level precision." }
  ],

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
          The lime plaster is drying. Complete the restoration before time runs out.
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
    this.running = true;

    document.getElementById("game-screen").innerHTML = `
      <div class="game-panel">
        <p class="game-eyebrow">LEVEL 0${this.currentLevel} · RESTORATION IN PROGRESS</p>
        <h1>${level.name}</h1>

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

    this.interval = setInterval(() => {
      if (!this.running) return;

      this.timer--;

      const timerElement = document.getElementById("timerValue");
      if (timerElement) timerElement.textContent = this.timer;

      this.updatePlasterDisplay();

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

    this.score += 2;
    this.playValveSound();
    this.playTransferSound();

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

  finishLevel(success, blowout = false, dryingExpired = false) {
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
              : blowout
                ? "PRESSURE BLOWOUT!"
                : "THE PLASTER HAS DRIED"}
        </h1>

        <p>
          ${finalLevel
            ? "All five chambers have been successfully restored."
            : success
              ? `${level.name} has been restored. The pressure is balanced.`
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
