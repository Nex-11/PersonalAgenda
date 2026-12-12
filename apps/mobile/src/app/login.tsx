import { router } from "expo-router";
import { PinLogin } from "@/components/PinLogin";

/** Só aparece no primeiro uso (ou se a sessão for terminada). */
export default function Login() {
  return <PinLogin onSuccess={() => router.replace("/")} />;
}
