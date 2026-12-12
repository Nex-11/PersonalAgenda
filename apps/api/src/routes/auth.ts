import { pinLoginRequest, refreshRequest, type TokenResponse } from "@pa/shared";
import { and, eq, gt, isNull } from "drizzle-orm";
import type { FastifyPluginAsync } from "fastify";
import { hashPin, newRefreshToken, sha256 } from "../auth";
import { refreshTokens, users } from "../db/schema";
import { parseOr400 } from "./validate";

const ACCESS_TTL = "15m";

/**
 * Login do motorista apenas com PIN (decisão consciente do projeto; sem limite de tentativas).
 * O refresh token é opaco, dura REFRESH_TOKEN_DAYS e é renovado (sliding) em cada uso.
 */
export const authRoutes: FastifyPluginAsync = async (app) => {
  const { db, env } = app.deps;
  const refreshTtlMs = () => env.REFRESH_TOKEN_DAYS * 24 * 3600_000;

  app.post("/pin", async (req, reply) => {
    const body = parseOr400(pinLoginRequest, req.body, reply);
    if (!body) return;
    const [user] = await db
      .select()
      .from(users)
      .where(and(eq(users.pinHash, hashPin(body.pin, env.PIN_PEPPER)), eq(users.active, true)));
    if (!user) return reply.code(401).send({ error: "PIN errado" });

    const { token, hash } = newRefreshToken();
    await db.insert(refreshTokens).values({
      userId: user.id,
      tokenHash: hash,
      expiresAt: new Date(Date.now() + refreshTtlMs()),
    });
    const accessToken = app.jwt.sign(
      { sub: user.id, kind: "driver", name: user.name },
      { expiresIn: ACCESS_TTL },
    );
    const res: TokenResponse = {
      accessToken,
      refreshToken: token,
      user: { id: user.id, name: user.name },
    };
    return res;
  });

  app.post("/refresh", async (req, reply) => {
    const body = parseOr400(refreshRequest, req.body, reply);
    if (!body) return;
    const now = new Date();
    const [row] = await db
      .select({
        id: refreshTokens.id,
        userId: refreshTokens.userId,
        name: users.name,
        active: users.active,
      })
      .from(refreshTokens)
      .innerJoin(users, eq(users.id, refreshTokens.userId))
      .where(
        and(
          eq(refreshTokens.tokenHash, sha256(body.refreshToken)),
          isNull(refreshTokens.revokedAt),
          gt(refreshTokens.expiresAt, now),
        ),
      );
    if (!row || !row.active) return reply.code(401).send({ error: "Sessão expirada" });

    // Sliding expiration: o mesmo token continua válido e o prazo é prolongado.
    // (Sem rotação: evita perder a sessão se a resposta se perder numa rede fraca.)
    await db
      .update(refreshTokens)
      .set({ lastUsedAt: now, expiresAt: new Date(now.getTime() + refreshTtlMs()) })
      .where(eq(refreshTokens.id, row.id));
    const accessToken = app.jwt.sign(
      { sub: row.userId, kind: "driver", name: row.name },
      { expiresIn: ACCESS_TTL },
    );
    const res: TokenResponse = {
      accessToken,
      refreshToken: body.refreshToken,
      user: { id: row.userId, name: row.name },
    };
    return res;
  });

  app.post("/logout", async (req, reply) => {
    const body = parseOr400(refreshRequest, req.body, reply);
    if (!body) return;
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, sha256(body.refreshToken)));
    return { ok: true };
  });
};
