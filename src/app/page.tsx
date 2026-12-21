
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Agent = {
  id: string;
  name: string;
  skills: string[];
  capacity: number;
  used: number;
  remaining: number;
};

type RequestItem = {
  id: string;
  title: string;
  priority: 1 | 2 | 3;
  requiredSkill: string;
  effort: number;
  createdAt: string;
  assignedAgentId: string | null;
  unassignedReason: string | null;
};

type AssignmentResult = {
  success: boolean;
  assignedCount: number;
  unassignedCount: number;
  assigned: {
    requestId: string;
    agentId: string;
    reason: string | null;
  }[];
  unassignedReasons: {
    requestId: string;
    agentId: null;
    reason: string | null;
  }[];
};

const priorityLabels: Record<number, string> = {
  1: "Critical",
  2: "Normal",
  3: "Low",
};

export default function Dashboard() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("2");
  const [skill, setSkill] = useState("API");
  const [effort, setEffort] = useState("2");
  const [formError, setFormError] = useState("");

  const [assignmentResult, setAssignmentResult] =
    useState<AssignmentResult | null>(null);

  const fetchDashboard = useCallback(async () => {
    setError("");

    try {
      const [agentsResponse, requestsResponse] = await Promise.all([
        fetch("/api/agents"),
        fetch("/api/requests"),
      ]);

      if (!agentsResponse.ok || !requestsResponse.ok) {
        throw new Error("Failed to load dashboard data.");
      }

      const [agentsData, requestsData] = await Promise.all([
        agentsResponse.json(),
        requestsResponse.json(),
      ]);

      setAgents(agentsData);
      setRequests(requestsData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const agentMap = useMemo(
    () => new Map(agents.map((agent) => [agent.id, agent.name])),
    [agents]
  );

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const matchesPriority =
        priorityFilter === "all" ||
        request.priority === Number(priorityFilter);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "assigned" &&
          request.assignedAgentId !== null) ||
        (statusFilter === "unassigned" &&
          request.assignedAgentId === null);

      return matchesPriority && matchesStatus;
    });
  }, [requests, priorityFilter, statusFilter]);

  const assignedCount = requests.filter(
    (request) => request.assignedAgentId !== null
  ).length;

  const unassignedCount = requests.length - assignedCount;

  async function handleCreateRequest(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setFormError("");

    const trimmedTitle = title.trim();

    if (trimmedTitle.length < 3 || trimmedTitle.length > 120) {
      setFormError("Title must be between 3 and 120 characters.");
      return;
    }

    const effortValue = Number(effort);

    if (
      !Number.isInteger(effortValue) ||
      effortValue < 1 ||
      effortValue > 5
    ) {
      setFormError("Effort must be between 1 and 5.");
      return;
    }

    setActionLoading(true);

    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          priority: Number(priority),
          skill,
          effort: effortValue,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not create request.");
      }

      setTitle("");
      setPriority("2");
      setSkill("API");
      setEffort("2");

      await fetchDashboard();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Request creation failed."
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleRunAssignment() {
    setActionLoading(true);
    setError("");
    setAssignmentResult(null);

    try {
      const response = await fetch("/api/assignments/run", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Assignment failed.");
      }

      setAssignmentResult(data);
      await fetchDashboard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Assignment failed."
      );
    } finally {
      setActionLoading(false);
    }
  }



  if (loading) {
    return <main className="p-6 text-sm text-gray-600">Loading...</main>;
  }

  return (
    <main className="min-h-screen bg-white px-4 py-6 text-gray-800 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-8">

        {/* Header */}
        <header className="flex items-center justify-between border-b pb-4">
          <div>
            <h1 className="text-xl font-semibold">OpsFlow</h1>
            <p className="text-sm text-gray-500">
              Manage requests and agent assignments
            </p>
          </div>

          <button
            onClick={fetchDashboard}
            disabled={actionLoading}
            className="text-sm text-gray-600 underline disabled:opacity-50"
          >
            Refresh
          </button>
        </header>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        {/* Agents */}
        <section>
          <h2 className="mb-3 font-semibold">Agents</h2>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-left text-sm">
              <thead className="border-b text-gray-500">
                <tr>
                  <th className="py-2">Name</th>
                  <th>Skills</th>
                  <th>Capacity</th>
                  <th>Used</th>
                  <th>Available</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {agents.map((agent) => (
                  <tr key={agent.id}>
                    <td className="py-3">
                      {agent.name}
                      <span className="ml-2 text-xs text-gray-400">
                        {agent.id}
                      </span>
                    </td>
                    <td>{agent.skills.join(", ")}</td>
                    <td>{agent.capacity}</td>
                    <td>{agent.used}</td>
                    <td>{agent.remaining}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Create request */}
        <section>
          <h2 className="mb-3 font-semibold">New request</h2>

          <form
            onSubmit={handleCreateRequest}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Request title"
              minLength={3}
              maxLength={120}
              required
              className="rounded border px-3 py-2 text-sm lg:col-span-2"
            />

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="rounded border bg-white px-3 py-2 text-sm"
            >
              <option value="1">Critical</option>
              <option value="2">Normal</option>
              <option value="3">Low</option>
            </select>

            <select
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              className="rounded border bg-white px-3 py-2 text-sm"
            >
              <option value="API">API</option>
              <option value="UI">UI</option>
              <option value="Data">Data</option>
              <option value="Security">Security</option>
            </select>

            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                max="5"
                value={effort}
                onChange={(e) => setEffort(e.target.value)}
                required
                aria-label="Effort"
                className="w-20 rounded border px-3 py-2 text-sm"
              />

              <button
                type="submit"
                disabled={actionLoading}
                className="rounded bg-gray-900 px-4 py-2 text-sm text-white disabled:opacity-50"
              >
                {actionLoading ? "Saving..." : "Add"}
              </button>
            </div>
          </form>

          {formError && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {formError}
            </p>
          )}
        </section>

        {/* Assignment */}
        <section className="flex flex-wrap items-center justify-between gap-3 border-y py-4">
          <div>
            <h2 className="font-semibold">Assignment</h2>
            <p className="text-sm text-gray-500">
              {assignedCount} assigned · {unassignedCount} unassigned
            </p>
          </div>

          <button
            onClick={handleRunAssignment}
            disabled={
              actionLoading ||
              !requests.some((request) => request.assignedAgentId === null)
            }
            className="rounded bg-gray-900 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {actionLoading ? "Processing..." : "Run assignment"}
          </button>
        </section>

        {assignmentResult && (
          <p className="text-sm text-gray-600">
            Last run: {assignmentResult.assignedCount} assigned,{" "}
            {assignmentResult.unassignedCount} unassigned.
          </p>
        )}

        {/* Requests */}
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Request queue</h2>
              <p className="text-sm text-gray-500">
                {filteredRequests.length} of {requests.length} requests
              </p>
            </div>

            <div className="flex gap-2">
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filter priority"
                className="rounded border bg-white px-2 py-2 text-sm"
              >
                <option value="all">All priorities</option>
                <option value="1">Critical</option>
                <option value="2">Normal</option>
                <option value="3">Low</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter status"
                className="rounded border bg-white px-2 py-2 text-sm"
              >
                <option value="all">All statuses</option>
                <option value="assigned">Assigned</option>
                <option value="unassigned">Unassigned</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b text-gray-500">
                <tr>
                  <th className="py-3">Request</th>
                  <th>Priority</th>
                  <th>Skill</th>
                  <th>Effort</th>
                  <th>Agent</th>
                  <th>Status / Reason</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {filteredRequests.map((request) => {
                  const assigned = request.assignedAgentId !== null;

                  return (
                    <tr key={request.id}>
                      <td className="py-3">
                        <p>{request.title}</p>
                        <p className="text-xs text-gray-400">
                          {request.id}
                        </p>
                      </td>

                      <td>{priorityLabels[request.priority]}</td>
                      <td>{request.requiredSkill}</td>
                      <td>{request.effort}</td>
                      <td>
                        {assigned
                          ? agentMap.get(request.assignedAgentId!) ??
                            request.assignedAgentId
                          : "—"}
                      </td>
                      <td className="text-gray-500">
                        {assigned
                          ? "Assigned"
                          : request.unassignedReason === "no_matching_skill"
                            ? "No matching skill"
                            : request.unassignedReason === "no_capacity"
                              ? "No capacity"
                              : "Pending"}
                      </td>
                    </tr>
                  );
                })}

                {filteredRequests.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-gray-500">
                      No requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="border-t pt-4 text-xs text-gray-400">
          OpsFlow
        </footer>
      </div>
    </main>
  );
}
