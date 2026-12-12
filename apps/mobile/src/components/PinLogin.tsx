import { Ionicons } from "@expo/vector-icons";
import { type ReactNode, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { colors, font, radius, space } from "@/components/theme";
import { confirmAction, notify } from "@/components/ui";
import { HttpError, loginWithPin, OfflineError } from "@/lib/api";
import { session } from "@/lib/auth";
import { getMeta, setMeta, wipeLocalData } from "@/lib/db";
import { faceId } from "@/lib/faceid";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

async function offerFaceId() {
  if (!faceId.shouldOffer() || !(await faceId.isSupported())) return;
  faceId.markOffered();
  const ok = await confirmAction("Queres usar o Face ID para abrir a agenda neste telemóvel?", {
    confirmLabel: "Ativar Face ID",
  });
  if (ok && !(await faceId.enable()))
    notify("Não foi possível ativar o Face ID. Podes tentar mais tarde em Configurações › Conta.");
}

/** Teclado numérico grande: no primeiro uso, sem sessão, ou como alternativa ao Face ID. */
export function PinLogin({ onSuccess, footer }: { onSuccess: () => void; footer?: ReactNode }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(value: string) {
    setBusy(true);
    setError(null);
    let loggedIn = false;
    try {
      const res = await loginWithPin(value);
      loggedIn = true;
      // Se outro utilizador entrar neste telemóvel, os dados locais do anterior são apagados
      const previous = await getMeta<string>("userId");
      if (previous && previous !== res.user.id) await wipeLocalData();
      await setMeta("userId", res.user.id);
      onSuccess();
      void offerFaceId();
    } catch (err) {
      setPin("");
      if (err instanceof OfflineError)
        setError("Sem ligação à internet. Tenta outra vez quando tiveres rede.");
      else if (err instanceof HttpError && err.status === 401) setError("PIN errado.");
      else setError("Não foi possível entrar. Tenta outra vez.");
      // Uma falha no PIN não pode apagar uma sessão já guardada (é o caso do ecrã bloqueado)
      if (loggedIn) session.clear();
    } finally {
      setBusy(false);
    }
  }

  function press(k: string) {
    if (busy || !k) return;
    if (k === "⌫") return setPin((p) => p.slice(0, -1));
    const next = (pin + k).slice(0, 4);
    setPin(next);
    if (next.length === 4) void submit(next);
  }

  return (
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
        style={{ color: colors.text, fontSize: font.title, fontWeight: "800", letterSpacing: -0.5 }}
      >
        Agenda do Motorista
      </Text>
      <Text style={{ color: colors.muted, fontSize: font.body, marginTop: space.xs }}>
        {busy ? "A entrar…" : "Escreve o teu PIN"}
      </Text>
      <View
        accessibilityLabel={`${pin.length} de 4 dígitos`}
        style={{ flexDirection: "row", gap: space.md + 4, marginVertical: space.lg }}
      >
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              borderWidth: 2,
              borderColor: error ? colors.danger : colors.primary,
              backgroundColor: i < pin.length ? colors.primary : "transparent",
            }}
          />
        ))}
      </View>
      <Text
        style={{
          color: colors.danger,
          fontSize: font.body,
          fontWeight: "600",
          minHeight: 28,
          textAlign: "center",
        }}
      >
        {error ?? ""}
      </Text>
      <View
        style={{
          width: 300,
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 16,
          justifyContent: "center",
          marginTop: space.md,
        }}
      >
        {KEYS.map((k, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={k === "⌫" ? "Apagar" : k || undefined}
            onPress={() => press(k)}
            disabled={!k}
            style={({ pressed }) => ({
              width: 84,
              height: 84,
              borderRadius: 42,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: !k
                ? "transparent"
                : k === "⌫"
                  ? pressed
                    ? colors.border
                    : "transparent"
                  : pressed
                    ? colors.primarySoft
                    : colors.card,
              borderWidth: k && k !== "⌫" ? 1 : 0,
              borderColor: colors.border,
            })}
          >
            {k === "⌫" ? (
              <Ionicons name="backspace-outline" size={32} color={colors.text} />
            ) : (
              <Text style={{ color: colors.text, fontSize: 34, fontWeight: "600" }}>{k}</Text>
            )}
          </Pressable>
        ))}
      </View>
      {footer}
    </View>
  );
}
