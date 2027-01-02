// What happened, one below the other on a line. A filled station: the system did it by itself. An open
// one: a person did. A small one: nobody said who.
import { Frame } from "../elements/Frame.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { Drawing, Words, type Thing } from "./Drawing.tsx";

export interface TimelineEvent extends Thing {
  /** When, as it is to be read. */
  when: string;
  /** Only when it is known. */
  by?: "system" | "person";
}

export interface TimelineProps {
  /** What is to be seen, in a sentence. */
  label: string;
  /** The newest first. */
  events: readonly TimelineEvent[];
}

/** What the station shows, for those who do not see it. */
const WHO = { system: "By itself:", person: "By a person:" };

export function Timeline({ label, events }: TimelineProps) {
  const say = useSay();
  return (
    <Drawing look="gl-timeline" label={label} things={events}>
      {events.map((event) => (
        <div key={event.key} className={`gl-event gl-event-by-${event.by ?? "unknown"}`}>
          <i className="gl-event-station">
            <Frame shape="circle" seed={event.key} />
          </i>
          <span className="gl-drawn-note">{event.when}</span>
          <div className="gl-event-words">
            {event.by && <span className="gl-unseen">{say(WHO[event.by])} </span>}
            <Words thing={event} />
          </div>
        </div>
      ))}
    </Drawing>
  );
}
