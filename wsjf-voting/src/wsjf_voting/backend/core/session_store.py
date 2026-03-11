from __future__ import annotations

import random
import uuid
from collections import defaultdict
from contextlib import asynccontextmanager
from typing import Annotated, AsyncGenerator, TypeAlias

from fastapi import FastAPI, HTTPException, Request

from ..models import FeedbackEntry, ParticipantVoteData, Project, ProjectResult, SessionPhase, SessionState, Vote
from ._base import LifespanDependency

# ---------------------------------------------------------------------------
# Seed data — 9 projects from the Orbis Platform backlog
# ---------------------------------------------------------------------------

SEED_PROJECTS: list[Project] = [
    Project(
        id=1,
        title="DOR 2.0 Improvements (OPS-3016)",
        description="Continuous improvements to the Daily Operations Report tool: new features and business-driven bug fixes for NOC/HCC event logging and KPI reporting.",
    ),
    Project(
        id=2,
        title="Vista/LHGDA 2.0 – SN Onboarding (OPS-1539)",
        description="Onboard Brussels Airlines (SN) onto VISTA, the mission support and operational decision-support tool currently used by SWISS and Lufthansa Cargo.",
    ),
    Project(
        id=3,
        title="OPS Communication Tool – Improvements (OPS-2694)",
        description="12 features and bug fixes for OCT, the operational messaging platform supporting SITA, AFTN, e-mail, and SMS communication within the OCC.",
    ),
    Project(
        id=4,
        title="TTO Dashboard – iStream Adherence (OPS-2690)",
        description="Dashboard showing whether morning inbound wave flights at ZRH follow the iStream procedure. Near-complete; awaiting EMS data integration.",
    ),
    Project(
        id=5,
        title="Technical Debts (OPS-3247)",
        description="Dedicated sprint capacity to resolve accumulated technical debt, keeping the system stable and sustaining long-term development velocity.",
    ),
    Project(
        id=6,
        title="LH Secdesk – VISTA Customization (OPS-3246)",
        description="Customise VISTA for Lufthansa Security: FIR entry/exit-based display, keyword-triggered NOTAM task automation, and messaging to freely definable recipients.",
    ),
    Project(
        id=7,
        title="Flight Planning Automation Checker – FPAC (OPS-874)",
        description="Validation tool comparing new flight plans against historical data to detect route inefficiencies and excess fuel burn; dashboard and alerting for dispatch teams.",
    ),
    Project(
        id=8,
        title="Vista Onboarding for ITA (OPS-2693)",
        description="Onboard ITA Airways onto VISTA. Aurora project involvement pending; LIDO flight planning setup is technically comparable to the Lufthansa Cargo integration.",
    ),
    Project(
        id=9,
        title="OPS Pressure Outlook (OPS-958)",
        description="Daily automated report evaluating 11 operational parameters for DOO+1 to DOO+4. Being superseded by the Holistic Steering Cockpit with OPSD integration.",
    ),
]


# ---------------------------------------------------------------------------
# In-memory session store
# ---------------------------------------------------------------------------


class SessionStore:
    """
    Singleton in-memory store. All mutable state lives here.

    sessions:   session_id  → SessionState
    votes:      session_id  → { (project_id, user_id) → Vote }
    room_codes: room_code   → session_id  (reverse lookup for join)
    """

    def __init__(self) -> None:
        self.sessions: dict[str, SessionState] = {}
        self.votes: dict[str, dict[tuple[int, str], Vote]] = defaultdict(dict)
        self.room_codes: dict[str, str] = {}
        self.feedback: dict[str, dict[str, FeedbackEntry]] = defaultdict(dict)

    # -- Room-code helpers --------------------------------------------------

    def _generate_room_code(self) -> str:
        for _ in range(100):
            code = f"{random.randint(1000, 9999)}"
            if code not in self.room_codes:
                return code
        raise RuntimeError("Could not generate a unique room code after 100 attempts")

    # -- Session lifecycle --------------------------------------------------

    def create_session(self) -> SessionState:
        session_id = str(uuid.uuid4())
        gm_token = str(uuid.uuid4())
        room_code = self._generate_room_code()

        state = SessionState(
            session_id=session_id,
            room_code=room_code,
            gm_token=gm_token,
            current_project_id=None,
            phase="waiting",
            votes_cast=0,
            total_participants=0,
            project_index=-1,
            projects=SEED_PROJECTS.copy(),
            results=[],
        )
        self.sessions[session_id] = state
        self.room_codes[room_code] = session_id
        return state

    def get_session(self, session_id: str) -> SessionState:
        session = self.sessions.get(session_id)
        if session is None:
            raise HTTPException(status_code=404, detail=f"Session {session_id!r} not found")
        return session

    def get_session_by_room_code(self, room_code: str) -> SessionState:
        session_id = self.room_codes.get(room_code)
        if session_id is None:
            raise HTTPException(status_code=404, detail=f"Room code {room_code!r} not found")
        return self.get_session(session_id)

    def verify_gm_token(self, session_id: str, gm_token: str) -> None:
        session = self.get_session(session_id)
        if session.gm_token != gm_token:
            raise HTTPException(status_code=403, detail="Invalid GM token")

    # -- State machine transitions ------------------------------------------

    def advance_to_next_project(self, session_id: str) -> SessionState:
        """
        WAITING  → VOTING   (first call)
        REVEALED → VOTING   (subsequent calls)
        REVEALED → COMPLETE (no more projects)
        """
        session = self.get_session(session_id)
        if session.phase not in ("waiting", "revealed"):
            raise HTTPException(
                status_code=409,
                detail=f"Cannot advance from phase '{session.phase}'",
            )

        next_index = session.project_index + 1
        if next_index >= len(session.projects):
            session.phase = "complete"
            session.current_project_id = None
        else:
            session.project_index = next_index
            session.current_project_id = session.projects[next_index].id
            session.phase = "voting"
            session.votes_cast = 0

        return session

    def reveal_results(self, session_id: str) -> tuple[SessionState, ProjectResult]:
        """
        VOTING → REVEALED.
        Calculates arithmetic mean per metric (excluding skipped votes) and WSJF score.
        """
        session = self.get_session(session_id)
        if session.phase != "voting":
            raise HTTPException(
                status_code=409,
                detail=f"Cannot reveal from phase '{session.phase}'",
            )
        if session.current_project_id is None:
            raise HTTPException(status_code=409, detail="No active project to reveal")

        project = next(
            p for p in session.projects if p.id == session.current_project_id
        )
        all_session_votes = [
            v
            for (pid, _), v in self.votes[session_id].items()
            if pid == session.current_project_id
        ]

        # Exclude skipped votes from average calculation
        actual_votes = [v for v in all_session_votes if not v.skipped]

        if actual_votes:
            n = len(actual_votes)
            avg_bv = sum(v.business_value for v in actual_votes) / n  # type: ignore[misc]
            avg_tc = sum(v.time_criticality for v in actual_votes) / n  # type: ignore[misc]
            avg_rr = sum(v.risk_reduction for v in actual_votes) / n  # type: ignore[misc]
        else:
            avg_bv = avg_tc = avg_rr = 0.0

        # Job size is set by the GM, not voted on by participants
        job_size = session.project_job_sizes.get(session.current_project_id, 0)
        if job_size == 0:
            raise HTTPException(
                status_code=409,
                detail="Job size has not been set for this project. The GM must set it before revealing.",
            )

        wsjf = round((avg_bv + avg_tc + avg_rr) / job_size, 2)

        result = ProjectResult(
            project=project,
            avg_business_value=round(avg_bv, 2),
            avg_time_criticality=round(avg_tc, 2),
            avg_risk_reduction=round(avg_rr, 2),
            job_size=job_size,
            wsjf_score=wsjf,
        )

        session.phase = "revealed"
        session.results.append(result)
        return session, result

    # -- Job size (GM-set) -------------------------------------------------

    def set_job_size(self, session_id: str, project_id: int, job_size: int) -> None:
        """GM sets the job size for a project before or during voting."""
        session = self.get_session(session_id)
        session.project_job_sizes[project_id] = job_size

    # -- Vote submission ----------------------------------------------------

    def submit_vote(self, session_id: str, vote: Vote) -> int:
        """
        Upsert a vote. Skipped votes are stored but excluded from averages.
        Returns the updated votes_cast count.
        """
        session = self.get_session(session_id)
        if session.phase != "voting":
            raise HTTPException(status_code=409, detail="Voting is not currently active")
        if vote.project_id != session.current_project_id:
            raise HTTPException(
                status_code=409,
                detail="Vote is for a different project than the active one",
            )

        key = (vote.project_id, vote.user_id)
        previously_voted = key in self.votes[session_id]
        self.votes[session_id][key] = vote

        if not previously_voted:
            session.votes_cast += 1

        return session.votes_cast

    # -- Heatmap data -------------------------------------------------------

    def get_heatmap(self, session_id: str, project_id: int) -> list[ParticipantVoteData]:
        """Return anonymous per-participant vote data for a project."""
        session_votes = {
            uid: v
            for (pid, uid), v in self.votes[session_id].items()
            if pid == project_id
        }
        sorted_users = sorted(session_votes.keys())
        return [
            ParticipantVoteData(
                participant_idx=idx,
                business_value=v.business_value,
                time_criticality=v.time_criticality,
                risk_reduction=v.risk_reduction,
                skipped=v.skipped,
            )
            for idx, (_, v) in enumerate(
                ((uid, session_votes[uid]) for uid in sorted_users), start=1
            )
        ]

    # -- Discussion round --------------------------------------------------

    def start_discussion(self, session_id: str) -> tuple[SessionState, list[ProjectResult]]:
        """
        COMPLETE → DISCUSSION.
        Sets discussion_order to results sorted by WSJF score descending.
        """
        session = self.get_session(session_id)
        if session.phase != "complete":
            raise HTTPException(
                status_code=409,
                detail=f"Cannot start discussion from phase '{session.phase}'",
            )
        ordered = sorted(session.results, key=lambda r: r.wsjf_score, reverse=True)
        session.discussion_order = [r.project.id for r in ordered]
        session.phase = "discussion"
        return session, ordered

    def reorder_discussion(self, session_id: str, project_ids: list[int]) -> list[ProjectResult]:
        """Update discussion order. Returns the new ordered result list."""
        session = self.get_session(session_id)
        if session.phase != "discussion":
            raise HTTPException(
                status_code=409,
                detail="Cannot reorder outside of discussion phase",
            )
        result_map = {r.project.id: r for r in session.results}
        if set(project_ids) != set(result_map.keys()):
            raise HTTPException(status_code=400, detail="project_ids must contain all scored projects")
        session.discussion_order = project_ids
        return [result_map[pid] for pid in project_ids]

    def override_result(
        self,
        session_id: str,
        project_id: int,
        avg_bv: float,
        avg_tc: float,
        avg_rr: float,
        job_size: int,
    ) -> ProjectResult:
        """GM overrides vote averages and job size for a project during discussion."""
        session = self.get_session(session_id)
        if session.phase != "discussion":
            raise HTTPException(
                status_code=409,
                detail="Can only override votes during discussion phase",
            )
        result = next((r for r in session.results if r.project.id == project_id), None)
        if result is None:
            raise HTTPException(status_code=404, detail=f"No result for project {project_id}")

        result.avg_business_value = round(avg_bv, 2)
        result.avg_time_criticality = round(avg_tc, 2)
        result.avg_risk_reduction = round(avg_rr, 2)
        result.job_size = job_size
        session.project_job_sizes[project_id] = job_size
        result.wsjf_score = round((avg_bv + avg_tc + avg_rr) / job_size, 2)
        return result

    def set_comment(self, session_id: str, project_id: int, comment: str) -> None:
        """GM sets a comment/note on a project during discussion."""
        session = self.get_session(session_id)
        result = next((r for r in session.results if r.project.id == project_id), None)
        if result is not None:
            result.comment = comment

    # -- Feedback phase ----------------------------------------------------

    def start_feedback(self, session_id: str) -> SessionState:
        """DISCUSSION → FEEDBACK."""
        session = self.get_session(session_id)
        if session.phase != "discussion":
            raise HTTPException(
                status_code=409,
                detail=f"Cannot start feedback from phase '{session.phase}'",
            )
        session.phase = "feedback"
        return session

    def submit_feedback(self, session_id: str, client_id: str, entry: FeedbackEntry) -> int:
        """Store feedback for a client. Returns updated feedback_count."""
        session = self.get_session(session_id)
        already_submitted = client_id in self.feedback[session_id]
        self.feedback[session_id][client_id] = entry
        if not already_submitted:
            session.feedback_count += 1
        return session.feedback_count

    def get_feedback(self, session_id: str) -> list[FeedbackEntry]:
        return list(self.feedback[session_id].values())

    # -- Participant tracking ----------------------------------------------

    def increment_participants(self, session_id: str) -> int:
        session = self.get_session(session_id)
        session.total_participants += 1
        return session.total_participants

    def decrement_participants(self, session_id: str) -> int:
        session = self.get_session(session_id)
        session.total_participants = max(0, session.total_participants - 1)
        if session.phase == "voting":
            # Recalculate votes_cast in case the disconnected participant had voted
            session.votes_cast = sum(
                1
                for (pid, _) in self.votes[session_id]
                if pid == session.current_project_id
            )
        return session.total_participants


# ---------------------------------------------------------------------------
# LifespanDependency wiring
# ---------------------------------------------------------------------------


class _SessionStoreDependency(LifespanDependency):
    @asynccontextmanager
    async def lifespan(self, app: FastAPI) -> AsyncGenerator[None, None]:
        app.state.session_store = SessionStore()
        yield

    @staticmethod
    def __call__(request: Request) -> SessionStore:
        return request.app.state.session_store


SessionStoreDependency: TypeAlias = Annotated[
    SessionStore, _SessionStoreDependency.depends()
]
