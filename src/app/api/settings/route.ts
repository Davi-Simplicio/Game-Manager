import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { teamSettings } from "@/db/schema";
import { getSessionPlayer } from "@/lib/auth";

export async function PATCH(request: Request) {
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

  try {
    const body = await request.json();
    const db = getDb();

    await db
      .insert(teamSettings)
      .values({ id: 1, teamName: "FC Pelada United", defaultPollOpensDaysBefore: 5 })
      .onConflictDoNothing();

    const updates: Partial<typeof teamSettings.$inferInsert> = {};
    if (typeof body.teamName === "string" && body.teamName.trim()) {
      updates.teamName = body.teamName.trim();
    }
    if (
      typeof body.defaultPollOpensDaysBefore === "number" &&
      body.defaultPollOpensDaysBefore >= 0
    ) {
      updates.defaultPollOpensDaysBefore = body.defaultPollOpensDaysBefore;
    }

    const [updated] = await db
      .update(teamSettings)
      .set(updates)
      .where(eq(teamSettings.id, 1))
      .returning();

    return NextResponse.json({
      teamName: updated.teamName,
      defaultPollOpensDaysBefore: updated.defaultPollOpensDaysBefore,
    });
  } catch (err) {
    console.error("Update settings error:", err);
    return NextResponse.json(
      { error: "Failed to update settings." },
      { status: 400 }
    );
  }
}
