// How far something is, as stations on a line: a tick at those behind, the next one hatched.
// A way whose stations have names is a `Flow`.
import { Frame } from "../elements/Frame.tsx";
import { classes } from "../elements/parts/named.tsx";
import { Beat } from "./Beat.tsx";
import { Drawing } from "./Drawing.tsx";
import { counted, useHowFar, type HowFar } from "./progress.ts";

/** More stations than this do not fit beside each other on a phone. */
const STATIONS = 7;

export function Stations(props: HowFar) {
  const label = useHowFar(props);
  const { done, total } = counted(props);
  if (total > STATIONS) return <Beat {...props} />;
  return (
    <Drawing look="gl-stations" label={label}>
      {Array.from({ length: total }, (_, i) => (
        <i
          key={i}
          className={classes(
            "gl-station",
            i < done && "gl-station-done",
            i === done && "gl-station-next",
          )}
        >
          <Frame shape="circle" seed={`station ${i}`} />
          {i < done && "✓"}
        </i>
      ))}
    </Drawing>
  );
}
