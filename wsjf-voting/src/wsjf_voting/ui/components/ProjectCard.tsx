import type { Project } from "@/hooks/useSession";

interface ProjectCardProps {
    project: Project;
    index?: number;
}

// Projects currently in progress
const IN_PROGRESS_IDS = new Set([1, 2, 3, 4, 5]);

// Category icons per project
const PROJECT_ICONS: Record<number, string[]> = {
    1: ["📊"],
    2: ["💰"],
    3: ["⚡"],
    4: ["⚡", "📊"],
    5: ["🔧"],
    6: ["✈️", "👨‍✈️"],
    7: ["💰"],
    8: ["💰"],
    9: ["📊"],
};

function iconLabel(icon: string): string {
    const labels: Record<string, string> = {
        "✈️": "Operational Safety",
        "⚡": "Efficiency",
        "💰": "Cost Reduction",
        "👨‍✈️": "Crew Support",
        "📊": "Data Visibility",
        "🔧": "Technical Stability",
    };
    return labels[icon] ?? icon;
}

export function ProjectCard({ project, index }: ProjectCardProps) {
    const isInProgress = IN_PROGRESS_IDS.has(project.id);
    const icons = PROJECT_ICONS[project.id] ?? [];

    return (
        <div
            className="fade-in"
            style={{
                borderLeft: "4px solid var(--swiss-red)",
                paddingLeft: "28px",
                marginBottom: "40px",
            }}
        >
            {index !== undefined && (
                <p
                    style={{
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                        color: "var(--swiss-gray-600)",
                        marginBottom: "8px",
                    }}
                >
                    Project {index + 1}
                </p>
            )}

            <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
                <h1
                    style={{
                        fontSize: "2rem",
                        fontWeight: 700,
                        letterSpacing: "-0.02em",
                        lineHeight: 1.1,
                        marginBottom: 0,
                        color: "var(--swiss-black)",
                        flex: 1,
                        minWidth: "200px",
                    }}
                >
                    {project.title}
                </h1>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", paddingTop: "6px", flexShrink: 0, flexWrap: "wrap" }}>
                    {icons.map((icon, i) => (
                        <span
                            key={i}
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                fontSize: "0.65rem",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: "0.06em",
                                color: "var(--swiss-gray-600)",
                                border: "1px solid var(--swiss-gray-200)",
                                padding: "3px 8px",
                            }}
                        >
                            <span style={{ fontSize: "0.9rem", lineHeight: 1 }}>{icon}</span>
                            {iconLabel(icon)}
                        </span>
                    ))}
                    {isInProgress && (
                        <span
                            style={{
                                fontSize: "0.6rem",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                                background: "#2563eb",
                                color: "white",
                                padding: "3px 8px",
                                whiteSpace: "nowrap",
                            }}
                        >
                            CURRENT – In Progress
                        </span>
                    )}
                </div>
            </div>

            <p
                style={{
                    fontSize: "1.1rem",
                    color: "var(--swiss-gray-600)",
                    lineHeight: 1.6,
                    maxWidth: "680px",
                    marginBottom: 0,
                }}
            >
                {project.description}
            </p>
        </div>
    );
}
