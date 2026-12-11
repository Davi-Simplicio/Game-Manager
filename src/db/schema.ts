import {
  boolean,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const teamSettings = pgTable("team_settings", {
  id: integer("id").primaryKey().default(1),
  teamName: text("team_name").notNull().default("FC Pelada United"),
  defaultPollOpensDaysBefore: integer("default_poll_opens_days_before")
    .notNull()
    .default(5),
});

export const players = pgTable("players", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  number: integer("number").notNull().default(1),
  position: text("position").notNull().default("MID"),
  isAdmin: boolean("is_admin").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const games = pgTable("games", {
  id: text("id").primaryKey(),
  opponent: text("opponent").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  time: text("time").notNull().default("20:00"), // HH:mm
  location: text("location").notNull(),
  isHome: boolean("is_home").notNull().default(true),
  competition: text("competition").notNull().default("Friendly"),
  status: text("status").notNull().default("scheduled"), // scheduled | completed | cancelled
  pollOpensDaysBefore: integer("poll_opens_days_before").notNull().default(5),
  pollOverride: text("poll_override").notNull().default("auto"), // auto | open | closed
  teamScore: integer("team_score"),
  opponentScore: integer("opponent_score"),
  mvpId: text("mvp_id").references(() => players.id, { onDelete: "set null" }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const pollVotes = pgTable(
  "poll_votes",
  {
    gameId: text("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    playerId: text("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    status: text("status").notNull(), // yes | no | maybe
    note: text("note"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.gameId, table.playerId] })]
);

export const goals = pgTable("goals", {
  id: text("id").primaryKey(),
  gameId: text("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  scorerId: text("scorer_id")
    .notNull()
    .references(() => players.id, { onDelete: "cascade" }),
  assistId: text("assist_id").references(() => players.id, {
    onDelete: "set null",
  }),
  minute: integer("minute"),
  isPenalty: boolean("is_penalty").notNull().default(false),
});

export const cards = pgTable("cards", {
  id: text("id").primaryKey(),
  gameId: text("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  playerId: text("player_id")
    .notNull()
    .references(() => players.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // yellow | red
  minute: integer("minute"),
});
