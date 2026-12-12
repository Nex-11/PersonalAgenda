import { useSyncExternalStore } from "react";
import { Modal, Text, View } from "react-native";
import { currentDialog, subscribeDialogs } from "@/lib/dialog";
import { colors, font, radius, space } from "./theme";
import { Button, Icon } from "./ui";

/** Mostra o aviso ou a confirmação pendente; está uma única vez na raiz da app. */
export function DialogHost() {
  const dialog = useSyncExternalStore(subscribeDialogs, currentDialog, currentDialog);
  if (!dialog) return null;

  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => dialog.close(false)}>
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          padding: space.lg,
          backgroundColor: "rgba(3, 32, 61, 0.5)",
        }}
      >
        <View
          accessibilityRole="alert"
          style={{
            width: "100%",
            maxWidth: 360,
            backgroundColor: colors.card,
            borderRadius: radius.lg,
            padding: space.lg - 4,
            gap: space.md,
          }}
        >
          <View style={{ alignItems: "center" }}>
            <Icon
              name={dialog.confirmLabel ? "help-circle" : "alert-circle"}
              size={48}
              color={dialog.danger ? colors.danger : colors.primary}
            />
          </View>
          <Text
            style={{
              fontSize: font.body,
              lineHeight: font.body * 1.4,
              color: colors.text,
              textAlign: "center",
              fontWeight: "600",
            }}
          >
            {dialog.message}
          </Text>
          <View style={{ gap: space.sm }}>
            <Button
              variant={dialog.danger ? "danger" : "primary"}
              title={dialog.confirmLabel ?? "OK"}
              onPress={() => dialog.close(true)}
            />
            {dialog.confirmLabel && (
              <Button variant="secondary" title="Cancelar" onPress={() => dialog.close(false)} />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}
