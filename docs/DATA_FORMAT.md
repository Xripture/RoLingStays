# Datenformat

`data/listings.json` ist die gemeinsame Quelle der Website:

```json
{"version": 1, "listings": []}
```

Jeder Eintrag folgt diesem Schema. Der vollständige, ausdrücklich fiktive Syntax-Test befindet sich unter `tests/fixtures/listings.json`; nicht als echte Anzeige übernehmen.

| Feld | Inhalt |
| --- | --- |
| `id` | Dauerhaft eindeutige ID aus Kleinbuchstaben, Ziffern und Bindestrichen; z.B. `ql-41892`. Nie nachträglich ändern. |
| `comparison` | Optional. `{ "id": "malta-2026-12-29", "label": "Malta · 29.12.2026", "code": "MT-001" }` bezeichnet die erste Gruppe, in der die Wohnung gespeichert wurde. Jede Kennung ist innerhalb ihrer Gruppe eindeutig. |
| `research` | Optional. Eine Liste eindeutiger Suchlabels wie `["jameel-2026-12-29", "anlagen-2026-12-29"]`. Erlaubt sind `jameel`, `whirlpool`, `anlagen`, `luxus`, `sophia`, `valletta` oder `malta` mit Bindestrich und gültigem ISO-Datum. |
| `whirlpoolEvidence` | Optional. Der Wert `"listing"` markiert eine Whirlpoolwanne, für die nur der Anbieter die Düsen bestätigt. Die Karte weist darauf hin. Eine als defekt bezeichnete Wanne gehört nicht in den Whirlpool-Filter. |
| `title` | Prägnanter Titel, ohne unbelegte Werbeversprechen. |
| `city`, `country` | Tatsächlicher Ort und Land. |
| `island` | `Malta` für die Hauptinsel oder `Gozo`. Für beide gilt das Land Malta. |
| `address` | Optionale Lageangabe des Inserats. Die tatsächliche Genauigkeit der Karte steht in `mapsView.locationPrecision`. |
| `subletting` | `tourist` für eine ausdrückliche Nennung von Airbnb oder Kurzzeitvermietung als Nutzungsmöglichkeit, `allowed` für allgemeine Untervermietung im Text, `feature` für ein gesetztes Portalmerkmal, `negotiable` für Verhandlung und `unknown` bei fehlender Information. Keine Kategorie belegt eine Betriebslizenz. |
| `evidence` | Bis auf `unknown` ist ein belegter Hinweis zum Inserat Pflicht. Bestehende Unsicherheiten offenlassen. |
| `availability` | Quelle und Hinweis zu Einzug, Verfügbarkeit oder nötiger Rückfrage. |
| `bathrooms` | Zahl laut Inserat, sonst `null`. |
| `district` | Optionaler Stadtteil. Unbekannt: Feld weglassen. |
| `type` | `rent` oder `buy`. |
| `status` | `new`, `favorite`, `viewing`, `rejected`, `unavailable`. |
| `addedAt`, `checkedAt` | ISO-Datum `YYYY-MM-DD`; Original-Speicherdatum und letztes Prüfdatum. |
| `price` | `{ "amount": 1200, "currency": "EUR", "period": "month", "note": "…" }`; Zahlenbeispiel ist fiktiv. Betrag unbekannt: `null`. Zeitraum `month` oder `total`. Bei Tages-/Wochenmiete zunächst nicht in eine erfundene Monatsmiete umrechnen. |
| `price.qualifier` | Optionaler kurzer Preiszusatz, z.B. `zzgl. MwSt.`; erscheint auf Karten, Detailseiten und im Vergleich direkt beim Betrag. |
| `area`, `rooms` | Zahlen oder `null`, Fläche in m². Null ist nicht 0. |
| `bedrooms` | Optionale ganze Anzahl der Schlafzimmer laut Anzeige. Ein Studio ohne separates Schlafzimmer hat den Wert 0. Bei unklarer Aufteilung bleibt das Feld leer. |
| `price.alternativeAmount` | Optionaler niedrigerer Betrag einer zweiten, eindeutig zugeordneten Anzeige in derselben Währung für denselben Zeitraum. Die Hauptanzeige bleibt unverändert. Quelle, Preis und abweichende Konditionen dokumentieren. |
| `alternativeSources` | Optionale Liste mit `{ "title": "…", "url": "https://…" }` für dieselbe Wohnung. Ein niedrigerer Zweitpreis erfordert einen eigenen Beleg. Keine geschätzten Verhandlungspreise. |
| `areaLabel` | Optionaler präziser Flächenbegriff, z.B. `Gesamtfläche laut Anzeige`. Balkon-/Terrassenanteile zusätzlich im Text erläutern. |
| `source` | `{ "name": "Anbieter", "url": "https://…" }`. Kanonischer Anzeigenlink ohne Trackingparameter. |
| `summary` | Eigene kurze Zusammenfassung. |
| `description` | Optionaler ausführlicher eigener Text; Absätze mit `\n\n`. |
| `originalDescription` | Optionaler Originaltext nur bei erlaubter Übernahme; zusätzlich `originalDescriptionRights` dokumentieren. |
| `features` | Liste belegter Ausstattungsmerkmale. |
| `photos` | Alle zugänglichen Anzeigenfotos in Originalreihenfolge, Format unten. Fehlende Fotos begründen. |
| `coverPhoto` | Optionaler `src`-Pfad eines vorhandenen Galeriefotos als Titelbild. Die Reihenfolge der vollständigen Galerie bleibt erhalten. |
| `neighborhood` | `{ "summary": "…", "highlights": [], "sources": [], "photos": [] }`. Nicht recherchiert ausdrücklich schreiben. Quellenformat `{ "title": "…", "url": "https://…" }`. Bei geprüften Fotos oder Videos der Anlage zeigt `gallery` als kurzer Linktext die Quelle zusätzlich unter „Gebäude & Gelände“. |
| `openQuestions` | Liste offener Fragen, z.B. Nebenkosten, Mindestmietdauer, Haustiere. |
| `mapUrl` | Geprüfter Google-Maps-Link zur Adresse / zum Place-ID-Eintrag. Bei unbekannter Adresse nur die belegte Straße/Gegend zeigen. Bei verfügbarer Ansicht Pflicht. |
| `mapsView` | Pflicht: realistische Google-Maps-Ansicht nach Schema unten oder ausdrücklich begründeter Ausfall. |
| `listingPhotoArchive` | Quellenanzahl, archivierte Anzahl, Status und Datum; bei fehlenden Fotos den Grund festhalten. |

## Bildobjekt

Ortsaufnahmen stehen ausschließlich unter `neighborhood.photos`. Für Dateien in `assets/orte/` sind `takenAt`, `workTitle`, `credit`, `rights`, `licenseUrl`, `originalImageUrl` und `originalSha256` erforderlich. Ein Dateipfad kann bei mehreren passenden Orten vorkommen. Die verlinkte Quelle nennt das Werk und die hochauflösende Fassung. Die Prüfsumme bezieht sich auf die von Wikimedia Commons bereitgestellte Webversion. Ergänze auch die [Bildnachweise](ORTSFOTOS.md).

```json
{
  "src": "assets/wohnungen/wohnungs-id/01.webp",
  "alt": "Sachliche Beschreibung des tatsächlichen Bildes",
  "caption": "Optionaler Bildtext",
  "sourceUrl": "https://quellseite.example/bild",
  "credit": "Name des Fotografen oder Rechteinhabers",
  "rights": "Tatsächliche Lizenz/Freigabe oder dokumentierter Nutzerauftrag; unbelegte Rechte ausdrücklich offenlassen",
  "originalImageUrl": "https://quellseite.example/original.jpg",
  "archivedAt": "2026-12-03"
}
```

Die URL im Beispiel ist nur ein Platzhalter. Relative Pfade müssen innerhalb von `assets/` liegen; keine `..`-Segmente. Externe Bilder nur über HTTPS und mit dauerhafter erlaubter Einbettung; für ein verlässliches Archiv lokale Dateien bevorzugen. Große Bilder sinnvoll verkleinern, keine unnötigen Duplikate oder fremde Metadaten mit privaten Angaben übernehmen.

In einem lokalen Fotoarchiv sind der Original-Link und die SHA-256-Prüfsumme für jedes Bild erforderlich. Für technische Weboptimierungen kann `processing` den Verarbeitungsschritt und `originalSha256` die Prüfsumme der Quelldatei dokumentieren. Alle sichtbaren Wasserzeichen erhalten. Die Galerie bietet bei vorhandenem `originalImageUrl` zusätzlich einen Link zur Originaldatei.

## Realistische Ortsansicht (Pflicht)

`mapsView` enthält `status: "available"`, `provider: "google-maps"`, `kind: "satellite"` oder `"streetview"`, `embedUrl`, `address`, `locationPrecision` (`building`, `street`, `neighborhood` oder `locality`) und `verifiedAt` als ISO-Datum. Optional: `placeId` und `note` für Unsicherheit bzw. abweichende Blocknamen. Siehe den echten Eintrag in `data/listings.json`.

Die Embed-URL muss aus Google Maps „Teilen → Karten einbetten“ stammen und mit `https://www.google.com/maps/embed?pb=` beginnen. Vor dem Kopieren Satellit bzw. Street View auswählen. Keine schematische Straßenkarte als realistische Ansicht ausgeben. Den Pin mit der Anzeige vergleichen, Genauigkeit ehrlich angeben und den Ziellink tatsächlich öffnen. `mapUrl` muss auf den passenden Eintrag zeigen; bei Maps-URLs bevorzugt `query_place_id` verwenden. Niemals einen genaueren Standort erfinden.

Die offizielle Einbettung bleibt direkt interaktiv: Die Karte lässt sich auf der Detailseite verschieben und vergrößern; Street View bleibt bedienbar. Der iframe muss per Tastatur erreichbar sein und sich der verfügbaren Breite anpassen. Keine Klickfläche über die Karte legen und die sichtbare Google-/Bildanbieter-Zuordnung erhalten. Keine Kartenkacheln herunterladen. Ein separater Link öffnet `mapUrl` mit `target="_blank" rel="noopener noreferrer"`. Ob der neue Tab den Fokus bekommt, entscheidet der Browser. Die Sammlung bleibt geöffnet.

Falls keine realistische Ansicht zugänglich ist: `{"status":"unavailable","reason":"Konkrete Einschränkung"}`. Keinen leeren Grund verwenden, nichts vortäuschen und den Nutzer auf das fehlende Bild hinweisen. Zusätzliche Ortsfotos ersetzen diese Ansicht nicht.

## Prüfung

`node scripts/validate.mjs` prüft Pflichtfelder, IDs, Zahlen, Quellen, Bildnachweise, Maps-Daten und lokale Dateipfade. `node --test tests/model.test.mjs` prüft Filter, Währungssortierung, Sicherheitsgrenzen und Kommentarzuordnung. Eine erfolgreiche technische Prüfung ersetzt keine sachliche Quellenprüfung. In der Browseransicht auch Bildanzahl, Galerie, realistische Maps-Bilder samt Zuordnung und den tatsächlich geöffneten Zielort prüfen.

Einträge nicht löschen, wenn sie vermietet/verkauft wurden: Status auf `unavailable`, Originalinformationen und Diskussion behalten. Jede Preisänderung mit Datum dokumentieren; keine stillen Währungsumrechnungen. Gleichzeitige Änderungen von zwei Agenten vor dem Push zusammenführen.

## Vergleichsgruppen

Über `?vergleich=malta-2026-12-29` lässt sich eine ganze Gruppe öffnen. Ein Suchlabel wie `?auswahl=jameel-2026-12-29` erfasst auch bereits früher gespeicherte Wohnungen. Bei einem weiteren Fund nur das Label ergänzen. `id`, `addedAt`, `comparison` und damit die Zuordnung der Gespräche bleiben unverändert. Die allgemeine Suche nach großen Wohnungen braucht kein eigenes Label. Persönliche Bewertungen hängen weder von der Gruppe noch vom Suchlabel ab.
