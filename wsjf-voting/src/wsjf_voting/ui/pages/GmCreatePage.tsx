import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";

export function GmCreatePage() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function createSession() {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch("/api/sessions", { method: "POST" });
            if (!res.ok) throw new Error("Failed to create session");
            const data = (await res.json()) as {
                session_id: string;
                room_code: string;
                gm_token: string;
            };
            // Store GM token in sessionStorage before navigating
            sessionStorage.setItem(`gm_token_${data.session_id}`, data.gm_token);
            await navigate({
                to: "/gm/$sessionId",
                params: { sessionId: data.session_id },
            });
        } catch (e) {
            setError(e instanceof Error ? e.message : "Unknown error");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div
            style={{
                minHeight: "100vh",
                background: "var(--swiss-white)",
                display: "flex",
                flexDirection: "column",
            }}
        >
            <nav className="swiss-nav" style={{ padding: "0 40px" }}>
                <span
                    style={{
                        fontWeight: 700,
                        fontSize: "1rem",
                        letterSpacing: "0.1em",
                        textTransform: "uppercase",
                    }}
                >
                    Product Backlog Prioritization
                </span>
                <span className="text-secondary">Game Master</span>
            </nav>

            <div
                style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "80px 40px",
                }}
            >
                <div style={{ maxWidth: "480px", width: "100%", textAlign: "center" }}>
                    <p
                        style={{
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.15em",
                            color: "var(--swiss-red)",
                            marginBottom: "16px",
                        }}
                    >
                        Game Master Console
                    </p>
                    <h1 style={{ fontSize: "2.5rem", marginBottom: "16px" }}>
                        Start a new session
                    </h1>
                    <p
                        style={{
                            color: "var(--swiss-gray-600)",
                            marginBottom: "40px",
                            lineHeight: 1.6,
                        }}
                    >
                        Create a session and share the room code with your team.
                        You control when to advance projects and reveal results.
                    </p>

                    {error && (
                        <p
                            style={{
                                color: "var(--swiss-error)",
                                marginBottom: "16px",
                                fontSize: "0.875rem",
                            }}
                        >
                            {error}
                        </p>
                    )}

                    <button
                        className="btn btn-primary"
                        onClick={createSession}
                        disabled={loading}
                        style={{ width: "100%", justifyContent: "center" }}
                    >
                        {loading ? "Creating…" : "Create Session"}
                    </button>
                </div>
            </div>
        </div>
    );
}
