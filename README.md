# OpsFlow — Request Assignment Dashboard
A simple request management tool that assigns incoming work to agents based on their skills, available capacity, and request priority.


## Features

- View agents, skills, and available capacity.
- Create requests with priority, required skill, and effort.
- Automatically assign requests to eligible agents.
- View assigned and unassigned requests.
- Filter requests by priority and assignment status.
- Persist requests and assignments using SQLite.

## Tech Stack

- Next.js (App Router)
- TypeScript
- React
- Tailwind CSS
- SQLite
- better-sqlite3
- Vitest

# Getting Started
## Requirements

- Node.js
- npm

# Installation

``` 
git clone https://github.com/NikhShu/ops-flow
cd ops-flow
npm install 
```

## Run locally
```
npm run dev
```
Open http://localhost:3000.

## Run tests
```
npm test
```
## Production build
```
npm run build
npm run start
```

# API Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/agents` | Returns agents and their capacity usage |
| GET | `/api/requests` | Returns all requests |
| POST | `/api/requests` | Creates a new request |
| POST | `/api/assignments/run` | Runs the assignment process |

# Create request example
```
{
  "title": "Implement authentication API",
  "priority": 1,
  "skill": "API",
  "effort": 2
}
```
Priority values: 1 (Critical), 2 (Normal), 3 (Low).

Supported skills: API, UI, Data, Security.

Effort must be an integer between 1 and 5.

# Data Model

## Agent

- id: Unique agent identifier
- name: Agent name
- skills: List of supported skills
- capacity: Maximum workload capacity

## Request

- id: Unique request identifier
- title: Request description
- priority: Request priority
- requiredSkill: Skill needed for the request
- effort: Workload required
- createdAt: Request creation timestamp
- assignedAgentId: Assigned agent ID, or null
- unassignedReason: Reason for remaining unassigned, or null

Data is stored in SQLite. Agent capacity usage is calculated from assigned requests.

## Assignment Algorithm

The assignment logic is implemented as a pure function in src/services/assignment.ts.

1. Select requests that are not already assigned.

2. Sort them by:

- Priority (highest priority first).
- Creation time (earliest first).
- Request ID (ascending) as a tie-breaker.

3. Find agents who have the required skill.

4. Exclude agents without enough remaining capacity.

5. Select the eligible agent with the highest remaining capacity after assignment.

6. If multiple agents have the same remaining capacity, select the lowest agent ID.

7. If no agent has the required skill, mark the request as no_matching_skill.

8. If a matching skill exists but no agent has enough capacity, mark it as no_capacity.

Already-assigned requests are not reassigned during subsequent runs.

# Screenshots / Demo

- Dashboard with agents.


![Dashboard](screenshots/Dashboard.png)

- Creating a new request.

![new request](screenshots/new-request.png)

- Running the assignment process.

![process](screenshots/Running-process.png)

- Assigned and unassigned requests with their reasons.

![requests reasons](screenshots/requests-reason.png)

## Incomplete Items

No known incomplete items.

# Time Spent 

## Development Timeline

| Phase | Activity | Time Spent |
|---|---|---:|
| 1–2 | Project setup and data modelling | 30 min |
| 3 | Database setup and seed data | 25 min |
| 5 | Assignment engine implementation | 45 min |
| 4 | API development | 35 min |
| 6 | Dashboard UI development | 50 min |
| 7 | Frontend and backend integration | 25 min |
| 8–9 | Testing and quality assurance | 40 min |
| 10 | Documentation and submission preparation | 50 min |
| | **Total** | **5 hours** |













## AI Usage Declaration
AI assistance was used during development for documentation.
