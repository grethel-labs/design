# Knotenstrang: Entwurf

Stand: 2. Januar 2027. Noch nicht gebaut.

## Worum es geht

In einem früheren Website-Entwurf läuft ein dicker geflochtener Strang an der Seite hinab. Fäden zweigen ab zu Überschriften, Trennern, Zeilen und Bildern. Dieser Strang mit seinen Abzweigen soll ein einstellbares Element von `@grethel-labs/design` werden, damit andere Seiten ihn verwenden können, ohne Code der Website zu übernehmen.

Vorlage: der frühere Website-Entwurf (liegt nicht in diesem Repo).

## Ziele

- Ein Element, das eine App in wenigen Zeilen einbaut.
- Sieht aus und verhält sich wie in der Vorlage: ein Bündel einzelner Stränge, die sich über und unter kreuzen, ab und zu eine Schlinge um das ganze Bündel, und Fäden, die sichtbar aus dem Bündel kommen oder darin aufgehen.
- Die App stellt ein, wie der Strang aussieht und wohin er abzweigt.
- Reine Dekoration: trägt keine Bedeutung, liegt nie unter Text, fängt keine Klicks.

## Nicht dabei

- Das große Baum-Geflecht (`#tree`) und das Auslaufen zu den Motiven am Seitenende. Beides gehört nur zu jener Website.
- Regler für Besucher der Seite. Das ist eine Annahme (siehe „Offen").
- Ein Umbau jener Website auf das neue Element.
- Rahmen um Dialoge und Karten im Theme `knot`. Die bleiben, wie sie sind.

## Einbau

```jsx
import { Strand, Tap } from "@grethel-labs/design/elements";

<Strand side="left" strands={5} grow="scroll">
  <Tap as="heading"><h2>Termine</h2></Tap>
  <Tap as="row">…</Tap>
  <Tap as="frame"><img src="…" alt="…" /></Tap>
  <Tap as="divider" />
</Strand>
```

`Strand` umschließt den Teil der Seite, an dem der Strang entlangläuft, und hält dafür an seiner Seite eine Spalte frei. `Tap` markiert, wohin ein Faden läuft. Ohne `Tap` läuft der Strang ohne Abzweige.

Ohne React gilt dasselbe mit Attributen: `data-gl-strand` am Bereich, `data-gl-tap="heading|row|frame|divider"` am Ziel. Gestartet wird mit einer eigenen, vom Theme unabhängigen Funktion (`strand(root)`) oder einem eigenen Skript `strand.js` (Entscheidung von Claude: das vorhandene `paint()` läuft nur für Themes mit Zeichner, `knot` hat keinen). `<Strand>` ruft sie selbst auf und braucht kein `<Design>`.

## Einstellungen

| Name | Werte | Vorgabe |
| --- | --- | --- |
| `side` | `left`, `right` | `left` |
| `strands` | 3 bis 6 (Stränge im Bündel, höchstens) | 5 |
| `grow` | `scroll` (wächst beim Scrollen), `full` (sofort fertig) | `scroll` |
| `taps` | Liste der Arten, die einen Faden bekommen | alle vier |
| `seed` | Zahl; gleicher Wert, gleiches Geflecht | aus der `id` |

An und aus: das Element einbauen oder weglassen.

Die vier Arten von Abzweigen:

- `heading`: ein Faden läuft zur Überschrift hinaus und als Kordel zurück.
- `divider`: dasselbe als Trennlinie ohne Text.
- `row`: ein Faden wird zur Trennlinie über der Zeile.
- `frame`: ein Faden legt sich um Bild oder Karte. Mehrere nebeneinander werden der Reihe nach umlaufen.

Liegen Abzweige zu dicht, gilt die Regel der Vorlage (Entscheidung von Claude): Rahmen fallen nie weg. Weit vom Strang entfernte Rahmen haben Vorrang vor Trennern, Trenner vor Überschriften. Eine Zeile verliert ihren Faden nur, wenn sie dicht unter einer solchen Linie liegt.

## Nie unter Text

Entscheidung von Claude:

- `Tap` schafft um sein Ziel selbst den Platz, den der Faden braucht (Abstand darüber, bei Rahmen ringsum). Das verändert das Layout der App ein wenig.
- Würde der Weg eines Fadens trotzdem Text oder Bedienelemente kreuzen (etwa zu einem Bild in der rechten Spalte), fällt dieser Faden weg.
- Der Inhalt ist immer sichtbar. Anders als in der Vorlage werden Bilder nicht ausgeblendet, bis ihr Rahmen gewachsen ist; nur der Faden wächst.

## Anfang und Ende

Oben entspringen die Stränge einzeln in Spitzen, unten laufen sie ebenso aus. Das Logo und die Schlussmotive der Vorlage entfallen (Vorschlag von Claude, siehe „Offen").

## Farben und Themes

Fünf Fadenfarben als CSS-Eigenschaften `--gl-strand-1` bis `--gl-strand-5`, dazu die Kontur aus `--gl-bg`. Das Theme `knot` setzt sie auf die fünf Goldtöne der Vorlage, mit eigenen dunkleren Werten für helle Flächen. Ein Theme, das nichts setzt, bekommt Abstufungen von `--gl-line2`. Es entsteht kein neuer Pflicht-Token, die Vertragsnummer bleibt 1.

## Verhalten

- **Schmal (unter 760px Breite des Bereichs):** dünnerer Strang, höchstens 4 Stränge, kürzere Wege.
- **Weniger Bewegung gewünscht:** sofort fertig gezeichnet.
- **Seite nicht sichtbar:** keine Animation.
- **Druck und erzwungene Farben:** kein Strang, keine freie Spalte.
- **Ohne Skript oder in alten Browsern ohne `@scope`:** kein Strang, der Inhalt steht normal da.
- **Inhalt ändert sich** (Größe, Nachladen, Seitenwechsel): neu gezeichnet. Was schon gewachsen war, wächst nicht noch einmal.
- **Bildschirmleser:** die Zeichnung ist `aria-hidden` und steht nicht im Seitenindex.
- **Lange Seiten:** gezeichnet wird nur in der Nähe des sichtbaren Ausschnitts.

## Wege, den Strang zu bauen

1. **Eigenes Element mit eigenem Zeichner** (gewählt). Das Element misst die Ziele und plant die Fäden, ein Zeichner in `src/paint` zeichnet sie, Themes geben nur Farben. Funktioniert mit jedem Theme, mit und ohne React. Nachteil: andere Themes können die Form nicht ändern.
2. **Als Zeichenstelle im Theme-Vertrag** (`painters.strand`). Jedes Theme könnte seinen Strang selbst formen, etwa `sketch` mit dem Stift. Nachteil: Ein Theme müsste Planung und Wachsen mitliefern, und der Vertrag würde viel größer, bevor es einen zweiten Nutzer gibt.
3. **Alles im Theme `knot`.** Geht nicht sauber: Themes liefern heute nur CSS, Bilder und Pfade und messen die Seite nicht.

Gewählt ist 1, als Vorschlag von Claude. Weg 2 bleibt später möglich.

## Vorgaben aus dem Projekt

- Ordnerregeln aus `test/unit/direction.test.ts`: Elemente kennen kein Theme.
- Keine neue Abhängigkeit. Läuft unter strenger Content-Security-Policy.
- Browser wie in `docs/browsers.md`, Tests in Chromium, Firefox und WebKit.
- Neu dazu: Galerie-Beispiel, Abschnitt in `docs/html.md` und `docs/themes.md`, Eintrag im CHANGELOG.
- Das Element gilt als Vorschau, wie das Theme `knot`.

## Dem Umsetzenden überlassen

Aufteilung in Dateien, SVG oder Canvas, die genaue Flechtregel und ihre Maße (Ausgangspunkt sind die Werte der Vorlage), wie das Neuzeichnen gebündelt wird.

## Offen

- Oben und unten: reichen Spitzen, oder soll die App dort einen eigenen Knoten oder ein eigenes Bild einsetzen können?
- „Einstellbar" heißt hier: Die App legt es beim Einbau fest. Sollen Besucher selbst daran drehen können, käme ein Bedienfeld dazu.
