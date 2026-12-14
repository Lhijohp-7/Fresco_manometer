
"use strict";

// FRESCO MANOMETER
// Phase 1: JavaScript Foundation

const Game = {
  title: "Fresco Manometer",
  currentLevel: 1,
  totalLevels: 5,
  score: 0,
  isRunning: false,
  isPaused: false,

  start() {
    this.isRunning = true;
    console.log("Fresco Manometer initialized.");
  },

  pause() {
    this.isPaused = true;
  },

  resume() {
    this.isPaused = false;
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const startButton = document.getElementById("startButton");

  if (startButton) {
    startButton.addEventListener("click", () => {
      Game.start();
      startButton.textContent = "ADVENTURE INITIALIZED";
      startButton.disabled = true;
    });
  }

  console.log("Fresco Manometer ready!");
});
