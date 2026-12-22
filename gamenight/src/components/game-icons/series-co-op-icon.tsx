import type { SVGProps } from 'react';

export function SeriesCoOpIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
      <path d="M14.5 10.5c-1.5 0-3.5 1-3.5 2.5v1" />
      <path d="M12 14.5c0-1.5-2-2.5-3.5-2.5S5 13 5 14.5v1" />
      <path d="M17 18.5a4 4 0 10-8 0" />
      <path d="M12 2a10 10 0 100 20 10 10 0 000-20z" />
      <path d="M19 18.5a4 4 0 10-8 0" />
    </svg>
  );
}
