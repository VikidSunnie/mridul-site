import type { SVGProps } from 'react';

export function MysteryPortraitIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 14c1.5-1 3.5-1 5 0" />
      <path d="M12 11.5A2.5 2.5 0 019.5 9" />
      <path d="M12 11.5A2.5 2.5 0 0014.5 9" />
      <path d="M8 2v2" />
      <path d="M16 2v2" />
      <path d="M8 22v-2" />
      <path d="M16 22v-2" />
      <path d="M2 8h2" />
      <path d="M2 16h2" />
      <path d="M22 8h-2" />
      <path d="M22 16h-2" />
    </svg>
  );
}
