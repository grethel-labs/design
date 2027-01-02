// A machine as a box with what runs on it inside.
import { Frame } from "../elements/Frame.tsx";
import { Box, Drawing, Words, type Thing } from "./Drawing.tsx";

/** `machine` has two trays, `switch` a row of ports, `cloud` is somewhere else. */
export type HostKind = "machine" | "switch" | "cloud";

export interface HostBoxProps {
  /** What is to be seen, in a sentence. */
  label: string;
  host: Thing;
  kind?: HostKind;
  inside: readonly Thing[];
}

export function HostBox({ label, host, kind = "machine", inside }: HostBoxProps) {
  return (
    <Drawing look={`gl-hostbox gl-hostbox-${kind}`} label={label} things={[host, ...inside]}>
      <Frame shape="box" seed={host.key} />
      <div className="gl-hostbox-head">
        <i className="gl-hostbox-sign" />
        <Words thing={host} />
      </div>
      {inside.length > 0 && (
        <div className="gl-hostbox-inside">
          {inside.map((thing) => (
            <Box key={thing.key} thing={thing} />
          ))}
        </div>
      )}
    </Drawing>
  );
}
