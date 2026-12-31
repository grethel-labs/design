import "@grethel-labs/design/elements.css";
import { Button } from "@grethel-labs/design/elements";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <Button look="primary" onPress={() => setCount(count + 1)}>
      Pressed {count}
    </Button>
  );
}

createRoot(document.getElementById("root")).render(<Counter />);
