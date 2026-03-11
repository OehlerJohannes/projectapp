from __future__ import annotations

from typing import Literal, Optional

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
    business_value: int | None = None
    time_criticality: int | None = None
    risk_reduction: int | None = None
    skipped: bool = False


class ProjectResult(BaseModel):
    project: Project
    avg_business_value: float
    avg_time_criticality: float
    avg_risk_reduction: float
    job_size: int          # set by GM before reveal
    wsjf_score: float      # (BV + TC + RR) / job_size
    comment: str = ""      # optional GM note during discussion


class FeedbackEntry(BaseModel):
    rating: int = Field(ge=1, le=5)
    what_worked: str
    what_to_improve: str


class ParticipantVoteData(BaseModel):
    participant_idx: int          # anonymous 1-based index
    business_value: Optional[int]
    time_criticality: Optional[int]
    risk_reduction: Optional[int]
    skipped: bool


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


class NewFeedbackMsg(BaseModel):
    """Sent only to the GM immediately after a participant submits feedback."""
    type: Literal["new_feedback"] = "new_feedback"
    submitted: int
    total: int
    rating: int
    what_worked: str
    what_to_improve: str


class HeatmapMsg(BaseModel):
    """Broadcast to all on reveal — anonymous per-participant vote breakdown."""
    type: Literal["heatmap"] = "heatmap"
    project_id: int
    votes: list[ParticipantVoteData]


class VoteOverriddenMsg(BaseModel):
    """Broadcast when GM overrides vote averages during discussion."""
    type: Literal["vote_overridden"] = "vote_overridden"
    result: ProjectResult


class CommentSetMsg(BaseModel):
    """Broadcast when GM sets a comment on a project during discussion."""
    type: Literal["comment_set"] = "comment_set"
    project_id: int
    comment: str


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
    job_size: int = Field(ge=1, le=8)


class StartDiscussionMsg(BaseModel):
    type: Literal["start_discussion"] = "start_discussion"
    gm_token: str


class ReorderMsg(BaseModel):
    type: Literal["reorder"] = "reorder"
    gm_token: str
    project_ids: list[int]


class OverrideVotesMsg(BaseModel):
    """GM overrides averaged vote values for a project during discussion."""
    type: Literal["override_votes"] = "override_votes"
    gm_token: str
    project_id: int
    avg_business_value: float
    avg_time_criticality: float
    avg_risk_reduction: float
    job_size: int = Field(ge=1, le=8)


class SetCommentMsg(BaseModel):
    """GM adds a note/comment to a project during discussion."""
    type: Literal["set_comment"] = "set_comment"
    gm_token: str
    project_id: int
    comment: str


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
    business_value: int | None = None
    time_criticality: int | None = None
    risk_reduction: int | None = None
    skipped: bool = False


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
