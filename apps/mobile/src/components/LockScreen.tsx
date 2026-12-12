import { useEffect } from "react";
import { Modal } from "react-native";
import { faceId } from "@/lib/faceid";
import { useFaceIdEnabled } from "@/lib/hooks";
import { lock } from "@/lib/lock";
import { PinLogin } from "./PinLogin";

const askFaceId = async () => {
  if (await faceId.unlock()) lock.unlock();
};

/** Tapa a app até o PIN ou o Face ID confirmarem quem está a usar o telemóvel. */
export function LockScreen() {
  const faceIdOn = useFaceIdEnabled();

  // Pede logo o Face ID; se o iOS exigir um toque primeiro, há a tecla no teclado
  useEffect(() => {
    if (faceId.isEnabled()) void askFaceId();
  }, []);

  return (
    <Modal visible animationType="none">
      <PinLogin locked onSuccess={lock.unlock} onFaceId={faceIdOn ? askFaceId : undefined} />
    </Modal>
  );
}
