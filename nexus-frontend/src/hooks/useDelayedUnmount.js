import { useEffect, useState } from "react";

/** Keep a component mounted for `ms` after `open` turns false so it can animate out. */
export default function useDelayedUnmount(open, ms = 160) {
  const [mounted, setMounted] = useState(open);
  const [prevOpen, setPrevOpen] = useState(open);

  // Mount immediately on open (derived during render, no effect needed).
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setMounted(true);
  }

  useEffect(() => {
    if (open) return undefined;
    const timer = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(timer);
  }, [open, ms]);

  return { mounted: open || mounted, closing: !open && mounted };
}
