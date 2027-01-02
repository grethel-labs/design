// What happened, one below the other on a line. A filled station: the system did it by itself. An open
// one: a person did.
import { Frame } from "../elements/Frame.tsx";
import { Drawing, Words, type Thing } from "./Drawing.tsx";

export interface TimelineEvent extends Thing {
  /** When, as it is to be read. */
  when: string;
  by: "system" | "person";
}

export interface TimelineProps {
  /** What is to be seen, in a sentence. */
  label: string;
  /** The newest first. */
  events: readonly TimelineEvent[];
}

export function Timeline({ label, events }: TimelineProps) {
  return (
    <Drawing look="gl-timeline" label={label} things={events}>
      {events.map((event) => (
        <div key={event.key} className={`gl-event gl-event-by-${event.by}`}>
          <i className="gl-event-station">
            <Frame shape="circle" seed={event.key} />
          </i>
          <span className="gl-drawn-note">{event.when}</span>
          <div className="gl-event-words">
            <Words thing={event} />
          </div>
        </div>
      ))}
    </Drawing>
  );
}
