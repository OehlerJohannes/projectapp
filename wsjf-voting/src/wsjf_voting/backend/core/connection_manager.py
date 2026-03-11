from __future__ import annotations

import uuid
from contextlib import asynccontextmanager
from typing import Annotated, Any, AsyncGenerator, TypeAlias

from fastapi import FastAPI, Request, WebSocket
from pydantic import BaseModel

from ._base import LifespanDependency


class ConnectionManager:
    """
    Singleton registry mapping every active WebSocket to its session and role.

    sessions:  session_id → { client_id → WebSocket }
    roles:     client_id  → "gm" | "participant"
    """

    def __init__(self) -> None:
        self.sessions: dict[str, dict[str, WebSocket]] = {}
        self.roles: dict[str, str] = {}

    # -- Lifecycle ----------------------------------------------------------

    async def connect(
        self,
        websocket: WebSocket,
        session_id: str,
        role: str,
    ) -> str:
        """Accept the connection and register it. Returns the assigned client_id."""
        await websocket.accept()
        client_id = str(uuid.uuid4())

        if session_id not in self.sessions:
            self.sessions[session_id] = {}

        self.sessions[session_id][client_id] = websocket
        self.roles[client_id] = role
        return client_id

    def disconnect(self, session_id: str, client_id: str) -> None:
        if session_id in self.sessions:
            self.sessions[session_id].pop(client_id, None)
            if not self.sessions[session_id]:
                del self.sessions[session_id]
        self.roles.pop(client_id, None)

    # -- Sending helpers ----------------------------------------------------

    def _serialize(self, message: BaseModel | dict[str, Any]) -> str:
        if isinstance(message, BaseModel):
            return message.model_dump_json()
        import json
        return json.dumps(message)

    async def broadcast(self, session_id: str, message: BaseModel | dict[str, Any]) -> None:
        """Send a message to every client in the session."""
        payload = self._serialize(message)
        dead: list[str] = []
        for client_id, ws in list((self.sessions.get(session_id) or {}).items()):
            try:
                await ws.send_text(payload)
            except Exception:
                dead.append(client_id)
        for client_id in dead:
            self.disconnect(session_id, client_id)

    async def send_to_gm(self, session_id: str, message: BaseModel | dict[str, Any]) -> None:
        """Send a message only to the GM client(s) in the session."""
        payload = self._serialize(message)
        for client_id, ws in list((self.sessions.get(session_id) or {}).items()):
            if self.roles.get(client_id) == "gm":
                try:
                    await ws.send_text(payload)
                except Exception:
                    self.disconnect(session_id, client_id)

    async def send_to_client(
        self,
        session_id: str,
        client_id: str,
        message: BaseModel | dict[str, Any],
    ) -> None:
        """Send a message to a single specific client."""
        ws = (self.sessions.get(session_id) or {}).get(client_id)
        if ws is None:
            return
        payload = self._serialize(message)
        try:
            await ws.send_text(payload)
        except Exception:
            self.disconnect(session_id, client_id)

    # -- Counting helpers ---------------------------------------------------

    def participant_count(self, session_id: str) -> int:
        """Count non-GM connections in the session."""
        return sum(
            1
            for cid in (self.sessions.get(session_id) or {})
            if self.roles.get(cid) == "participant"
        )


# ---------------------------------------------------------------------------
# LifespanDependency wiring
# ---------------------------------------------------------------------------


class _ConnectionManagerDependency(LifespanDependency):
    @asynccontextmanager
    async def lifespan(self, app: FastAPI) -> AsyncGenerator[None, None]:
        app.state.connection_manager = ConnectionManager()
        yield

    @staticmethod
    def __call__(request: Request) -> ConnectionManager:
        return request.app.state.connection_manager


ConnectionManagerDependency: TypeAlias = Annotated[
    ConnectionManager, _ConnectionManagerDependency.depends()
]
