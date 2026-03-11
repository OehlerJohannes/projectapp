interface SwissLogoProps {
    size?: number;
}

export function SwissLogo({ size = 40 }: SwissLogoProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            aria-label="SWISS International Air Lines"
        >
            {/* Tail fin: wide base, angled left edge, rounded top-right */}
            <path
                d="M 8,96 L 92,96 L 92,22 Q 92,6 76,6 L 26,6 Z"
                fill="#E60005"
            />
            {/* White cross — horizontal bar */}
            <rect x="38" y="48" width="38" height="14" fill="white" />
            {/* White cross — vertical bar */}
            <rect x="50" y="35" width="14" height="40" fill="white" />
        </svg>
    );
}
