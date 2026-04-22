"use strict";

import { capitalize, percentage } from "./utils.js";

export class QuizView {
  constructor() {
    this.elements = {
      categoryList: document.querySelector("#categoryList"),
      statusLine: document.querySelector("#statusLine"),
      progressBar: document.querySelector("#progressBar"),
      progressText: document.querySelector("#progressText"),
      categoryBadge: document.querySelector("#categoryBadge"),
      questionType: document.querySelector("#questionType"),
      questionContent: document.querySelector("#questionContent"),
      noteStaff: document.querySelector("#noteStaff"),
      feedbackBox: document.querySelector("#feedbackBox"),
      answersList: document.querySelector("#answersList"),
      nextButton: document.querySelector("#nextButton"),
      restartButton: document.querySelector("#restartButton"),
      correctCount: document.querySelector("#correctCount"),
      wrongCount: document.querySelector("#wrongCount"),
      accuracyCount: document.querySelector("#accuracyCount"),
      activeCategoryName: document.querySelector("#activeCategoryName"),
      summaryBox: document.querySelector("#summaryBox"),
      highscoreList: document.querySelector("#highscoreList"),
      highscoreLabel: document.querySelector("#highscoreLabel"),
      sourceInfo: document.querySelector("#sourceInfo"),
      installButton: document.querySelector("#installButton"),
      playerNameInput: document.querySelector("#playerNameInput")
    };
  }

  bindCategorySelection(handler) {
    this.elements.categoryList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-category-id]");
      if (button) {
        handler(button.dataset.categoryId);
      }
    });
  }

  bindAnswerSelection(handler) {
    this.elements.answersList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-answer]");
      if (button && !button.disabled) {
        handler(button.dataset.answer);
      }
    });
  }

  bindNext(handler) {
    this.elements.nextButton.addEventListener("click", handler);
  }

  bindRestart(handler) {
    this.elements.restartButton.addEventListener("click", handler);
  }

  bindInstall(handler) {
    this.elements.installButton.addEventListener("click", handler);
  }

  bindPlayerNameChange(handler) {
    this.elements.playerNameInput.addEventListener("input", (event) => {
      handler(event.target.value);
    });
  }

  getPlayerName() {
    return this.elements.playerNameInput.value.trim();
  }

  setPlayerName(name) {
    this.elements.playerNameInput.value = name;
  }

  renderCategories(categories, activeCategory) {
    this.elements.categoryList.innerHTML = categories.map((category) => `
      <button class="category-button ${category.id === activeCategory ? "active" : ""}" data-category-id="${category.id}">
        <span>${category.title}</span>
      </button>
    `).join("");
  }

  renderQuestion(categoryTitle, question, progress) {
    this.elements.statusLine.textContent = `Kategorie aktiv: ${categoryTitle}`;
    this.elements.categoryBadge.textContent = categoryTitle;
    this.elements.questionType.textContent = question.source === "remote"
      ? (question.topic ?? "REST / Server")
      : capitalize(question.source);
    this.elements.questionContent.innerHTML = question.source === "remote" && question.topic
      ? `<div class="question-topic">${question.topic}</div><p></p>`
      : "<p></p>";
    this.elements.questionContent.querySelector("p").textContent = question.a;
    this.elements.noteStaff.hidden = true;
    this.elements.noteStaff.innerHTML = "";
    this.elements.feedbackBox.className = "feedback";
    this.elements.feedbackBox.textContent = "Wahle eine Antwort aus.";
    this.renderProgress(progress);
    this.renderAnswers(question.choices);
    this.elements.nextButton.disabled = true;
    this.elements.restartButton.disabled = false;
  }

  renderSourceInfo(categoryId) {
    const messages = {
      web: "Diese Fragen kommen aus der lokalen Datei `data/questions.json` und werden direkt im Browser verarbeitet.",
      mathe: "Auch diese Aufgaben kommen lokal aus `data/questions.json`, werden aber mit KaTeX formatiert dargestellt.",
      noten: "Die musikalischen Fragen kommen lokal aus `data/questions.json`; dargestellt werden sie grafisch mit VexFlow.",
      extern: "Diese Kategorie holt Fragen per `fetch()` von einem externen REST-Server und kann Antworten dort auch uberprufen."
    };

    this.elements.sourceInfo.textContent = messages[categoryId] ?? "Unbekannte Quelle.";
  }

  renderMath(questionText) {
    const container = document.createElement("div");
    this.elements.questionContent.replaceChildren(container);

    if (window.katex) {
      window.katex.render(questionText, container, { throwOnError: false, displayMode: true });
    } else {
      container.textContent = questionText;
    }
  }

  renderMathAnswers(choices) {
    this.renderAnswers(choices);

    if (!window.katex) {
      return;
    }

    [...this.elements.answersList.querySelectorAll(".answer-button")].forEach((button) => {
      const mathText = button.dataset.answer;
      const container = document.createElement("div");
      button.replaceChildren(container);

      try {
        window.katex.render(mathText, container, {
          throwOnError: false,
          displayMode: false
        });
      } catch (error) {
        container.textContent = mathText;
      }
    });
  }

  renderNotes(noteKeys, promptText) {
    this.elements.questionContent.innerHTML = `<p>${promptText}</p>`;
    this.elements.noteStaff.hidden = false;
    this.elements.noteStaff.innerHTML = "";
    this.elements.noteStaff.textContent = "Noten werden geladen...";

    const flow = window.Vex?.Flow ?? window.VexFlow;

    if (!flow) {
      this.elements.noteStaff.textContent = `VexFlow wurde nicht geladen. Notenwert: ${noteKeys.join(", ")}`;
      return;
    }

    try {
      const { Renderer, Stave, StaveNote, Voice, Formatter } = flow;
      this.elements.noteStaff.innerHTML = "";
      const renderer = new Renderer(this.elements.noteStaff, Renderer.Backends.SVG);
      renderer.resize(420, 160);

      const context = renderer.getContext();
      const stave = new Stave(20, 20, 360);
      stave.addClef("treble");
      stave.setContext(context).draw();

      const note = new StaveNote({
        clef: "treble",
        keys: noteKeys,
        duration: "w"
      });

      const voice = new Voice({ num_beats: 4, beat_value: 4 });
      if (typeof voice.setStrict === "function") {
        voice.setStrict(false);
      }
      voice.addTickables([note]);

      new Formatter().joinVoices([voice]).format([voice], 260);
      voice.draw(context, stave);
    } catch (error) {
      console.error("VexFlow rendering failed:", error);
      this.elements.noteStaff.textContent = `Noten konnten nicht gezeichnet werden: ${noteKeys.join(", ")}`;
    }
  }

  renderAnswers(choices) {
    this.elements.answersList.innerHTML = choices.map((choice) => `
      <button class="answer-button" data-answer="${choice.text}">${choice.text}</button>
    `).join("");
  }

  showAnswerFeedback(result) {
    this.elements.feedbackBox.className = `feedback ${result.isCorrect ? "success" : "error"}`;
    const explanation = result.explanation ? ` ${result.explanation}` : "";
    this.elements.feedbackBox.textContent = result.isCorrect
      ? `Richtig.${explanation}`
      : result.correctAnswer
        ? `Leider falsch. Richtige Antwort: ${result.correctAnswer}.${explanation}`
        : `Leider falsch.${explanation}`;
    this.elements.nextButton.disabled = false;

    [...this.elements.answersList.querySelectorAll(".answer-button")].forEach((button) => {
      button.disabled = true;
      if (result.correctAnswer && button.dataset.answer === result.correctAnswer) {
        button.classList.add("correct");
      } else if (button.dataset.answer === result.selected && !result.isCorrect) {
        button.classList.add("incorrect");
      }
    });
  }

  showSystemMessage(message, isError = false) {
    this.elements.feedbackBox.className = `feedback ${isError ? "error" : ""}`.trim();
    this.elements.feedbackBox.textContent = message;
  }

  renderProgress(progress) {
    this.elements.progressBar.max = 100;
    this.elements.progressBar.value = progress.percent;
    this.elements.progressText.textContent = `${progress.answered} / ${progress.total}`;
  }

  renderStats(stats, categoryTitle) {
    this.elements.correctCount.textContent = String(stats.correctCount);
    this.elements.wrongCount.textContent = String(stats.wrongCount);
    this.elements.accuracyCount.textContent = `${percentage(stats.correctCount, stats.total)}%`;
    this.elements.activeCategoryName.textContent = categoryTitle;
  }

  renderSummary(stats, categoryTitle) {
    const quote = percentage(stats.correctCount, stats.total);
    this.elements.summaryBox.innerHTML = `
      <h3>Zusammenfassung</h3>
      <p>Der Durchlauf fur <strong>${categoryTitle}</strong> ist abgeschlossen.</p>
      <p>Richtige Antworten: <strong>${stats.correctCount}</strong> von <strong>${stats.total}</strong> (${quote}%).</p>
    `;
  }

  renderHighscores(items) {
    if (!items.length) {
      this.elements.highscoreList.innerHTML = '<p class="placeholder-text">Noch keine Highscores gespeichert.</p>';
      return;
    }

    this.elements.highscoreList.innerHTML = items.map((item, index) => `
      <article class="highscore-item">
        <div class="highscore-row">
          <span class="highscore-rank">#${index + 1}</span>
          <strong>${item.accuracy}%</strong>
        </div>
        <div class="highscore-name">${item.player_name}</div>
        <div class="highscore-meta">${item.category}</div>
        <div class="highscore-meta">${item.correct_count} richtig, ${item.wrong_count} falsch</div>
      </article>
    `).join("");
  }

  renderHighscoreLabel(categoryTitle) {
    this.elements.highscoreLabel.textContent = categoryTitle
      ? `Top 5 - ${categoryTitle}`
      : "Highscore";
  }

  setInstallAvailability(isAvailable) {
    this.elements.installButton.hidden = !isAvailable;
  }
}
