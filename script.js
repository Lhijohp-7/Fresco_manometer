
"use strict";

// FRESCO MANOMETER
// Commit 9: Interactive Mission Briefing

const Game = {
  currentLevel: 1,
  totalLevels: 5,

  start() {
    const screen = document.getElementById("game-screen");

    screen.innerHTML = `
      <div style="max-width:650px;margin:auto;padding:35px 20px;text-align:center;">
        <p style="color:#c5a56b;letter-spacing:4px;">MISSION BRIEFING · LEVEL 01</p>

        <h1 style="font-family:Georgia,serif;color:#e8d8b5;">
          THE RENAISSANCE DOME
        </h1>

        <p style="color:#c5c9c4;line-height:1.8;">
          The master's fresco is in danger.
          Restore the pressure balance before the plaster dries.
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

        <button id="briefingBack"
          style="padding:14px 28px;margin:10px;background:#b3945b;color:#101a20;border:0;border-radius:4px;font-weight:bold;cursor:pointer;">
          RETURN TO MAIN MENU
        </button>
      </div>
    `;

    document.getElementById("briefingBack").addEventListener("click", () => {
      location.reload();
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const startButton = document.getElementById("startButton");

  if (startButton) {
    startButton.addEventListener("click", () => Game.start());
  }
});
