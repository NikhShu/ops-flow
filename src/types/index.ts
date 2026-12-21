export type Skill = 'API' | 'UI' | 'Data' | 'Security';

export type Priority = 1 | 2 | 3;

export type UnassignedReason = 'no_matching_skill' | 'no_capacity' | null;

export interface Agent {
  id: string;
  name: string;
  skills: Skill[];
  capacity: number;
}

export interface Request {
  id: string;
  title: string;
  priority: Priority;
  requiredSkill: Skill;
  effort: number;
  createdAt: string;
  assignedAgentId: string | null;
  unassignedReason: UnassignedReason;
}

// Data accepted from the client when creating a request.
export interface CreateRequestDTO {
  title: string;
  priority: Priority;
  requiredSkill: Skill;
  effort: number;
}

// Result returned by the assignment endpoint.
export interface AssignmentSummaryDTO {
  assignedCount: number;
  unassignedRequestIds: string[];
}