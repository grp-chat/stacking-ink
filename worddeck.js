const EventEmitter = require("events");
const baseWords = require("./words");

function shuffleArray(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

class WordDeck extends EventEmitter {
  constructor(words = baseWords) {
    super();
    this.sourceWords = Array.isArray(words) ? words : [];
    this.deck = [];
    this.cycleCount = 0;
    this.gameNumber = 1;
    this.historyByGame = { 1: [] };
    this.refill(false);
  }

  refill(emitEvent = true) {
    const cleanWords = this.sourceWords.filter(
      (item) => typeof item === "string" && item.trim().length > 0
    );
    this.deck = shuffleArray(cleanWords);
    this.cycleCount += 1;

    if (emitEvent) {
      this.emit("deck-refilled", {
        cycleCount: this.cycleCount,
        remaining: this.deck.length,
      });
    }
  }

  startNewGame() {
    this.gameNumber += 1;
    if (!this.historyByGame[this.gameNumber]) {
      this.historyByGame[this.gameNumber] = [];
    }
    return this.gameNumber;
  }

  draw() {
    if (this.sourceWords.length === 0) {
      return null;
    }

    if (this.deck.length === 0) {
      this.refill(true);
    }

    const word = this.deck.pop() ?? null;
    if (word) {
      if (!this.historyByGame[this.gameNumber]) {
        this.historyByGame[this.gameNumber] = [];
      }
      this.historyByGame[this.gameNumber].push(word);
    }

    return word;
  }

  getHistory() {
    return {
      currentGame: this.gameNumber,
      games: this.historyByGame,
      remaining: this.deck.length,
      cycleCount: this.cycleCount,
    };
  }

  getRemaining() {
    return this.deck.length;
  }
}

module.exports = WordDeck;