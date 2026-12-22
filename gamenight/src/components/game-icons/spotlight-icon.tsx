import type { SVGProps } from 'react';

export function SpotlightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 16.5A4.5 4.5 0 007.5 12" />
      <path d="M12 7.5A4.5 4.5 0 0116.5 12" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="M22 12h-2" />
      <path d="M4 12H2" />
      <path d="m19.78 4.22-1.42 1.42" />
      <path d="m5.64 18.36 1.42-1.42" />
      <path d="m19.78 19.78-1.42-1.42" />
      <path d="m5.64 5.64 1.42 1.42" />
    </svg>
  );
}
