import { useLayoutEffect, useRef, useState } from "react";

/** How wide the place is, in px; 0 on a server and before the first look. */
export function useWidth() {
  const place = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = place.current;
    if (!node) return undefined;
    const look = () => setWidth(Math.floor(node.clientWidth));
    look();
    const watcher = new ResizeObserver(look);
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);
  return [place, width] as const;
}
