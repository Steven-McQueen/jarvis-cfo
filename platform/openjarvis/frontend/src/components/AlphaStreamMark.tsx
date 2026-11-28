// Jarvis CFO: the AlphaStream Intelligence mark (hexagon with a rising stream
// line). Drawn in currentColor, so it takes the colour of its parent.
export function AlphaStreamMark({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="M7 15.5l3.5-3.5 2.5 2 3.5-4.5" />
      <circle cx="16.5" cy="9.5" r="1.25" fill="currentColor" stroke="none" />
    </svg>
  );
}

export const PRODUCT_NAME = 'AlphaStream Intelligence';
