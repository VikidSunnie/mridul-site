import type { SVGProps } from 'react';

export function TruthOrConnoisseurIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
      <path d="M12 3v18" />
      <path d="M3 12h18" />
      <path d="M3 6l9 6 9-6" />
      <path d="M3 18l9-6 9 6" />
      <path d="M12 3a9 9 0 00-9 9" />
      <path d="M21 12a9 9 0 00-9-9" />
    </svg>
  );
}
