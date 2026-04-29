import { useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Colors } from "../../util/Colors";
import {
  GAME_MODES,
  advanceTurn,
  awardPoint,
  createGameSession,
  getActivePlayerName,
  getCurrentGameCard,
  getOtherPlayerName,
  hideCurrentCard,
  nextCard,
  revealCurrentCard,
  submitAnswer,
} from "./gameData";

const STORAGE_KEY = "fleev.partyGameState";

function ModeChip({ mode, active, onPress }) {
  return (
    <Pressable
      onPress={() => onPress(mode.key)}
      style={[styles.modeChip, active && styles.modeChipActive]}
    >
      <Text style={[styles.modeChipLabel, active && styles.modeChipLabelActive]}>
        {mode.label}
      </Text>
      <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>
        {mode.description}
      </Text>
    </Pressable>
  );
}

export default function GameCenter() {
  const [playerOne, setPlayerOne] = useState("Person 1");
  const [playerTwo, setPlayerTwo] = useState("Person 2");
  const [mode, setMode] = useState("mix");
  const [session, setSession] = useState(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [answerDraft, setAnswerDraft] = useState("");

  useEffect(() => {
    let mounted = true;

    AsyncStorage.getItem(STORAGE_KEY)
      .then((storedValue) => {
        if (!mounted || !storedValue) {
          return;
        }

        const parsed = JSON.parse(storedValue);

        if (parsed?.players?.length) {
          setPlayerOne(parsed.players[0] ?? "Person 1");
          setPlayerTwo(parsed.players[1] ?? "Person 2");
        }

        if (parsed?.mode) {
          setMode(parsed.mode);
        }

        if (parsed) {
          setSession(parsed);
          setAnswerDraft(parsed?.answerText ?? "");
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) {
          setHasLoaded(true);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hasLoaded) {
      return;
    }

    if (!session) {
      AsyncStorage.removeItem(STORAGE_KEY);
      return;
    }

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }, [session, hasLoaded]);

  useEffect(() => {
    setAnswerDraft(session?.answerText ?? "");
  }, [session?.cardIndex, session?.answerText]);

  const currentCard = useMemo(() => getCurrentGameCard(session), [session]);
  const activePlayer = session ? getActivePlayerName(session) : playerOne;
  const otherPlayer = session ? getOtherPlayerName(session) : playerTwo;

  const startGame = () => {
    const nextSession = createGameSession({
      players: [playerOne, playerTwo],
      mode,
    });

    setSession(nextSession);
    setAnswerDraft("");
  };

  const endGame = () => {
    setSession(null);
  };

  const updateSession = (updater) => {
    setSession((currentSession) => updater(currentSession));
  };

  const handleSaveAnswer = () => {
    updateSession((current) => submitAnswer(current, answerDraft));
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.hero}>
        <Text style={styles.kicker}>Spiele zu zweit</Text>
        <Text style={styles.title}>Fragen, Fakten und Mini-Aufgaben</Text>
        <Text style={styles.subtitle}>
          Ein kleines pass-and-play System fuer zwei Personen. Ihr koennt euch
          Fragen stellen, Wissenskarten aufdecken und Mini-Aufgaben spielen,
          ohne die App zu verlassen.
        </Text>
      </View>

      {!session ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Spiel starten</Text>
          <Text style={styles.sectionText}>
            Tragt beide Namen ein und waehlt aus, ob ihr gemischt spielen wollt
            oder nur Fragen, Fakten oder Mini-Aufgaben.
          </Text>

          <View style={styles.nameRow}>
            <View style={styles.inputBlock}>
              <Text style={styles.fieldLabel}>Person 1</Text>
              <TextInput
                value={playerOne}
                onChangeText={setPlayerOne}
                placeholder="Person 1"
                placeholderTextColor={Colors.FONT.secondary}
                style={styles.textInput}
              />
            </View>
            <View style={styles.inputBlock}>
              <Text style={styles.fieldLabel}>Person 2</Text>
              <TextInput
                value={playerTwo}
                onChangeText={setPlayerTwo}
                placeholder="Person 2"
                placeholderTextColor={Colors.FONT.secondary}
                style={styles.textInput}
              />
            </View>
          </View>

          <Text style={[styles.sectionTitle, styles.modeTitle]}>
            Spielmodus
          </Text>
          <View style={styles.modeGrid}>
            {GAME_MODES.map((item) => (
              <ModeChip
                key={item.key}
                mode={item}
                active={mode === item.key}
                onPress={setMode}
              />
            ))}
          </View>

          <Pressable onPress={startGame} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Spiel starten</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Aktuelle Runde</Text>
            <Text style={styles.roundText}>
              Runde {session.round} - {activePlayer} ist dran
            </Text>
            <Text style={styles.sectionText}>
              Wechselt euch beim Lesen ab. Die Karte bleibt sichtbar, bis ihr
              sie beantwortet, aufdeckt oder weitergeht.
            </Text>

            <View style={styles.scoreRow}>
              <View style={styles.scorePill}>
                <Text style={styles.scoreName}>{session.players[0]}</Text>
                <Text style={styles.scoreValue}>{session.score[0]}</Text>
              </View>
              <View style={styles.scorePill}>
                <Text style={styles.scoreName}>{session.players[1]}</Text>
                <Text style={styles.scoreValue}>{session.score[1]}</Text>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Karte</Text>
            {currentCard ? (
              <>
                <Text style={styles.cardType}>{currentCard.title}</Text>
                <Text style={styles.cardPrompt}>{currentCard.prompt}</Text>
                <TextInput
                  value={answerDraft}
                  onChangeText={setAnswerDraft}
                  placeholder="Deine Antwort..."
                  placeholderTextColor={Colors.FONT.secondary}
                  style={styles.answerInput}
                  multiline
                />
                <Pressable onPress={handleSaveAnswer} style={styles.primaryButton}>
                  <Text style={styles.primaryButtonText}>Antwort speichern</Text>
                </Pressable>
                {session.answerText ? (
                  <View style={styles.revealBox}>
                    <Text style={styles.revealLabel}>Eure Antwort</Text>
                    <Text style={styles.revealText}>{session.answerText}</Text>
                  </View>
                ) : (
                  <Text style={styles.hiddenHint}>
                    Tippe eine Antwort ein, damit der andere sie sehen kann.
                  </Text>
                )}
                {session.revealed ? (
                  <View style={styles.revealBox}>
                    <Text style={styles.revealLabel}>Offizielle Antwort</Text>
                    <Text style={styles.revealText}>{currentCard.detail}</Text>
                  </View>
                ) : (
                  <Text style={styles.hiddenHint}>
                    Tippe auf Aufdecken, um den Zusatz zu sehen.
                  </Text>
                )}
              </>
            ) : (
              <Text style={styles.sectionText}>
                Keine Karte vorhanden. Startet das Spiel neu.
              </Text>
            )}
          </View>

          <View style={styles.actionGrid}>
            <Pressable
              onPress={() =>
                updateSession((current) =>
                  current?.revealed ? hideCurrentCard(current) : revealCurrentCard(current),
                )
              }
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>
                {session.revealed ? "Verbergen" : "Aufdecken"}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => updateSession((current) => nextCard(current))}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Naechste Karte</Text>
            </Pressable>

            <Pressable
              onPress={() => updateSession((current) => advanceTurn(current))}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Runde wechseln</Text>
            </Pressable>

            <Pressable
              onPress={() =>
                updateSession((current) =>
                  awardPoint(current, current?.turnIndex ?? 0),
                )
              }
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>
                Punkt fuer {activePlayer}
              </Text>
            </Pressable>

            <Pressable onPress={endGame} style={styles.ghostButton}>
              <Text style={styles.ghostButtonText}>Spiel beenden</Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Naechste Person</Text>
            <Text style={styles.sectionText}>
              Nach dem Zug ist {otherPlayer} dran.
            </Text>
            <Text style={styles.sectionText}>
              Bisher gesehen: {session.history.length} Karten
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.BACKGROUND,
    paddingTop: 45,
  },
  content: {
    padding: 24,
    paddingBottom: 24,
  },
  hero: {
    marginBottom: 20,
  },
  kicker: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: Colors.FONT.secondary,
    marginBottom: 6,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: Colors.FONT.primary,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: Colors.FONT.secondary,
  },
  card: {
    backgroundColor: Colors.SURFACE,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.FONT.primary,
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.FONT.secondary,
    marginBottom: 8,
  },
  sectionText: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.FONT.body,
    marginBottom: 10,
  },
  nameRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  inputBlock: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: Colors.FONT.secondary,
    marginBottom: 8,
  },
  textInput: {
    minHeight: 50,
    borderRadius: 16,
    paddingHorizontal: 14,
    backgroundColor: Colors.BACKGROUND,
    color: Colors.FONT.primary,
    fontSize: 16,
    fontWeight: "600",
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  modeTitle: {
    marginTop: 6,
  },
  modeGrid: {
    gap: 10,
    marginBottom: 12,
  },
  modeChip: {
    borderRadius: 18,
    padding: 14,
    backgroundColor: Colors.BACKGROUND,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  modeChipActive: {
    backgroundColor: Colors.BUTTON.primaryActive,
    borderColor: Colors.BUTTON.primaryActive,
  },
  modeChipLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.FONT.primary,
    marginBottom: 4,
  },
  modeChipLabelActive: {
    color: Colors.BUTTON.textPrimaryActive,
  },
  modeChipText: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.FONT.secondary,
  },
  modeChipTextActive: {
    color: Colors.BUTTON.textPrimaryActive,
  },
  primaryButton: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: Colors.BUTTON.primaryActive,
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: Colors.BUTTON.textPrimaryActive,
    fontSize: 15,
    fontWeight: "800",
  },
  secondaryButton: {
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    backgroundColor: Colors.BACKGROUND,
    borderWidth: 1,
    borderColor: Colors.BORDER,
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    color: Colors.FONT.primary,
    fontSize: 15,
    fontWeight: "700",
  },
  ghostButton: {
    marginTop: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: Colors.SURFACE,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  ghostButtonText: {
    color: Colors.FONT.secondary,
    fontSize: 14,
    fontWeight: "700",
  },
  roundText: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.FONT.primary,
    marginBottom: 6,
  },
  scoreRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 10,
  },
  scorePill: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    backgroundColor: Colors.BACKGROUND,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  scoreName: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: Colors.FONT.secondary,
    marginBottom: 6,
  },
  scoreValue: {
    fontSize: 28,
    fontWeight: "800",
    color: Colors.FONT.primary,
  },
  cardType: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.FONT.secondary,
    marginBottom: 8,
  },
  cardPrompt: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: "800",
    color: Colors.FONT.primary,
    marginBottom: 12,
  },
  revealBox: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: Colors.BACKGROUND,
    borderWidth: 1,
    borderColor: Colors.BORDER,
  },
  revealLabel: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: Colors.FONT.secondary,
    marginBottom: 6,
  },
  revealText: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.FONT.body,
  },
  hiddenHint: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.FONT.secondary,
  },
  answerInput: {
    minHeight: 88,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.BACKGROUND,
    color: Colors.FONT.primary,
    fontSize: 16,
    fontWeight: "600",
    borderWidth: 1,
    borderColor: Colors.BORDER,
    marginBottom: 12,
    textAlignVertical: "top",
  },
  actionGrid: {
    gap: 10,
    marginBottom: 16,
  },
});
