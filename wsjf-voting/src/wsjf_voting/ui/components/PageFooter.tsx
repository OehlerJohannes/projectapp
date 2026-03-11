export function PageFooter() {
    return (
        <div
            className="no-print"
            style={{
                borderTop: "2px solid var(--swiss-red)",
                padding: "14px 40px",
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                marginTop: "auto",
            }}
        >
            <span
                style={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    color: "var(--swiss-gray-400)",
                }}
            >
                16MAR26 – OEHL
            </span>
        </div>
    );
}
