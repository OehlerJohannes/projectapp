import type { ProjectResult } from "@/hooks/useSession";

interface LeaderboardTableProps {
    results: ProjectResult[];
}

export function LeaderboardTable({ results }: LeaderboardTableProps) {
    if (results.length === 0) return null;

    const sorted = [...results].sort((a, b) => b.wsjf_score - a.wsjf_score);

    return (
        <div>
            <h2
                style={{
                    fontSize: "1rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    marginBottom: "16px",
                    color: "var(--swiss-black)",
                }}
            >
                Leaderboard
            </h2>
            <div style={{ overflowX: "auto" }}>
                <table
                    style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        fontSize: "0.875rem",
                    }}
                >
                    <thead>
                        <tr
                            style={{
                                borderBottom: "2px solid var(--swiss-black)",
                            }}
                        >
                            {["#", "Project", "BV", "TC", "RR", "JS", "WSJF"].map((h) => (
                                <th
                                    key={h}
                                    style={{
                                        padding: "8px 12px",
                                        textAlign: h === "Project" || h === "#" ? "left" : "right",
                                        fontWeight: 700,
                                        fontSize: "0.7rem",
                                        textTransform: "uppercase",
                                        letterSpacing: "0.08em",
                                        color: "var(--swiss-gray-600)",
                                        whiteSpace: "nowrap",
                                    }}
                                >
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {sorted.map((r, i) => (
                            <tr
                                key={r.project.id}
                                style={{
                                    borderBottom: "1px solid var(--swiss-gray-200)",
                                    background: i === 0 ? "var(--swiss-gray-100)" : "transparent",
                                }}
                            >
                                <td
                                    style={{
                                        padding: "10px 12px",
                                        fontWeight: 700,
                                        color: i === 0 ? "var(--swiss-red)" : "var(--swiss-gray-600)",
                                    }}
                                >
                                    {i + 1}
                                </td>
                                <td
                                    style={{
                                        padding: "10px 12px",
                                        fontWeight: i === 0 ? 700 : 400,
                                        maxWidth: "260px",
                                    }}
                                >
                                    {r.project.title}
                                </td>
                                {[
                                    r.avg_business_value,
                                    r.avg_time_criticality,
                                    r.avg_risk_reduction,
                                ].map((val, j) => (
                                    <td
                                        key={j}
                                        style={{
                                            padding: "10px 12px",
                                            textAlign: "right",
                                            color: "var(--swiss-gray-600)",
                                            fontVariantNumeric: "tabular-nums",
                                        }}
                                    >
                                        {val.toFixed(1)}
                                    </td>
                                ))}
                                <td
                                    style={{
                                        padding: "10px 12px",
                                        textAlign: "right",
                                        color: "var(--swiss-gray-600)",
                                        fontVariantNumeric: "tabular-nums",
                                    }}
                                >
                                    {r.job_size}
                                </td>
                                <td
                                    style={{
                                        padding: "10px 12px",
                                        textAlign: "right",
                                        fontWeight: 700,
                                        color: i === 0 ? "var(--swiss-red)" : "var(--swiss-black)",
                                        fontVariantNumeric: "tabular-nums",
                                        fontSize: "1rem",
                                    }}
                                >
                                    {r.wsjf_score.toFixed(2)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
