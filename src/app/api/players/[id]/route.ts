import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { players } from "@/db/schema";
import { getSessionPlayer } from "@/lib/auth";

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
      { error: "Admin permission required." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  if (id === sessionPlayer.id) {
    return NextResponse.json(
      { error: "You cannot remove your own account." },
      { status: 400 }
    );
  }

  const db = getDb();
  const deleted = await db
    .delete(players)
    .where(eq(players.id, id))
    .returning({ id: players.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Player not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
