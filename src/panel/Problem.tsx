// What a service did not do, in the place where its answer would stand. Its id is not below that of the
// part, where the names of the service are.
import { Note } from "../elements/parts/Text.tsx";

export const Problem = ({ id, children }: { id: string; children: string }) => (
  <div role="status">
    <Note id={id.replace("panel/", "panel-problem/")} name={children}>
      {children}
    </Note>
  </div>
);
