import type { Agent, Request } from "@/types";

export interface AssignmentUpdate {
  requestId: string;
  assignedAgentId: string | null;
  unassignedReason: "no_matching_skill" | "no_capacity" | null;
}

export interface AssignmentResult {
  updates: AssignmentUpdate[];
  summary: {
    assignedCount: number;
    unassignedCount: number;
    remainingCapacity: Record<string, number>;
  };
}

export function runAssignment(
  agents: Agent[],
  requests: Request[]
): AssignmentResult {
  // Start with each agent's full capacity.
  const remainingCapacity = new Map<string, number>(
    agents.map((agent) => [agent.id, agent.capacity])
  );

  // Account for requests that are already assigned.
  for (const request of requests) {
    if (request.assignedAgentId !== null) {
      const current = remainingCapacity.get(request.assignedAgentId);

      if (current !== undefined) {
        remainingCapacity.set(
          request.assignedAgentId,
          current - request.effort
        );
      }
    }
  }

  // Only process requests that have not already been assigned.
  const pendingRequests = requests
    .filter((request) => request.assignedAgentId === null)
    .sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }

      if (a.createdAt !== b.createdAt) {
        return a.createdAt < b.createdAt ? -1 : 1;
      }

      if (a.id !== b.id) {
        return a.id < b.id ? -1 : 1;
      }

      return 0;
    });

  const updates: AssignmentUpdate[] = [];

  for (const request of pendingRequests) {
    // First check whether any agent has the required skill.
    const matchingAgents = agents.filter((agent) =>
      agent.skills.includes(request.requiredSkill)
    );

    if (matchingAgents.length === 0) {
      updates.push({
        requestId: request.id,
        assignedAgentId: null,
        unassignedReason: "no_matching_skill",
      });
      continue;
    }

    // Keep only agents who have enough remaining capacity.
    const eligibleAgents = matchingAgents
      .filter(
        (agent) =>
          (remainingCapacity.get(agent.id) ?? 0) >= request.effort
      )
      .sort((a, b) => {
        const remainingA = remainingCapacity.get(a.id) ?? 0;
        const remainingB = remainingCapacity.get(b.id) ?? 0;

        // Highest capacity after assignment wins.
        const afterAssignmentA = remainingA - request.effort;
        const afterAssignmentB = remainingB - request.effort;

        if (afterAssignmentA !== afterAssignmentB) {
          return afterAssignmentB - afterAssignmentA;
        }

        // Tie-break using the lowest agent ID.
        if (a.id === b.id) return 0;
        return a.id < b.id ? -1 : 1;
      });

    if (eligibleAgents.length === 0) {
      updates.push({
        requestId: request.id,
        assignedAgentId: null,
        unassignedReason: "no_capacity",
      });
      continue;
    }

    const selectedAgent = eligibleAgents[0];
    const currentCapacity = remainingCapacity.get(selectedAgent.id)!;

    // Reserve capacity immediately so later requests see the updated value.
    remainingCapacity.set(
      selectedAgent.id,
      currentCapacity - request.effort
    );

    updates.push({
      requestId: request.id,
      assignedAgentId: selectedAgent.id,
      unassignedReason: null,
    });
  }

  const assignedCount = updates.filter(
    (update) => update.assignedAgentId !== null
  ).length;

  const unassignedCount = updates.length - assignedCount;

  return {
    updates,
    summary: {
      assignedCount,
      unassignedCount,
      remainingCapacity: Object.fromEntries(remainingCapacity),
    },
  };
}