// "Leave this page?": asked once when a person goes while something typed is not sent yet. An app has one;
// the forms sign in through their save band or `useUnsaved`.
import { useLeaving } from "../contract/questions.ts";
import { Button } from "../controls/Button.tsx";
import { Dialog, FIRST } from "./Dialog.tsx";
import { useSay } from "./named.tsx";
import { unsaved } from "./unsaved.ts";

export function LeaveQuestion({ id = "leave" }: { id?: string }) {
  const say = useSay();
  const asked = useLeaving();
  const stay = () => asked?.stay();
  return (
    <Dialog
      id={id}
      name={say("Leave this page?")}
      open={asked !== null}
      onClose={stay}
      footer={
        asked && (
          <>
            <Button {...FIRST} id={`${id}/stay`} name={say("Stay")} effect="look" onPress={stay} />
            <Button
              id={`${id}/go`}
              name={say("Leave and drop them")}
              look="danger"
              effect="draft"
              by="person"
              onPress={asked.leave}
            />
          </>
        )
      }
    >
      <p>
        {asked && (asked.summaries.length === 1 ? asked.summaries[0] : unsaved(say, asked.count))}
      </p>
      <p>{say("If you leave, what you typed here is dropped.")}</p>
    </Dialog>
  );
}
