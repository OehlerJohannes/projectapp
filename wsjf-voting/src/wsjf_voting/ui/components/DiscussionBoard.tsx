import { useRef, useState } from "react";
import type { ProjectResult } from "@/hooks/useSession";

interface DiscussionBoardProps {
    results: ProjectResult[];
    isGm: boolean;
    onReorder?: (projectIds: number[]) => void;
}

export function DiscussionBoard({ results, isGm, onReorder }: DiscussionBoardProps) {
    const [items, setItems] = useState<ProjectResult[]>(results);
    const dragIndex = useRef<number | null>(null);
    const dragOverIndex = useRef<number | null>(null);

    // Sync external updates (broadcast from other clients)
    // If the results list changed length or IDs, reset local state
    const prevIds = useRef<number[]>([]);
    const newIds = results.map((r) => r.project.id);
    if (
        newIds.length !== prevIds.current.length ||
        newIds.some((id, i) => id !== prevIds.current[i])
    ) {
        prevIds.current = newIds;
        // eslint-disable-next-line react-hooks/rules-of-hooks -- intentional sync
        setItems(results);
    }

    function handleDragStart(index: number) {
        dragIndex.current = index;
    }

    function handleDragOver(e: React.DragEvent, index: number) {
        e.preventDefault();
        dragOverIndex.current = index;
    }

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

    function handleDragEnd() {
        dragIndex.current = null;
        dragOverIndex.current = null;
    }

    return (
        <div>
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "40px 1fr auto",
                    gap: "0",
                    borderTop: "2px solid var(--swiss-black)",
                    borderBottom: "2px solid var(--swiss-black)",
                }}
            >
                {/* Header */}
                <div
                    style={{
                        gridColumn: "1 / -1",
                        display: "grid",
                        gridTemplateColumns: "40px 1fr auto",
                        borderBottom: "1px solid var(--swiss-gray-200)",
                        padding: "8px 0",
                    }}
                >
                    <span
                        style={{
                            fontSize: "0.65rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.1em",
                            color: "var(--swiss-gray-600)",
                            textAlign: "center",
                        }}
                    >
                        #
                    </span>
                    <span
                        style={{
                            fontSize: "0.65rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.1em",
                            color: "var(--swiss-gray-600)",
                            paddingLeft: "16px",
                        }}
                    >
                        Project
                    </span>
                    <span
                        style={{
                            fontSize: "0.65rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.1em",
                            color: "var(--swiss-gray-600)",
                            paddingRight: "8px",
                            textAlign: "right",
                            minWidth: "80px",
                        }}
                    >
                        WSJF
                    </span>
                </div>

                {/* Rows */}
                {items.map((result, index) => (
                    <div
                        key={result.project.id}
                        draggable={isGm}
                        onDragStart={isGm ? () => handleDragStart(index) : undefined}
                        onDragOver={isGm ? (e) => handleDragOver(e, index) : undefined}
                        onDrop={isGm ? handleDrop : undefined}
                        onDragEnd={isGm ? handleDragEnd : undefined}
                        style={{
                            gridColumn: "1 / -1",
                            display: "grid",
                            gridTemplateColumns: "40px 1fr auto",
                            alignItems: "center",
                            borderBottom: "1px solid var(--swiss-gray-200)",
                            padding: "16px 0",
                            cursor: isGm ? "grab" : "default",
                            userSelect: "none",
                            background: "var(--swiss-white)",
                            transition: "background 0.1s",
                        }}
                        onMouseEnter={(e) => {
                            if (isGm)
                                (e.currentTarget as HTMLDivElement).style.background =
                                    "var(--swiss-gray-100)";
                        }}
                        onMouseLeave={(e) => {
                            (e.currentTarget as HTMLDivElement).style.background =
                                "var(--swiss-white)";
                        }}
                    >
                        {/* Rank */}
                        <span
                            style={{
                                fontSize: "1.25rem",
                                fontWeight: 700,
                                color:
                                    index === 0
                                        ? "var(--swiss-red)"
                                        : "var(--swiss-gray-400)",
                                textAlign: "center",
                                fontVariantNumeric: "tabular-nums",
                            }}
                        >
                            {index + 1}
                        </span>

                        {/* Title + description */}
                        <div style={{ paddingLeft: "16px", paddingRight: "24px" }}>
                            <p
                                style={{
                                    fontWeight: 700,
                                    fontSize: "0.9375rem",
                                    marginBottom: "2px",
                                    color: "var(--swiss-black)",
                                }}
                            >
                                {result.project.title}
                            </p>
                            <p
                                style={{
                                    fontSize: "0.8125rem",
                                    color: "var(--swiss-gray-600)",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                    maxWidth: "480px",
                                    marginBottom: 0,
                                }}
                            >
                                {result.project.description}
                            </p>
                        </div>

                        {/* WSJF badge */}
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                                paddingRight: "8px",
                            }}
                        >
                            {isGm && (
                                <span
                                    style={{
                                        fontSize: "1rem",
                                        color: "var(--swiss-gray-400)",
                                        lineHeight: 1,
                                    }}
                                    title="Drag to reorder"
                                >
                                    ⠿
                                </span>
                            )}
                            <span
                                style={{
                                    fontSize: "0.875rem",
                                    fontWeight: 700,
                                    fontVariantNumeric: "tabular-nums",
                                    background:
                                        index === 0 ? "var(--swiss-red)" : "var(--swiss-gray-100)",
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
                ))}
            </div>
        </div>
    );
}
