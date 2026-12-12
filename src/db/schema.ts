import { integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const players = pgTable("players", {
  id: uuid("id").primaryKey(),
  points: integer("points").notNull().default(0),
  pulls: integer("pulls").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const cards = pgTable(
  "cards",
  {
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    placeKey: text("place_key").notNull(),
    count: integer("count").notNull().default(1),
    boost: integer("boost").notNull().default(0),
    firstAt: timestamp("first_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.playerId, t.placeKey] })],
);
