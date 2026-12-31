// The place where the theme of the area may draw the outline of the element around it.
import type { FrameShape } from "../contract/theme.ts";

// What stands in it belongs to `paint`. Saying so keeps React from complaining when a part of the
// page is hydrated only after it was drawn.
const FOREIGN = { __html: "" };

export function Frame({ shape, seed }: { shape: FrameShape; seed?: string }) {
  return (
    <span
      className="gl-frame"
      data-gl-frame={shape}
      // Those that share an element are not drawn alike.
      data-gl-seed={seed}
      aria-hidden="true"
      suppressHydrationWarning
      dangerouslySetInnerHTML={FOREIGN}
    />
  );
}
