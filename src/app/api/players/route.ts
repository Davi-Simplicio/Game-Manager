import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { players } from "@/db/schema";
import { getSessionPlayer } from "@/lib/auth";
import type { MemberType, PlayerPosition } from "@/lib/types";

const VALID_POSITIONS: PlayerPosition[] = ["GK", "DEF", "MID", "FWD"];

export async function POST(request: Request) {
  const sessionPlayer = await getSessionPlayer();
  if (!sessionPlayer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!sessionPlayer.isAdmin) {
    return NextResponse.json(
      { error: "Permissão de administrador necessária." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : null;
    const number = Number(body.number);
    const age = body.age !== undefined && body.age !== "" ? Number(body.age) : null;
    const position = VALID_POSITIONS.includes(body.position)
      ? (body.position as PlayerPosition)
      : "MID";
    const memberType: MemberType =
      body.memberType === "staff" ? "staff" : "player";
    const cpf = typeof body.cpf === "string" && body.cpf.trim() ? body.cpf.trim() : null;
    const rg = typeof body.rg === "string" && body.rg.trim() ? body.rg.trim() : null;

    if (!name) {
      return NextResponse.json(
        { error: "Nome do membro é obrigatório." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = await db.select({ id: players.id }).from(players);

    const [created] = await db
      .insert(players)
      .values({
        id: `p-${crypto.randomUUID().slice(0, 8)}`,
        name,
        fullName: fullName || null,
        number:
          Number.isFinite(number) && number > 0 ? number : existing.length + 1,
        position,
        memberType,
        age: age && Number.isFinite(age) ? age : null,
        isActive: body.isActive !== false,
        isAdmin: Boolean(body.isAdmin),
        cpf,
        rg,
      })
      .returning();

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("Add player error:", err);
    return NextResponse.json(
      { error: "Erro ao adicionar membro." },
      { status: 400 }
    );
  }
}
