import { useEffect, useRef, useState, useCallback } from "react";

// ---------------------------------------------------------------------------
// Types (mirror the backend models)
// ---------------------------------------------------------------------------

export interface Project {
    id: number;
    title: string;
    description: string;
}

export interface ProjectResult {
    project: Project;
    avg_business_value: number;
    avg_time_criticality: number;
    avg_risk_reduction: number;
    job_size: number;
    wsjf_score: number;
}

export type SessionPhase = "waiting" | "voting" | "revealed" | "complete" | "discussion" | "feedback";

export interface SessionState {
    session_id: string;
    room_code: string;
    current_project_id: number | null;
    phase: SessionPhase;
    votes_cast: number;
    total_participants: number;
    project_index: number;
    projects: Project[];
    results: ProjectResult[];
    discussion_order: number[];
    project_job_sizes: Record<number, number>;
    feedback_count: number;
}

export interface VotePayload {
    project_id: number;
    business_value: number;
    time_criticality: number;
    risk_reduction: number;
}

export interface VoteCount {
    cast: number;
    total: number;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useSession(
    sessionId: string,
    role: "gm" | "participant",
    name: string,
    gmToken: string = "",
) {
    const ws = useRef<WebSocket | null>(null);
    const [connected, setConnected] = useState(false);
    const [session, setSession] = useState<SessionState | null>(null);
    const [currentProject, setCurrentProject] = useState<Project | null>(null);
    const [phase, setPhase] = useState<SessionPhase>("waiting");
    const [latestResult, setLatestResult] = useState<ProjectResult | null>(null);
    const [allResults, setAllResults] = useState<ProjectResult[]>([]);
    const [voteCount, setVoteCount] = useState<VoteCount>({ cast: 0, total: 0 });
    const [discussionResults, setDiscussionResults] = useState<ProjectResult[]>([]);
    const [currentJobSize, setCurrentJobSize] = useState<number>(0);
    const [feedbackCount, setFeedbackCount] = useState<{ submitted: number; total: number }>({ submitted: 0, total: 0 });
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!sessionId) return;

        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const params = new URLSearchParams({
            role,
            name,
            ...(role === "gm" && gmToken ? { token: gmToken } : {}),
        });
        const url = `${protocol}//${window.location.host}/ws/${sessionId}?${params}`;

        const socket = new WebSocket(url);
        ws.current = socket;

        socket.onopen = () => setConnected(true);
        socket.onclose = () => setConnected(false);
        socket.onerror = () => setError("WebSocket connection failed");

        socket.onmessage = (event: MessageEvent) => {
            const msg = JSON.parse(event.data as string);

            switch (msg.type) {
                case "session_state": {
                    const s = msg.session as SessionState;
                    setSession(s);
                    setPhase(s.phase);
                    setAllResults(s.results);
                    if (s.current_project_id != null) {
                        const p = s.projects.find((x) => x.id === s.current_project_id) ?? null;
                        setCurrentProject(p);
                        setCurrentJobSize(s.project_job_sizes[s.current_project_id] ?? 0);
                    }
                    if (s.phase === "discussion" && s.discussion_order.length > 0) {
                        const resultMap = new Map(s.results.map((r) => [r.project.id, r]));
                        setDiscussionResults(
                            s.discussion_order.map((id) => resultMap.get(id)!).filter(Boolean),
                        );
                    }
                    break;
                }
                case "project_changed": {
                    setCurrentProject(msg.project as Project);
                    setPhase(msg.phase as SessionPhase);
                    setLatestResult(null);
                    setVoteCount({ cast: 0, total: 0 });
                    setCurrentJobSize(0);
                    // Keep session.project_index in sync so ProjectCard shows the right number
                    setSession((prev) =>
                        prev ? { ...prev, project_index: msg.project_index as number, phase: msg.phase as SessionPhase } : prev,
                    );
                    break;
                }
                case "job_size_set": {
                    const pid = msg.project_id as number;
                    const js = msg.job_size as number;
                    setCurrentJobSize(js);
                    setSession((prev) =>
                        prev
                            ? { ...prev, project_job_sizes: { ...prev.project_job_sizes, [pid]: js } }
                            : prev,
                    );
                    break;
                }
                case "results_revealed": {
                    const r = msg.result as ProjectResult;
                    setLatestResult(r);
                    setPhase("revealed");
                    setAllResults((prev) => [...prev, r]);
                    break;
                }
                case "vote_count": {
                    setVoteCount({ cast: msg.cast as number, total: msg.total as number });
                    break;
                }
                case "session_complete": {
                    setPhase("complete");
                    setAllResults(msg.results as ProjectResult[]);
                    setCurrentProject(null);
                    break;
                }
                case "participant_left": {
                    setVoteCount((prev) => ({
                        ...prev,
                        total: msg.total_participants as number,
                    }));
                    break;
                }
                case "discussion_started":
                case "order_changed": {
                    setDiscussionResults(msg.ordered_results as ProjectResult[]);
                    setPhase("discussion");
                    break;
                }
                case "feedback_started": {
                    setPhase("feedback");
                    break;
                }
                case "feedback_count": {
                    setFeedbackCount({ submitted: msg.submitted as number, total: msg.total as number });
                    break;
                }
                case "error": {
                    setError(msg.detail as string);
                    break;
                }
            }
        };

        return () => {
            socket.close();
            ws.current = null;
        };
    }, [sessionId, role, name, gmToken]);

    const send = useCallback((payload: object) => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify(payload));
        }
    }, []);

    const sendVote = useCallback(
        (vote: VotePayload) => send({ type: "vote", ...vote }),
        [send],
    );

    const nextProject = useCallback(
        () => send({ type: "next_project", gm_token: gmToken }),
        [send, gmToken],
    );

    const reveal = useCallback(
        () => send({ type: "reveal", gm_token: gmToken }),
        [send, gmToken],
    );

    const setJobSize = useCallback(
        (projectId: number, jobSize: number) =>
            send({ type: "set_job_size", gm_token: gmToken, project_id: projectId, job_size: jobSize }),
        [send, gmToken],
    );

    const startDiscussion = useCallback(
        () => send({ type: "start_discussion", gm_token: gmToken }),
        [send, gmToken],
    );

    const reorderDiscussion = useCallback(
        (projectIds: number[]) => send({ type: "reorder", gm_token: gmToken, project_ids: projectIds }),
        [send, gmToken],
    );

    const startFeedback = useCallback(
        () => send({ type: "start_feedback", gm_token: gmToken }),
        [send, gmToken],
    );

    const submitFeedback = useCallback(
        (rating: number, whatWorked: string, whatToImprove: string) =>
            send({ type: "submit_feedback", rating, what_worked: whatWorked, what_to_improve: whatToImprove }),
        [send],
    );

    return {
        connected,
        session,
        currentProject,
        phase,
        latestResult,
        allResults,
        discussionResults,
        currentJobSize,
        voteCount,
        error,
        sendVote,
        nextProject,
        reveal,
        setJobSize,
        startDiscussion,
        reorderDiscussion,
        startFeedback,
        submitFeedback,
        feedbackCount,
    };
}
