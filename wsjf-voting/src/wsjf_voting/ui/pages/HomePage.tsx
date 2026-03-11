import { useNavigate } from "@tanstack/react-router";
import { PageFooter } from "@/components/PageFooter";
import { SwissLogo } from "@/components/SwissLogo";

export function HomePage() {
    const navigate = useNavigate();

    return (
        <div
            style={{
                minHeight: "100vh",
                background: "var(--swiss-white)",
                display: "flex",
                flexDirection: "column",
            }}
        >
            {/* Nav */}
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
                <span className="text-secondary">Collaborative Prioritization</span>
            </nav>

            {/* Hero */}
            <div
                style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    padding: "80px 40px",
                    maxWidth: "1280px",
                    margin: "0 auto",
                    width: "100%",
                }}
            >
                <div style={{ maxWidth: "640px" }}>
                    <p
                        style={{
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.15em",
                            color: "var(--swiss-red)",
                            marginBottom: "24px",
                        }}
                    >
                        SAFe WSJF Scoring
                    </p>
                    <h1
                        style={{
                            fontSize: "clamp(2.5rem, 6vw, 4.5rem)",
                            fontWeight: 700,
                            letterSpacing: "-0.03em",
                            lineHeight: 1.0,
                            marginBottom: "32px",
                            color: "var(--swiss-black)",
                        }}
                    >
                        Prioritize your
                        <br />
                        backlog together.
                    </h1>
                    <p
                        style={{
                            fontSize: "1.15rem",
                            color: "var(--swiss-gray-600)",
                            lineHeight: 1.6,
                            marginBottom: "48px",
                            maxWidth: "480px",
                        }}
                    >
                        Vote on Business Value, Time Criticality, Risk Reduction, and Job Size.
                        The system calculates WSJF scores in real time.
                    </p>

                    <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                        <button
                            className="btn btn-primary"
                            onClick={() => navigate({ to: "/gm" })}
                        >
                            I'm the Game Master
                        </button>
                        <button
                            className="btn btn-secondary"
                            onClick={() => navigate({ to: "/join" })}
                        >
                            Join a Session
                        </button>
                    </div>
                </div>

                {/* Formula card */}
                <div
                    style={{
                        marginLeft: "auto",
                        display: "none",
                    }}
                    className="swiss-card"
                />
            </div>

            {/* Formula strip */}
            <div
                style={{
                    borderTop: "1px solid var(--swiss-gray-200)",
                    padding: "24px 40px",
                    background: "var(--swiss-gray-100)",
                    display: "flex",
                    gap: "40px",
                    overflowX: "auto",
                }}
            >
                {[
                    { label: "User / Business Value", range: "1 – 8" },
                    { label: "Time Criticality", range: "1 – 8" },
                    { label: "Risk Reduction / Opp. Enablement", range: "1 – 8" },
                    { label: "Job Size (Effort)", range: "1 – 8" },
                ].map((m) => (
                    <div key={m.label} style={{ minWidth: "160px" }}>
                        <p
                            style={{
                                fontSize: "0.7rem",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                                color: "var(--swiss-gray-600)",
                                marginBottom: "4px",
                            }}
                        >
                            {m.label}
                        </p>
                        <p
                            style={{
                                fontSize: "1.25rem",
                                fontWeight: 700,
                                color: "var(--swiss-black)",
                                marginBottom: 0,
                            }}
                        >
                            {m.range}
                        </p>
                    </div>
                ))}
                <div
                    style={{
                        minWidth: "2px",
                        background: "var(--swiss-gray-200)",
                        margin: "0 8px",
                    }}
                />
                <div style={{ minWidth: "180px" }}>
                    <p
                        style={{
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                            color: "var(--swiss-red)",
                            marginBottom: "4px",
                        }}
                    >
                        WSJF Score
                    </p>
                    <p
                        style={{
                            fontSize: "0.85rem",
                            color: "var(--swiss-gray-600)",
                            marginBottom: 0,
                        }}
                    >
                        (BV + TC + RR) ÷ JS
                    </p>
                </div>
            </div>
            <PageFooter />
        </div>
    );
}
