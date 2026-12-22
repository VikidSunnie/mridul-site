import type { SVGProps } from 'react';

export function CrownIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M11.5 12.5L7 17l-5-5L7 2l4.5 4.5Z" />
      <path d="M12.5 11.5L17 7l5 5-5 5-4.5-4.5Z" />
      <path d="M7 17l5-5" />
      <path d="M17 7l-5 5" />
      <path d="M12 22V12" />
    </svg>
  );
}
