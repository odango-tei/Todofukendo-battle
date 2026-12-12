import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";
import { players } from "@/db/schema";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getPlayerId(): Promise<string> {
  const jar = await cookies();
  let id = jar.get("pid")?.value;
  if (!id || !UUID_RE.test(id)) id = randomUUID();
  await db.insert(players).values({ id }).onConflictDoNothing();
  jar.set("pid", id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365 * 5,
  });
  return id;
}
