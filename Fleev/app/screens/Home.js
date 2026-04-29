import { View, StyleSheet } from "react-native";
import { Colors } from "../util/Colors";
import Homescreen from "../content/home/Homescreen";

export default function Home({ cycleProfile, cycleProjection }) {
  return (
    <View style={styles.home}>
      <Homescreen
        cycleProfile={cycleProfile}
        cycleProjection={cycleProjection}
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
