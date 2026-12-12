import { NamedList, SettingsScreen } from "@/components/settings";
import { useColleagues } from "@/lib/hooks";
import { deleteColleague, saveColleague } from "@/lib/repo";

export default function Colleagues() {
  const colleagues = useColleagues();

  return (
    <SettingsScreen>
      <NamedList
        icon="person-outline"
        items={colleagues.map((c) => ({ id: c.id, text: c.name }))}
        fieldLabel="Novo colega"
        placeholder="Nome do colega"
        addLabel="Adicionar colega"
        duplicate={(name) => `Já existe o colega "${name}".`}
        empty="Ainda não tens colegas."
        maxLength={80}
        onAdd={(name) => saveColleague({ name })}
        onDelete={deleteColleague}
      />
    </SettingsScreen>
  );
}
