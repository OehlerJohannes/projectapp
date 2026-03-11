import { useRef, useState } from "react";
import type { ProjectResult } from "@/hooks/useSession";

const ICON_LABELS: Record<string, string> = {
    "✈️": "Operational Safety",
    "⚡": "Efficiency",
    "💰": "Cost Reduction",
    "👨‍✈️": "Crew Support",
    "📊": "Data Visibility",
    "🔧": "Technical Stability",
};

const IN_PROGRESS_IDS = new Set([1, 2, 3, 4, 5]);
const PROJECT_ICONS: Record<number, string[]> = {
    1: ["📊"], 2: ["💰"], 3: ["⚡"], 4: ["⚡", "📊"], 5: ["🔧"],
    6: ["✈️", "👨‍✈️"], 7: ["💰"], 8: ["💰"], 9: ["📊"],
};

interface DiscussionBoardProps {
    results: ProjectResult[];
    isGm: boolean;
    onReorder?: (projectIds: number[]) => void;
    onOverride?: (projectId: number, bv: number, tc: number, rr: number, js: number) => void;
    onSetComment?: (projectId: number, comment: string) => void;
}

interface EditState {
    bv: string;
    tc: string;
    rr: string;
    js: string;
}

function EditableNum({
    value,
    integer,
    onChange,
}: {
    value: number;
    integer?: boolean;
    onChange: (v: number) => void;
}) {
    const [editing, setEditing] = useState(false);
    const [local, setLocal] = useState(String(value));

    if (!editing) {
        return (
            <span
                onClick={() => { setLocal(String(value)); setEditing(true); }}
                style={{
                    cursor: "pointer",
                    textDecoration: "underline dotted",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    color: "var(--swiss-black)",
                }}
                title="Click to edit"
            >
                {integer ? value : value.toFixed(1)}
            </span>
        );
    }

    return (
        <input
            autoFocus
            type="number"
            min={1}
            max={8}
            step={integer ? 1 : 0.1}
            value={local}
            onChange={(e) => setLocal(e.target.value)}
            onBlur={() => {
                const n = integer ? parseInt(local, 10) : parseFloat(local);
                if (!isNaN(n) && n >= 1 && n <= 8) onChange(n);
                setEditing(false);
            }}
            onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                if (e.key === "Escape") setEditing(false);
            }}
            style={{
                width: "48px",
                fontSize: "0.75rem",
                fontWeight: 700,
                padding: "2px 4px",
                border: "1px solid var(--swiss-black)",
                textAlign: "center",
            }}
        />
    );
}

export function DiscussionBoard({ results, isGm, onReorder, onOverride, onSetComment }: DiscussionBoardProps) {
    const [items, setItems] = useState<ProjectResult[]>(results);
    const [editStates, setEditStates] = useState<Record<number, EditState>>({});
    const [commentDraft, setCommentDraft] = useState<Record<number, string>>({});
    const dragIndex = useRef<number | null>(null);
    const dragOverIndex = useRef<number | null>(null);

    // Sync external updates (reorder broadcast)
    const prevIds = useRef<number[]>([]);
    const newIds = results.map((r) => r.project.id);
    if (
        newIds.length !== prevIds.current.length ||
        newIds.some((id, i) => id !== prevIds.current[i])
    ) {
        prevIds.current = newIds;
        setItems(results);
    }

    function handleDragStart(index: number) { dragIndex.current = index; }
    function handleDragOver(e: React.DragEvent, index: number) { e.preventDefault(); dragOverIndex.current = index; }
    function handleDrop() {
        if (dragIndex.current === null || dragOverIndex.current === null) return;
        if (dragIndex.current === dragOverIndex.current) return;
        const next = [...items];
        const [moved] = next.splice(dragIndex.current, 1);
        next.splice(dragOverIndex.current, 0, moved);
        dragIndex.current = null;
        dragOverIndex.current = null;
        setItems(next);
        onReorder?.(next.map((r) => r.project.id));
    }
    function handleDragEnd() { dragIndex.current = null; dragOverIndex.current = null; }

    function getEditState(result: ProjectResult): EditState {
        return editStates[result.project.id] ?? {
            bv: String(result.avg_business_value),
            tc: String(result.avg_time_criticality),
            rr: String(result.avg_risk_reduction),
            js: String(result.job_size),
        };
    }

    function triggerOverride(result: ProjectResult, key: keyof EditState, val: number) {
        const current = getEditState(result);
        const updated = { ...current, [key]: String(val) };
        setEditStates((prev) => ({ ...prev, [result.project.id]: updated }));
        const bv = key === "bv" ? val : parseFloat(current.bv);
        const tc = key === "tc" ? val : parseFloat(current.tc);
        const rr = key === "rr" ? val : parseFloat(current.rr);
        const js = key === "js" ? val : parseInt(current.js, 10);
        if (!isNaN(bv) && !isNaN(tc) && !isNaN(rr) && !isNaN(js)) {
            onOverride?.(result.project.id, bv, tc, rr, js);
        }
    }

    function getComment(result: ProjectResult): string {
        if (commentDraft[result.project.id] !== undefined) return commentDraft[result.project.id];
        // Always read from the results prop so WebSocket comment updates reach participants
        const fromProp = results.find((r) => r.project.id === result.project.id);
        return fromProp?.comment ?? result.comment ?? "";
    }

    return (
        <div>
            <div
                style={{
                    borderTop: "2px solid var(--swiss-black)",
                    borderBottom: "2px solid var(--swiss-black)",
                }}
            >
                {/* Header */}
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: isGm ? "40px 1fr 44px 44px 44px 36px 80px 28px" : "40px 1fr auto",
                        borderBottom: "1px solid var(--swiss-gray-200)",
                        padding: "8px 0",
                    }}
                >
                    {["#", "Project", ...(isGm ? ["BV", "TC", "RR", "JS", "WSJF", ""] : ["WSJF"])].map((h, i) => (
                        <span
                            key={i}
                            style={{
                                fontSize: "0.65rem",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: "0.1em",
                                color: "var(--swiss-gray-600)",
                                textAlign: i === 0 ? "center" : i > 1 ? "center" : "left",
                                paddingLeft: i === 1 ? "16px" : 0,
                                paddingRight: i === (isGm ? 6 : 2) ? "8px" : 0,
                            }}
                        >
                            {h}
                        </span>
                    ))}
                </div>

                {/* Rows */}
                {items.map((result, index) => {
                    const icons = PROJECT_ICONS[result.project.id] ?? [];
                    const inProgress = IN_PROGRESS_IDS.has(result.project.id);
                    const comment = getComment(result);

                    return (
                        <div key={result.project.id}>
                            {/* Main row */}
                            <div
                                draggable={isGm}
                                onDragStart={isGm ? () => handleDragStart(index) : undefined}
                                onDragOver={isGm ? (e) => handleDragOver(e, index) : undefined}
                                onDrop={isGm ? handleDrop : undefined}
                                onDragEnd={isGm ? handleDragEnd : undefined}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: isGm ? "40px 1fr 44px 44px 44px 36px 80px 28px" : "40px 1fr auto",
                                    alignItems: "center",
                                    borderBottom: (isGm || comment) ? "none" : "1px solid var(--swiss-gray-200)",
                                    padding: "14px 0 8px",
                                    cursor: isGm ? "grab" : "default",
                                    userSelect: "none",
                                    background: "var(--swiss-white)",
                                    transition: "background 0.1s",
                                }}
                                onMouseEnter={(e) => {
                                    if (isGm)
                                        (e.currentTarget as HTMLDivElement).style.background = "var(--swiss-gray-100)";
                                }}
                                onMouseLeave={(e) => {
                                    (e.currentTarget as HTMLDivElement).style.background = "var(--swiss-white)";
                                }}
                            >
                                {/* Rank */}
                                <span
                                    style={{
                                        fontSize: "1.25rem",
                                        fontWeight: 700,
                                        color: index === 0 ? "var(--swiss-red)" : "var(--swiss-gray-400)",
                                        textAlign: "center",
                                        fontVariantNumeric: "tabular-nums",
                                    }}
                                >
                                    {index + 1}
                                </span>

                                {/* Title + icons */}
                                <div style={{ paddingLeft: "16px", paddingRight: "12px" }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                                        <p style={{ fontWeight: 700, fontSize: "0.875rem", marginBottom: "2px", color: "var(--swiss-black)" }}>
                                            {result.project.title}
                                        </p>
                                        {icons.map((icon, i) => (
                                            <span
                                                key={i}
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    gap: "3px",
                                                    fontSize: "0.6rem",
                                                    fontWeight: 700,
                                                    textTransform: "uppercase",
                                                    letterSpacing: "0.05em",
                                                    color: "var(--swiss-gray-600)",
                                                    border: "1px solid var(--swiss-gray-200)",
                                                    padding: "2px 6px",
                                                }}
                                            >
                                                <span style={{ fontSize: "0.8rem", lineHeight: 1 }}>{icon}</span>
                                                {ICON_LABELS[icon] ?? icon}
                                            </span>
                                        ))}
                                        {inProgress && (
                                            <span style={{ fontSize: "0.55rem", fontWeight: 700, textTransform: "uppercase", background: "#2563eb", color: "white", padding: "2px 5px" }}>
                                                In Progress
                                            </span>
                                        )}
                                    </div>
                                    {!isGm && (
                                        <p style={{ fontSize: "0.75rem", color: "var(--swiss-gray-600)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "480px", marginBottom: 0 }}>
                                            {result.project.description}
                                        </p>
                                    )}
                                </div>

                                {/* GM: editable BV/TC/RR/JS */}
                                {isGm && (
                                    <>
                                        <div style={{ textAlign: "center" }}>
                                            <EditableNum value={result.avg_business_value} onChange={(v) => triggerOverride(result, "bv", v)} />
                                        </div>
                                        <div style={{ textAlign: "center" }}>
                                            <EditableNum value={result.avg_time_criticality} onChange={(v) => triggerOverride(result, "tc", v)} />
                                        </div>
                                        <div style={{ textAlign: "center" }}>
                                            <EditableNum value={result.avg_risk_reduction} onChange={(v) => triggerOverride(result, "rr", v)} />
                                        </div>
                                        <div style={{ textAlign: "center" }}>
                                            <EditableNum value={result.job_size} integer onChange={(v) => triggerOverride(result, "js", v)} />
                                        </div>
                                    </>
                                )}

                                {/* WSJF badge */}
                                <div style={{ display: "flex", alignItems: "center", gap: "6px", paddingRight: "8px", justifyContent: "flex-end" }}>
                                    {isGm && (
                                        <span style={{ fontSize: "1rem", color: "var(--swiss-gray-400)", lineHeight: 1 }} title="Drag to reorder">⠿</span>
                                    )}
                                    <span
                                        style={{
                                            fontSize: "0.875rem",
                                            fontWeight: 700,
                                            fontVariantNumeric: "tabular-nums",
                                            background: index === 0 ? "var(--swiss-red)" : "var(--swiss-gray-100)",
                                            color: index === 0 ? "white" : "var(--swiss-black)",
                                            padding: "4px 10px",
                                            minWidth: "56px",
                                            textAlign: "center",
                                        }}
                                    >
                                        {result.wsjf_score.toFixed(2)}
                                    </span>
                                </div>
                            </div>

                            {/* Comment row — always shown if comment exists, editable for GM */}
                            {(isGm || comment) && (
                                <div
                                    style={{
                                        paddingLeft: "40px",
                                        paddingRight: "40px",
                                        paddingBottom: "12px",
                                        borderBottom: "1px solid var(--swiss-gray-200)",
                                        background: "var(--swiss-white)",
                                    }}
                                >
                                    {isGm ? (
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                            <span style={{ fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--swiss-gray-600)", whiteSpace: "nowrap" }}>
                                                Note:
                                            </span>
                                            <input
                                                type="text"
                                                placeholder="Add a note for this project (visible in PDF)"
                                                value={comment}
                                                onChange={(e) => setCommentDraft((prev) => ({ ...prev, [result.project.id]: e.target.value }))}
                                                onBlur={() => {
                                                    const val = commentDraft[result.project.id] ?? result.comment ?? "";
                                                    onSetComment?.(result.project.id, val);
                                                }}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                                                }}
                                                style={{
                                                    flex: 1,
                                                    fontSize: "0.8rem",
                                                    padding: "4px 8px",
                                                    border: "1px solid var(--swiss-gray-200)",
                                                    fontFamily: "inherit",
                                                    color: "var(--swiss-gray-600)",
                                                }}
                                            />
                                        </div>
                                    ) : (
                                        comment && (
                                            <p style={{ fontSize: "0.8rem", color: "var(--swiss-gray-600)", fontStyle: "italic", marginBottom: 0 }}>
                                                📝 {comment}
                                            </p>
                                        )
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {isGm && (
                <p style={{ fontSize: "0.65rem", color: "var(--swiss-gray-400)", marginTop: "8px" }}>
                    Click BV / TC / RR / JS values to edit · Drag rows to reorder · Notes appear in PDF
                </p>
            )}
        </div>
    );
}
