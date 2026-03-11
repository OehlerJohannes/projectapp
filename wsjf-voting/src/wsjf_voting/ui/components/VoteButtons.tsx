interface VoteButtonsProps {
    label: string;
    sublabel: string;
    value: number | null;
    onChange: (v: number) => void;
}

export function VoteButtons({ label, sublabel, value, onChange }: VoteButtonsProps) {
    return (
        <div style={{ marginBottom: "28px" }}>
            <div style={{ marginBottom: "8px" }}>
                <label
                    style={{
                        display: "block",
                        fontWeight: 700,
                        fontSize: "0.75rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        color: "var(--swiss-black)",
                    }}
                >
                    {label}
                </label>
                <span
                    style={{
                        fontSize: "0.75rem",
                        color: "var(--swiss-gray-600)",
                    }}
                >
                    {sublabel}
                </span>
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <button
                        key={n}
                        type="button"
                        onClick={() => onChange(n)}
                        style={{
                            width: "44px",
                            height: "44px",
                            border: value === n
                                ? "2px solid var(--swiss-red)"
                                : "1px solid var(--swiss-gray-200)",
                            background: value === n ? "var(--swiss-red)" : "var(--swiss-white)",
                            color: value === n ? "var(--swiss-white)" : "var(--swiss-black)",
                            fontWeight: 700,
                            fontSize: "0.875rem",
                            cursor: "pointer",
                            borderRadius: 0,
                            transition: "all 0.15s ease",
                        }}
                    >
                        {n}
                    </button>
                ))}
            </div>
        </div>
    );
}
