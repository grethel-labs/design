// Words that come from elsewhere: a log, a setting. They are shown as they are, and nothing in them is run.
import { useSay } from "../elements/parts/named.tsx";

/** Something that must not be shown. What it is never comes here, so it cannot get out either. */
export interface Secret {
  secret: true;
}

export const isSecret = (of: unknown): of is Secret =>
  typeof of === "object" && of !== null && "secret" in of;

/** The colours a terminal would show, and signs that turn the order of letters around: with them a line
 * could read like another one. */
// oxlint-disable-next-line no-control-regex
const COLOURS = /\u001b\[[0-9;:?]*[ -/]*[@-~]/g;
// oxlint-disable-next-line no-control-regex
const HIDDEN = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f‪-‮⁦-⁩]/g;

export const clean = (text: string) => text.replace(COLOURS, "").replace(HIDDEN, "�");

export function Hidden() {
  const say = useSay();
  return <span className="gl-data-secret">{say("hidden")}</span>;
}
