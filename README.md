# Anleitung: Mandatsaufnahme Web-App

Diese Web-App ermöglicht es Mandanten, das Mandatsaufnahmeblatt direkt auf einem Tablet auszufüllen. Die Daten werden verschlüsselt an den lokalen Server gesendet und dort als strukturierte Datei sowie als druckfertiges PDF/HTML gespeichert.

---

## 1. Voraussetzungen
Es ist **keine Installation** von externen Softwarepaketen oder Bibliotheken notwendig. Es wird lediglich eine installierte Version von **Python** auf dem Kanzlei-PC benötigt (wurde bereits erfolgreich verifiziert).

---

## 2. Server starten (auf dem Kanzlei-PC)

1. Öffne die PowerShell oder ein Terminal im Ordner des Projekts (`c:\Users\repti\Projekte\Mandatsaufnahme`).
2. Starte den Server mit folgendem Befehl:
   ```powershell
   python server.py
   ```
3. Das Terminal startet den Server und gibt die Zugangsdaten aus, beispielsweise:
   ```text
   ============================================================
   MANDATS-AUFNAHME-SERVER STARTET
   ============================================================
   Lokal erreichbar unter:  http://localhost:8000
   Im WLAN erreichbar unter: http://192.168.178.45:8000
   ------------------------------------------------------------
   Öffne diesen WLAN-Link auf dem Tablet im Browser,
   um das Mandatsaufnahmeblatt vom Mandanten ausfüllen zu lassen.
   ============================================================
   ```

---

## 3. Tablet verbinden & ausfüllen lassen

1. Stelle sicher, dass das **Tablet** mit **demselben WLAN** verbunden ist wie der Kanzlei-PC.
2. Öffne den Webbrowser auf dem Tablet (z.B. Safari, Chrome oder Firefox).
3. Tippe die im Terminal angezeigte WLAN-Adresse ein (im obigen Beispiel: `http://192.168.178.45:8000`).
4. Übergib das Tablet an den Mandanten.
5. **Tastatur-Navigation auf dem Tablet:** 
   - Wenn der Mandant in ein Feld tippt, erscheint die Bildschirmtastatur.
   - Durch Tippen auf **"Weiter" / "Go"** (auf der Bildschirmtastatur) springt der Cursor automatisch in das nächste Feld.
   - Am Ende eines Abschnitts führt "Weiter" automatisch zum nächsten Schritt des Formulars.
   - Im letzten Schritt bestätigt der Mandant die Richtigkeit und klickt auf **Absenden**.

---

## 4. Ausgefüllte Formulare einsehen & als PDF drucken

Sobald der Mandant das Formular absendet, wird die Datei auf dem Kanzlei-PC im Ordner `submissions/` abgelegt.

Für jede Aufnahme entstehen zwei Dateien:
1. Eine `.json`-Datei mit den Rohdaten (für eventuelle spätere Importe).
2. Eine `.html`-Datei für die Kanzlei-Ablage und den Ausdruck.

### Anleitung zum Drucken / PDF-Erstellung:
1. Öffne den Ordner `c:\Users\repti\Projekte\Mandatsaufnahme\submissions` auf dem PC.
2. Öffne die neu erstellte `.html`-Datei mit einem Doppelklick in einem beliebigen Browser (z.B. Chrome, Edge, Firefox).
3. Du siehst eine strukturierte, saubere Vorschau des Aufnahmeblattes mit einem blauen Button **"Drucken / PDF speichern"** oben rechts.
4. Klicke auf dieser Seite auf den Button (oder drücke `Strg + P` auf der Tastatur).
5. Wähle im Druckdialog deines Browsers:
   - **Ziel**: Deinen Kanzleidrucker (für Papier) ODER **"Als PDF speichern"** (für digitale Akten).
   - *Hinweis*: Der blaue Drucken-Button und die Navigationsleiste werden im Ausdruck automatisch ausgeblendet, so dass ein sauberes, strukturiertes Dokument entsteht, das exakt wie das originale Mandatsaufnahmeblatt aussieht.
