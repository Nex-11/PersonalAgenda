import type { Service } from "@pa/shared";
import { useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";
import { SettingsScreen } from "@/components/settings";
import { colors, font, radius, serviceColor, space, touch } from "@/components/theme";
import { Button, Card, confirmAction, Field, Icon, notify, Title } from "@/components/ui";
import { db } from "@/lib/db";
import { useServices } from "@/lib/hooks";
import { deleteServiceType, saveServiceType } from "@/lib/repo";

const FIELDS = [
  { id: "busRequired", label: "Autocarro obrigatório" },
  { id: "swapBus", label: "Troca (dois autocarros)" },
  { id: "route", label: "Pede a carreira" },
  { id: "colleague", label: "Pede o colega" },
  { id: "location", label: "Pede o local" },
] as const;

type Draft = { service: Service | null; name: string } & Record<
  (typeof FIELDS)[number]["id"],
  boolean
>;

const draftOf = (s: Service | null): Draft => ({
  service: s,
  name: s?.label ?? "",
  busRequired: s?.bus === "required",
  swapBus: s?.swapBus ?? false,
  route: s?.route ?? false,
  colleague: s?.colleague ?? false,
  location: s?.location ?? false,
});

/** O registo que guarda as alterações a um tipo (os de origem só têm um depois de alterados). */
async function recordId(s: Service | null): Promise<string | undefined> {
  if (!s) return undefined;
  if (s.serviceTypeId) return s.serviceTypeId;
  const all = await db.serviceTypes.toArray();
  return all.find((r) => r.baseType === s.type && !r.deletedAt)?.id;
}

export default function ServiceTypes() {
  const services = useServices().filter((s) => !s.removed);
  const [draft, setDraft] = useState<Draft | null>(null);

  const record = async (d: Draft, removed: boolean) => ({
    id: await recordId(d.service),
    baseType: d.service && !d.service.serviceTypeId ? d.service.type : null,
    name: d.name.trim(),
    busRequired: d.busRequired,
    swapBus: d.swapBus,
    route: d.route,
    colleague: d.colleague,
    location: d.location,
    removed,
  });

  async function save(d: Draft) {
    const name = d.name.trim();
    if (!name) return notify("Escreve o nome do serviço.");
    if (
      services.some((s) => s.key !== d.service?.key && s.label.toLowerCase() === name.toLowerCase())
    )
      return notify(`Já existe o serviço "${name}".`);
    await saveServiceType(await record(d, false));
    setDraft(null);
  }

  async function remove(d: Draft) {
    if (services.length === 1) return notify("Tem de existir pelo menos um tipo de serviço.");
    const ok = await confirmAction(
      `Remover "${d.service!.label}"? Os serviços já registados continuam guardados.`,
      { confirmLabel: "Remover", danger: true },
    );
    if (!ok) return;
    // Um tipo de origem fica marcado como removido; um criado pelo motorista é apagado
    if (d.service!.serviceTypeId) await deleteServiceType(d.service!.serviceTypeId);
    else await saveServiceType(await record({ ...d, name: d.service!.label }, true));
    setDraft(null);
  }

  if (draft) {
    return (
      <SettingsScreen>
        <Card>
          <Title style={{ marginBottom: space.md }}>
            {draft.service ? "Editar serviço" : "Novo serviço"}
          </Title>
          <Field
            label="Nome"
            value={draft.name}
            maxLength={40}
            onChangeText={(name) => setDraft({ ...draft, name })}
            placeholder="Ex.: Reboque"
          />
          {FIELDS.map((f) => (
            <View
              key={f.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space.md,
                minHeight: touch,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <Text style={{ flex: 1, fontSize: font.body, color: colors.text }}>{f.label}</Text>
              <Switch
                accessibilityLabel={f.label}
                value={draft[f.id]}
                onValueChange={(v) => setDraft({ ...draft, [f.id]: v })}
                trackColor={{ true: colors.primary, false: colors.inputBorder }}
                thumbColor="#fff"
                {...{ activeThumbColor: "#fff" }}
              />
            </View>
          ))}
          <View style={{ flexDirection: "row", gap: space.sm, marginTop: space.md }}>
            <Button
              title="Cancelar"
              variant="secondary"
              onPress={() => setDraft(null)}
              style={{ flex: 1 }}
            />
            <Button title="Guardar" onPress={() => save(draft)} style={{ flex: 1 }} />
          </View>
          {draft.service && (
            <Button
              title="Remover serviço"
              variant="dangerGhost"
              icon="trash-outline"
              style={{ marginTop: space.md }}
              onPress={() => remove(draft)}
            />
          )}
        </Card>
      </SettingsScreen>
    );
  }

  return (
    <SettingsScreen>
      <Button
        icon="add"
        title="Adicionar serviço"
        onPress={() => setDraft(draftOf(null))}
        style={{ marginBottom: space.md }}
      />
      <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, overflow: "hidden" }}>
        {services.map((s, i) => (
          <Pressable
            key={s.key}
            accessibilityRole="button"
            accessibilityLabel={`Editar ${s.label}`}
            onPress={() => setDraft(draftOf(s))}
            style={({ pressed }) => ({
              minHeight: touch + 8,
              paddingHorizontal: space.md,
              flexDirection: "row",
              alignItems: "center",
              gap: space.md,
              backgroundColor: pressed ? colors.bg : colors.card,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: colors.border,
            })}
          >
            <View
              style={{
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: serviceColor(s.key),
              }}
            />
            <Text style={{ flex: 1, fontSize: font.body, fontWeight: "700", color: colors.text }}>
              {s.label}
            </Text>
            <Icon name="chevron-forward" size={22} color={colors.muted} />
          </Pressable>
        ))}
      </View>
    </SettingsScreen>
  );
}
