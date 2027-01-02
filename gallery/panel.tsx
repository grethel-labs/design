/** @jsxImportSource react */
// A made-up service for the gallery: what it says about its page, and its answers.
import { PanelView, type Connection, type Panel } from "@grethel-labs/design/panel";

const ANSWERS: Record<string, unknown> = {
  state: { today: 48, size: 52428800, ok: true },
  topics: [
    { topic: "alerts", readers: 3, closed: true },
    { topic: "garden", readers: 1, closed: false },
  ],
  settings: { limit: 15, open: false },
};

const connection: Connection = {
  read: async (source) => ({ data: ANSWERS[source] }),
  run: async () => ({ ok: false, reason: "The gallery has no service." }),
  may: () => true,
};

const panel = (page: string): Panel => ({
  pages: [
    {
      id: page,
      title: "Topics",
      sections: [
        {
          type: "facts",
          title: "State of the service",
          source: "state",
          items: [
            { key: "today", label: "Messages today", format: "number" },
            { key: "size", label: "Size", format: "bytes" },
            { key: "ok", label: "Answers", format: "bool" },
          ],
        },
        {
          type: "table",
          title: "Its topics",
          source: "topics",
          key: "topic",
          columns: [
            { key: "topic", label: "Topic" },
            { key: "readers", label: "Readers", format: "number" },
            { key: "closed", label: "Closed", format: "bool" },
          ],
          row_actions: [{ action: "rename", label: "Rename", args: { topic: "topic" } }],
        },
        { type: "form", source: "settings", submit: "set" },
        { type: "link", label: "Open its own interface", url: null },
      ],
    },
  ],
  actions: {
    rename: {
      label: "Rename a topic",
      input: {
        properties: {
          topic: { type: "string", title: "Topic" },
          to: { type: "string", title: "New name" },
        },
        required: ["topic", "to"],
      },
    },
    set: {
      label: "Settings of the service",
      input: {
        properties: {
          limit: { type: "integer", title: "Largest file (MB)", minimum: 1 },
          open: { type: "boolean", title: "Open to everyone" },
        },
      },
    },
  },
});

export function ServicePanel({ id }: { id: string }) {
  const one = panel(id);
  return <PanelView panel={one} page={one.pages[0]!} connection={connection} />;
}
