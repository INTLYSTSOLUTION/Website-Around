# Around Hamburg

Mit `npm start` die statische Vorschau unter http://127.0.0.1:4173 öffnen. Für `npm run build` genügt Node.js. Die Vorschau funktioniert ohne JavaScript im Browser.

Für alle Sprungziele und Unterseiten die Ausgabe über HTTP öffnen. Die Navigation verweist auf den Stammpfad der Website.

Die Startseite liegt in `index.template.html`, die Unterseiten in `pages/` und die Gestaltung in `dist/styles.css`. `build.mjs` erzeugt die gemeinsamen Kopf- und Fußleisten. Der Build übernimmt das App-Ziel aus `site.config.json` für beide Links und schreibt `dist/index.html`. Der öffentliche App-Feed und das TikTok-Profil sind externe Ziele. Alle visuellen Inhalte der Landingpage werden lokal ausgeliefert.

## Auf Netlify veröffentlichen

Im Netlify-Dashboard **Add new project → Import a Git repository → GitHub** wählen und das private Repository `INTLYSTSOLUTION/Website-Around` freigeben. Als Produktionsbranch `main` wählen. Das Basisverzeichnis ist der Repository-Stamm. Netlify übernimmt Node.js 24, `npm run build` und das Ausgabeverzeichnis `dist` aus `netlify.toml`. Nach der ersten Veröffentlichung lösen neue Commits auf `main` weitere Deployments aus.

Für einen manuellen Upload den fertigen Ordner `dist` auf [Netlify Drop](https://app.netlify.com/drop) ziehen. Er enthält die Startseite, fünf direkt aufrufbare Unterseiten und alle lokalen Medien. Nach eigenen Änderungen zuerst `npm run build` ausführen.

Die App-Adresse steht in `site.config.json`. Für eine andere Zieladresse in Netlify die Build-Variable `AROUND_APP_URL` auf die vollständige HTTPS-Adresse der App setzen und neu bauen. Die App-Buttons nutzen diese Adresse, der Chat-Link deren Pfad `/chats`. Vor dem öffentlichen Start die offenen Betreiber- und Kontaktangaben in `pages/impressum.html` und `pages/datenschutz.html` vervollständigen.

## Schriftanimation

Der erste Bildschirm beginnt weiß. Nach 220 ms setzt der erste Buchstabe ein. Der Build setzt die Buchstaben an ihre endgültigen Positionen und gibt den Kommas längere Pausen. Der Punkt schließt die Schreibbewegung nach rund zwei Sekunden ab. Frühes Scrollen beschleunigt das noch laufende Schreiben.

`dist/intro.js` koppelt die anschließenden Pendelbewegungen und Flugbahnen über GSAP und ScrollTrigger 3.15.1 an die native Scrollposition. Beide Bibliotheken liegen unter `dist/vendor/`. Der Scrollweg beträgt 170 svh auf dem Desktop und 135 svh auf dem Smartphone. Der Schlusspunkt öffnet den bereits aufgebauten Hamburg-Abschnitt über eine abgerundete CSS-Maske. Unter 480 px Fensterhöhe, bei reduzierter Bewegung und ohne JavaScript bleibt der Satz sofort lesbar im Dokumentfluss.

## Vom Schlusspunkt zur Alsterrunde

Die Schrift und der Hamburg-Abschnitt liegen in derselben Sticky-Bühne. Ab 35 % ersetzt eine Öffnung in exakt der gemessenen Punktbox den Buchstabenpunkt. Die Öffnung wächst bis 50 % auf die Grenzen des tatsächlich gesetzten Titels zuzüglich 16/12 px Rand je Seite auf dem Desktop bzw. 8/6 px auf dem Smartphone. Von 50 bis 56 % ruht der Titel. Bei 80 % steht die Karte in ihrer endgültigen Position, rund 70 % der Bühne sind dunkel. Bei 100 % ist die Maske ganz geöffnet und die Bühne scrollt als normaler Inhalt weiter.

Die Karte wird einmalig als HTML gerendert. Beim Aktualisieren der Timeline werden Punkt, Textzeilen und Navigation neu vermessen. Ihr sichtbarer Bereich bestimmt, wann die Links per Tab erreichbar sind. „Intro überspringen“ führt direkt zur Hamburger Überschrift. Für die Diagnose liefert `document.querySelector('.intro').aroundMotion` während der Animation die Timeline, ihren Fortschritt und die Punktbox `pointAnchor` in CSS-Pixeln.

## Produktbestandteile

- Wortmarke: Originaler Schriftzug aus dem sichtbaren Around-Seitenkopf. Text „around+“, Systemschrift, Gewicht 900, 44/48 px und −2,5 px Laufweite im Desktop-Layout. Kein externes Bild nötig.
- Feed: HTML-Textvorschau mit Originaltitel, „Dabei“ und Angaben aus der öffentlichen Demo. Der Originalkartenausschnitt ist noch offen. Die Titelbox ist als `#feed-title` innerhalb von `#feed-card` messbar. Die Maske vermisst den Titel automatisch im jeweiligen Layout. Beim späteren Austausch durch ein Bild dessen tatsächliche Titelbox verwenden.
- Gespräch: gekürzter Beispieldialog der Demo „Alster Run Club“. Die vier Beiträge sind im HTML in ihrer ursprünglichen Reihenfolge enthalten.
- Startseitenabschluss: Weiße Fläche mit „Wen triffst du in Hamburg?“ und dunklem App-Button.
- Unterseite `/am-wasser/`: Der 22-sekündige Typofilm zeigt die Fünf-Kilometer-Frage, Hannahs Vorschlag, an der Krugkoppelbrücke umzudrehen, und den gemeinsamen Rückweg. Der Renderer liegt unter `tools/render_alsterfilm.py`. Ab 768 px mit normaler Bewegung und ohne gemeldeten Datensparmodus spielt er einmal ab 60 % Sichtbarkeit. Die Wiedergabe kann pausiert und erneut gestartet werden. Mobil und bei Bewegungsreduktion zeigt das Startbild die Frage und die Wiedergabe beginnt auf Wunsch.
- Unterseiten `/impressum/` und `/datenschutz/`: Vorläufige Angaben für die private Vorschau. Betreiberdaten werden nach Bestätigung ergänzt.

## Titelbox für die Scrollmaske

Im Browser gemessene Werte für den aktuellen HTML-Titel. Ursprung ist die linke obere Ecke von `#feed-card`. Links und Breite sind Anteile der Kartenbreite, oben und Höhe Anteile der Kartenhöhe.

| Ansichtsfenster | Links | Oben | Breite | Höhe |
| --- | ---: | ---: | ---: | ---: |
| 390 × 844 px | 6,0 % | 43,5 % | 88,0 % | 23,9 % |
| 1440 × 900 px | 5,6 % | 68,1 % | 78,2 % | 11,7 % |

Der Titel bricht auf dem Smartphone nach „Feierabend-“ um. Bei der HTML-Karte die Rechtecke von Titel und Karte nach Layoutänderungen neu messen. Bei einem Originalexport den tatsächlichen Titel im Export vermessen.
