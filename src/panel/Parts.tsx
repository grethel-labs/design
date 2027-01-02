// The parts a page of a panel is made of. What a service sends stands in them as text.
import { useContext, useState } from "react";
import type { ActionResult } from "../elements/contract/types.ts";
import { Button } from "../elements/controls/Button.tsx";
import { Link } from "../elements/controls/Link.tsx";
import { Fact, Facts } from "../elements/parts/Fact.tsx";
import { Loading } from "../elements/parts/Loading.tsx";
import { useSay } from "../elements/parts/named.tsx";
import { Section } from "../elements/parts/Section.tsx";
import { Note, Text } from "../elements/parts/Text.tsx";
import { Desk, useBroken, useSource } from "./desk.ts";
import { Fields } from "./Fields.tsx";
import { draftOf, useFinish, type Draft } from "./input.ts";
import { Long } from "./Long.tsx";
import { distinct, isObject, own } from "./names.ts";
import { Problem } from "./Problem.tsx";
import { Rows } from "./Rows.tsx";
import { short, useShow } from "./show.ts";
import type { ActionsPart, FactsPart, FormPart, LinkPart, PanelPart, TablePart } from "./types.ts";

interface Props<T extends PanelPart> {
  /** "panel/<page>/<part>" */
  id: string;
  /** The title of the page, for a part without one. */
  page: string;
  part: T;
}

export function Part({ part, ...rest }: Props<PanelPart>) {
  if (part.type === "facts") return <Values part={part} {...rest} />;
  if (part.type === "table") return <Listing part={part} {...rest} />;
  if (part.type === "form") return <Form part={part} {...rest} />;
  if (part.type === "actions") return <Buttons part={part} {...rest} />;
  if (part.type === "link") return <Elsewhere part={part} {...rest} />;
  return null; // from a newer version
}

/** What went wrong with the last press in this part. */
function Failed({ part }: { part: string }) {
  const { failed } = useContext(Desk)!;
  return failed?.part === part ? <Note alert>{failed.reason}</Note> : null;
}

function Values({ id, page, part }: Props<FactsPart>) {
  const show = useShow();
  const broken = useBroken();
  const { got, data, error } = useSource(part.source);
  const problem = error ?? (got && !isObject(data) ? broken : null);
  const keys = distinct(part.items, ({ key }) => key);
  return (
    <Section id={id} name={part.title || page} title={part.title || false}>
      {problem ? (
        <Problem id={id}>{problem}</Problem>
      ) : !got || !isObject(data) ? (
        <Loading />
      ) : (
        <Facts>
          {part.items.map((item) => {
            const value = show(own(data, item.key), item.format);
            const key = keys.get(item)!;
            return (
              <Fact key={key} id={`${id}/${key}`} name={item.label} value={short(value)}>
                <Long text={value} />
              </Fact>
            );
          })}
        </Facts>
      )}
    </Section>
  );
}

/** The table has the id; the box around it has one of its own. */
function Listing({ id, page, part }: Props<TablePart>) {
  const name = part.title || page;
  return (
    <Section id={id.replace("panel/", "panel-box/")} name={name} title={part.title || false} flush>
      <Rows id={id} name={name} part={part} />
      <Failed part={id} />
    </Section>
  );
}

function Form({ id, page, part }: Props<FormPart>) {
  const say = useSay();
  const broken = useBroken();
  const desk = useContext(Desk)!;
  const action = own(desk.actions, part.submit);
  const { got, data, set, error } = useSource(part.source);
  const [edited, setEdited] = useState<Draft | null>(null);
  const { missing, finish, forget } = useFinish();
  const schema = action?.input ?? {};
  const draft =
    edited ?? draftOf(schema, isObject(data) ? data : {}, part.source ? { set } : undefined);
  const allowed = desk.may(part.submit);
  const title = part.title || action?.label;
  const by = `${id}/save`;
  const save = async (): Promise<ActionResult> => {
    const done = finish(schema, draft);
    if (!done.ok) return done;
    return desk.run(part.submit, done.input, { by, part: id }, done.remove);
  };
  const problem = error ?? (part.source && got && !isObject(data) ? broken : null);
  return (
    <Section id={id} name={title || page} title={title || false}>
      {problem ? (
        <Problem id={id}>{problem}</Problem>
      ) : part.source && !got ? (
        <Loading />
      ) : (
        <form
          className="gl-panel-fields"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <fieldset className="gl-panel-set" disabled={!allowed}>
            <Fields
              id={`${id}/fields`}
              schema={schema}
              draft={draft}
              onChange={setEdited}
              missing={missing}
            />
          </fieldset>
          <Failed part={id} />
          {allowed && (
            <div className="gl-panel-row">
              <Button
                id={by}
                name={desk.words.save ?? say("Save")}
                look="primary"
                submit
                effect="change"
                busy={desk.busy === by}
                onPress={save}
              />
              {edited && (
                <Button
                  id={`${id}/undo`}
                  name={say("Undo")}
                  effect="draft"
                  onPress={() => {
                    setEdited(null);
                    forget();
                  }}
                />
              )}
            </div>
          )}
        </form>
      )}
    </Section>
  );
}

function Buttons({ id, page, part }: Props<ActionsPart>) {
  const desk = useContext(Desk)!;
  const buttons = part.actions.filter(({ action }) => desk.may(action));
  const named = distinct(buttons, ({ action }) => action);
  if (buttons.length === 0) return null;
  return (
    <Section id={id} name={part.title || page} title={part.title || false}>
      <div className="gl-panel-row">
        {buttons.map((button) => {
          const by = `${id}/${named.get(button)}`;
          return (
            <Button
              key={by}
              id={by}
              name={button.label}
              busy={desk.busy === by}
              {...desk.press(button.action, {}, { by, part: id })}
            />
          );
        })}
      </div>
      <Failed part={id} />
    </Section>
  );
}

/** The address comes from the app. Should it pass on one of the service, that is no way to run code. */
const WEB = /^https?:\/\//i;

function Elsewhere({ id, part }: Props<LinkPart>) {
  const say = useSay();
  const { words } = useContext(Desk)!;
  const closed = words.closed ?? say("Its own interface cannot be opened yet.");
  return (
    <Section id={id} name={part.title || part.label} title={part.title || false}>
      {part.url && WEB.test(part.url) ? (
        <Link id={`${id}/open`} name={part.label} href={part.url} look="plain" />
      ) : (
        <Text id={`${id}/closed`} name={closed} quiet>
          {closed}
        </Text>
      )}
    </Section>
  );
}
