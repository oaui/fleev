import { View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import NavItem from "./Navitem";
import { Colors } from "../util/Colors";

export default function Navbar({ activeTab, onTabPress }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.navbar, { paddingBottom: 12 + insets.bottom }]}>
      <NavItem
        tabKey="Home"
        label="Start"
        icon="home-variant-outline"
        active={activeTab === "Home"}
        onPress={onTabPress}
      />
      <NavItem
        tabKey="Tracker"
        label="Zyklus"
        icon="calendar-month-outline"
        active={activeTab === "Tracker"}
        onPress={onTabPress}
      />
      <NavItem
        tabKey="Games"
        label="Spiele"
        icon="gamepad-variant-outline"
        active={activeTab === "Games"}
        onPress={onTabPress}
      />
      <NavItem
        tabKey="Settings"
        label="Einstellungen"
        icon="cog-outline"
        active={activeTab === "Settings"}
        onPress={onTabPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  navbar: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: Colors.SURFACE,
    borderTopWidth: 1,
    borderTopColor: Colors.BORDER,
    gap: 6,
  },
});
