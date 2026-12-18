import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { players } from "@/db/schema";
import { getSessionPlayer } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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
    const { id } = await context.params;
    const body = await request.json();
    const updates: Partial<typeof players.$inferInsert> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      updates.name = body.name.trim();
    }
    if (body.fullName !== undefined) {
      updates.fullName =
        typeof body.fullName === "string" && body.fullName.trim()
          ? body.fullName.trim()
          : null;
    }
    if (typeof body.number === "number" && body.number > 0) {
      updates.number = body.number;
    }
    if (
      body.position === "GK" ||
      body.position === "DEF" ||
      body.position === "MID" ||
      body.position === "FWD"
    ) {
      updates.position = body.position;
    }
    if (body.memberType === "player" || body.memberType === "staff") {
      updates.memberType = body.memberType;
    }
    if (body.age !== undefined) {
      updates.age =
        body.age === null || body.age === ""
          ? null
          : Math.max(0, Number(body.age) || 0);
    }
    if (typeof body.isActive === "boolean") {
      updates.isActive = body.isActive;
    }
    if (typeof body.isAdmin === "boolean") {
      updates.isAdmin = body.isAdmin;
    }
    if (body.cpf !== undefined) {
      updates.cpf =
        typeof body.cpf === "string" && body.cpf.trim() ? body.cpf.trim() : null;
    }
    if (body.rg !== undefined) {
      updates.rg =
        typeof body.rg === "string" && body.rg.trim() ? body.rg.trim() : null;
    }

    const db = getDb();
    const [updated] = await db
      .update(players)
      .set(updates)
      .where(eq(players.id, id))
      .returning({ id: players.id });

    if (!updated) {
      return NextResponse.json(
        { error: "Membro não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Update player error:", err);
    return NextResponse.json(
      { error: "Erro ao atualizar membro." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  if (id === sessionPlayer.id) {
    return NextResponse.json(
      { error: "Você não pode remover sua própria conta." },
      { status: 400 }
    );
  }

  const db = getDb();
  const deleted = await db
    .delete(players)
    .where(eq(players.id, id))
    .returning({ id: players.id });

  if (deleted.length === 0) {
    return NextResponse.json(
      { error: "Membro não encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
