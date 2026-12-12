import { router } from "expo-router";
import { PinLogin } from "@/components/PinLogin";
import { lock } from "@/lib/lock";

/** Só aparece no primeiro uso (ou se a sessão for terminada). */
export default function Login() {
  return (
    <PinLogin
      onSuccess={() => {
        lock.unlock();
        router.replace("/");
      }}
    />
  );
}
