/** @jsxImportSource react */
// Every element in every state. The gallery shows them; test/unit/html.test.ts compares them with
// the HTML in docs/html.md. Forms without a React element yet are written with their classes.
import type { ReactElement } from "react";
import { Button } from "@grethel-labs/design/elements";

/** Makes an id for one place in the page: the gallery shows every example several times. */
export type Id = (name: string) => string;

const button: Record<string, ReactElement> = {
  "button/plain": <Button>Open</Button>,
  "button/primary": <Button look="primary">Save</Button>,
  "button/danger": <Button look="danger">Remove</Button>,
  "button/quiet": <Button look="quiet">Cancel</Button>,
  "button/pressed": <Button pressed>Day</Button>,
  "button/busy": <Button busy>Saving</Button>,
  "button/off": <Button disabled="Enter a name first.">Save</Button>,
  "button/submit": (
    <Button submit look="primary">
      Send
    </Button>
  ),
  "button/long": (
    <Button>
      Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichenaufbewahrungsschrank wieder öffnen
    </Button>
  ),
};

const field = (id: Id): Record<string, ReactElement> => ({
  "field/plain": (
    <div className="gl-field">
      <label className="gl-label" htmlFor={id("name")}>
        Name
      </label>
      <span className="gl-help" id={id("name-help")}>
        This is how others see it.
      </span>
      <span className="gl-box">
        <span className="gl-frame" data-gl-frame="box" aria-hidden="true" />
        <input className="gl-input" id={id("name")} aria-describedby={id("name-help")} />
      </span>
    </div>
  ),
  "field/problem": (
    <div className="gl-field">
      <label className="gl-label" htmlFor={id("port")}>
        Port
      </label>
      <span className="gl-box">
        <span className="gl-frame" data-gl-frame="box" aria-hidden="true" />
        <input
          className="gl-input"
          id={id("port")}
          inputMode="numeric"
          defaultValue="99999"
          aria-invalid="true"
          aria-describedby={id("port-why")}
        />
      </span>
      <span className="gl-why" id={id("port-why")}>
        Enter a number from 1 to 65535.
      </span>
    </div>
  ),
  "field/off": (
    <div className="gl-field">
      <label className="gl-label" htmlFor={id("region")}>
        Region
      </label>
      <span className="gl-box">
        <span className="gl-frame" data-gl-frame="box" aria-hidden="true" />
        <input className="gl-input" id={id("region")} disabled defaultValue="Europe" />
      </span>
    </div>
  ),
});

const state: Record<string, ReactElement> = {
  "state/ok": <span className="gl-state gl-state-ok">running</span>,
  "state/warn": <span className="gl-state gl-state-warn">3 days old</span>,
  "state/bad": <span className="gl-state gl-state-bad">not reachable</span>,
  "state/info": <span className="gl-state gl-state-info">waiting</span>,
  "state/idle": <span className="gl-state">off</span>,
};

const card: Record<string, ReactElement> = {
  "card/plain": (
    <section className="gl-card">
      <span className="gl-frame" data-gl-frame="box" aria-hidden="true" />
      <header className="gl-card-head">
        <h3>Storage</h3>
      </header>
      <div className="gl-card-body">
        <p>120 GB of 400 GB are in use.</p>
      </div>
    </section>
  ),
  "card/main": (
    <section className="gl-card gl-card-main">
      <span className="gl-frame" data-gl-frame="box" aria-hidden="true" />
      <header className="gl-card-head">
        <h3>Photos</h3>
        <span className="gl-state gl-state-ok">running</span>
      </header>
      <div className="gl-card-body">
        <p>The last backup is from today, 02:10.</p>
      </div>
    </section>
  ),
};

const table: Record<string, ReactElement> = {
  "table/plain": (
    <table className="gl-table" role="table">
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col">
            App
          </th>
          <th role="columnheader" scope="col">
            State
          </th>
          <th role="columnheader" scope="col" className="gl-number">
            Memory
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        <tr role="row">
          <th role="rowheader" scope="row">
            Photos
          </th>
          <td role="cell" data-label="State">
            <span className="gl-state gl-state-ok">running</span>
          </td>
          <td role="cell" data-label="Memory" className="gl-number">
            1,240 MB
          </td>
        </tr>
        <tr role="row">
          <th role="rowheader" scope="row">
            Wiki
          </th>
          <td role="cell" data-label="State">
            <span className="gl-state gl-state-bad">stopped</span>
          </td>
          <td role="cell" data-label="Memory" className="gl-number">
            0 MB
          </td>
        </tr>
      </tbody>
    </table>
  ),
};

const places: Record<string, ReactElement> = {
  "place/empty": (
    <div className="gl-empty">
      <h3>No apps yet</h3>
      <p>Get the first one from the catalogue.</p>
      <Button look="primary">Open the catalogue</Button>
    </div>
  ),
  "place/loading": (
    <div className="gl-loading" role="status">
      <p>Loading photos</p>
    </div>
  ),
};

const dialog = (id: Id): Record<string, ReactElement> => ({
  "dialog/plain": (
    <dialog className="gl-dialog" id={id("sure")} aria-labelledby={id("sure-title")}>
      <span className="gl-frame" data-gl-frame="box" aria-hidden="true" />
      <form method="dialog">
        <header className="gl-dialog-head">
          <h2 id={id("sure-title")}>Remove photos?</h2>
        </header>
        <div className="gl-dialog-body">
          <p>The data stays in the bin for 14 days. Until then you can bring it back.</p>
        </div>
        <footer className="gl-dialog-foot">
          <Button submit>Keep</Button>
          <Button submit look="danger">
            Remove photos
          </Button>
        </footer>
      </form>
    </dialog>
  ),
});

export const groups = (id: Id): Record<string, Record<string, ReactElement>> => ({
  Button: button,
  Field: field(id),
  State: state,
  Card: card,
  Table: table,
  "Empty and loading": places,
  Dialog: dialog(id),
});
