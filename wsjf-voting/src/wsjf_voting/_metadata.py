from pathlib import Path

app_name = "wsjf-voting"
app_entrypoint = "wsjf_voting.backend.app:app"
app_slug = "wsjf_voting"
api_prefix = "/api"
dist_dir = Path(__file__).parent / "__dist__"
