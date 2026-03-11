export interface ParticipantVoteData {
    participant_idx: number;
    business_value: number | null;
    time_criticality: number | null;
    risk_reduction: number | null;
    skipped: boolean;
}

interface HeatmapTableProps {
    votes: ParticipantVoteData[];
}

const CRITERIA = [
    { key: "business_value" as const, label: "Business Value" },
    { key: "time_criticality" as const, label: "Time Criticality" },
    { key: "risk_reduction" as const, label: "Risk Reduction" },
];

function rowColor(spread: number) {
    if (spread <= 2) return { bg: "#dcfce7", border: "#22c55e", label: "High alignment" };
    if (spread <= 4) return { bg: "#fef9c3", border: "#eab308", label: "Medium diff" };
    return { bg: "#fee2e2", border: "#ef4444", label: "Strong disagreement" };
}

export function HeatmapTable({ votes }: HeatmapTableProps) {
    if (votes.length === 0) return null;

    return (
        <div style={{ marginTop: "28px" }}>
            <p
                style={{
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.12em",
                    color: "var(--swiss-gray-600)",
                    marginBottom: "8px",
                }}
            >
                Vote Heatmap
            </p>
            <div style={{ overflowX: "auto" }}>
                <table
                    style={{
                        borderCollapse: "collapse",
                        width: "100%",
                        fontSize: "0.8125rem",
                        borderTop: "2px solid var(--swiss-black)",
                        borderBottom: "2px solid var(--swiss-black)",
                    }}
                >
                    <thead>
                        <tr>
                            <th
                                style={{
                                    padding: "6px 10px",
                                    textAlign: "left",
                                    borderBottom: "1px solid var(--swiss-gray-200)",
                                    fontWeight: 700,
                                    fontSize: "0.65rem",
                                    textTransform: "uppercase",
                                    letterSpacing: "0.08em",
                                    color: "var(--swiss-gray-600)",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                Criterion
                            </th>
                            {votes.map((v) => (
                                <th
                                    key={v.participant_idx}
                                    style={{
                                        padding: "6px 10px",
                                        textAlign: "center",
                                        borderBottom: "1px solid var(--swiss-gray-200)",
                                        fontWeight: 700,
                                        fontSize: "0.65rem",
                                        textTransform: "uppercase",
                                        letterSpacing: "0.08em",
                                        color: "var(--swiss-gray-600)",
                                        minWidth: "44px",
                                    }}
                                >
                                    P{v.participant_idx}
                                </th>
                            ))}
                            <th
                                style={{
                                    padding: "6px 10px",
                                    textAlign: "center",
                                    borderBottom: "1px solid var(--swiss-gray-200)",
                                    fontWeight: 700,
                                    fontSize: "0.65rem",
                                    textTransform: "uppercase",
                                    letterSpacing: "0.08em",
                                    color: "var(--swiss-red)",
                                    minWidth: "52px",
                                }}
                            >
                                Avg
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {CRITERIA.map(({ key, label }) => {
                            const vals = votes
                                .filter((v) => !v.skipped && v[key] != null)
                                .map((v) => v[key] as number);
                            const avg =
                                vals.length > 0
                                    ? vals.reduce((a, b) => a + b, 0) / vals.length
                                    : 0;
                            const spread =
                                vals.length > 1
                                    ? Math.max(...vals) - Math.min(...vals)
                                    : 0;
                            const { bg, border } = rowColor(spread);

                            return (
                                <tr key={key} style={{ background: bg }}>
                                    <td
                                        style={{
                                            padding: "8px 10px",
                                            fontWeight: 700,
                                            fontSize: "0.75rem",
                                            borderBottom: "1px solid var(--swiss-gray-200)",
                                            borderLeft: `3px solid ${border}`,
                                            whiteSpace: "nowrap",
                                        }}
                                    >
                                        {label}
                                    </td>
                                    {votes.map((v) => (
                                        <td
                                            key={v.participant_idx}
                                            style={{
                                                padding: "8px 10px",
                                                textAlign: "center",
                                                borderBottom: "1px solid var(--swiss-gray-200)",
                                                fontVariantNumeric: "tabular-nums",
                                                fontWeight: v.skipped ? 400 : 700,
                                            }}
                                        >
                                            {v.skipped ? (
                                                <span
                                                    style={{
                                                        color: "var(--swiss-gray-400)",
                                                        fontSize: "0.7rem",
                                                        fontStyle: "italic",
                                                    }}
                                                >
                                                    Skip
                                                </span>
                                            ) : (
                                                v[key] ?? "—"
                                            )}
                                        </td>
                                    ))}
                                    <td
                                        style={{
                                            padding: "8px 10px",
                                            textAlign: "center",
                                            borderBottom: "1px solid var(--swiss-gray-200)",
                                            fontWeight: 700,
                                            fontVariantNumeric: "tabular-nums",
                                            color: "var(--swiss-red)",
                                        }}
                                    >
                                        {vals.length > 0 ? avg.toFixed(1) : "—"}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <div
                style={{
                    display: "flex",
                    gap: "16px",
                    marginTop: "8px",
                    fontSize: "0.7rem",
                    color: "var(--swiss-gray-600)",
                    flexWrap: "wrap",
                }}
            >
                <span>
                    <span
                        style={{
                            display: "inline-block",
                            width: "10px",
                            height: "10px",
                            background: "#22c55e",
                            verticalAlign: "middle",
                            marginRight: "4px",
                        }}
                    />
                    0–2 High alignment
                </span>
                <span>
                    <span
                        style={{
                            display: "inline-block",
                            width: "10px",
                            height: "10px",
                            background: "#eab308",
                            verticalAlign: "middle",
                            marginRight: "4px",
                        }}
                    />
                    3–4 Medium difference
                </span>
                <span>
                    <span
                        style={{
                            display: "inline-block",
                            width: "10px",
                            height: "10px",
                            background: "#ef4444",
                            verticalAlign: "middle",
                            marginRight: "4px",
                        }}
                    />
                    ≥5 Strong disagreement
                </span>
            </div>
        </div>
    );
}
