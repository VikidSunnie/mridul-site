import { forwardRef, type AnchorHTMLAttributes } from 'react';
import { useRouter } from './navigation';
const Link = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(({ href = '/', onClick, ...p }, ref) => {
  const r = useRouter();
  return <a ref={ref} href="#" {...p} onClick={(e) => { e.preventDefault(); onClick?.(e); r.push(href); }} />;
});
Link.displayName = 'Link';
export default Link;
