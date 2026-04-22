"use strict";

import { QuizModel } from "./model.js";
import { QuizPresenter } from "./presenter.js";
import { QuizView } from "./view.js";

export async function bootstrapApp() {
  const externalApiConfig = {
    questionEndpoint: "./server/rest_question.php",
    verifyEndpoint: "./server/rest_verify.php"
  };

  const model = new QuizModel({
    localQuestionsUrl: "./data/questions.json",
    externalApiConfig
  });

  const view = new QuizView();

  let deferredPrompt = null;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    view.setInstallAvailability(true);
  });

  const presenter = new QuizPresenter(model, view, {
    installApp: async () => {
      if (!deferredPrompt) {
        return;
      }

      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      view.setInstallAvailability(false);
    },
    saveResults: async (result) => {
      const response = await fetch("./server/save_result.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(result)
      });

      if (!response.ok) {
        throw new Error("PHP-Endpunkt antwortet nicht erfolgreich.");
      }

      return response.json();
    },
    loadHighscores: async (category) => {
      const url = new URL("./server/get_highscores.php", window.location.href);
      if (category) {
        url.searchParams.set("category", category);
      }

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Highscore-Endpunkt antwortet nicht erfolgreich.");
      }

      const text = await response.text();

      try {
        return JSON.parse(text);
      } catch (error) {
        throw new Error("Highscore braucht einen PHP-Server. Live Server allein reicht hier nicht.");
      }
    }
  });

  await presenter.init();
}
