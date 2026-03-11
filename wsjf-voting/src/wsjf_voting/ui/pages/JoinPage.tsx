import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { SwissLogo } from "@/components/SwissLogo";
import { PageFooter } from "@/components/PageFooter";

export function JoinPage() {
    const navigate = useNavigate();
    const [roomCode, setRoomCode] = useState("");
    const [name, setName] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleJoin(e: React.FormEvent) {
        e.preventDefault();
        if (!roomCode.trim() || !name.trim()) return;
        setLoading(true);
        setError(null);
        try {
            const res = await fetch("/api/sessions/join", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    room_code: roomCode.trim(),
                    display_name: name.trim(),
                }),
            });
            if (!res.ok) {
                const body = (await res.json()) as { detail?: string };
                throw new Error(body.detail ?? "Room not found");
            }
            const data = (await res.json()) as { session_id: string };
            await navigate({
                to: "/session/$sessionId",
                params: { sessionId: data.session_id },
                search: { name: name.trim() },
            });
        } catch (e) {
            setError(e instanceof Error ? e.message : "Could not join session");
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
                <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                    <SwissLogo size={32} />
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
                </div>
                <span className="text-secondary">Join Session</span>
            </nav>

            <div
                style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "60px 40px",
                }}
            >
                <div style={{ maxWidth: "420px", width: "100%" }}>
                    {/* Logo */}
                    <div style={{ marginBottom: "32px" }}>
                        <SwissLogo size={44} />
                    </div>

                    {/* Welcome title */}
                    <h1 style={{ fontSize: "1.5rem", fontWeight: 700, lineHeight: 1.2, marginBottom: "8px", color: "var(--swiss-black)" }}>
                        Welcome to the OCC Product Portfolio
                    </h1>
                    <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--swiss-red)", marginBottom: "32px", letterSpacing: "-0.01em" }}>
                        Voting &amp; Prioritization Meeting
                    </h2>

                    <form onSubmit={handleJoin}>
                        <div className="input-group">
                            <label htmlFor="room-code">Room Code</label>
                            <input
                                id="room-code"
                                type="text"
                                placeholder="e.g. 4821"
                                value={roomCode}
                                onChange={(e) =>
                                    setRoomCode(e.target.value.replace(/\D/g, "").slice(0, 4))
                                }
                                maxLength={4}
                                style={{
                                    fontSize: "2rem",
                                    fontWeight: 700,
                                    letterSpacing: "0.2em",
                                    textAlign: "center",
                                }}
                                autoFocus
                                autoComplete="off"
                            />
                        </div>

                        <div className="input-group">
                            <label htmlFor="display-name">Your Name</label>
                            <input
                                id="display-name"
                                type="text"
                                placeholder="e.g. Alice"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                maxLength={40}
                            />
                        </div>

                        {error && (
                            <p
                                style={{
                                    color: "var(--swiss-error)",
                                    fontSize: "0.875rem",
                                    marginBottom: "16px",
                                }}
                            >
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading || roomCode.length !== 4 || !name.trim()}
                            style={{ width: "100%", marginTop: "8px" }}
                        >
                            {loading ? "Joining…" : "Join Session"}
                        </button>
                    </form>
                </div>
            </div>

            <PageFooter />
        </div>
    );
}
