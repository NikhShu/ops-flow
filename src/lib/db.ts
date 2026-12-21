
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const databaseDirectory = path.join(process.cwd(), "database");

fs.mkdirSync(databaseDirectory, { recursive: true });

const databasePath = path.join(
  databaseDirectory,
  "ops-queue.db"
);

const globalForDatabase = globalThis as typeof globalThis & {
  opsQueueDb?: Database.Database;
};

export const db =
  globalForDatabase.opsQueueDb ??
  new Database(databasePath);

globalForDatabase.opsQueueDb = db;


import { readFileSync } from "node:fs";

// Seed agents
const agents = [
  {
    id: "A1",
    name: "Anika",
    skills: ["API", "UI"],
    capacity: 4,
  },
  {
    id: "A2",
    name: "Dev",
    skills: ["API", "Data"],
    capacity: 5,
  },
  {
    id: "A3",
    name: "Mira",
    skills: ["UI", "Data"],
    capacity: 3,
  },
];

// Seed requests
const requests = [
  { id: "R101", title: "Production API timeout", priority: 1, requiredSkill: "API", effort: 3 },
  { id: "R102", title: "Dashboard layout broken", priority: 2, requiredSkill: "UI", effort: 2 },
  { id: "R103", title: "Daily export failing", priority: 1, requiredSkill: "Data", effort: 2 },
  { id: "R104", title: "Add API filter", priority: 3, requiredSkill: "API", effort: 1 },
  { id: "R105", title: "Security review request", priority: 1, requiredSkill: "Security", effort: 1 },
  { id: "R106", title: "API retry handling", priority: 2, requiredSkill: "API", effort: 3 },
  { id: "R107", title: "Mobile navigation issue", priority: 2, requiredSkill: "UI", effort: 2 },
  { id: "R108", title: "Data cleanup", priority: 2, requiredSkill: "Data", effort: 3 },
  { id: "R109", title: "Export field mapping", priority: 3, requiredSkill: "Data", effort: 1 },
];

export function initDb() {
  const schema = readFileSync(
    path.join(process.cwd(), "src/lib/schema.sql"),
    "utf-8"
  );

  const initialize = db.transaction(() => {
    // Create tables
    db.exec(schema);

    // Insert agents without duplicating existing IDs
    const insertAgent = db.prepare(`
      INSERT OR IGNORE INTO agents
      (id, name, skills, capacity)
      VALUES (?, ?, ?, ?)
    `);

    for (const agent of agents) {
      insertAgent.run(
        agent.id,
        agent.name,
        JSON.stringify(agent.skills),
        agent.capacity
      );
    }

    // Insert requests without duplicating existing IDs
    const insertRequest = db.prepare(`
      INSERT OR IGNORE INTO requests
      (id, title, priority, required_skill, effort,
       created_at, assigned_agent_id, unassigned_reason)
      VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)
    `);

    for (const request of requests) {
      insertRequest.run(
        request.id,
        request.title,
        request.priority,
        request.requiredSkill,
        request.effort,
        new Date().toISOString()
      );
    }
  });

  initialize();
}
