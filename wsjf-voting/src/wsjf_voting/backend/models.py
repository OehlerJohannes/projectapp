from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

# ---------------------------------------------------------------------------
# Domain models
# ---------------------------------------------------------------------------


class Project(BaseModel):
    id: int
    title: str
    description: str


class Vote(BaseModel):
    project_id: int
    user_id: str
    business_value: int = Field(ge=1, le=10)
    time_criticality: int = Field(ge=1, le=10)
    risk_reduction: int = Field(ge=1, le=10)


class ProjectResult(BaseModel):
    project: Project
    avg_business_value: float
    avg_time_criticality: float
    avg_risk_reduction: float
    job_size: int          # set by GM before reveal
    wsjf_score: float      # (BV + TC + RR) / job_size


class FeedbackEntry(BaseModel):
    rating: int = Field(ge=1, le=5)
    what_worked: str
    what_to_improve: str


# ---------------------------------------------------------------------------
# Session state machine
# ---------------------------------------------------------------------------

SessionPhase = Literal["waiting", "voting", "revealed", "complete", "discussion", "feedback"]


class SessionState(BaseModel):
    session_id: str
    room_code: str
    gm_token: str
    current_project_id: int | None
    phase: SessionPhase
    votes_cast: int
    total_participants: int
    project_index: int
    projects: list[Project]
    results: list[ProjectResult]
    discussion_order: list[int] = []        # project IDs in current discussion order
    project_job_sizes: dict[int, int] = {}  # project_id → job_size (set by GM)
    feedback_count: int = 0                 # how many participants submitted feedback


# ---------------------------------------------------------------------------
# WebSocket messages: Server → Client
# ---------------------------------------------------------------------------


class SessionStateMsg(BaseModel):
    type: Literal["session_state"] = "session_state"
    session: SessionState


class ProjectChangedMsg(BaseModel):
    type: Literal["project_changed"] = "project_changed"
    project: Project
    phase: SessionPhase
    project_index: int


class JobSizeSetMsg(BaseModel):
    type: Literal["job_size_set"] = "job_size_set"
    project_id: int
    job_size: int


class ResultsRevealedMsg(BaseModel):
    type: Literal["results_revealed"] = "results_revealed"
    result: ProjectResult


class VoteCountMsg(BaseModel):
    type: Literal["vote_count"] = "vote_count"
    cast: int
    total: int


class ParticipantLeftMsg(BaseModel):
    type: Literal["participant_left"] = "participant_left"
    total_participants: int


class SessionCompleteMsg(BaseModel):
    type: Literal["session_complete"] = "session_complete"
    results: list[ProjectResult]


class DiscussionStartedMsg(BaseModel):
    type: Literal["discussion_started"] = "discussion_started"
    ordered_results: list[ProjectResult]


class OrderChangedMsg(BaseModel):
    type: Literal["order_changed"] = "order_changed"
    ordered_results: list[ProjectResult]


class FeedbackStartedMsg(BaseModel):
    type: Literal["feedback_started"] = "feedback_started"


class FeedbackCountMsg(BaseModel):
    type: Literal["feedback_count"] = "feedback_count"
    submitted: int
    total: int


class ErrorMsg(BaseModel):
    type: Literal["error"] = "error"
    detail: str


# ---------------------------------------------------------------------------
# WebSocket messages: Client → Server
# ---------------------------------------------------------------------------


class NextProjectMsg(BaseModel):
    type: Literal["next_project"] = "next_project"
    gm_token: str


class RevealMsg(BaseModel):
    type: Literal["reveal"] = "reveal"
    gm_token: str


class SetJobSizeMsg(BaseModel):
    type: Literal["set_job_size"] = "set_job_size"
    gm_token: str
    project_id: int
    job_size: int = Field(ge=1, le=10)


class StartDiscussionMsg(BaseModel):
    type: Literal["start_discussion"] = "start_discussion"
    gm_token: str


class ReorderMsg(BaseModel):
    type: Literal["reorder"] = "reorder"
    gm_token: str
    project_ids: list[int]


class StartFeedbackMsg(BaseModel):
    type: Literal["start_feedback"] = "start_feedback"
    gm_token: str


class SubmitFeedbackMsg(BaseModel):
    type: Literal["submit_feedback"] = "submit_feedback"
    rating: int = Field(ge=1, le=5)
    what_worked: str = ""
    what_to_improve: str = ""


class VoteMsg(BaseModel):
    type: Literal["vote"] = "vote"
    project_id: int
    business_value: int = Field(ge=1, le=10)
    time_criticality: int = Field(ge=1, le=10)
    risk_reduction: int = Field(ge=1, le=10)


# ---------------------------------------------------------------------------
# HTTP API request/response shapes
# ---------------------------------------------------------------------------


class CreateSessionResponse(BaseModel):
    session_id: str
    room_code: str
    gm_token: str


class JoinSessionRequest(BaseModel):
    room_code: str
    display_name: str


class JoinSessionResponse(BaseModel):
    session_id: str
