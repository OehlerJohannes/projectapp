import type { Project } from "@/hooks/useSession";

interface ProjectCardProps {
    project: Project;
    index?: number;
}

export function ProjectCard({ project, index }: ProjectCardProps) {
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
            <h1
                style={{
                    fontSize: "2.5rem",
                    fontWeight: 700,
                    letterSpacing: "-0.02em",
                    lineHeight: 1.1,
                    marginBottom: "16px",
                    color: "var(--swiss-black)",
                }}
            >
                {project.title}
            </h1>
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
