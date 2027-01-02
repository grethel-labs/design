// What leads to what: boxes with arrows between them, in the direction of reading, and from top to
// bottom where there is no room. For what flows where and for a way with named steps.
import { Fragment } from "react";
import { Frame } from "../elements/Frame.tsx";
import { Box, Drawing, type Thing } from "./Drawing.tsx";

export interface Stage {
  /** One thing, or several that stand side by side at this place. */
  things: readonly Thing[];
  /** What is said along the arrow that leads here: "MQTT", "every night". */
  by?: string;
}

export interface FlowProps {
  /** What is to be seen, in a sentence. */
  label: string;
  stages: readonly Stage[];
}

export function Flow({ label, stages }: FlowProps) {
  return (
    <Drawing look="gl-flow" label={label} things={stages.flatMap(({ things }) => things)}>
      <div className="gl-flow-row">
        {stages.map(({ things, by }, place) => (
          <Fragment key={things.map(({ key }) => key).join(" ")}>
            {place > 0 && (
              <div className="gl-flow-way">
                {by && <span>{by}</span>}
                <i className="gl-flow-arrow gl-flow-right">
                  <Frame shape="right" seed={`right ${place}`} />
                </i>
                <i className="gl-flow-arrow gl-flow-down">
                  <Frame shape="down" seed={`down ${place}`} />
                </i>
              </div>
            )}
            <div className="gl-flow-stage">
              {things.map((thing) => (
                <Box key={thing.key} thing={thing} />
              ))}
            </div>
          </Fragment>
        ))}
      </div>
    </Drawing>
  );
}
