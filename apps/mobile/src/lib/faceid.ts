/**
 * Bloqueio opcional com Face ID (passkey do próprio iPhone, via WebAuthn).
 *
 * É só um bloqueio do ecrã: não faz login nem substitui o PIN. A sessão continua a ser o refresh token
 * guardado no telemóvel, e a verificação é feita pelo iOS, por isso funciona sem rede e sem o servidor.
 */
import { session } from "./auth";

const KEY = "pa-faceid";
const ASKED_KEY = "pa-faceid-asked";
/** Tempo em segundo plano a partir do qual a app volta a pedir Face ID */
const RELOCK_MS = 5 * 60_000;

type Stored = { userId: string; credentialId: string };

function stored(): Stored | null {
  const raw = localStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as Stored) : null;
}

/** Ativo neste telemóvel para o utilizador com sessão. */
const enabled = () => !!session.refreshToken && stored()?.userId === session.user?.id;

let locked = enabled();
const listeners = new Set<() => void>();
function setLocked(value: boolean) {
  locked = value;
  for (const l of listeners) l();
}
function emit() {
  for (const l of listeners) l();
}

let hiddenAt: number | null = null;
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > RELOCK_MS && enabled()) setLocked(true);
});

const random = () => crypto.getRandomValues(new Uint8Array(32));
const toBase64 = (buffer: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

export const faceId = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },
  isEnabled: enabled,
  isLocked: () => locked && enabled(),
  unlocked: () => setLocked(false),

  async isSupported(): Promise<boolean> {
    if (!window.PublicKeyCredential) return false;
    return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false);
  },

  /** Só se pergunta uma vez depois do login; depois disso ativa-se em Configurações › Conta. */
  shouldOffer: () => !enabled() && !localStorage.getItem(ASKED_KEY),
  markOffered: () => localStorage.setItem(ASKED_KEY, "1"),

  /** Cria a passkey. Tem de ser chamado a partir de um toque (exigência do iOS). */
  async enable(): Promise<boolean> {
    const user = session.user;
    if (!user) return false;
    try {
      const credential = (await navigator.credentials.create({
        publicKey: {
          challenge: random(),
          rp: { name: "Agenda do Motorista" },
          user: {
            id: new TextEncoder().encode(user.id),
            name: user.name,
            displayName: user.name,
          },
          pubKeyCredParams: [
            { type: "public-key", alg: -7 },
            { type: "public-key", alg: -257 },
          ],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required",
          },
          timeout: 60_000,
        },
      })) as PublicKeyCredential | null;
      if (!credential) return false;
      const value: Stored = { userId: user.id, credentialId: toBase64(credential.rawId) };
      localStorage.setItem(KEY, JSON.stringify(value));
      locked = false;
      emit();
      return true;
    } catch {
      return false; // cancelado ou recusado
    }
  },

  async unlock(): Promise<boolean> {
    const current = stored();
    if (!current) return false;
    try {
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge: random(),
          allowCredentials: [
            {
              type: "public-key",
              id: fromBase64(current.credentialId),
              transports: ["internal"],
            },
          ],
          userVerification: "required",
          timeout: 60_000,
        },
      });
      if (!assertion) return false;
      setLocked(false);
      return true;
    } catch {
      return false;
    }
  },

  disable() {
    localStorage.removeItem(KEY);
    setLocked(false);
  },
};
