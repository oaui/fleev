import { Text, StyleSheet, Pressable } from "react-native";
import { Colors } from "../util/Colors";

export default function NavItem({ tabKey, label, active, onPress }) {
  return (
    <Pressable
      onPress={() => onPress(tabKey)}
      style={[styles.navComponent, active && styles.navComponentActive]}
    >
      <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  navComponent: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: Colors.BUTTON.primary,
  },
  navComponentActive: {
    backgroundColor: Colors.BUTTON.primaryActive,
  },
  label: {
    color: Colors.BUTTON.textPrimary,
    fontWeight: "600",
    fontSize: 16,
  },
  labelActive: {
    color: Colors.BUTTON.textPrimaryActive,
    fontSize: 18,
    fontWeight: "500",
  },
});
