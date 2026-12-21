
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// export const runtime = "nodejs";

export async function GET() {
  try {
    const requests = db.prepare(`
      SELECT
        id,
        title,
        priority,
        required_skill,
        effort,
        created_at,
        assigned_agent_id,
        unassigned_reason
      FROM requests
      ORDER BY priority ASC, created_at ASC, id ASC
    `).all();

    return NextResponse.json(
      requests.map((row: any) => ({
        id: row.id,
        title: row.title,
        priority: row.priority,
        requiredSkill: row.required_skill,
        effort: row.effort,
        createdAt: row.created_at,
        assignedAgentId: row.assigned_agent_id,
        unassignedReason: row.unassigned_reason,
      }))
    );
  } catch (error) {
    console.error("GET requests failed:", error);

    return NextResponse.json(
      { error: "Failed to fetch requests" },
      { status: 500 }
    );
  }
}


import { randomUUID } from "node:crypto";

const validSkills = {
  api: "API",
  ui: "UI",
  data: "Data",
  security: "Security",
} as const;

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate title
    if (typeof body.title !== "string") {
      return NextResponse.json(
        { error: "Title must be a string" },
        { status: 400 }
      );
    }

    const title = body.title.trim();

    if (title.length < 3 || title.length > 120) {
      return NextResponse.json(
        { error: "Title must be between 3 and 120 characters" },
        { status: 400 }
      );
    }

    // Validate priority
    if (![1, 2, 3].includes(body.priority)) {
      return NextResponse.json(
        { error: "Priority must be 1, 2, or 3" },
        { status: 400 }
      );
    }

    // Validate and normalize skill
    const skillInput =
      typeof body.requiredSkill === "string"
        ? body.requiredSkill.toLowerCase().trim()
        : typeof body.skill === "string"
          ? body.skill.toLowerCase().trim()
          : "";

    if (!(skillInput in validSkills)) {
      return NextResponse.json(
        { error: "Skill must be API, UI, Data, or Security" },
        { status: 400 }
      );
    }

    const requiredSkill =
      validSkills[skillInput as keyof typeof validSkills];

    // Accept either effort or effortPoints
    const effort =
      body.effort ?? body.effortPoints;

    if (
      !Number.isInteger(effort) ||
      effort < 1 ||
      effort > 5
    ) {
      return NextResponse.json(
        { error: "Effort must be an integer between 1 and 5" },
        { status: 400 }
      );
    }

    // Server-generated fields
    const id = `R${Date.now().toString(36)}${randomUUID().slice(0, 8)}`;
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO requests (
        id,
        title,
        priority,
        required_skill,
        effort,
        created_at,
        assigned_agent_id,
        unassigned_reason
      )
      VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)
    `).run(
      id,
      title,
      body.priority,
      requiredSkill,
      effort,
      createdAt
    );

    return NextResponse.json(
      {
        id,
        title,
        priority: body.priority,
        requiredSkill,
        effort,
        createdAt,
        assignedAgentId: null,
        unassignedReason: null,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST request failed:", error);

    return NextResponse.json(
      { error: "Invalid JSON or failed to create request" },
      { status: 400 }
    );
  }
}
