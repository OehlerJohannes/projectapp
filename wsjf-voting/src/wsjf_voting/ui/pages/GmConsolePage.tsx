import { useParams } from "@tanstack/react-router";
import { useSession } from "@/hooks/useSession";
import { ProjectCard } from "@/components/ProjectCard";
import { GmConsoleBar } from "@/components/GmConsoleBar";
import { LeaderboardTable } from "@/components/LeaderboardTable";
import { ResultsPanel } from "@/components/ResultsPanel";
import { DiscussionBoard } from "@/components/DiscussionBoard";
import { HeatmapTable } from "@/components/HeatmapTable";
import { PageFooter } from "@/components/PageFooter";
import { SwissLogo } from "@/components/SwissLogo";

export function GmConsolePage() {
    const { sessionId } = useParams({ from: "/gm/$sessionId" });
    const gmToken = sessionStorage.getItem(`gm_token_${sessionId}`) ?? "";

    const {
        connected,
        session,
        currentProject,
        phase,
        latestResult,
        allResults,
        discussionResults,
        currentJobSize,
        voteCount,
        feedbackCount,
        feedbackEntries,
        heatmapData,
        nextProject,
        reveal,
        setJobSize,
        startDiscussion,
        reorderDiscussion,
        overrideVotes,
        setComment,
        startFeedback,
    } = useSession(sessionId, "gm", "Game Master", gmToken);

    const hasMoreProjects =
        session != null &&
        session.project_index < session.projects.length - 1;

    const canReveal = currentJobSize > 0;

    const totalInSession = voteCount.total || session?.total_participants || 0;
    const allVotesIn = totalInSession > 0 && voteCount.cast >= totalInSession;

    return (
        <div
            style={{
                minHeight: "100vh",
                background: "var(--swiss-white)",
                paddingBottom: "100px",
                display: "flex",
                flexDirection: "column",
            }}
        >
            {/* Nav */}
            <nav className="swiss-nav" style={{ padding: "0 40px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                    <SwissLogo size={32} />
                    <span style={{ fontWeight: 700, fontSize: "0.8rem", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                        Product Backlog Prioritization
                    </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
                    {session && (
                        <div style={{ textAlign: "right" }}>
                            <p style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--swiss-gray-600)", marginBottom: "2px" }}>
                                Room Code
                            </p>
                            <p style={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "0.2em", color: "var(--swiss-black)", marginBottom: 0 }}>
                                #{session.room_code}
                            </p>
                        </div>
                    )}
                    <div
                        style={{
                            width: "8px",
                            height: "8px",
                            borderRadius: "50%",
                            background: connected ? "var(--swiss-success)" : "var(--swiss-gray-400)",
                        }}
                    />
                </div>
            </nav>

            <div style={{ flex: 1, maxWidth: "1280px", margin: "0 auto", padding: "60px 40px 0", width: "100%" }}>

                {/* Waiting state */}
                {phase === "waiting" && (
                    <div style={{ maxWidth: "560px" }}>
                        <p style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--swiss-red)", marginBottom: "16px" }}>
                            Waiting for Participants
                        </p>
                        <h1 style={{ fontSize: "2.5rem", marginBottom: "16px" }}>Session ready</h1>
                        <p style={{ color: "var(--swiss-gray-600)", lineHeight: 1.6 }}>
                            Ask participants to join at{" "}
                            <strong>{window.location.host}/join</strong> with room code{" "}
                            <strong>#{session?.room_code}</strong>.
                            <br />
                            Click <strong>Start Session</strong> when everyone is in.
                        </p>
                        {session && (
                            <p style={{ marginTop: "24px", fontSize: "1rem", color: "var(--swiss-gray-600)" }}>
                                {session.total_participants} participant
                                {session.total_participants !== 1 ? "s" : ""} connected
                            </p>
                        )}
                    </div>
                )}

                {/* Voting state */}
                {phase === "voting" && currentProject && (
                    <div>
                        <ProjectCard project={currentProject} index={session?.project_index} />

                        {/* All votes in indicator */}
                        {allVotesIn && (
                            <div
                                className="fade-in"
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "10px",
                                    padding: "12px 16px",
                                    background: "#dcfce7",
                                    borderLeft: "4px solid #22c55e",
                                    marginBottom: "24px",
                                }}
                            >
                                <span style={{ fontSize: "1rem" }}>🟢</span>
                                <span style={{ fontSize: "0.875rem", fontWeight: 700, color: "#166534" }}>
                                    All {totalInSession} participants have voted — you can reveal results.
                                </span>
                            </div>
                        )}

                        {/* Job Size */}
                        <div
                            style={{
                                marginBottom: "32px",
                                padding: "20px 24px",
                                border: "1px solid var(--swiss-gray-200)",
                                borderLeft: "4px solid var(--swiss-black)",
                            }}
                        >
                            <p style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--swiss-gray-600)", marginBottom: "4px" }}>
                                Job Duration (Tech Lead Estimate)
                            </p>
                            <p style={{ fontSize: "0.8125rem", color: "var(--swiss-gray-600)", marginBottom: "16px" }}>
                                Set the implementation effort before revealing results.
                                {currentJobSize === 0 && (
                                    <span style={{ color: "var(--swiss-red)", fontWeight: 700 }}> Required to reveal.</span>
                                )}
                            </p>
                            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                {[1, 2, 3, 4, 5, 6, 7, 8].map((v) => (
                                    <button
                                        key={v}
                                        onClick={() => setJobSize(currentProject.id, v)}
                                        style={{
                                            width: "44px",
                                            height: "44px",
                                            border: "1px solid",
                                            borderColor: currentJobSize === v ? "var(--swiss-black)" : "var(--swiss-gray-200)",
                                            background: currentJobSize === v ? "var(--swiss-black)" : "transparent",
                                            color: currentJobSize === v ? "white" : "var(--swiss-black)",
                                            fontWeight: 700,
                                            fontSize: "0.875rem",
                                            cursor: "pointer",
                                        }}
                                    >
                                        {v}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <p style={{ fontSize: "0.875rem", color: "var(--swiss-gray-600)", marginBottom: "32px" }}>
                            Waiting for votes… participants are scoring anonymously.
                        </p>
                    </div>
                )}

                {/* Revealed state */}
                {phase === "revealed" && currentProject && latestResult && (
                    <div className="fade-in">
                        <ProjectCard project={currentProject} index={session?.project_index} />
                        <ResultsPanel result={latestResult} />
                        {heatmapData && heatmapData.length > 0 && <HeatmapTable votes={heatmapData} />}
                    </div>
                )}

                {/* Complete state */}
                {phase === "complete" && (
                    <div className="fade-in" style={{ marginBottom: "48px" }}>
                        <span className="print-title">Product Backlog Prioritization — Session Results</span>
                        <span className="print-subtitle">Generated {new Date().toLocaleDateString()}</span>
                        <div className="no-print" style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "32px" }}>
                            <div>
                                <p style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--swiss-red)", marginBottom: "8px" }}>
                                    Session Complete
                                </p>
                                <h1 style={{ fontSize: "2.5rem", marginBottom: 0 }}>All projects scored.</h1>
                            </div>
                            <button onClick={() => window.print()} className="btn btn-secondary" style={{ fontSize: "0.75rem", whiteSpace: "nowrap" }}>
                                Export PDF
                            </button>
                        </div>
                        {allResults.length > 0 && <LeaderboardTable results={allResults} />}
                    </div>
                )}

                {/* Discussion Round */}
                {phase === "discussion" && (
                    <div className="fade-in">
                        <span className="print-title">Product Backlog Prioritization — Final Priority Order</span>
                        <span className="print-subtitle">Generated {new Date().toLocaleDateString()}</span>
                        <div className="no-print" style={{ marginBottom: "40px" }}>
                            <p style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--swiss-red)", marginBottom: "8px" }}>
                                Discussion Round
                            </p>
                            <h1 style={{ fontSize: "2.5rem", marginBottom: "8px" }}>Finalise Priority</h1>
                            <p style={{ color: "var(--swiss-gray-600)", marginBottom: 0 }}>
                                Drag rows to reorder · Click BV/TC/RR/JS values to override · Add notes per project.
                            </p>
                        </div>
                        <DiscussionBoard
                            results={discussionResults}
                            isGm={true}
                            onReorder={reorderDiscussion}
                            onOverride={(pid, bv, tc, rr, js) => overrideVotes(pid, bv, tc, rr, js)}
                            onSetComment={(pid, comment) => setComment(pid, comment)}
                        />
                    </div>
                )}

                {/* Feedback phase */}
                {phase === "feedback" && (
                    <div className="fade-in">
                        <p style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--swiss-red)", marginBottom: "16px" }}>
                            Feedback Round
                        </p>
                        <h1 style={{ fontSize: "2.5rem", marginBottom: "8px" }}>
                            Collecting feedback
                        </h1>
                        <p style={{ color: "var(--swiss-gray-600)", marginBottom: "32px" }}>
                            {feedbackCount.submitted} / {feedbackCount.total || session?.total_participants || 0} participants have submitted feedback.
                        </p>

                        {feedbackEntries.length > 0 && (
                            <div>
                                <p style={{ fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--swiss-gray-600)", marginBottom: "16px" }}>
                                    Submitted Feedback ({feedbackEntries.length})
                                </p>
                                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                                    {feedbackEntries.map((entry, i) => (
                                        <div
                                            key={i}
                                            className="fade-in"
                                            style={{
                                                padding: "16px 20px",
                                                border: "1px solid var(--swiss-gray-200)",
                                                borderLeft: "3px solid var(--swiss-black)",
                                            }}
                                        >
                                            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
                                                <span style={{ fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--swiss-gray-600)" }}>
                                                    Rating
                                                </span>
                                                <div style={{ display: "flex", gap: "3px" }}>
                                                    {[1, 2, 3, 4, 5].map((v) => (
                                                        <span
                                                            key={v}
                                                            style={{
                                                                width: "20px",
                                                                height: "20px",
                                                                background: v <= entry.rating ? "var(--swiss-black)" : "var(--swiss-gray-200)",
                                                                display: "inline-block",
                                                            }}
                                                        />
                                                    ))}
                                                </div>
                                                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--swiss-black)" }}>
                                                    {entry.rating}/5
                                                </span>
                                            </div>
                                            {entry.what_worked && (
                                                <p style={{ fontSize: "0.8rem", color: "var(--swiss-gray-600)", marginBottom: "4px" }}>
                                                    <strong>What worked:</strong> {entry.what_worked}
                                                </p>
                                            )}
                                            {entry.what_to_improve && (
                                                <p style={{ fontSize: "0.8rem", color: "var(--swiss-gray-600)", marginBottom: 0 }}>
                                                    <strong>To improve:</strong> {entry.what_to_improve}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <PageFooter />

            <GmConsoleBar
                phase={phase}
                votesCast={voteCount.cast}
                totalParticipants={totalInSession}
                onNext={nextProject}
                onReveal={reveal}
                onStartDiscussion={startDiscussion}
                onStartFeedback={startFeedback}
                hasMoreProjects={hasMoreProjects}
                canReveal={canReveal}
                feedbackSubmitted={feedbackCount.submitted}
                allVotesIn={allVotesIn}
            />
        </div>
    );
}
