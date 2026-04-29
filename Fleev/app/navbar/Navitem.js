import { Text, StyleSheet, Pressable, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Colors } from "../util/Colors";

export default function NavItem({ tabKey, label, icon, active, onPress }) {
  return (
    <Pressable
      onPress={() => onPress(tabKey)}
      style={[styles.navComponent, active && styles.navComponentActive]}
    >
      <View style={styles.iconWrap}>
        <MaterialCommunityIcons
          name={icon}
          size={22}
          color={active ? Colors.BUTTON.textPrimaryActive : Colors.BUTTON.textPrimary}
        />
      </View>
      <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  navComponent: {
    flex: 1,
    marginHorizontal: 4,
    minHeight: 68,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: Colors.BACKGROUND,
    borderWidth: 1,
    borderColor: Colors.BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  navComponentActive: {
    backgroundColor: Colors.BUTTON.primaryActive,
    borderColor: Colors.BUTTON.primaryActive,
  },
  label: {
    color: Colors.BUTTON.textPrimary,
    fontWeight: "700",
    fontSize: 11,
    marginTop: 6,
    letterSpacing: 0.4,
  },
  labelActive: {
    color: Colors.BUTTON.textPrimaryActive,
  },
  iconWrap: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
});
