# WSJF Voting App — Product Requirements

## 1. Project Overview

A real-time web application to facilitate collaborative project prioritization. Stakeholders (Participants) vote on qualitative metrics, while the system calculates the mathematical WSJF score to rank the backlog objectively.

### The WSJF Formula

Based on the standard SAFe model:

```
WSJF = (User-Business Value + Time Criticality + Risk Reduction/Opp. Enablement) / Job Size
```

---

## 2. Technical Stack

| Layer | Technology |
|---|---|
| **Backend** | FastAPI (Python) |
| **Frontend** | React (TypeScript) |
| **Real-time** | WebSockets (FastAPI WebSocket + native browser WebSocket) |
| **Database** | PostgreSQL via **Databricks Lakebase Provisioned** (managed PostgreSQL, `CU_1`) |
| **Auth (DB)** | Databricks OAuth token (refreshed every 50 min, 1-hour expiry) |

### 2.1 Lakebase Configuration

The PostgreSQL backend is a **Databricks Lakebase Provisioned** instance. Connection is established via the Databricks SDK — no static password is stored.

```python
# Environment variables required at runtime
LAKEBASE_INSTANCE_NAME=wsjf-voting-app       # Lakebase instance name
LAKEBASE_DATABASE_NAME=wsjf                  # PostgreSQL database
DATABRICKS_HOST=https://<workspace>.azuredatabricks.net
DATABRICKS_TOKEN=<pat-or-oauth>              # For local dev; M2M OAuth in prod
```

**Token refresh**: Tokens expire after 1 hour. The FastAPI app must run a background task to refresh the SQLAlchemy engine credential every 50 minutes using:

```python
w.database.generate_database_credential(
    request_id=str(uuid.uuid4()),
    instance_names=[LAKEBASE_INSTANCE_NAME]
)
```

**Provisioning** (one-time, via Databricks CLI):
```bash
databricks database create-database-instance \
    --name wsjf-voting-app \
    --capacity CU_1
```

---

## 3. Sample Project Backlog

The following 12 projects are pre-loaded as seed data. They represent a realistic enterprise backlog for a fictional B2B SaaS company ("Orbis Platform").

| # | Title | Description |
|---|---|---|
| 1 | **SSO / SAML Integration** | Allow enterprise customers to authenticate via their own identity provider (Okta, Azure AD). Removes the #1 blocker for 6 enterprise prospects. |
| 2 | **Real-Time Dashboard Refresh** | Replace polling-based dashboard updates with WebSocket push. Reduces perceived latency from ~30s to <1s. |
| 3 | **Audit Log Export (CSV/PDF)** | Compliance teams need a downloadable audit trail. Mandatory for SOC 2 Type II renewal in Q3. |
| 4 | **Mobile Responsive Redesign** | Current UI breaks below 1024px. 38% of trial users report mobile issues as their reason for churning. |
| 5 | **Bulk Import via CSV** | Operations teams spend ~4h/week manually entering data. CSV import would eliminate this entirely. |
| 6 | **Role-Based Access Control (RBAC)** | Granular permissions (viewer / editor / admin) per workspace. Required by 4 enterprise contracts currently in legal review. |
| 7 | **API Rate Limiting & Usage Quotas** | Current API has no limits, causing occasional instability. Enables fair-use tiering for the new pricing model. |
| 8 | **AI-Assisted Summary Generation** | Use an LLM to auto-generate weekly project status summaries from activity logs. Differentiating feature for the Pro tier. |
| 9 | **Dark Mode** | Highly requested (370 upvotes on the feedback portal). Low dev effort, high user satisfaction impact. |
| 10 | **Multi-Currency Billing Support** | Expand to EU/APAC markets. Stripe multi-currency is 80% ready; needs frontend and reporting work. |
| 11 | **Offline Mode / Local Cache** | Allow read-only access when the user is offline. Especially valuable for field teams with poor connectivity. |
| 12 | **Dependency Tracking Between Projects** | Visualise upstream/downstream dependencies on the backlog. Requested by 3 enterprise customers as a contract condition. |

---

## 4. User Roles & Flow

### A. Game Master (GM)
- **Initialization**: Starts the session, selects the active project list.
- **Control**: "Next Project" button pushes state to all participants via WebSocket broadcast.
- **Visibility**: Sees live vote count (e.g. `7 / 10 voted`) before revealing results.
- **Finalization**: "Reveal & Calculate" shows per-metric averages and computed WSJF score, then advances to the next item.

### B. Participant
- **Registration**: Enters a display name to join the active session (no account required).
- **Voting**: Four inputs (sliders or button-sets, 1–10) for:
  - User / Business Value
  - Time Criticality
  - Risk Reduction / Opportunity Enablement
  - Job Size (developer effort)
- **Sync**: Screen automatically updates when the GM advances to the next project.

---

## 5. Functional Requirements

### 5.1 Real-Time Synchronisation
- The backend tracks a **"Current Active Project"** state per session.
- On GM "Next": backend broadcasts a WebSocket message to all connected clients with the new Project ID and details.
- On GM "Reveal": backend broadcasts aggregated averages and the calculated WSJF score.

### 5.2 Voting Interface
- **Anonymous voting**: individual votes are hidden from all clients until the GM triggers "Reveal."
- Metrics:
  - User/Business Value (1–10): relative value to the customer
  - Time Criticality (1–10): cost of delay
  - Risk Reduction / Opportunity Enablement (1–10): risk avoided or new market opened
  - Job Size (1–10): relative developer effort
- A participant may change their vote before the GM reveals.

### 5.3 Dashboard & Results
- **Live vote count**: shows `N / M voted` to the GM in real time.
- **Post-reveal averages**: arithmetic mean per metric, displayed to all.
- **WSJF score**: calculated from averages and displayed immediately on reveal.
- **Leaderboard**: summary table of all evaluated projects ranked by WSJF score (highest first), updated after each reveal.

---

## 6. API Data Models (FastAPI)

```python
class Project(BaseModel):
    id: int
    title: str
    description: str

class Vote(BaseModel):
    project_id: int
    user_id: str
    business_value: int       # 1–10
    time_criticality: int     # 1–10
    risk_reduction: int       # 1–10
    job_size: int             # 1–10

class SessionState(BaseModel):
    session_id: str
    current_project_id: int
    phase: Literal["voting", "revealed", "complete"]
    votes_cast: int
    total_participants: int

class ProjectResult(BaseModel):
    project: Project
    avg_business_value: float
    avg_time_criticality: float
    avg_risk_reduction: float
    avg_job_size: float
    wsjf_score: float         # (BV + TC + RR) / JS
```

---

## 7. Database Schema (PostgreSQL / Lakebase)

```sql
CREATE TABLE projects (
    id          SERIAL PRIMARY KEY,
    title       TEXT NOT NULL,
    description TEXT,
    created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE sessions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    current_project_id  INT REFERENCES projects(id),
    phase               TEXT NOT NULL DEFAULT 'voting', -- voting | revealed | complete
    created_at          TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE participants (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id  UUID REFERENCES sessions(id),
    display_name TEXT NOT NULL,
    role        TEXT NOT NULL DEFAULT 'participant', -- participant | gm
    joined_at   TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE votes (
    id                  SERIAL PRIMARY KEY,
    session_id          UUID REFERENCES sessions(id),
    project_id          INT REFERENCES projects(id),
    participant_id      UUID REFERENCES participants(id),
    business_value      SMALLINT NOT NULL CHECK (business_value BETWEEN 1 AND 10),
    time_criticality    SMALLINT NOT NULL CHECK (time_criticality BETWEEN 1 AND 10),
    risk_reduction      SMALLINT NOT NULL CHECK (risk_reduction BETWEEN 1 AND 10),
    job_size            SMALLINT NOT NULL CHECK (job_size BETWEEN 1 AND 10),
    submitted_at        TIMESTAMPTZ DEFAULT now(),
    UNIQUE (session_id, project_id, participant_id)
);
```

---

## 8. UI/UX Requirements (Swiss Style)

- **Typography**: Bold Helvetica headers, high contrast (`#1A1A1A` on white), tight letter-spacing (`-0.02em`).
- **Color**: Swiss red (`#E60005`) for all primary CTAs and the GM console button.
- **Layout**: "Focus Mode" — current project occupies the full viewport during voting; all other UI fades to the background.
- **Grid**: Swiss 12-column grid for the leaderboard dashboard, making dense WSJF data easy to scan.
- **Corners**: Sharp — `border-radius: 0` throughout (as per Swiss style guide).
- **GM Console**: Floating red action button (`btn-primary`) — "Reveal & Calculate" / "Next Project." Anchored bottom-right.
- **Animation**: `fade-in` transition when the GM advances to a new project.

---

## 9. Real-Time Architecture

### 9.1 Session Join Flow

1. GM creates a session → receives a **4-digit room code** (e.g. `#4821`) and a **GM token** (UUID).
2. GM shares the code with the room verbally or on screen.
3. Participants navigate to `/join`, enter the code + a display name → WebSocket connection established.
4. No accounts or passwords required for participants.
5. The GM token is stored in the GM's `sessionStorage` and sent as a query param (`?role=gm&token=<uuid>`). It is the only thing that gates GM-only actions.

### 9.2 Server-Side Connection Registry

The backend holds a singleton **`ConnectionManager`** that maps every active WebSocket to its session and role:

```
sessions: { session_id → { client_id → WebSocket } }
roles:    { client_id → "gm" | "participant" }
```

All clients in a session share one WebSocket endpoint: `ws://.../ws/{session_id}?role=&name=`.
On connect, the server immediately sends the current session state so late joiners are always in sync.

### 9.3 Message Protocol

All messages are JSON. Direction: `C→S` = client to server, `S→C` = server to client.

| Type | Direction | Sender | Description |
|---|---|---|---|
| `session_state` | S→C | Server | Sent on connect — full current state (project, phase, etc.) |
| `project_changed` | S→C (broadcast) | Server | GM clicked "Next" — all clients flip to new project |
| `results_revealed` | S→C (broadcast) | Server | GM clicked "Reveal" — all clients see averages + WSJF score |
| `vote_count` | S→C (GM only) | Server | Live tally update, e.g. `{ cast: 7, total: 10 }` |
| `participant_left` | S→C (broadcast) | Server | Participant disconnected — updated count |
| `next_project` | C→S | GM | Advance to next project in the list |
| `reveal` | C→S | GM | Trigger results reveal for current project |
| `vote` | C→S | Participant | Submit vote `{ business_value, time_criticality, risk_reduction, job_size }` |

### 9.4 Session State Machine

```
WAITING ──(GM: next_project)──► VOTING ──(GM: reveal)──► REVEALED
                                   ▲                          │
                                   └──────(GM: next_project)──┘
                                                              │
                                             (no more projects)
                                                              ▼
                                                          COMPLETE
```

- **WAITING**: session created, waiting for participants to join.
- **VOTING**: a project is active, participants can submit/change their vote. Individual votes are hidden from all clients.
- **REVEALED**: GM triggered reveal. Averages and WSJF score are broadcast to everyone. Voting is locked.
- **COMPLETE**: all projects have been evaluated. Leaderboard is shown.

### 9.5 Broadcast Logic

```
GM clicks "Next"
    │
    ▼
Server advances session state
    │
    └──► ConnectionManager.broadcast(session_id, { type: "project_changed", project, phase })
              │
    ┌─────────┼─────────┐
    ▼         ▼         ▼
Client A  Client B  Client C   ← all screens update simultaneously, vote panel resets

GM clicks "Reveal"
    │
    ▼
Server calculates avg(business_value), avg(time_criticality), avg(risk_reduction), avg(job_size)
Server calculates WSJF = (BV + TC + RR) / JS
    │
    └──► ConnectionManager.broadcast(session_id, { type: "results_revealed", averages, wsjf_score })
```

Vote counts (`vote_count`) are sent **only to the GM** so participants cannot infer how others voted before the reveal.

### 9.6 React Client Hook

A single `useSession` hook manages the WebSocket lifecycle in the frontend:

```typescript
const { session, currentProject, results, voteCount, sendVote, nextProject, reveal }
  = useSession(sessionId, role, displayName)
```

- `currentProject` updates automatically when the server broadcasts `project_changed`.
- `results` updates automatically on `results_revealed`.
- `voteCount` is only populated for the GM role.
- `sendVote`, `nextProject`, `reveal` are typed action senders — components never touch the WebSocket directly.

---

## 10. Development Phases

| Phase | Scope |
|---|---|
| **Phase 1** | FastAPI project scaffold: WebSocket manager, GM vs. Participant connection handling, session state machine |
| **Phase 2** | React voting UI: Swiss-styled slider components, WebSocket client, live vote count display |
| **Phase 3** | Averaging logic, WSJF calculation, leaderboard dashboard |
| **Phase 3.5** | Discussion Round: GM opens post-voting discussion board; projects shown in WSJF order with drag-to-reorder; live reorder broadcasts to all participants |
| **Phase 4** | Lakebase provisioning, SQLAlchemy integration with OAuth token refresh, vote persistence |
| **Phase 5** | Databricks App deployment, end-to-end testing |

---

## 11. Discussion Round (Phase 3.5)

After all projects have been scored, the Game Master can open a **Discussion Round**. This is a collaborative, real-time prioritisation board where the team reviews and finalises the order before committing.

### 11.1 Flow

1. When all projects are scored (`phase === "complete"`), the GM console shows an **"Open Discussion Round"** button.
2. Clicking it sends a `start_discussion` WebSocket message → server transitions phase to `"discussion"` and broadcasts the full ordered result list (sorted by WSJF desc).
3. All connected clients (GM and participants) enter the discussion view.
4. The GM can **drag rows** to reorder projects. Each drop sends a `reorder` message with the new `project_ids` list → server broadcasts `order_changed` to all clients → all participants see the updated order live.
5. Participants see the same board in **read-only** mode.

### 11.2 New Session Phase

`"discussion"` is added as a fifth phase after `"complete"`. Transition: `complete → discussion` (GM-initiated, one-way).

### 11.3 New WebSocket Messages

| Direction | Type | Payload |
|---|---|---|
| GM → Server | `start_discussion` | `{ gm_token }` |
| GM → Server | `reorder` | `{ gm_token, project_ids: number[] }` |
| Server → All | `discussion_started` | `{ ordered_results: ProjectResult[] }` |
| Server → All | `order_changed` | `{ ordered_results: ProjectResult[] }` |

### 11.4 Discussion Board UI

Each row shows:
- **Rank** (1, 2, 3…)
- **Project title** (bold)
- **Short description** (one line, truncated)
- **WSJF score** badge (right-aligned)

GM rows are draggable (HTML5 native drag-and-drop). Dropping a row triggers an immediate broadcast to all participants. Participants see a live-updating read-only version of the same board.
