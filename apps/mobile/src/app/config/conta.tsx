import { Text, View } from "react-native";
import { SettingsScreen } from "@/components/settings";
import { colors, font, space } from "@/components/theme";
import { Body, Button, Card, confirmAction, Icon } from "@/components/ui";
import { session } from "@/lib/auth";
import { useSyncState } from "@/lib/hooks";
import { syncNow } from "@/lib/sync";

export default function Account() {
  const sync = useSyncState();
  const user = session.user;

  return (
    <SettingsScreen>
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: colors.primarySoft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="person" size={28} color={colors.primaryDark} />
          </View>
          <View style={{ flex: 1 }}>
            <Body style={{ fontWeight: "700" }}>{user ? user.name : ""}</Body>
            <Text style={{ fontSize: font.small, color: colors.muted }}>
              {sync.lastSyncAt
                ? `Sincronizado: ${new Date(sync.lastSyncAt).toLocaleString("pt-PT")}`
                : "Ainda não sincronizou"}
              {sync.pending > 0 ? ` · ${sync.pending} por enviar` : ""}
            </Text>
          </View>
        </View>
        {sync.lastError && (
          <Text style={{ color: colors.danger, fontSize: font.small, marginTop: space.sm }}>
            Último erro: {sync.lastError}
          </Text>
        )}
        <Button
          title="Sincronizar agora"
          variant="secondary"
          icon="sync"
          style={{ marginTop: space.md }}
          onPress={() => syncNow()}
        />
        <Button
          title="Terminar sessão"
          variant="dangerGhost"
          icon="log-out-outline"
          style={{ marginTop: space.sm }}
          onPress={async () => {
            const warn =
              sync.pending > 0
                ? `\n\nAtenção: há ${sync.pending} alteração(ões) por enviar. Ficam guardadas neste telemóvel.`
                : "";
            const ok = await confirmAction(
              `Terminar sessão? Vais precisar do PIN para voltar a entrar.${warn}`,
              { confirmLabel: "Terminar sessão", danger: true },
            );
            if (ok) session.clear();
          }}
        />
      </Card>
    </SettingsScreen>
  );
}
