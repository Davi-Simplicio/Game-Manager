import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import XLSX from "xlsx";

// Load .env.local if present (Node 20.12+/22+/26+ native support)
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envPath);
}

const DRY_RUN = process.argv.includes("--dry-run");
const EXCEL_PATH = path.join(process.cwd(), "RELAÇÃO JOGADORES E FAMÍLIA.xlsx");

function slugify(str) {
  return String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function excelSerialToYMD(serial) {
  const epoch = new Date(Date.UTC(1899, 11, 30));
  const d = new Date(epoch.getTime() + Math.round(serial) * 86400000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function cellVal(sheet, rowIndex0, colIndex0) {
  const addr = XLSX.utils.encode_cell({ r: rowIndex0, c: colIndex0 });
  return sheet[addr]?.v;
}

function parseSeasonSheet(sheet, sheetLabel) {
  const range = XLSX.utils.decode_range(sheet["!ref"] || "A1:A1");
  const members = new Map();
  const matches = [];

  // 1. Discover match columns from Row 1 (index 0)
  const matchCols = [];
  for (let c = 3; c <= range.e.c; c++) {
    const v = cellVal(sheet, 0, c);
    if (typeof v === "number" && v > 40000 && v < 60000) {
      matchCols.push({ col: c, date: excelSerialToYMD(v) });
    }
  }

  // 2. Discover player rows, RESERVA row, staff rows, and result rows
  let reservaRow = -1;
  let kiferroScoreRow = -1;
  let opponentScoreRow = -1;
  let staffSection = false;
  const memberRows = [];

  for (let r = 1; r <= range.e.r; r++) {
    const colA = String(cellVal(sheet, r, 0) ?? "").trim().toUpperCase();
    const colB = String(cellVal(sheet, r, 1) ?? "").trim();
    const colBUpper = colB.toUpperCase();

    if (colBUpper === "RESERVA") {
      reservaRow = r;
      continue;
    }
    if (colA === "MÉDIA IDADE" && String(cellVal(sheet, r, 3) ?? "").includes("COMISSÃO")) {
      staffSection = true;
      continue;
    }
    if (colBUpper === "PRESENÇA COM. TÉC.") {
      staffSection = false;
      continue;
    }
    if (colBUpper === "KIFERRO") {
      kiferroScoreRow = r;
      continue;
    }
    if (colBUpper === "ADVERSÁRIO") {
      opponentScoreRow = r;
      continue;
    }

    // Skip summary rows
    if (
      !colB ||
      [
        "GOLS",
        "PRESENÇA JOGADORES",
        "PORCET. PRESENÇA",
        "FALTAS",
        "PRESENÇAS",
        "PERC. PRES.",
        "FINAL",
      ].includes(colBUpper)
    ) {
      continue;
    }

    const isPlayerRow = r >= 1 && r < (reservaRow === -1 ? 25 : reservaRow);
    if (isPlayerRow || staffSection) {
      const ageRaw = cellVal(sheet, r, 2);
      const age =
        typeof ageRaw === "number" && ageRaw > 15 && ageRaw < 95
          ? Math.round(ageRaw)
          : undefined;
      const memberType = staffSection ? "staff" : "player";
      const id = `p-kiferro-${slugify(colB)}`;
      members.set(id, { id, name: colB, age, memberType });
      memberRows.push({ row: r, id, name: colB, memberType });
    }
  }

  // 3. Extract each match
  for (const mc of matchCols) {
    const teamScore =
      kiferroScoreRow >= 0 ? cellVal(sheet, kiferroScoreRow, mc.col) : undefined;
    const opponentScore =
      opponentScoreRow >= 0
        ? cellVal(sheet, opponentScoreRow, mc.col)
        : undefined;

    // Skip cancelled/empty dates where no one attended and opponentScore is empty
    const attendance = {};
    const goals = [];
    let anyAttendance = false;

    for (const mr of memberRows) {
      const rawAtt = String(cellVal(sheet, mr.row, mc.col) ?? "")
        .trim()
        .toUpperCase();
      if (rawAtt === "P" || rawAtt === "F" || rawAtt === "X") {
        attendance[mr.id] = rawAtt;
        if (rawAtt === "P") anyAttendance = true;
      }

      if (mr.memberType === "player") {
        const gCount = Number(cellVal(sheet, mr.row, mc.col + 1) ?? 0);
        if (Number.isFinite(gCount) && gCount > 0) {
          for (let i = 0; i < gCount; i++) {
            goals.push({
              id: `g-${mc.date}-${mr.id}-${i + 1}`,
              scorerId: mr.id,
              isGuest: false,
              guestName: null,
            });
          }
        }
      }
    }

    if (reservaRow >= 0) {
      const resGoals = Number(cellVal(sheet, reservaRow, mc.col + 1) ?? 0);
      if (Number.isFinite(resGoals) && resGoals > 0) {
        for (let i = 0; i < resGoals; i++) {
          goals.push({
            id: `g-${mc.date}-reserva-${i + 1}`,
            scorerId: null,
            isGuest: true,
            guestName: "Reserva",
          });
        }
      }
    }

    if (!anyAttendance && opponentScore === undefined) continue;

    matches.push({
      id: `g-kiferro-${mc.date}`,
      date: mc.date,
      time: "15:00",
      opponent: "Adversário",
      location: "Campo Sede",
      competition: `Temporada ${mc.date.slice(0, 4)}`,
      status: "completed",
      teamScore: Number(teamScore ?? goals.length),
      opponentScore: Number(opponentScore ?? 0),
      attendance,
      goals,
      seasonLabel: sheetLabel,
    });
  }

  return { members, matches };
}

// Mapping from Planilha1 full names to KIFERRO member nicknames + family links
const PLANILHA1_LINKS = [
  { match: "IVANIR LOMBARDI", nickname: "LOMBARDI", isMember: true },
  { match: "ROGERIO ROTERS", nickname: "ROTI", isMember: true },
  { match: "ANDREZA CARLA", nickname: "ROTI", isMember: false, rel: "Esposa" },
  { match: "ALTEVIR SIMPLICIO", nickname: "ALTEVIR", isMember: true },
  { match: "LAURITA LAITOLD", nickname: "ALTEVIR", isMember: false, rel: "Esposa" },
  { match: "GILMAR DA ROSA", nickname: "GIMAR", isMember: true },
  { match: "PATRICIA BAADER", nickname: "GIMAR", isMember: false, rel: "Esposa" },
  { match: "CESAR LEONARDO", nickname: "CESAR", isMember: true },
  { match: "ELIAS RICARDO", nickname: "ELIAS", isMember: true },
  { match: "KATHALEEN PAUL", nickname: "ELIAS", isMember: false, rel: "Esposa" },
  { match: "MANUEL MADRUGA", nickname: "MANECA", isMember: true },
  { match: "MAICON J MACHADO", nickname: "MAICON", isMember: true },
  { match: "CÁTIA", nickname: "MAICON", isMember: false, rel: "Esposa" },
  { match: "VANDERLEI GOMES", nickname: "VANDINHO", isMember: true },
  { match: "JULIANE WENNDORFF", nickname: "VANDINHO", isMember: false, rel: "Esposa" },
  { match: "LEANDRO BUENO", nickname: "LEANDRO", isMember: true },
  { match: "TAILINE RUBIN", nickname: "LEANDRO", isMember: false, rel: "Esposa" },
  { match: "EDUARDA STEFANI", nickname: "LEANDRO", isMember: false, rel: "Filha" },
  { match: "MANUELA BUENO", nickname: "LEANDRO", isMember: false, rel: "Filha" },
];

function parsePlanilha1(sheet) {
  const memberDocs = new Map();
  const familyList = [];
  const range = XLSX.utils.decode_range(sheet["!ref"] || "A1:C1");

  for (let r = 0; r <= range.e.r; r++) {
    const fullName = String(cellVal(sheet, r, 0) ?? "").trim();
    const cpf = String(cellVal(sheet, r, 1) ?? "").trim() || null;
    const rg = String(cellVal(sheet, r, 2) ?? "").trim() || null;
    if (!fullName) continue;

    const upper = fullName.toUpperCase();
    const rule = PLANILHA1_LINKS.find((item) => upper.includes(item.match));
    if (!rule) continue;

    const playerId = `p-kiferro-${slugify(rule.nickname)}`;
    if (rule.isMember) {
      memberDocs.set(playerId, { fullName, cpf, rg });
    } else {
      familyList.push({
        id: `fam-kiferro-${slugify(fullName)}`,
        playerId,
        name: fullName,
        relationship: rule.rel || "Familiar",
        cpf,
        rg,
      });
    }
  }

  return { memberDocs, familyList };
}

async function main() {
  if (!fs.existsSync(EXCEL_PATH)) {
    console.error(`Arquivo não encontrado: ${EXCEL_PATH}`);
    process.exit(1);
  }

  const wb = XLSX.readFile(EXCEL_PATH);
  const sheet2024 = wb.Sheets["LISTA PRESENÇA E JOGOS"];
  const sheet2025 = wb.Sheets["LISTA PRESENÇA E JOGOS  2025"];
  const sheetPlanilha1 = wb.Sheets["Planilha1"];

  const data2024 = sheet2024
    ? parseSeasonSheet(sheet2024, "2024")
    : { members: new Map(), matches: [] };
  const data2025 = sheet2025
    ? parseSeasonSheet(sheet2025, "2025")
    : { members: new Map(), matches: [] };
  const planilha1 = sheetPlanilha1
    ? parsePlanilha1(sheetPlanilha1)
    : { memberDocs: new Map(), familyList: [] };

  // Merge members (2025 takes precedence for latest age & active status)
  const allMembers = new Map();
  for (const [id, m] of data2024.members) {
    allMembers.set(id, {
      ...m,
      isActive: data2025.members.has(id),
    });
  }
  for (const [id, m] of data2025.members) {
    const prev = allMembers.get(id);
    allMembers.set(id, {
      ...prev,
      ...m,
      age: m.age ?? prev?.age,
      isActive: true,
    });
  }

  const allMatches = [...data2024.matches, ...data2025.matches];
  const totalGoals = allMatches.reduce((acc, m) => acc + m.goals.length, 0);
  const totalGuestGoals = allMatches.reduce(
    (acc, m) => acc + m.goals.filter((g) => g.isGuest).length,
    0
  );

  console.log("=== Resumo da Importação KIFERRO ===");
  console.log(
    `Membros: ${allMembers.size} (${
      [...allMembers.values()].filter((m) => m.memberType === "player").length
    } jogadores, ${
      [...allMembers.values()].filter((m) => m.memberType === "staff").length
    } comissão técnica)`
  );
  console.log(
    `Jogos: ${allMatches.length} (2024: ${data2024.matches.length}, 2025: ${data2025.matches.length})`
  );
  console.log(`Gols: ${totalGoals} (incluindo ${totalGuestGoals} de Reserva)`);
  console.log(
    `Documentos vinculados (Planilha1): ${planilha1.memberDocs.size} membros, ${planilha1.familyList.length} familiares`
  );

  if (DRY_RUN) {
    console.log("\n[--dry-run] Nenhuma alteração foi enviada ao banco.");
    return;
  }

  if (!process.env.DATABASE_URL) {
    console.error(
      "\nDATABASE_URL não definida. Configure .env.local e execute novamente."
    );
    process.exit(1);
  }

  const sql = neon(process.env.DATABASE_URL);

  // 1. Upsert team settings
  await sql`
    INSERT INTO team_settings (id, team_name, default_poll_opens_days_before)
    VALUES (1, 'KIFERRO', 5)
    ON CONFLICT (id) DO UPDATE SET team_name = EXCLUDED.team_name
  `;

  // 2. Upsert players & staff
  let jersey = 1;
  for (const m of allMembers.values()) {
    const doc = planilha1.memberDocs.get(m.id);
    const num = m.memberType === "staff" ? 99 : jersey++;
    await sql`
      INSERT INTO players (id, name, full_name, number, position, member_type, age, is_active, is_admin, cpf, rg)
      VALUES (${m.id}, ${m.name}, ${doc?.fullName ?? null}, ${num}, 'MID', ${m.memberType}, ${m.age ?? null}, ${m.isActive}, false, ${doc?.cpf ?? null}, ${doc?.rg ?? null})
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        full_name = COALESCE(EXCLUDED.full_name, players.full_name),
        member_type = EXCLUDED.member_type,
        age = COALESCE(EXCLUDED.age, players.age),
        is_active = EXCLUDED.is_active,
        cpf = COALESCE(EXCLUDED.cpf, players.cpf),
        rg = COALESCE(EXCLUDED.rg, players.rg)
    `;
  }

  // 3. Upsert family members
  for (const f of planilha1.familyList) {
    if (!allMembers.has(f.playerId)) continue;
    await sql`
      INSERT INTO family_members (id, player_id, name, relationship, cpf, rg)
      VALUES (${f.id}, ${f.playerId}, ${f.name}, ${f.relationship}, ${f.cpf}, ${f.rg})
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        relationship = EXCLUDED.relationship,
        cpf = EXCLUDED.cpf,
        rg = EXCLUDED.rg
    `;
  }

  // 4. Upsert games, official attendance, and goals
  for (const g of allMatches) {
    await sql`
      INSERT INTO games (id, opponent, date, time, location, is_home, competition, status, poll_opens_days_before, poll_override, team_score, opponent_score)
      VALUES (${g.id}, ${g.opponent}, ${g.date}, ${g.time}, ${g.location}, true, ${g.competition}, 'completed', 5, 'closed', ${g.teamScore}, ${g.opponentScore})
      ON CONFLICT (id) DO UPDATE SET
        team_score = EXCLUDED.team_score,
        opponent_score = EXCLUDED.opponent_score,
        status = 'completed'
    `;

    for (const [playerId, status] of Object.entries(g.attendance)) {
      await sql`
        INSERT INTO match_attendance (game_id, player_id, status)
        VALUES (${g.id}, ${playerId}, ${status})
        ON CONFLICT (game_id, player_id) DO UPDATE SET status = EXCLUDED.status
      `;
    }

    await sql`DELETE FROM goals WHERE game_id = ${g.id}`;
    for (const goal of g.goals) {
      await sql`
        INSERT INTO goals (id, game_id, scorer_id, is_guest, guest_name, is_penalty)
        VALUES (${goal.id}, ${g.id}, ${goal.scorerId}, ${goal.isGuest}, ${goal.guestName}, false)
        ON CONFLICT (id) DO NOTHING
      `;
    }
  }

  console.log("\nImportação concluída com sucesso no Neon PostgreSQL!");
}

main().catch((err) => {
  console.error("Erro na importação:", err);
  process.exit(1);
});
