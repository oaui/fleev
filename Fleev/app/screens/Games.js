import GameCenter from "../content/games/GameCenter";

export default function Games({ firebaseUser, firebaseUserRecord, syncTarget }) {
  return (
    <GameCenter
      firebaseUser={firebaseUser}
      firebaseUserRecord={firebaseUserRecord}
      syncTarget={syncTarget}
    />
  );
}
