from .core import create_app

# Import order matters: these imports register LifespanDependency subclasses
# into the registry before create_app() iterates over it.
from .core import session_store as _session_store  # noqa: F401
from .core import connection_manager as _connection_manager  # noqa: F401

from .router import router
from .ws_router import ws_router

app = create_app(routers=[router, ws_router])
