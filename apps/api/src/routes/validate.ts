import type { FastifyReply } from "fastify";
import type { z } from "zod";

/** Valida com Zod e responde 400 em português se falhar. Devolve undefined nesse caso. */
export function parseOr400<T extends z.ZodType>(
  schema: T,
  data: unknown,
  reply: FastifyReply,
): z.infer<T> | undefined {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  void reply
    .code(400)
    .send({ error: r.error.issues[0]?.message ?? "Pedido inválido", details: r.error.issues });
  return undefined;
}
