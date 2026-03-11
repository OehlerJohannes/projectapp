import { useState } from "react";
import { SwissLogo } from "@/components/SwissLogo";

interface FeedbackFormProps {
    onSubmit: (rating: number, whatWorked: string, whatToImprove: string) => void;
}

export function FeedbackForm({ onSubmit }: FeedbackFormProps) {
    const [rating, setRating] = useState<number | null>(null);
    const [whatWorked, setWhatWorked] = useState("");
    const [whatToImprove, setWhatToImprove] = useState("");
    const [submitted, setSubmitted] = useState(false);

    function handleSubmit() {
        if (rating == null) return;
        onSubmit(rating, whatWorked, whatToImprove);
        setSubmitted(true);
    }

    if (submitted) {
        return (
            <div className="fade-in" style={{ textAlign: "center", paddingTop: "40px" }}>
                <div style={{ marginBottom: "24px" }}>
                    <SwissLogo size={36} />
                </div>
                <p
                    style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.15em",
                        color: "var(--swiss-success)",
                        marginBottom: "16px",
                    }}
                >
                    Thank You
                </p>
                <h2 style={{ fontSize: "2rem", marginBottom: "12px" }}>Feedback submitted!</h2>
                <p style={{ color: "var(--swiss-gray-600)" }}>
                    Your feedback has been recorded.
                </p>
            </div>
        );
    }

    return (
        <div>
            <div style={{ marginBottom: "28px" }}>
                <SwissLogo size={36} />
            </div>

            {/* Rating */}
            <div style={{ marginBottom: "32px" }}>
                <p
                    style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                        color: "var(--swiss-gray-600)",
                        marginBottom: "12px",
                    }}
                >
                    Overall rating
                </p>
                <div style={{ display: "flex", gap: "8px" }}>
                    {[1, 2, 3, 4, 5].map((v) => (
                        <button
                            key={v}
                            onClick={() => setRating(v)}
                            style={{
                                width: "52px",
                                height: "52px",
                                border: "1px solid",
                                borderColor: rating === v ? "var(--swiss-black)" : "var(--swiss-gray-200)",
                                background: rating === v ? "var(--swiss-black)" : "transparent",
                                color: rating === v ? "white" : "var(--swiss-black)",
                                fontWeight: 700,
                                fontSize: "1rem",
                                cursor: "pointer",
                            }}
                        >
                            {v}
                        </button>
                    ))}
                </div>
                <p style={{ fontSize: "0.75rem", color: "var(--swiss-gray-600)", marginTop: "6px" }}>
                    1 = Poor &nbsp;·&nbsp; 5 = Excellent
                </p>
            </div>

            {/* What worked */}
            <div style={{ marginBottom: "24px" }}>
                <label
                    style={{
                        display: "block",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                        color: "var(--swiss-gray-600)",
                        marginBottom: "8px",
                    }}
                >
                    What worked well?
                </label>
                <textarea
                    value={whatWorked}
                    onChange={(e) => setWhatWorked(e.target.value)}
                    rows={3}
                    placeholder="e.g. The voting process was clear and fast."
                    style={{
                        width: "100%",
                        padding: "12px",
                        border: "1px solid var(--swiss-gray-200)",
                        fontSize: "0.875rem",
                        resize: "vertical",
                        fontFamily: "inherit",
                        boxSizing: "border-box",
                    }}
                />
            </div>

            {/* What to improve */}
            <div style={{ marginBottom: "32px" }}>
                <label
                    style={{
                        display: "block",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                        color: "var(--swiss-gray-600)",
                        marginBottom: "8px",
                    }}
                >
                    What could be improved?
                </label>
                <textarea
                    value={whatToImprove}
                    onChange={(e) => setWhatToImprove(e.target.value)}
                    rows={3}
                    placeholder="e.g. It would be helpful to see descriptions before voting."
                    style={{
                        width: "100%",
                        padding: "12px",
                        border: "1px solid var(--swiss-gray-200)",
                        fontSize: "0.875rem",
                        resize: "vertical",
                        fontFamily: "inherit",
                        boxSizing: "border-box",
                    }}
                />
            </div>

            <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={rating == null}
                style={{ minWidth: "180px" }}
            >
                Submit Feedback
            </button>
            {rating == null && (
                <p className="text-secondary" style={{ marginTop: "8px" }}>
                    Please select a rating to continue.
                </p>
            )}
        </div>
    );
}
