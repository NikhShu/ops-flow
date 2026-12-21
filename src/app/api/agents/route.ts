
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// export const runtime = "nodejs";

export async function GET() {
  try {
    const agents = db.prepare(`
      SELECT
        a.id,
        a.name,
        a.skills,
        a.capacity,
        COALESCE(SUM(
          CASE WHEN r.assigned_agent_id = a.id
          THEN r.effort ELSE 0 END
        ), 0) AS used
      FROM agents a
      LEFT JOIN requests r
        ON r.assigned_agent_id = a.id
      GROUP BY a.id
      ORDER BY a.id
    `).all() as Array<{
      id: string;
      name: string;
      skills: string;
      capacity: number;
      used: number;
    }>;

    return NextResponse.json(
      agents.map((agent) => ({
        id: agent.id,
        name: agent.name,
        skills: JSON.parse(agent.skills),
        capacity: agent.capacity,
        used: agent.used,
        remaining: agent.capacity - agent.used,
      }))
    );
  } catch (error) {
    console.error("GET agents failed:", error);

    return NextResponse.json(
      { error: "Failed to fetch agents" },
      { status: 500 }
    );
  }
}
