import { NamedList, SettingsScreen } from "@/components/settings";
import { useRoutes } from "@/lib/hooks";
import { deleteRoute, saveRoute } from "@/lib/repo";

export default function Routes() {
  const routes = useRoutes();

  return (
    <SettingsScreen>
      <NamedList
        icon="trail-sign-outline"
        items={routes.map((r) => ({ id: r.id, text: r.code }))}
        fieldLabel="Nova carreira"
        placeholder="Número da carreira"
        addLabel="Adicionar carreira"
        duplicate={(code) => `Já existe a carreira ${code}.`}
        empty="Ainda não tens carreiras."
        maxLength={30}
        capitalize="characters"
        onAdd={(code) => saveRoute({ code })}
        onDelete={deleteRoute}
      />
    </SettingsScreen>
  );
}
