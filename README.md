# RoLingStays

[Sammlung öffnen](https://rolingstays.jrossow69129.chatgpt.site/) · [Kurzzeitvermietung im Inserat](https://rolingstays.jrossow69129.chatgpt.site/?untervermietung=tourist) · [Hauptinsel](https://rolingstays.jrossow69129.chatgpt.site/?insel=Malta) · [Gozo](https://rolingstays.jrossow69129.chatgpt.site/?insel=Gozo)

Jameel und Sophia vergleichen Mietangebote auf Malta. Mit jedem Profil lassen sich Wohnungen getrennt bewerten und gemeinsam besprechen. Die Kommentare, Reaktionen und Bewertungen liegen in einer eigenen Datenbank. Die Auswahl im Vergleich bleibt im jeweiligen Tab.

## Erste Sammlung vom 29. Dezember 2026

100 Mietangebote in 27 Orten und Vierteln, davon 94 auf der Hauptinsel und 6 auf Gozo. Die Monatsmieten liegen zwischen 770 und 2.000 Euro. Die Auswahl reicht vom Studio bis zum Haus mit sechs Schlafzimmern. Die Sammlung enthält 1.137 Inseratfotos und 113 Links zu Anzeigen einschließlich Zweitanzeigen. Unter **Lage & Umgebung** gibt es außerdem [55 Ortsaufnahmen mit Bildnachweis](docs/ORTSFOTOS.md). Sie zeigen Straßen, Plätze und Küstenabschnitte. Der Ausblick aus einer Wohnung lässt sich daraus nicht ableiten.

| Hinweis im Inserat | Angebote | Bedeutung |
| --- | ---: | --- |
| Kurzzeitvermietung | 7 | Airbnb oder touristische Kurzaufenthalte werden angesprochen. Die Aussagen der Anbieter reichen von einem Hinweis auf die Einrichtung bis zu einer ausdrücklichen Erlaubnis. |
| Allgemeine Erlaubnis | 15 | Die Anzeige nennt eine erlaubte Untervermietung. Ob das auch wechselnde Gäste einschließt, ist offen. |
| Merkmal | 11 | Im Maklerportal ist das Merkmal Untervermietung aktiviert. Die Bedingungen sind offen. |
| Nach Absprache | 3 | Der Anbieter stellt eine Vereinbarung in Aussicht. |
| Offen | 64 | Keine belastbare Angabe zur Untervermietung. |

Die Einordnung und die Verfügbarkeit stammen aus der jeweiligen Anzeige. Einige Vermietungen beginnen erst 2027. Vor einem Vertrag sind die [schriftliche Zustimmung des Eigentümers](https://mta.com.mt/forms/la02-short-let-rented-accommodation.pdf#page=7), die konkrete Nutzung und die [Anforderungen der Malta Tourism Authority](https://www.mta.com.mt/licenses-applications/short-let-rented-accommodation/) zu klären. Für keine Wohnung liegen in dieser Sammlung alle Nachweise vor.

Die [Tourismuszahlen des NSO](https://nso.gov.mt/wp-content/uploads/NR-182-2026_9BRKVuxE.pdf#page=5) beschreiben das Reiseziel. Sie liefern keine Prognose für die einzelne Wohnung. Die interaktiven Google-Maps-Karten zeigen je nach Quellenlage die Straße, die Gegend oder den Ort. Unklare Adressen bleiben als solche gekennzeichnet.

## Benutzung

- Orte und Stichwörter eingeben. Die Suche erkennt auch Schreibweisen wie `Gzira`, `St Julians` oder `Vittoriosa`.
- Mit **Untervermietung** die Beleglage filtern. Unter **Alle Filter** lassen sich Insel, Anbieter, Schlafzimmer, Fläche und Merkmale kombinieren. Der Link in der Adresszeile enthält die Auswahl.
- Zwei oder drei Wohnungen mit dem Vergleichssymbol markieren. Über das Herz oder die Detailansicht eine persönliche Bewertung abgeben. Unter **Austausch** gibt es einen gemeinsamen Gesprächsbereich.
- **Hinzufügen** bereitet einen Auftrag für den Import einer Anzeige vor. Das Formular speichert keine Wohnung selbst.

## Lokal ausführen

Node.js ab 22.13, empfohlen 24. Keine Paketinstallation nötig.

```sh
node scripts/validate.mjs
node --test
node scripts/serve.mjs
```

[Lokale Sammlung](http://127.0.0.1:4173/). Für den lokalen Profiltest vor dem Start im Prozess eine eigene Test-PIN als `PROFILE_PIN` setzen. Die Vorschau verwendet dann SQLite im Arbeitsspeicher und vergisst alle Änderungen beim Beenden. Mit `--fixture` öffnet sich die fiktive Testauswahl.

## Veröffentlichung und Daten

`node scripts/build.mjs` erzeugt `dist/client`, den Worker unter `dist/server/index.js` und die Hosting-Konfiguration mit Datenbankmigrationen. Der Worker verarbeitet `/feedback` mit der D1-Bindung `DB` und dem geheimen Wert `PROFILE_PIN`. Das Zugriffsrecht für die gehostete Website und die Profilanmeldung innerhalb der Seite sind getrennt. Beide Profile benutzen dasselbe Passwort. Die Profilwahl dient der Zuordnung von Beiträgen und belegt keine persönliche Identität.

GitHub enthält die geprüften Quelldateien. Die gehostete Version wird als eigener Schritt über das verbundene Site-Projekt bereitgestellt. Die Inseratfotos sind als lokale WebP-Dateien mit Quellenlink und Bildbeschreibung gespeichert. Eine gesonderte Freigabe für ihre öffentliche Weiterverwendung ist nicht belegt. Für die Aufnahmen aus der Umgebung gelten die jeweils verlinkten Lizenzen.

[Pflegeanleitung](AGENTS.md) · [Datenformat](docs/DATA_FORMAT.md)
