// The marks a form sets on its own controls: changed, needed, wrong. They live exactly as long as what
// they say is true.
import { useContext, useLayoutEffect } from "react";
import { Place } from "../contract/Page.tsx";
import type { MarkKind } from "../contract/types.ts";

export interface FormState {
  /** The value differs from the saved one. */
  edited?: boolean;
  /** What is missing here, as a sentence. */
  missing?: string | false;
  /** What is wrong here, as a sentence. */
  problem?: string | false;
}

export function useFormMarks(id: string | null | undefined, form: FormState) {
  useMark(id, "edited", form.edited);
  useMark(id, "missing", form.missing);
  useMark(id, "problem", form.problem);
}

function useMark(id: string | null | undefined, kind: MarkKind, why: string | boolean = false) {
  const page = useContext(Place)?.page;
  useLayoutEffect(() => {
    if (!page || !id || !why) return undefined;
    page.mark(id, kind, why === true ? undefined : why, "form");
    return () => page.clear("form", id, kind);
  }, [page, id, kind, why]);
}
