import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { familyMembers } from "@/db/schema";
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
      { error: "Permissão de administrador necessária." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const db = getDb();
  const deleted = await db
    .delete(familyMembers)
    .where(eq(familyMembers.id, id))
    .returning({ id: familyMembers.id });

  if (deleted.length === 0) {
    return NextResponse.json(
      { error: "Familiar não encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
