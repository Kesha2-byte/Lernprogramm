"use strict";

import { sampleQuestions, shuffleArray } from "./utils.js";

const ROUND_SIZE = 10;

export class QuizModel {
  constructor({ localQuestionsUrl, externalApiConfig }) {
    this.localQuestionsUrl = localQuestionsUrl;
    this.externalApiConfig = externalApiConfig;
    this.localData = null;
    this.activeCategory = null;
    this.questions = [];
    this.currentIndex = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.lastAnswer = null;
  }

  async loadLocalQuestions() {
    if (this.localData) {
      return this.localData;
    }

    const response = await fetch(this.localQuestionsUrl);
    if (!response.ok) {
      throw new Error("Lokale Fragen konnten nicht geladen werden.");
    }

    this.localData = await response.json();
    return this.localData;
  }

  async getCategories() {
    const data = await this.loadLocalQuestions();
    return [
      ...Object.keys(data).map((key) => ({
        id: key,
        title: this.getCategoryTitle(key),
        source: "local"
      })),
      {
        id: "extern",
        title: this.getCategoryTitle("extern"),
        source: "remote"
      }
    ];
  }

  async startCategory(categoryId) {
    this.activeCategory = categoryId;
    this.currentIndex = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.lastAnswer = null;

    if (categoryId === "extern") {
      this.questions = await this.loadRemoteRound();
      return;
    }

    const data = await this.loadLocalQuestions();
    const questions = data[categoryId] ?? [];
    this.questions = sampleQuestions(questions, ROUND_SIZE).map((question) => ({
      ...question,
      source: "local",
      choices: shuffleArray(question.l).map((choice) => ({
        text: choice,
        isCorrect: choice === question.l[0]
      }))
    }));
  }

  async loadRemoteRound() {
    const metadata = await this.fetchRemotePage(0, 1);
    const totalElements = Number(metadata.totalElements ?? metadata.content?.length ?? 0);

    if (totalElements <= 0) {
      throw new Error("Die REST-API hat keine Fragen geliefert.");
    }

    const randomPages = this.getRandomPageNumbers(totalElements, Math.min(ROUND_SIZE, totalElements));
    const responses = await Promise.all(randomPages.map((page) => this.fetchRemotePage(page, 1)));
    const questions = responses
      .flatMap((payload) => payload.content ?? [])
      .map((question) => this.normalizeRemoteQuestion(question))
      .filter(Boolean);

    if (!questions.length) {
      throw new Error("Die REST-API hat keine Antwortmoglichkeiten geliefert.");
    }

    return questions;
  }

  async fetchRemotePage(page, size) {
    const { questionEndpoint } = this.externalApiConfig;
    const response = await fetch(`${questionEndpoint}?page=${page}&size=${size}`, {
      headers: {
        "Accept": "application/json"
      }
    });

    if (!response.ok) {
      let message = "REST-Fragen konnten nicht geladen werden.";

      try {
        const payload = await response.json();
        message = payload.error ?? payload.message ?? message;
      } catch (error) {
        // Fall back to the generic message when the backend did not return JSON.
      }

      throw new Error(message);
    }

    return response.json();
  }

  getRandomPageNumbers(totalPages, amount) {
    const pages = Array.from({ length: totalPages }, (_, index) => index);

    for (let index = pages.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [pages[index], pages[randomIndex]] = [pages[randomIndex], pages[index]];
    }

    return pages.slice(0, amount);
  }

  normalizeRemoteQuestion(payload) {
    const answers = payload.answers ?? payload.options ?? payload.l ?? [];

    if (!Array.isArray(answers) || answers.length === 0) {
      return null;
    }

    const normalizedChoices = answers.map((choice, index) => ({
      text: typeof choice === "string"
        ? choice
        : choice.text ?? choice.answer ?? choice.value ?? `Antwort ${index + 1}`,
      answerIndex: typeof choice === "object" && choice !== null
        ? (choice.id ?? choice.index ?? index)
        : index
    }));

    return {
      id: payload.id ?? crypto.randomUUID(),
      a: payload.text ?? payload.question ?? payload.a ?? "Externe Aufgabe ohne Text",
      topic: payload.title ?? payload.category ?? "REST",
      l: normalizedChoices.map((choice) => choice.text),
      explanation: payload.explanation ?? "",
      source: "remote",
      choices: shuffleArray(normalizedChoices).map((choice) => ({
        text: choice.text,
        answerIndex: choice.answerIndex,
        isCorrect: false
      }))
    };
  }

  getCurrentQuestion() {
    return this.questions[this.currentIndex] ?? null;
  }

  async submitAnswer(answerText) {
    const question = this.getCurrentQuestion();
    if (!question) {
      throw new Error("Keine aktive Frage vorhanden.");
    }

    const selectedChoice = question.choices.find((choice) => choice.text === answerText);
    if (!selectedChoice) {
      throw new Error("Die Antwort ist nicht gultig.");
    }

    let isCorrect = selectedChoice.isCorrect;

    if (question.source === "remote") {
      isCorrect = await this.verifyRemoteAnswer(question, selectedChoice.answerIndex);
    }

    if (isCorrect) {
      this.correctCount += 1;
    } else {
      this.wrongCount += 1;
    }

    this.lastAnswer = {
      selected: answerText,
      isCorrect
    };

    return {
      isCorrect,
      selected: answerText,
      correctAnswer: question.source === "remote" ? null : question.l[0],
      explanation: question.explanation
    };
  }

  async verifyRemoteAnswer(question, answerIndex) {
    const { verifyEndpoint } = this.externalApiConfig;
    const response = await fetch(verifyEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        id: question.id,
        answer: [answerIndex]
      })
    });

    if (!response.ok) {
      let message = "Die REST-Antwort konnte nicht uberpruft werden.";

      try {
        const payload = await response.json();
        message = payload.error ?? payload.message ?? message;
      } catch (error) {
        // Fall back to the generic message when the backend did not return JSON.
      }

      throw new Error(message);
    }

    const payload = await response.json();
    return Boolean(payload.correct ?? payload.success ?? payload.result);
  }

  goToNextQuestion() {
    this.currentIndex += 1;
    this.lastAnswer = null;
  }

  isRoundFinished() {
    return this.currentIndex >= this.questions.length;
  }

  getStats() {
    return {
      activeCategory: this.activeCategory,
      correctCount: this.correctCount,
      wrongCount: this.wrongCount,
      total: this.questions.length
    };
  }

  getCategoryTitle(categoryId) {
    const titles = {
      web: "Internet- und Webtechnologien",
      mathe: "Mathematik mit KaTeX",
      noten: "Noten lernen mit VexFlow",
      extern: "REST-Aufgaben vom Server"
    };

    return titles[categoryId] ?? categoryId;
  }
}
