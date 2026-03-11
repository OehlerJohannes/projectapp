import type { SessionPhase } from "@/hooks/useSession";

interface GmConsoleBarProps {
    phase: SessionPhase;
    votesCast: number;
    totalParticipants: number;
    onNext: () => void;
    onReveal: () => void;
    onStartDiscussion: () => void;
    onStartFeedback: () => void;
    hasMoreProjects: boolean;
    canReveal: boolean;
    feedbackSubmitted?: number;
    allVotesIn?: boolean;
}

export function GmConsoleBar({
    phase,
    votesCast,
    totalParticipants,
    onNext,
    onReveal,
    onStartDiscussion,
    onStartFeedback,
    hasMoreProjects,
    canReveal,
    feedbackSubmitted = 0,
    allVotesIn = false,
}: GmConsoleBarProps) {
    return (
        <div
            className="no-print"
            style={{
                position: "fixed",
                bottom: 0,
                left: 0,
                right: 0,
                background: "var(--swiss-white)",
                borderTop: "1px solid var(--swiss-gray-200)",
                padding: "16px 40px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                zIndex: 100,
            }}
        >
            {/* Counter */}
            <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
                <span
                    style={{
                        fontSize: "2rem",
                        fontWeight: 700,
                        letterSpacing: "-0.02em",
                        color: "var(--swiss-black)",
                        fontVariantNumeric: "tabular-nums",
                    }}
                >
                    {phase === "feedback" ? feedbackSubmitted : votesCast}
                    <span style={{ color: "var(--swiss-gray-400)", fontWeight: 400 }}>
                        &nbsp;/&nbsp;{totalParticipants}
                    </span>
                </span>
                <span
                    style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                        color: "var(--swiss-gray-600)",
                    }}
                >
                    {phase === "feedback" ? "Feedback" : "Voted"}
                </span>
                {/* Green light when all votes are in */}
                {phase === "voting" && allVotesIn && (
                    <span
                        style={{
                            width: "12px",
                            height: "12px",
                            borderRadius: "50%",
                            background: "#22c55e",
                            display: "inline-block",
                            marginLeft: "8px",
                            boxShadow: "0 0 6px #22c55e",
                        }}
                        title="All votes submitted — ready to reveal"
                    />
                )}
            </div>

            {/* Action buttons */}
            <div style={{ display: "flex", gap: "12px" }}>
                {phase === "voting" && (
                    <button
                        onClick={onReveal}
                        className="btn btn-primary"
                        disabled={!canReveal}
                        style={{ fontSize: "0.8rem" }}
                        title={!canReveal ? "Set Job Duration first" : undefined}
                    >
                        Reveal &amp; Calculate
                    </button>
                )}
                {(phase === "waiting" || phase === "revealed") && hasMoreProjects && (
                    <button onClick={onNext} className="btn btn-primary" style={{ fontSize: "0.8rem" }}>
                        {phase === "waiting" ? "Start Session" : "Next Project →"}
                    </button>
                )}
                {phase === "revealed" && !hasMoreProjects && (
                    <button onClick={onNext} className="btn btn-primary" style={{ fontSize: "0.8rem" }}>
                        Finish Session
                    </button>
                )}
                {phase === "complete" && (
                    <button onClick={onStartDiscussion} className="btn btn-primary" style={{ fontSize: "0.8rem" }}>
                        Open Discussion Round →
                    </button>
                )}
                {phase === "discussion" && (
                    <button
                        onClick={() => { window.print(); onStartFeedback(); }}
                        className="btn btn-primary"
                        style={{ fontSize: "0.8rem" }}
                    >
                        Download Results &amp; Collect Feedback →
                    </button>
                )}
            </div>
        </div>
    );
}
