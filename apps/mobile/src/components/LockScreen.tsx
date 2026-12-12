import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Modal, Text, View } from "react-native";
import { faceId } from "@/lib/faceid";
import { PinLogin } from "./PinLogin";
import { colors, font, radius, space } from "./theme";
import { Button } from "./ui";

/** Tapa a app até o Face ID (ou o PIN) confirmar quem está a usar o telemóvel. */
export function LockScreen() {
  const [usePin, setUsePin] = useState(false);

  // Pede logo o Face ID; se o iOS exigir um toque primeiro, fica o botão
  useEffect(() => {
    void faceId.unlock();
  }, []);

  return (
    <Modal visible animationType="none">
      {usePin ? (
        <PinLogin
          onSuccess={faceId.unlocked}
          footer={
            <Button
              title="Voltar ao Face ID"
              variant="ghost"
              style={{ marginTop: space.md }}
              onPress={() => setUsePin(false)}
            />
          }
        />
      ) : (
        <View
          style={{
            flex: 1,
            backgroundColor: colors.bg,
            alignItems: "center",
            justifyContent: "center",
            padding: space.lg,
          }}
        >
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: radius.lg,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: space.md,
            }}
          >
            <Ionicons name="bus-outline" size={40} color={colors.onPrimaryIcon} />
          </View>
          <Text
            style={{
              color: colors.text,
              fontSize: font.title,
              fontWeight: "800",
              letterSpacing: -0.5,
              marginBottom: space.xl,
            }}
          >
            Agenda do Motorista
          </Text>
          <View style={{ width: "100%", maxWidth: 340, gap: space.md }}>
            <Button
              big
              icon="lock-open-outline"
              title="Abrir com Face ID"
              onPress={faceId.unlock}
            />
            <Button title="Usar o PIN" variant="ghost" onPress={() => setUsePin(true)} />
          </View>
        </View>
      )}
    </Modal>
  );
}
