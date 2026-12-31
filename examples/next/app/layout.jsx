import "@grethel-labs/design/elements.css";
import "@grethel-labs/design/themes/knot.css";
import "@grethel-labs/design/themes/sketch.css";

export const metadata = { title: "Next example" };

export default function Layout({ children }) {
  return (
    <html lang="en" data-gl-theme="plain">
      <body>{children}</body>
    </html>
  );
}
