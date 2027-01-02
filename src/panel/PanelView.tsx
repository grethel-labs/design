// One page of a panel: a service describes it in data, and the elements of this package show it. Nothing
// the service sends becomes markup, a script or an address.
import { useMemo, useRef, useState } from "react";
import type { ActionResult } from "../elements/contract/types.ts";
import { Button } from "../elements/controls/Button.tsx";
import { Dialog } from "../elements/parts/Dialog.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { Note } from "../elements/parts/Text.tsx";
import { Desk, reasonOf, useBroken, type DeskProps } from "./desk.ts";
import { Fields, useFinish } from "./Fields.tsx";
import { marksOf, own } from "./names.ts";
import { Part } from "./Parts.tsx";
import type { Connection, InputSchema, Panel, PanelPage, PanelWords } from "./types.ts";

export interface PanelViewProps {
  panel: Panel;
  /** The one of its pages that is shown. */
  page: PanelPage;
  connection: Connection;
  /** The language of dates and numbers, "de"; the browser's unless given. */
  lang?: string;
  words?: PanelWords;
}

type Input = Record<string, unknown>;
interface Asking {
  action: string;
  values: Input;
  from: { by: string; part: string };
  problem?: string;
}

const NO_WORDS: PanelWords = {};

/** Another page, or another service, starts anew: with its own data, and nothing typed or asked. */
export function PanelView(props: PanelViewProps) {
  const { connection, page } = props;
  const [now, setNow] = useState({ connection, page: page.id, round: 0 });
  if (now.connection !== connection || now.page !== page.id)
    setNow({ connection, page: page.id, round: now.round + 1 });
  return <Shown key={now.round} {...props} />;
}

function Shown({ panel, page, connection, lang, words = NO_WORDS }: PanelViewProps) {
  const say = useSay();
  const broken = useBroken();
  const [asking, setAsking] = useState<Asking | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<DeskProps["failed"]>(null);
  const { missing, finish, forget } = useFinish();
  const running = useRef(false);

  /** `failing` is told when nobody has told the person yet. */
  const send = async (
    { action, values, from }: Asking,
    failing: (reason: string) => void,
  ): Promise<ActionResult> => {
    if (running.current) return { ok: false, reason: say("It is still working.") };
    running.current = true;
    setBusy(from.by);
    setFailed(null);
    try {
      return await connection.run(action, values);
    } catch (error) {
      const reason = reasonOf(error) || broken;
      failing(reason);
      return { ok: false, reason };
    } finally {
      running.current = false;
      setBusy(null);
    }
  };
  const desk: DeskProps = {
    panel,
    connection,
    lang: useLang(lang),
    words,
    busy,
    failed,
    may: (action) => {
      const known = own(panel.actions, action);
      return known !== undefined && !known.read && connection.may(action);
    },
    run: (action, values, from) =>
      send({ action, values, from }, (reason) => setFailed({ part: from.part, reason })),
    press: (action, given, from) => {
      const schema = own(panel.actions, action)?.input;
      const complete = Object.keys(schema?.properties ?? {}).every((key) =>
        Object.hasOwn(given, key),
      );
      return complete
        ? { effect: "change", onPress: () => desk.run(action, given, from) }
        : {
            effect: "look",
            onPress: () => {
              setFailed(null);
              forget();
              setAsking({ action, values: { ...defaults(schema), ...given }, from });
            },
          };
    },
  };
  const go = async (): Promise<ActionResult> => {
    if (!asking) return { ok: false, reason: broken };
    const done = finish(own(panel.actions, asking.action)?.input ?? {}, asking.values);
    if (!done.ok) return done;
    // Closed first: the app may open its preview. What was typed comes back when that failed.
    setAsking(null);
    return send({ ...asking, values: done.input }, (problem) => setAsking({ ...asking, problem }));
  };
  const marks = marksOf(page.sections);
  const action = asking ? own(panel.actions, asking.action) : undefined;
  const ask = `panel-ask/${page.id}`;
  return (
    <Desk.Provider value={desk}>
      <div className="gl-panel" data-gl-panel={page.id}>
        {page.sections.map((part, place) => (
          // By what a part shows, not by its place: one added above takes nothing away that was typed.
          <Part
            key={marks[place]}
            id={`panel/${page.id}/${part.id ?? place + 1}`}
            page={page.title}
            part={part}
          />
        ))}
        <Dialog
          id={ask}
          name={action?.label ?? ""}
          open={asking !== null}
          onClose={() => setAsking(null)}
          footer={
            <>
              <Button
                id={`${ask}/cancel`}
                name={say("Cancel")}
                effect="look"
                onPress={() => setAsking(null)}
              />
              <Button
                id={`${ask}/run`}
                name={words.run ?? say("Continue")}
                look="primary"
                effect="change"
                onPress={go}
              />
            </>
          }
        >
          {asking && (
            <div className="gl-panel-fields">
              <Fields
                id={`${ask}/fields`}
                schema={action?.input ?? {}}
                values={asking.values}
                missing={missing}
                onChange={(values) => setAsking({ ...asking, values })}
              />
              {asking.problem && <Note alert>{asking.problem}</Note>}
            </div>
          )}
        </Dialog>
      </div>
    </Desk.Provider>
  );
}

/** A language the browser does not take would stop the page. */
function useLang(lang: string | undefined) {
  return useMemo(() => {
    try {
      return lang && Intl.getCanonicalLocales(lang)[0];
    } catch {
      return undefined;
    }
  }, [lang]);
}

const defaults = (schema: InputSchema | null | undefined): Input =>
  Object.fromEntries(
    Object.entries(schema?.properties ?? {})
      .filter(([, one]) => one.default !== undefined)
      .map(([key, one]) => [key, one.default]),
  );
