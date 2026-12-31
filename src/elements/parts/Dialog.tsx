// A sheet over the page: one question, one preview. The browser's own dialog keeps the focus inside and
// closes it with Escape.
import { useCallback, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useElement } from "../contract/useElement.ts";
import { LATER } from "../contract/view.ts";
import { Frame } from "../Frame.tsx";
import { leave } from "../motion.ts";
import { Within, type Data, type Named } from "./named.tsx";

export type DialogProps = Named &
  Data & {
    open: boolean;
    /** The person wants it closed; whoever opened it sets `open` to false. */
    onClose: () => void;
    /** What stands in the heading; the name unless given. */
    title?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
  };

/** What has the focus when a dialog opens: `<Button {...FIRST}>`. The first control unless given. */
export const FIRST = { "data-gl-first": "" };

const CONTROLS =
  "a[href], button:enabled, input:enabled, select:enabled, textarea:enabled, [tabindex='0']";

export function Dialog(props: DialogProps) {
  const { id, name, open, onClose, title = name, children, footer, ...data } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const now = { title, children, footer };
  // While it goes out it shows what it showed: its owner has often forgotten that already.
  const [last, keep] = useState<typeof now | null>(null);
  const going = !open && last !== null;
  const show = going ? last : now;
  const el = useElement(id && open ? { id, kind: "dialog", name: name! } : null);

  const enters = el.ref;
  const attach = useCallback(
    (node: HTMLDialogElement | null) => {
      dialog.current = node;
      return enters?.(node);
    },
    [enters],
  );

  const shown = useRef(now);
  useLayoutEffect(() => {
    if (open) shown.current = now;
  });
  useLayoutEffect(() => {
    const node = dialog.current!;
    if (open) {
      delete node.dataset.glLeave;
      if (node.open) return undefined;
      node.showModal();
      // By hand: WebKit does not always do it.
      const first = node.querySelector<HTMLElement>("[data-gl-first]");
      if (first) first.focus();
      else if (!node.contains(document.activeElement) || document.activeElement === node)
        node.querySelector<HTMLElement>(CONTROLS)?.focus();
      return undefined;
    }
    if (!node.open) return undefined;
    keep(shown.current);
    let current = true;
    // Closed at once, so that the page and the next dialog take keys and clicks; what is still seen going
    // out is a picture.
    const out = leave(node);
    node.close();
    void out.then(() => {
      if (!current) return;
      delete node.dataset.glLeave;
      keep(null);
    });
    return () => {
      current = false;
    };
  }, [open]);

  return (
    <dialog
      {...data}
      {...el}
      ref={attach}
      className="gl-dialog"
      aria-labelledby={titleId}
      inert={!open}
      aria-hidden={!open || undefined}
      // What a closed one holds is not on the page, also while it is still seen going out.
      {...(!open && { [LATER]: "" })}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return; // a file picker inside says it too
        event.preventDefault();
        onClose();
      }}
      // Told a moment later: by then it may be open again.
      onClose={(event) => {
        const self = event.currentTarget;
        if (open && !self.open && event.target === self) onClose();
      }}
    >
      <Frame shape="box" />
      <Within of={id}>
        <header className="gl-dialog-head">
          <h2 id={titleId}>{show.title}</h2>
        </header>
        <div className="gl-dialog-body">{show.children}</div>
        {show.footer && <footer className="gl-dialog-foot">{show.footer}</footer>}
      </Within>
    </dialog>
  );
}
