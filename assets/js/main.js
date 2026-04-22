"use strict";

import { bootstrapApp } from "./app.js";

async function loadVexFlow() {
  if (window.VexFlow || window.Vex?.Flow) {
    return;
  }

  try {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "./assets/vendor/vexflow/vexflow.js";
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  } catch (error) {
    console.error("VexFlow konnte nicht geladen werden.", error);
  }
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  try {
    await navigator.serviceWorker.register("./sw.js");
  } catch (error) {
    console.error("Service Worker konnte nicht registriert werden.", error);
  }
}

window.addEventListener("DOMContentLoaded", async () => {
  try {
    await loadVexFlow();
    await registerServiceWorker();
    await bootstrapApp();
  } catch (error) {
    console.error("App konnte nicht initialisiert werden.", error);

    const feedbackBox = document.querySelector("#feedbackBox");
    if (feedbackBox) {
      feedbackBox.className = "feedback error";
      feedbackBox.textContent = error instanceof Error
        ? error.message
        : "Die App konnte nicht gestartet werden.";
    }
  }
});
