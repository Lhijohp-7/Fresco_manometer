
"use strict";

// FRESCO MANOMETER
// Commit 11: Five-Level Selection System

const Game = {
  currentLevel: 1,
  totalLevels: 5,

  levels: [
    { name: "THE RENAISSANCE DOME", difficulty: "BEGINNER" },
    { name: "THE GRAND SCAFFOLD", difficulty: "EASY" },
    { name: "THE MOSAIC GALLERY", difficulty: "INTERMEDIATE" },
    { name: "THE ROYAL FRESCO HALL", difficulty: "ADVANCED" },
    { name: "THE MASTERPIECE CHAMBER", difficulty: "MASTER" }
  ],

  showLevels() {
    const screen = document.getElementById("game-screen");

    screen.innerHTML = `
      <div style="max-width:700px;margin:auto;padding:30px 15px;text-align:center;">
        <p style="color:#c5a56b;letter-spacing:4px;">CHOOSE YOUR EXPEDITION</p>
        <h1 style="color:#e8d8b5;font-family:Georgia,serif;">FIVE GREAT CHALLENGES</h1>
        <p style="color:#c5c9c4;">Each chamber tests your precision and patience.</p>

        <div id="levelList" style="display:grid;gap:12px;margin:30px 0;"></div>

        <button id="levelBack"
          style="padding:13px 25px;background:transparent;color:#d5b878;border:1px solid #9b8050;cursor:pointer;">
          BACK TO MAIN MENU
        </button>
      </div>
    `;

    const list = document.getElementById("levelList");

    this.levels.forEach((level, index) => {
      const number = index + 1;
      const button = document.createElement("button");

      button.innerHTML = `
        <span style="color:#c5a56b;">LEVEL 0${number}</span><br>
        <strong>${level.name}</strong><br>
        <small>${level.difficulty}</small>
      `;

      button.style.cssText = `
        padding:18px;
        background:#172a2b;
        color:#e8d8b5;
        border:1px solid #9b8050;
        border-radius:5px;
        cursor:pointer;
        line-height:1.8;
      `;

      button.addEventListener("click", () => {
        this.currentLevel = number;
        this.showBriefing();
      });

      list.appendChild(button);
    });

    document.getElementById("levelBack").addEventListener("click", () => {
      location.reload();
    });
  },

  showBriefing() {
    const level = this.levels[this.currentLevel - 1];

    document.getElementById("game-screen").innerHTML = `
      <div style="max-width:650px;margin:auto;padding:35px 20px;text-align:center;">
        <p style="color:#c5a56b;letter-spacing:4px;">MISSION BRIEFING · LEVEL 0${this.currentLevel}</p>
        <h1 style="font-family:Georgia,serif;color:#e8d8b5;">${level.name}</h1>
        <p style="color:#c5c9c4;line-height:1.8;">
          Restore the pressure balance before the plaster dries.
          Protect the master's unfinished fresco.
        </p>

        <div style="margin:30px auto;padding:22px;border:1px solid #9b8050;border-radius:8px;">
          <h2 style="color:#d5b878;">YOUR OBJECTIVES</h2>
          <p>◆ Balance the connected pressure chambers</p>
          <p>◆ Control the valves carefully</p>
          <p>◆ Avoid disturbing the sentries</p>
          <p>◆ Protect the unfinished fresco</p>
        </div>

        <p style="color:#c5a56b;">CONTROLS</p>
        <p style="color:#c5c9c4;">Keyboard / Mouse · Touchscreen</p>

        <button id="backLevels"
          style="padding:14px 28px;background:#b3945b;color:#101a20;border:0;border-radius:4px;cursor:pointer;">
          BACK TO LEVELS
        </button>
      </div>
    `;

    document.getElementById("backLevels").addEventListener("click", () => {
      this.showLevels();
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const startButton = document.getElementById("startButton");

  if (startButton) {
    startButton.addEventListener("click", () => Game.showLevels());
  }
});
