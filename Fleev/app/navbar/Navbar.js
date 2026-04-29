import { View, StyleSheet } from "react-native";
import NavItem from "./Navitem";
import { Colors } from "../util/Colors";

export default function Navbar({ activeTab, onTabPress }) {
  return (
    <View style={styles.navbar}>
      <NavItem
        tabKey="Home"
        label="Start"
        active={activeTab === "Home"}
        onPress={onTabPress}
      />
      <NavItem
        tabKey="Tracker"
        label="Zyklus"
        active={activeTab === "Tracker"}
        onPress={onTabPress}
      />
      <NavItem
        tabKey="Settings"
        label="Einstellungen"
        active={activeTab === "Settings"}
        onPress={onTabPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  navbar: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    width: "100%",
    paddingVertical: 20,
    paddingHorizontal: 12,
    backgroundColor: Colors.SURFACE,
    borderTopWidth: 1,
    borderTopColor: Colors.BORDER,
  },
});
