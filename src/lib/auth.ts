import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { getDb, isDatabaseConfigured } from "@/db";
import { players } from "@/db/schema";
import type { MemberType, Player, PlayerPosition } from "./types";

export const SESSION_COOKIE = "gm_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "dev-only-change-me-in-production-secret";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(playerId: string): Promise<string> {
  return new SignJWT({ sub: playerId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<{ playerId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.sub !== "string" || !payload.sub) return null;
    return { playerId: payload.sub };
  } catch {
    return null;
  }
}

export async function setSessionCookie(playerId: string): Promise<void> {
  const token = await createSessionToken(playerId);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSessionPlayer(): Promise<Player | null> {
  if (!isDatabaseConfigured()) return null;

  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const db = getDb();
  const [row] = await db
    .select()
    .from(players)
    .where(eq(players.id, session.playerId))
    .limit(1);

  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    fullName: row.fullName ?? undefined,
    email: row.email ?? undefined,
    number: row.number,
    position: row.position as PlayerPosition,
    memberType: (row.memberType === "staff" ? "staff" : "player") as MemberType,
    age: row.age ?? undefined,
    isActive: row.isActive,
    isAdmin: row.isAdmin,
  };
}
