import { Resend } from "resend";
import type { Env } from "../env";

export interface Mailer {
  send(subject: string, html: string): Promise<void>;
}

/** Sem RESEND_API_KEY (dev), os emails vão só para o log. */
export function createMailer(env: Env, log: (msg: string) => void): Mailer {
  if (!env.RESEND_API_KEY || !env.ALERT_EMAIL_TO) {
    return {
      async send(subject) {
        log(`[email desativado] ${subject}`);
      },
    };
  }
  const resend = new Resend(env.RESEND_API_KEY);
  const to = env.ALERT_EMAIL_TO;
  return {
    async send(subject, html) {
      const { error } = await resend.emails.send({ from: env.EMAIL_FROM, to, subject, html });
      if (error) log(`Falha a enviar email "${subject}": ${error.message}`);
    },
  };
}

/**
 * Alertas imediatos de falha, com limite: no máximo 1 email por utilizador a cada 15 minutos,
 * para uma falha repetida (ex.: telemóvel a tentar de minuto a minuto) não encher a caixa.
 */
export function createFailureAlerter(mailer: Mailer, windowMs = 15 * 60_000) {
  const lastSent = new Map<string, number>();
  return async (key: string, subject: string, html: string) => {
    const now = Date.now();
    const prev = lastSent.get(key) ?? 0;
    if (now - prev < windowMs) return;
    lastSent.set(key, now);
    await mailer.send(subject, html);
  };
}

export function escapeHtml(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}
