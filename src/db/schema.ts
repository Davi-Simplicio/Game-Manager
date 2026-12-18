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
  teamName: text("team_name").notNull().default("KIFERRO"),
  defaultPollOpensDaysBefore: integer("default_poll_opens_days_before")
    .notNull()
    .default(5),
});

export const players = pgTable("players", {
  id: text("id").primaryKey(),
  name: text("name").notNull(), // Apelido / nome no time
  fullName: text("full_name"), // Nome completo (Planilha1)
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  number: integer("number").notNull().default(1),
  position: text("position").notNull().default("MID"), // GK | DEF | MID | FWD
  memberType: text("member_type").notNull().default("player"), // player | staff
  age: integer("age"),
  isActive: boolean("is_active").notNull().default(true),
  isAdmin: boolean("is_admin").notNull().default(false),
  cpf: text("cpf"),
  rg: text("rg"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const familyMembers = pgTable("family_members", {
  id: text("id").primaryKey(),
  playerId: text("player_id")
    .notNull()
    .references(() => players.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  relationship: text("relationship"),
  cpf: text("cpf"),
  rg: text("rg"),
});

export const games = pgTable("games", {
  id: text("id").primaryKey(),
  opponent: text("opponent").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  time: text("time").notNull().default("15:00"), // HH:mm
  location: text("location").notNull(),
  isHome: boolean("is_home").notNull().default(true),
  competition: text("competition").notNull().default("Amistoso"),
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

export const matchAttendance = pgTable(
  "match_attendance",
  {
    gameId: text("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    playerId: text("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    status: text("status").notNull(), // P | F | X
  },
  (table) => [primaryKey({ columns: [table.gameId, table.playerId] })]
);

export const goals = pgTable("goals", {
  id: text("id").primaryKey(),
  gameId: text("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  scorerId: text("scorer_id").references(() => players.id, {
    onDelete: "set null",
  }),
  isGuest: boolean("is_guest").notNull().default(false),
  guestName: text("guest_name"),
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
