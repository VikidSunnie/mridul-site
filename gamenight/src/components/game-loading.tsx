export function GameLoading({ fullScreen = false, messages }: { fullScreen?: boolean; messages?: string[] }) {
  return (
    <div className={fullScreen ? 'fixed inset-0 z-50 grid place-content-center justify-items-center bg-background' : 'grid justify-items-center'} role="status">
      <div className="dealing" aria-hidden><i /><i /><i /></div>
      <p className="mt-6 text-lg text-muted-foreground">{messages?.[0] ?? 'Dealing the cards'}</p>
    </div>
  );
}
