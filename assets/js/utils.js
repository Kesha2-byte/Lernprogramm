"use strict";

export function shuffleArray(items) {
  const clone = [...items];

  for (let index = clone.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [clone[index], clone[randomIndex]] = [clone[randomIndex], clone[index]];
  }

  return clone;
}

export function sampleQuestions(items, amount) {
  return shuffleArray(items).slice(0, Math.min(amount, items.length));
}

export function percentage(part, total) {
  if (total === 0) {
    return 0;
  }

  return Math.round((part / total) * 100);
}

export function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
