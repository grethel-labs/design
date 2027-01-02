// What a service did not do, in the place where its answer would stand.
import { Note } from "../elements/parts/Text.tsx";

export const Problem = ({ id, children }: { id: string; children: string }) => (
  <div role="status">
    <Note id={`${id}/problem`} name={children}>
      {children}
    </Note>
  </div>
);
