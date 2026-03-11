import { useState, useEffect } from "react";
import { useParams, useSearch } from "@tanstack/react-router";
import { useSession, type VotePayload } from "@/hooks/useSession";
import { ProjectCard } from "@/components/ProjectCard";
import { VoteButtons } from "@/components/VoteButtons";
import { ResultsPanel } from "@/components/ResultsPanel";
import { LeaderboardTable } from "@/components/LeaderboardTable";
import { DiscussionBoard } from "@/components/DiscussionBoard";
import { FeedbackForm } from "@/components/FeedbackForm";

export function VotingPage() {
    const { sessionId } = useParams({ from: "/session/$sessionId" });
    const search = useSearch({ from: "/session/$sessionId" });
    const participantName = (search as { name?: string }).name ?? "Anonymous";

    const { connected, currentProject, phase, latestResult, allResults, discussionResults, sendVote, submitFeedback, session } =
        useSession(sessionId, "participant", participantName);

    const [votes, setVotes] = useState<Partial<VotePayload>>({});
    const [submitted, setSubmitted] = useState(false);

    // Reset vote state when project changes
    useEffect(() => {
        setVotes({});
        setSubmitted(false);
    }, [currentProject?.id]);

    const allSelected =
        votes.business_value != null &&
        votes.time_criticality != null &&
        votes.risk_reduction != null;

    function handleSubmit() {
        if (!currentProject || !allSelected) return;
        sendVote({
            project_id: currentProject.id,
            business_value: votes.business_value!,
            time_criticality: votes.time_criticality!,
            risk_reduction: votes.risk_reduction!,
        });
        setSubmitted(true);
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
            {/* Nav */}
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
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span className="text-secondary">{participantName}</span>
                    <div
                        style={{
                            width: "8px",
                            height: "8px",
                            borderRadius: "50%",
                            background: connected
                                ? "var(--swiss-success)"
                                : "var(--swiss-gray-400)",
                        }}
                    />
                </div>
            </nav>

            <div
                style={{
                    flex: 1,
                    maxWidth: "800px",
                    margin: "0 auto",
                    padding: "60px 40px",
                    width: "100%",
                }}
            >
                {/* Waiting for session to start */}
                {phase === "waiting" && (
                    <div className="fade-in">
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
                            Connected
                        </p>
                        <h1 style={{ fontSize: "2.5rem", marginBottom: "16px" }}>
                            Waiting for the Game Master…
                        </h1>
                        <p style={{ color: "var(--swiss-gray-600)" }}>
                            The session will start shortly. You'll see the first project automatically.
                        </p>
                    </div>
                )}

                {/* Voting phase */}
                {phase === "voting" && currentProject && (
                    <div className="fade-in">
                        <ProjectCard
                            project={currentProject}
                            index={session?.project_index}
                        />

                        {!submitted ? (
                            <div>
                                <VoteButtons
                                    label="User / Business Value"
                                    sublabel="How much value does this deliver to the customer?"
                                    value={votes.business_value ?? null}
                                    onChange={(v) =>
                                        setVotes((p) => ({ ...p, business_value: v }))
                                    }
                                />
                                <VoteButtons
                                    label="Time Criticality"
                                    sublabel="What's the cost of delay?"
                                    value={votes.time_criticality ?? null}
                                    onChange={(v) =>
                                        setVotes((p) => ({ ...p, time_criticality: v }))
                                    }
                                />
                                <VoteButtons
                                    label="Risk Reduction / Opportunity Enablement"
                                    sublabel="Does this prevent future risk or open new opportunities?"
                                    value={votes.risk_reduction ?? null}
                                    onChange={(v) =>
                                        setVotes((p) => ({ ...p, risk_reduction: v }))
                                    }
                                />

                                <div
                                    style={{
                                        borderTop: "1px solid var(--swiss-gray-200)",
                                        paddingTop: "24px",
                                        marginTop: "8px",
                                    }}
                                >
                                    <button
                                        className="btn btn-primary"
                                        onClick={handleSubmit}
                                        disabled={!allSelected}
                                        style={{ minWidth: "200px" }}
                                    >
                                        Submit Vote
                                    </button>
                                    {!allSelected && (
                                        <p
                                            className="text-secondary"
                                            style={{ marginTop: "8px" }}
                                        >
                                            Select a value for each metric to continue.
                                        </p>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div
                                className="fade-in"
                                style={{
                                    borderTop: "1px solid var(--swiss-gray-200)",
                                    paddingTop: "32px",
                                }}
                            >
                                <p
                                    style={{
                                        fontSize: "0.75rem",
                                        fontWeight: 700,
                                        textTransform: "uppercase",
                                        letterSpacing: "0.15em",
                                        color: "var(--swiss-success)",
                                        marginBottom: "12px",
                                    }}
                                >
                                    Vote Submitted
                                </p>
                                <p style={{ color: "var(--swiss-gray-600)" }}>
                                    Waiting for the Game Master to reveal results…
                                </p>
                                <p className="text-secondary" style={{ marginTop: "8px" }}>
                                    You can still change your vote by scrolling up.
                                </p>
                                <button
                                    className="btn btn-secondary"
                                    style={{ marginTop: "16px" }}
                                    onClick={() => setSubmitted(false)}
                                >
                                    Change Vote
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Revealed phase */}
                {phase === "revealed" && currentProject && latestResult && (
                    <div className="fade-in">
                        <ProjectCard
                            project={currentProject}
                            index={session?.project_index}
                        />
                        <ResultsPanel result={latestResult} />
                        <p style={{ color: "var(--swiss-gray-600)" }}>
                            Waiting for the Game Master to continue…
                        </p>
                    </div>
                )}

                {/* Complete phase */}
                {phase === "complete" && (
                    <div className="fade-in">
                        <span className="print-title">Product Backlog Prioritization — Session Results</span>
                        <span className="print-subtitle">Generated {new Date().toLocaleDateString()}</span>
                        <div className="no-print" style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "32px" }}>
                            <div>
                                <p style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--swiss-red)", marginBottom: "8px" }}>
                                    Session Complete
                                </p>
                                <h1 style={{ fontSize: "2.5rem", marginBottom: 0 }}>All projects scored!</h1>
                            </div>
                            <button
                                onClick={() => window.print()}
                                className="btn btn-secondary"
                                style={{ fontSize: "0.75rem", whiteSpace: "nowrap" }}
                            >
                                Export PDF
                            </button>
                        </div>
                        {allResults.length > 0 && (
                            <LeaderboardTable results={allResults} />
                        )}
                        <p className="no-print" style={{ color: "var(--swiss-gray-600)", marginTop: "24px" }}>
                            Waiting for the Game Master to open the discussion round…
                        </p>
                    </div>
                )}

                {/* Feedback phase */}
                {phase === "feedback" && (
                    <div className="fade-in">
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
                            Feedback
                        </p>
                        <h1 style={{ fontSize: "2.5rem", marginBottom: "8px" }}>
                            How was the session?
                        </h1>
                        <p style={{ color: "var(--swiss-gray-600)", marginBottom: "40px" }}>
                            Your feedback is anonymous and helps us improve the process.
                        </p>
                        <FeedbackForm onSubmit={submitFeedback} />
                    </div>
                )}

                {/* Discussion phase */}
                {phase === "discussion" && (
                    <div className="fade-in">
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
                            Discussion Round
                        </p>
                        <h1 style={{ fontSize: "2.5rem", marginBottom: "8px" }}>
                            Priority Board
                        </h1>
                        <p style={{ color: "var(--swiss-gray-600)", marginBottom: "40px" }}>
                            The Game Master is finalising the priority order.
                        </p>
                        <DiscussionBoard
                            results={discussionResults}
                            isGm={false}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
