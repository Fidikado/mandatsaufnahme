# System-Agenten: Mandatsaufnahme Web-App

Dieses Dokument beschreibt die Architektur, die beteiligten Software-Komponenten (Agenten) und den aktuellen Funktionsstatus des Mandatsaufnahme-Systems.

---

## 1. Übersicht der System-Komponenten (Agenten)

Das System besteht aus zwei eigenständigen, kooperierenden Komponenten, die den Client-Server-Ablauf steuern:

```mermaid
graph TD
    Client[Browser-Client / app.js] -- 1. Formulareingabe & Validierung --> Client
    Client -- 2. POST /submit (JSON) --> Server[Python-Server / server.py]
    Server -- 3. Speichern JSON & HTML --> Filesystem[(Dateisystem: submissions/)]
```

### A. Der Client-Agent (`app.js` / Webbrowser)
* **Aufgabe:** Steuerung der Benutzeroberfläche auf dem Endgerät (z. B. Tablet).
* **Funktionen:**
  * **Dynamischer Wizard:** Verzweigt den Ablauf je nach ausgewählter Rechtsangelegenheit (Ehescheidung, Freiwillige Gerichtsbarkeit, Zivilrecht).
  * **Echtzeit-Validierung:** Stellt sicher, dass alle Pflichtfelder ausgefüllt sind, bevor der nächste Schritt aufgerufen werden kann.
  * **Touch- & Querformat-Optimierung:** Verbessert das Ausfüllen auf Mobilgeräten (z. B. automatischer Fokus auf das nächste Eingabefeld). Bietet eine dedizierte Optimierung für das Querformat (Landscape-Mode) auf Tablets durch kompaktere Abstände, angepasste Eingabehöhen und eine optimale Spaltenausnutzung, damit das Formular auch mit eingeblendeter virtueller Tastatur übersichtlich und bedienbar bleibt.
  * **Zusammenfassung:** Generiert im letzten Schritt eine dynamische Übersicht der eingegebenen Daten zur Kontrolle.

### B. Der Server-Agent (`server.py` / Python-Backend)
* **Aufgabe:** Bereitstellung der App und dauerhafte Speicherung der übermittelten Daten auf dem Kanzlei-PC.
* **Funktionen:**
  * **HTTP-Webserver:** Liefert die Webdateien (`index.html`, `style.css`, `app.js`) an Geräte im gleichen Netzwerk aus.
  * **Datenspeicherung:** Empfängt das JSON vom Client, bereinigt und formatiert die Felder (z. B. Datumsformate für den deutschen Raum) und legt die Dateien im Ordner `submissions/` ab.
  * **HTML-Generierung:** Erstellt eine druckoptimierte HTML-Datei, die dem klassischen gedruckten Mandatsaufnahmeblatt entspricht.

---

## 2. Status & Verifikation (Stand: 07.06.2026)

Der End-to-End-Ablauf wurde erfolgreich getestet und verifiziert:

1. **Behebung des Ladefehlers:** 
   Ein Syntaxfehler in [app.js](file:///c:/Users/repti/Projekte/Mandatsaufnahme/app.js) (Verwendung von Python-Regex-Syntax `re.match` im JavaScript-Code) wurde erfolgreich behoben. Das Skript lädt nun ohne Konsolenfehler.
2. **Kategorieauswahl & Navigation:** 
   Klicks auf die Auswahlkarten (Schritt 0) leiten nun korrekt auf den ersten Datenerfassungsschritt (Mandant) weiter.
3. **Formular-Durchlauf (Testfall „Max Mustermann“):**
   * Alle Pflichtfelder wurden ausgefüllt und erfolgreich validiert.
   * Der E-Mail-Opt-Out (Deaktivierung des E-Mail-Feldes bei gesetztem Haken) funktioniert fehlerfrei.
   * Nach Bestätigung der Richtigkeit im Schritt 5 wurde das Formular erfolgreich übermittelt.
4. **Erfolgreiche Speicherung:**
   Der Server hat die Daten im Ordner `submissions/` wie erwartet in zwei Formaten abgelegt:
   * **JSON-Rohdaten:** `[Zeitstempel]_[Name].json`
   * **Druck-HTML:** `[Zeitstempel]_[Name].html`
5. **1-zu-1 Word-Layout:**
   Die generierte HTML-Druckdatei wurde komplett überarbeitet. Sie entspricht nun 1-zu-1 der Struktur der Word-Vorlage (einspaltiger Aufbau mit gepunkteten Ausfülllinien für leere Werte, standardisierte Unicode-Checkboxen und exakte originale Textabschnitte).

Die erstellten Dateien sind im Ordner [submissions/](file:///c:/Users/repti/Projekte/Mandatsaufnahme/submissions/) abgelegt und sofort einsatzbereit.
