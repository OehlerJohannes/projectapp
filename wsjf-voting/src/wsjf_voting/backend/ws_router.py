from __future__ import annotations

import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from fastapi.exceptions import HTTPException

from .core.connection_manager import ConnectionManager
from .core.session_store import SessionStore
from .models import (
    CommentSetMsg,
    DiscussionStartedMsg,
    ErrorMsg,
    FeedbackCountMsg,
    FeedbackEntry,
    FeedbackStartedMsg,
    HeatmapMsg,
    JobSizeSetMsg,
    NewFeedbackMsg,
    NextProjectMsg,
    OrderChangedMsg,
    OverrideVotesMsg,
    ParticipantLeftMsg,
    ProjectChangedMsg,
    ReorderMsg,
    ResultsRevealedMsg,
    RevealMsg,
    SessionCompleteMsg,
    SessionStateMsg,
    SetCommentMsg,
    SetJobSizeMsg,
    StartDiscussionMsg,
    StartFeedbackMsg,
    SubmitFeedbackMsg,
    Vote,
    VoteCountMsg,
    VoteMsg,
    VoteOverriddenMsg,
)

ws_router = APIRouter()


@ws_router.websocket("/ws/{session_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    session_id: str,
    role: str = "participant",  # ?role=gm|participant
    name: str = "Anonymous",   # ?name=<display name>
    token: str = "",            # ?token=<gm_token>  — required when role=gm
) -> None:
    """
    Single WebSocket endpoint for both GMs and Participants.

    Query params:
      role=gm|participant
      name=<display name>
      token=<gm_token>   (required for GM; ignored for participants)
    """
    app = websocket.app
    store: SessionStore = app.state.session_store
    manager: ConnectionManager = app.state.connection_manager

    try:
        session = store.get_session(session_id)
    except HTTPException:
        await websocket.close(code=4404, reason="Session not found")
        return

    if role == "gm" and session.gm_token != token:
        await websocket.close(code=4403, reason="Invalid GM token")
        return

    client_id = await manager.connect(websocket, session_id, role)

    if role == "participant":
        store.increment_participants(session_id)

    await manager.send_to_client(
        session_id,
        client_id,
        SessionStateMsg(session=store.get_session(session_id)),
    )

    try:
        while True:
            raw = await websocket.receive_text()

            try:
                data = json.loads(raw)
                msg_type = data.get("type")
            except (json.JSONDecodeError, AttributeError):
                await manager.send_to_client(
                    session_id, client_id, ErrorMsg(detail="Invalid JSON")
                )
                continue

            # ── GM-only actions ──────────────────────────────────────────

            if msg_type == "next_project":
                try:
                    msg = NextProjectMsg(**data)
                    store.verify_gm_token(session_id, msg.gm_token)
                    updated = store.advance_to_next_project(session_id)

                    if updated.phase == "complete":
                        await manager.broadcast(
                            session_id,
                            SessionCompleteMsg(results=updated.results),
                        )
                    else:
                        project = next(
                            p for p in updated.projects
                            if p.id == updated.current_project_id
                        )
                        await manager.broadcast(
                            session_id,
                            ProjectChangedMsg(
                                project=project,
                                phase=updated.phase,
                                project_index=updated.project_index,
                            ),
                        )
                except HTTPException as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=exc.detail)
                    )
                except Exception as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=f"Internal error: {exc}")
                    )

            elif msg_type == "reveal":
                try:
                    msg_reveal = RevealMsg(**data)
                    store.verify_gm_token(session_id, msg_reveal.gm_token)
                    _, result = store.reveal_results(session_id)
                    await manager.broadcast(
                        session_id,
                        ResultsRevealedMsg(result=result),
                    )
                    # Broadcast heatmap to everyone (anonymous participant indices)
                    try:
                        heatmap_votes = store.get_heatmap(session_id, result.project.id)
                        await manager.broadcast(
                            session_id,
                            HeatmapMsg(project_id=result.project.id, votes=heatmap_votes),
                        )
                    except Exception:
                        pass  # heatmap is non-critical; don't crash the reveal
                except HTTPException as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=exc.detail)
                    )
                except Exception as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=f"Internal error: {exc}")
                    )

            elif msg_type == "set_job_size":
                try:
                    msg_js = SetJobSizeMsg(**data)
                    store.verify_gm_token(session_id, msg_js.gm_token)
                    store.set_job_size(session_id, msg_js.project_id, msg_js.job_size)
                    await manager.broadcast(
                        session_id,
                        JobSizeSetMsg(project_id=msg_js.project_id, job_size=msg_js.job_size),
                    )
                except HTTPException as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=exc.detail)
                    )
                except Exception as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=f"Internal error: {exc}")
                    )

            elif msg_type == "start_discussion":
                try:
                    msg_disc = StartDiscussionMsg(**data)
                    store.verify_gm_token(session_id, msg_disc.gm_token)
                    _, ordered = store.start_discussion(session_id)
                    await manager.broadcast(
                        session_id,
                        DiscussionStartedMsg(ordered_results=ordered),
                    )
                except HTTPException as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=exc.detail)
                    )
                except Exception as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=f"Internal error: {exc}")
                    )

            elif msg_type == "reorder":
                try:
                    msg_reorder = ReorderMsg(**data)
                    store.verify_gm_token(session_id, msg_reorder.gm_token)
                    ordered = store.reorder_discussion(session_id, msg_reorder.project_ids)
                    await manager.broadcast(
                        session_id,
                        OrderChangedMsg(ordered_results=ordered),
                    )
                except HTTPException as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=exc.detail)
                    )
                except Exception as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=f"Internal error: {exc}")
                    )

            elif msg_type == "override_votes":
                try:
                    msg_ov = OverrideVotesMsg(**data)
                    store.verify_gm_token(session_id, msg_ov.gm_token)
                    updated_result = store.override_result(
                        session_id,
                        msg_ov.project_id,
                        msg_ov.avg_business_value,
                        msg_ov.avg_time_criticality,
                        msg_ov.avg_risk_reduction,
                        msg_ov.job_size,
                    )
                    await manager.broadcast(
                        session_id,
                        VoteOverriddenMsg(result=updated_result),
                    )
                except HTTPException as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=exc.detail)
                    )
                except Exception as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=f"Internal error: {exc}")
                    )

            elif msg_type == "set_comment":
                try:
                    msg_sc = SetCommentMsg(**data)
                    store.verify_gm_token(session_id, msg_sc.gm_token)
                    store.set_comment(session_id, msg_sc.project_id, msg_sc.comment)
                    await manager.broadcast(
                        session_id,
                        CommentSetMsg(project_id=msg_sc.project_id, comment=msg_sc.comment),
                    )
                except HTTPException as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=exc.detail)
                    )
                except Exception as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=f"Internal error: {exc}")
                    )

            elif msg_type == "start_feedback":
                try:
                    msg_fb = StartFeedbackMsg(**data)
                    store.verify_gm_token(session_id, msg_fb.gm_token)
                    store.start_feedback(session_id)
                    await manager.broadcast(session_id, FeedbackStartedMsg())
                except HTTPException as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=exc.detail)
                    )
                except Exception as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=f"Internal error: {exc}")
                    )

            # ── Participant actions ──────────────────────────────────────

            elif msg_type == "vote":
                try:
                    vote_msg = VoteMsg(**data)
                    vote = Vote(
                        project_id=vote_msg.project_id,
                        user_id=client_id,
                        business_value=vote_msg.business_value,
                        time_criticality=vote_msg.time_criticality,
                        risk_reduction=vote_msg.risk_reduction,
                        skipped=vote_msg.skipped,
                    )
                    votes_cast = store.submit_vote(session_id, vote)
                    total = manager.participant_count(session_id)
                    await manager.send_to_gm(
                        session_id,
                        VoteCountMsg(cast=votes_cast, total=total),
                    )
                except HTTPException as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=exc.detail)
                    )
                except Exception as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=f"Internal error: {exc}")
                    )

            elif msg_type == "submit_feedback":
                try:
                    msg_sf = SubmitFeedbackMsg(**data)
                    entry = FeedbackEntry(
                        rating=msg_sf.rating,
                        what_worked=msg_sf.what_worked,
                        what_to_improve=msg_sf.what_to_improve,
                    )
                    count = store.submit_feedback(session_id, client_id, entry)
                    total = manager.participant_count(session_id)
                    # Send count + full entry to GM only (anonymous)
                    await manager.send_to_gm(
                        session_id,
                        NewFeedbackMsg(
                            submitted=count,
                            total=total,
                            rating=entry.rating,
                            what_worked=entry.what_worked,
                            what_to_improve=entry.what_to_improve,
                        ),
                    )
                except HTTPException as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=exc.detail)
                    )
                except Exception as exc:
                    await manager.send_to_client(
                        session_id, client_id, ErrorMsg(detail=f"Internal error: {exc}")
                    )

            else:
                await manager.send_to_client(
                    session_id,
                    client_id,
                    ErrorMsg(detail=f"Unknown message type: {msg_type!r}"),
                )

    except WebSocketDisconnect:
        manager.disconnect(session_id, client_id)
        if role == "participant":
            remaining = store.decrement_participants(session_id)
            await manager.broadcast(
                session_id,
                ParticipantLeftMsg(total_participants=remaining),
            )
