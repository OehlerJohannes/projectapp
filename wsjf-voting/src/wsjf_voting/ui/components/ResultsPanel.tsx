import type { ProjectResult } from "@/hooks/useSession";

interface ResultsPanelProps {
    result: ProjectResult;
}

const metrics = [
    { key: "avg_business_value" as const, label: "Business Value" },
    { key: "avg_time_criticality" as const, label: "Time Criticality" },
    { key: "avg_risk_reduction" as const, label: "Risk Reduction" },
];

export function ResultsPanel({ result }: ResultsPanelProps) {
    return (
        <div
            style={{
                borderTop: "1px solid var(--swiss-gray-200)",
                paddingTop: "32px",
                marginBottom: "40px",
            }}
        >
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                    gap: "1px",
                    background: "var(--swiss-gray-200)",
                    border: "1px solid var(--swiss-gray-200)",
                    marginBottom: "24px",
                }}
            >
                {metrics.map((m) => (
                    <div
                        key={m.key}
                        style={{
                            background: "var(--swiss-white)",
                            padding: "20px 24px",
                        }}
                    >
                        <p
                            style={{
                                fontSize: "0.7rem",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                                color: "var(--swiss-gray-600)",
                                marginBottom: "8px",
                            }}
                        >
                            {m.label}
                        </p>
                        <p
                            style={{
                                fontSize: "2rem",
                                fontWeight: 700,
                                color: "var(--swiss-black)",
                                letterSpacing: "-0.02em",
                                marginBottom: 0,
                                fontVariantNumeric: "tabular-nums",
                            }}
                        >
                            {result[m.key].toFixed(1)}
                        </p>
                    </div>
                ))}

                {/* Job Size — GM-set value */}
                <div
                    style={{
                        background: "var(--swiss-white)",
                        padding: "20px 24px",
                        borderTop: "none",
                    }}
                >
                    <p
                        style={{
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                            color: "var(--swiss-gray-600)",
                            marginBottom: "8px",
                        }}
                    >
                        Job Duration
                    </p>
                    <p
                        style={{
                            fontSize: "2rem",
                            fontWeight: 700,
                            color: "var(--swiss-black)",
                            letterSpacing: "-0.02em",
                            marginBottom: 0,
                            fontVariantNumeric: "tabular-nums",
                        }}
                    >
                        {result.job_size}
                    </p>
                </div>

                {/* WSJF score — full width, red */}
                <div
                    style={{
                        background: "var(--swiss-red)",
                        padding: "20px 24px",
                        gridColumn: "span 1",
                    }}
                >
                    <p
                        style={{
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                            color: "rgba(255,255,255,0.7)",
                            marginBottom: "8px",
                        }}
                    >
                        WSJF Score
                    </p>
                    <p
                        style={{
                            fontSize: "2.5rem",
                            fontWeight: 700,
                            color: "var(--swiss-white)",
                            letterSpacing: "-0.02em",
                            marginBottom: 0,
                            fontVariantNumeric: "tabular-nums",
                        }}
                    >
                        {result.wsjf_score.toFixed(2)}
                    </p>
                </div>
            </div>
        </div>
    );
}
