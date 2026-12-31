import "@grethel-labs/design/elements.css";

export const metadata = { title: "Next example" };

export default function Layout({ children }) {
  return (
    <html lang="en" data-gl-theme="plain">
      <body>{children}</body>
    </html>
  );
}
