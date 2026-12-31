"use client";
import { Button } from "@grethel-labs/design/elements";
import { useState } from "react";

export function Counter() {
  const [count, setCount] = useState(0);
  return (
    <Button look="primary" onPress={() => setCount(count + 1)}>
      Pressed {count}
    </Button>
  );
}
