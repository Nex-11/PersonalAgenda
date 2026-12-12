import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { useSyncState } from "@/lib/hooks";
import { colors, font, radius, space } from "./theme";

/** Indicador discreto: o motorista não precisa de pensar na sincronização. */
export function SyncBadge() {
  const s = useSyncState();
  let text = "Guardado";
  let fg = colors.success;
  let bg = colors.successSoft;
  let icon: keyof typeof Ionicons.glyphMap = "checkmark-circle";
  if (s.pending > 0) {
    text = s.offline ? `Sem rede · ${s.pending} por enviar` : `${s.pending} por enviar`;
    fg = colors.warning;
    bg = colors.warningSoft;
    icon = s.offline ? "cloud-offline-outline" : "cloud-upload-outline";
  }
  return (
    <View
      accessibilityLabel={text}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: space.xs + 2,
        backgroundColor: bg,
        borderRadius: radius.pill,
        paddingVertical: 6,
        paddingHorizontal: space.sm + 4,
      }}
    >
      <Ionicons name={icon} size={18} color={fg} />
      <Text style={{ fontSize: font.small - 1, color: fg, fontWeight: "700" }}>{text}</Text>
    </View>
  );
}
