import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { familyMembers } from "@/db/schema";
import { getSessionPlayer } from "@/lib/auth";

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
    const playerId = String(body.playerId || "").trim();
    const name = String(body.name || "").trim();

    if (!playerId || !name) {
      return NextResponse.json(
        { error: "Jogador e nome do familiar são obrigatórios." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [created] = await db
      .insert(familyMembers)
      .values({
        id: `fam-${crypto.randomUUID().slice(0, 8)}`,
        playerId,
        name,
        relationship:
          typeof body.relationship === "string" && body.relationship.trim()
            ? body.relationship.trim()
            : null,
        cpf:
          typeof body.cpf === "string" && body.cpf.trim()
            ? body.cpf.trim()
            : null,
        rg:
          typeof body.rg === "string" && body.rg.trim() ? body.rg.trim() : null,
      })
      .returning();

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("Add family member error:", err);
    return NextResponse.json(
      { error: "Erro ao adicionar familiar." },
      { status: 400 }
    );
  }
}
