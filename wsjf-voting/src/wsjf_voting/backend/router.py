from .core import create_router
from .core.session_store import SessionStoreDependency
from .models import (
    CreateSessionResponse,
    FeedbackEntry,
    JoinSessionRequest,
    JoinSessionResponse,
    Project,
    SessionState,
)

router = create_router()


@router.post("/sessions", response_model=CreateSessionResponse, operation_id="createSession")
def create_session(store: SessionStoreDependency) -> CreateSessionResponse:
    """GM creates a new session. Returns session_id, room_code, and gm_token."""
    session = store.create_session()
    return CreateSessionResponse(
        session_id=session.session_id,
        room_code=session.room_code,
        gm_token=session.gm_token,
    )


@router.post("/sessions/join", response_model=JoinSessionResponse, operation_id="joinSession")
def join_session(
    body: JoinSessionRequest,
    store: SessionStoreDependency,
) -> JoinSessionResponse:
    """Participant resolves a room code to a session_id."""
    session = store.get_session_by_room_code(body.room_code)
    return JoinSessionResponse(session_id=session.session_id)


@router.get("/sessions/{session_id}", response_model=SessionState, operation_id="getSession")
def get_session(session_id: str, store: SessionStoreDependency) -> SessionState:
    """Get current session state."""
    return store.get_session(session_id)


@router.get(
    "/sessions/{session_id}/projects",
    response_model=list[Project],
    operation_id="listProjects",
)
def list_projects(session_id: str, store: SessionStoreDependency) -> list[Project]:
    """List all projects in a session."""
    session = store.get_session(session_id)
    return session.projects


@router.get(
    "/sessions/{session_id}/feedback",
    response_model=list[FeedbackEntry],
    operation_id="getFeedback",
)
def get_feedback(session_id: str, gm_token: str, store: SessionStoreDependency) -> list[FeedbackEntry]:
    """GM retrieves all submitted feedback entries."""
    store.verify_gm_token(session_id, gm_token)
    return store.get_feedback(session_id)
