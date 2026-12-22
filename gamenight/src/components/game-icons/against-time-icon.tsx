import type { SVGProps } from 'react';

export function AgainstTimeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
      <path d="M12 6v6l4 2" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2z" />
      <path d="M19.5 7.5L16.5 4.5" />
      <path d="M4.5 16.5L7.5 19.5" />
      <path d="M4.5 7.5L7.5 4.5" />
      <path d="M19.5 16.5L16.5 19.5" />
    </svg>
  );
}
