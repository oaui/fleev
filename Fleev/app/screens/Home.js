import { View, StyleSheet } from "react-native";
import { Colors } from "../util/Colors";
import Homescreen from "../content/home/Homescreen";

export default function Home({
  cycleProfile,
  cycleProjection,
  onOpenGames,
  onOpenSettings,
}) {
  return (
    <View style={styles.home}>
      <Homescreen
        cycleProfile={cycleProfile}
        cycleProjection={cycleProjection}
        onOpenGames={onOpenGames}
        onOpenSettings={onOpenSettings}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  home: {
    flex: 1,
    backgroundColor: Colors.BACKGROUND,
  },
});
