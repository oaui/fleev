const QUESTION_CARDS = [
  {
    id: "question-1",
    title: "Zyklus Wissen",
    prompt: "Woran erkennt man normalerweise, dass eine Periode bald beginnt?",
    detail:
      "Typische Hinweise sind Unterleibziehen, Stimmungsschwankungen oder ein vertrautes Vorzeichen aus den letzten Zyklen.",
  },
  {
    id: "question-2",
    title: "Fruchtbare Phase",
    prompt: "Was bedeutet eigentlich das fruchtbare Fenster im Zyklus?",
    detail:
      "Das ist der Zeitraum, in dem eine Schwangerschaft statistisch wahrscheinlicher ist. Er liegt rund um den Eisprung.",
  },
  {
    id: "question-3",
    title: "Periodenstart",
    prompt: "Welcher Tag zaehlt beim Zyklus immer als Tag 1?",
    detail: "Der erste Tag der Blutung ist immer der offizielle Start des Zyklus.",
  },
  {
    id: "question-4",
    title: "Eisprung",
    prompt: "Warum ist der Eisprung fuer die Vorhersage so wichtig?",
    detail:
      "Weil viele Fruchtbarkeits- und Zyklusprognosen von diesem Punkt aus gerechnet werden.",
  },
  {
    id: "question-5",
    title: "Verzoegerung",
    prompt: "Was kann eine Periode verzoegern oder verschieben?",
    detail:
      "Zum Beispiel Stress, Krankheit, Reisen, Schlafmangel oder normale Schwankungen im Zyklus.",
  },
  {
    id: "question-6",
    title: "Gemeinsam planen",
    prompt: "Was waere eine gute Art, wie der andere in dieser Phase unterstützen kann?",
    detail:
      "Die Antwort darf ruhig sehr praktisch sein, zum Beispiel Ruhe, Snacks, Abstand oder einfach Nachfragen.",
  },
];

const FACT_CARDS = [
  {
    id: "fact-1",
    title: "Fakt",
    prompt: "Der erste Tag der Blutung ist medizinisch der Start des Zyklus.",
    detail:
      "Darum nutzt Fleev genau diesen Tag als Grundlage fuer Berechnung und Vorhersage.",
  },
  {
    id: "fact-2",
    title: "Fakt",
    prompt: "Zyklen koennen sich von Monat zu Monat verschieben.",
    detail:
      "Ein paar Tage Unterschied sind normal. Stress, Schlaf und Alltag koennen mit reinspielen.",
  },
  {
    id: "fact-3",
    title: "Fakt",
    prompt: "Der Eisprung liegt oft etwa 14 Tage vor der naechsten Periode.",
    detail:
      "Deshalb kann man Rueckrechnungen nutzen, auch wenn der genaue Tag nicht immer perfekt ist.",
  },
  {
    id: "fact-4",
    title: "Fakt",
    prompt: "Die fruchtbaren Tage sind nicht nur ein einzelner Tag.",
    detail:
      "Sie umfassen mehrere Tage um den Eisprung herum, weil Spermien einige Tage ueberleben koennen.",
  },
  {
    id: "fact-5",
    title: "Fakt",
    prompt: "Eine Verzögerung ist ein Hinweis, kein Fehler.",
    detail:
      "Die App passt Vorhersagen an, damit der aktuelle Stand genauer bleibt.",
  },
];

const MINI_CARDS = [
  {
    id: "mini-1",
    title: "Mini-Aufgabe",
    prompt:
      "Erklaert euch gegenseitig in einem Satz, was euch am Zyklus gerade wichtig ist.",
    detail:
      "Kurz und ehrlich reicht. Danach kann der andere direkt darauf reagieren.",
  },
  {
    id: "mini-2",
    title: "Mini-Aufgabe",
    prompt:
      "Nennt beide je einen Weg, wie man die Periode angenehmer machen kann.",
    detail:
      "Zum Beispiel warm, ruhig, viel Wasser, Snacks oder mehr Freiraum.",
  },
  {
    id: "mini-3",
    title: "Mini-Aufgabe",
    prompt:
      "Formuliert beide je einen Fuehl-Satz zur aktuellen Zyklusphase.",
    detail:
      "Zum Beispiel: 'Ich brauche heute Ruhe' oder 'Heute passt eher etwas Leichtes'.",
  },
  {
    id: "mini-4",
    title: "Mini-Aufgabe",
    prompt:
      "Sammelt drei Dinge, die waehrend der Periode helfen koennten.",
    detail:
      "Danach waehlt ihr den praktischsten Vorschlag aus.",
  },
];

export const GAME_MODES = [
  {
    key: "mix",
    label: "Mix",
    description: "Fragen, Fakten und Mini-Aufgaben gemischt.",
  },
  {
    key: "fragen",
    label: "Fragen",
    description: "Gesprächskarten fuer zwei Personen.",
  },
  {
    key: "fakten",
    label: "Fakten",
    description: "Kurze Fakten und Denkanstösse.",
  },
  {
    key: "mini",
    label: "Mini",
    description: "Kleine Aufgaben fuer zwischendurch.",
  },
];

function tagCards(cards, type) {
  return cards.map((card) => ({
    ...card,
    type,
  }));
}

const CARD_POOLS = {
  fragen: tagCards(QUESTION_CARDS, "frage"),
  fakten: tagCards(FACT_CARDS, "fact"),
  mini: tagCards(MINI_CARDS, "mini"),
};

function shuffle(cards) {
  const next = [...cards];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    const temp = next[index];
    next[index] = next[randomIndex];
    next[randomIndex] = temp;
  }

  return next;
}

function buildMixedDeck() {
  return shuffle([
    ...CARD_POOLS.fragen,
    ...CARD_POOLS.fakten,
    ...CARD_POOLS.mini,
  ]);
}

export function buildDeck(mode) {
  if (mode === "fragen") {
    return shuffle(CARD_POOLS.fragen);
  }

  if (mode === "fakten") {
    return shuffle(CARD_POOLS.fakten);
  }

  if (mode === "mini") {
    return shuffle(CARD_POOLS.mini);
  }

  return buildMixedDeck();
}

export function normalizePlayerName(name, fallback) {
  const trimmed = `${name ?? ""}`.trim();
  return trimmed.length ? trimmed : fallback;
}

export function createGameSession({ players, mode }) {
  const playerList = (players?.length ? players : ["Person 1", "Person 2"])
    .map((player, index) => normalizePlayerName(player, `Person ${index + 1}`))
    .filter(Boolean);

  return {
    players: playerList,
    mode,
    turnIndex: 0,
    round: 1,
    score: playerList.map(() => 0),
    deck: buildDeck(mode),
    cardIndex: 0,
    revealed: false,
    answerText: "",
    history: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function getCurrentGameCard(session) {
  if (!session?.deck?.length) {
    return null;
  }

  return session.deck[session.cardIndex] ?? session.deck[0] ?? null;
}

export function getActivePlayerName(session) {
  if (!session?.players?.length) {
    return "Person 1";
  }

  return session.players[session.turnIndex] ?? session.players[0];
}

export function getOtherPlayerName(session) {
  if (!session?.players?.length) {
    return "Person 2";
  }

  return (
    session.players[(session.turnIndex + 1) % session.players.length] ??
    session.players[1] ??
    session.players[0]
  );
}

export function revealCurrentCard(session) {
  if (!session) {
    return session;
  }

  return {
    ...session,
    revealed: true,
    updatedAt: new Date().toISOString(),
  };
}

export function hideCurrentCard(session) {
  if (!session) {
    return session;
  }

  return {
    ...session,
    revealed: false,
    updatedAt: new Date().toISOString(),
  };
}

export function submitAnswer(session, answerText) {
  if (!session) {
    return session;
  }

  return {
    ...session,
    answerText: `${answerText ?? ""}`.trim(),
    revealed: true,
    updatedAt: new Date().toISOString(),
  };
}

export function advanceTurn(session) {
  if (!session) {
    return session;
  }

  const nextTurn = (session.turnIndex + 1) % session.players.length;

  return {
    ...session,
    turnIndex: nextTurn,
    round: nextTurn === 0 ? session.round + 1 : session.round,
    revealed: false,
    updatedAt: new Date().toISOString(),
  };
}

export function awardPoint(session, playerIndex) {
  if (!session) {
    return session;
  }

  const nextScore = [...session.score];
  nextScore[playerIndex] = (nextScore[playerIndex] ?? 0) + 1;

  return {
    ...session,
    score: nextScore,
    updatedAt: new Date().toISOString(),
  };
}

export function nextCard(session) {
  if (!session) {
    return session;
  }

  const nextIndex = session.cardIndex + 1;
  const nextDeck = session.deck;

  if (nextIndex >= nextDeck.length) {
    return {
      ...session,
      deck: buildDeck(session.mode),
      cardIndex: 0,
      revealed: false,
      answerText: "",
      history: [...session.history, getCurrentGameCard(session)?.title].filter(Boolean),
      round: session.round + 1,
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    ...session,
    cardIndex: nextIndex,
    revealed: false,
    answerText: "",
    history: [...session.history, getCurrentGameCard(session)?.title].filter(Boolean),
    updatedAt: new Date().toISOString(),
  };
}
