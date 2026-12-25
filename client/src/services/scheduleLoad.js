// A cleanup before the microtask runs cancels the initial request.
// This avoids sending it twice when React replays mount effects in development.
export function scheduleLoad(load) {
  let cancelled = false;
  queueMicrotask(() => {
    if (!cancelled) load();
  });
  return () => { cancelled = true; };
}
