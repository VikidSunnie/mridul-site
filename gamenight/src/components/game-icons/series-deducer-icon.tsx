import type { SVGProps } from 'react';

export function SeriesDeducerIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
      <circle cx="11" cy="11" r="8" />
      <path d="M21 21l-4.35-4.35" />
      <path d="M11 8a.5.5 0 01.5.5V11" />
      <path d="M11 14h.01" />
    </svg>
  );
}
