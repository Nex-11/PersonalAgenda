import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import type { AccessClaims } from "./auth";
import type { Db } from "./db/client";
import type { Env } from "./env";
import type { Mailer } from "./notify/email";
import { adminRoutes } from "./routes/admin";
import { authRoutes } from "./routes/auth";
import { syncRoutes } from "./routes/sync";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: AccessClaims;
    user: AccessClaims;
  }
}

declare module "fastify" {
  interface FastifyInstance {
    deps: AppDeps;
    requireDriver: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireAdmin: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export interface AppDeps {
  env: Env;
  db: Db;
  mailer: Mailer;
  alertFailure: (key: string, subject: string, html: string) => Promise<void>;
}

export async function buildApp(deps: AppDeps) {
  const app = Fastify({
    logger: deps.env.NODE_ENV === "test" ? false : { level: "info" },
    trustProxy: true,
    bodyLimit: 5 * 1024 * 1024,
  });

  app.decorate("deps", deps);
  // Em produção tudo é servido do mesmo domínio (Caddy), por isso CORS só interessa em dev.
  await app.register(cors, { origin: deps.env.NODE_ENV === "production" ? false : true });
  await app.register(jwt, { secret: deps.env.JWT_SECRET });

  const requireKind =
    (kind: AccessClaims["kind"]) => async (req: FastifyRequest, reply: FastifyReply) => {
      try {
        await req.jwtVerify();
      } catch {
        return reply.code(401).send({ error: "Sessão expirada" });
      }
      if (req.user.kind !== kind) return reply.code(403).send({ error: "Sem permissão" });
    };
  app.decorate("requireDriver", requireKind("driver"));
  app.decorate("requireAdmin", requireKind("admin"));

  app.setErrorHandler((err, _req, reply) => {
    const e = err as { validation?: unknown; statusCode?: number; message: string };
    if (e.validation)
      return reply.code(400).send({ error: "Pedido inválido", details: e.validation });
    app.log.error(err);
    return reply
      .code(e.statusCode ?? 500)
      .send({ error: e.statusCode ? e.message : "Erro interno" });
  });

  app.get("/api/health", async () => ({ ok: true }));
  await app.register(authRoutes, { prefix: "/api/auth" });
  await app.register(syncRoutes, { prefix: "/api/sync" });
  await app.register(adminRoutes, { prefix: "/api/admin" });

  return app;
}
