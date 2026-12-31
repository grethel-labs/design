// The window before something that an assistant only asks or tests (contract/rules.ts). Only a person
// answers it. An app has one.
import { useQuestion } from "../contract/questions.ts";
import { Button } from "../controls/Button.tsx";
import { Dialog, FIRST } from "./Dialog.tsx";
import { useSay } from "./named.tsx";

export interface AskFirstProps {
  /** Its id on the page. */
  id?: string;
  /** Who asks, as a sentence: "Zorec asks". */
  name?: string;
}

export function AskFirst({ id = "asking", name }: AskFirstProps) {
  const say = useSay();
  const question = useQuestion();
  const no = () => question?.answer(false);
  return (
    <Dialog
      id={id}
      name={name ?? say("Question")}
      title={question?.name}
      open={question !== null}
      onClose={() => void no()}
      footer={
        question && (
          <>
            <Button
              {...FIRST}
              id={`${id}/cancel`}
              name={say("Cancel")}
              effect="look"
              onPress={no}
            />
            <Button
              id={`${id}/yes`}
              name={say("Yes, do it")}
              look="primary"
              effect="change"
              by="person"
              onPress={() => question.answer(true)}
            />
          </>
        )
      }
    >
      <p>{question?.sentence}</p>
      <p className="gl-sub">{say("It only asks or tests and changes nothing that lasts.")}</p>
    </Dialog>
  );
}
