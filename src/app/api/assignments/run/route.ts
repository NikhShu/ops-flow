
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { runAssignment } from "@/services/assignment";
import type { Agent, Request } from "@/types";

export async function POST() {
  try {
    const agents = db.prepare(`
      SELECT id, name, skills, capacity
      FROM agents
    `).all() as {
      id: string;
      name: string;
      skills: string;
      capacity: number;
    }[];

    const requests = db.prepare(`
      SELECT
        id, title, priority, required_skill,
        effort, created_at, assigned_agent_id,
        unassigned_reason
      FROM requests
    `).all() as {
      id: string;
      title: string;
      priority: 1 | 2 | 3;
      required_skill: Agent["skills"][number];
      effort: number;
      created_at: string;
      assigned_agent_id: string | null;
      unassigned_reason: string | null;
    }[];

    const normalizedAgents: Agent[] = agents.map((a) => ({
      ...a,
      skills: JSON.parse(a.skills),
    }));

    const normalizedRequests: Request[] = requests.map((r) => ({
      id: r.id,
      title: r.title,
      priority: r.priority,
      requiredSkill: r.required_skill,
      effort: r.effort,
      createdAt: r.created_at,
      assignedAgentId: r.assigned_agent_id,
      unassignedReason: r.unassigned_reason as Request["unassignedReason"],
    }));

    // Run the pure assignment engine.
    const result = runAssignment(normalizedAgents, normalizedRequests);

    // Persist only proposed updates.
    const persist = db.transaction(() => {
      const updateRequest = db.prepare(`
        UPDATE requests
        SET assigned_agent_id = ?,
            unassigned_reason = ?
        WHERE id = ?
          AND assigned_agent_id IS NULL
      `);

      for (const update of result.updates) {
        updateRequest.run(
          update.assignedAgentId,
          update.unassignedReason,
          update.requestId
        );
      }
    });

    persist();

    // Preserve the existing API response structure.
    const assigned = result.updates
      .filter((u) => u.assignedAgentId !== null)
      .map((u) => ({
        requestId: u.requestId,
        agentId: u.assignedAgentId,
        reason: u.unassignedReason,
      }));

    const unassigned = result.updates
      .filter((u) => u.assignedAgentId === null)
      .map((u) => ({
        requestId: u.requestId,
        agentId: null,
        reason: u.unassignedReason,
      }));

    return NextResponse.json({
      success: true,
      assignedCount: result.summary.assignedCount,
      unassignedCount: result.summary.unassignedCount,
      assigned,
      unassignedRequestIds: unassigned.map((u) => u.requestId),
      unassignedReasons: unassigned,
      remainingCapacity: result.summary.remainingCapacity,
    });
  } catch (error) {
    console.error("Assignment run failed:", error);

    return NextResponse.json(
      { error: "Failed to run assignments" },
      { status: 500 }
    );
  }
}
