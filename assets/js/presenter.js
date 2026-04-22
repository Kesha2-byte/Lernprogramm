"use strict";

const PLAYER_NAME_STORAGE_KEY = "quiz-player-name";

export class QuizPresenter {
  constructor(model, view, appServices) {
    this.model = model;
    this.view = view;
    this.appServices = appServices;
    this.activeCategory = null;

    this.view.bindCategorySelection((categoryId) => this.handleCategorySelection(categoryId));
    this.view.bindAnswerSelection((answer) => this.handleAnswerSelection(answer));
    this.view.bindNext(() => this.handleNext());
    this.view.bindRestart(() => this.restartCurrentCategory());
    this.view.bindInstall(() => this.appServices.installApp?.());
    this.view.bindPlayerNameChange((name) => this.persistPlayerName(name));
  }

  async init() {
    this.view.setPlayerName(this.getStoredPlayerName());
    const categories = await this.model.getCategories();
    this.view.renderCategories(categories, this.activeCategory);
    this.view.renderSourceInfo(null);
    await this.refreshHighscores();
  }

  async handleCategorySelection(categoryId) {
    try {
      const playerName = this.view.getPlayerName();
      if (!playerName) {
        this.view.showSystemMessage("Bitte gib zuerst deinen Namen ein.", true);
        this.view.elements.playerNameInput.focus();
        return;
      }

      this.persistPlayerName(playerName);
      this.activeCategory = categoryId;
      const categories = await this.model.getCategories();
      this.view.renderCategories(categories, this.activeCategory);
      this.view.renderSourceInfo(categoryId);
      await this.refreshHighscores(this.model.getCategoryTitle(categoryId));
      await this.model.startCategory(categoryId);
      this.renderCurrentQuestion();
      this.view.renderSummary({ correctCount: 0, total: this.model.questions.length }, this.model.getCategoryTitle(categoryId));
    } catch (error) {
      this.view.showSystemMessage(error.message, true);
      console.error(error);
    }
  }

  async handleAnswerSelection(answerText) {
    try {
      const result = await this.model.submitAnswer(answerText);
      this.view.showAnswerFeedback(result);
      this.view.renderStats(this.model.getStats(), this.model.getCategoryTitle(this.activeCategory));
    } catch (error) {
      this.view.showSystemMessage(error.message, true);
      console.error(error);
    }
  }

  async handleNext() {
    this.model.goToNextQuestion();

    if (this.model.isRoundFinished()) {
      const stats = this.model.getStats();
      const title = this.model.getCategoryTitle(this.activeCategory);
      this.view.renderProgress({ answered: stats.total, total: stats.total, percent: 100 });
      this.view.renderSummary(stats, title);
      this.view.renderStats(stats, title);
      this.view.elements.questionContent.innerHTML = "<p>Durchlauf beendet. Du kannst die Kategorie neu starten oder eine andere auswahlen.</p>";
      this.view.elements.noteStaff.hidden = true;
      this.view.elements.answersList.innerHTML = "";
      this.view.elements.feedbackBox.className = "feedback success";
      this.view.elements.feedbackBox.textContent = "Fertig. Schau dir rechts die Statistik an.";
      this.view.elements.nextButton.disabled = true;
      await this.persistResults(stats, title);
      return;
    }

    this.renderCurrentQuestion();
  }

  async restartCurrentCategory() {
    if (!this.activeCategory) {
      return;
    }

    await this.handleCategorySelection(this.activeCategory);
  }

  renderCurrentQuestion() {
    const question = this.model.getCurrentQuestion();
    const title = this.model.getCategoryTitle(this.activeCategory);

    if (!question) {
      return;
    }

    this.view.renderQuestion(title, question, {
      answered: this.model.currentIndex,
      total: this.model.questions.length,
      percent: this.model.questions.length === 0 ? 0 : Math.round((this.model.currentIndex / this.model.questions.length) * 100)
    });
    this.view.renderStats(this.model.getStats(), title);

    if (this.activeCategory === "mathe") {
      this.view.renderMath(question.a);
      this.view.renderMathAnswers(question.choices);
    }

    if (this.activeCategory === "noten") {
      this.view.renderNotes(question.notes ?? ["c/4"], question.a);
    }
  }

  async persistResults(stats, title) {
    if (!this.appServices.saveResults) {
      return;
    }

    try {
      await this.appServices.saveResults({
        playerName: this.view.getPlayerName(),
        category: title,
        correctCount: stats.correctCount,
        wrongCount: stats.wrongCount,
        accuracy: stats.total === 0 ? 0 : Math.round((stats.correctCount / stats.total) * 100)
      });
      await this.refreshHighscores(title);
    } catch (error) {
      console.error("Speichern fehlgeschlagen:", error);
    }
  }

  async refreshHighscores(categoryTitle = null) {
    if (!this.appServices.loadHighscores) {
      return;
    }

    try {
      const payload = await this.appServices.loadHighscores(categoryTitle);
      this.view.renderHighscoreLabel(categoryTitle);
      this.view.renderHighscores(payload.items ?? []);
    } catch (error) {
      this.view.renderHighscoreLabel(categoryTitle);
      this.view.renderHighscores([]);
      this.view.showSystemMessage(error.message, true);
      console.error("Highscores konnten nicht geladen werden:", error);
    }
  }

  getStoredPlayerName() {
    try {
      return window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY) ?? "";
    } catch (error) {
      return "";
    }
  }

  persistPlayerName(name) {
    try {
      window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, name.trim());
    } catch (error) {
      // Ignore storage errors and keep the field usable.
    }
  }
}
