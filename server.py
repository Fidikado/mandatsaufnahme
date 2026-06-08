import http.server
import socketserver
import json
import os
import socket
import re
import html
from datetime import datetime
from urllib.parse import urlparse

PORT = 8000
SUBMISSIONS_DIR = 'submissions'

def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        # doesn't even have to be reachable to get the local interface IP
        s.connect(('10.254.254.254', 1))
        IP = s.getsockname()[0]
    except Exception:
        IP = '127.0.0.1'
    finally:
        s.close()
    return IP

def clean_val(val, suffix=""):
    if val is None or val == "":
        return ""
    return f"{html.escape(str(val))}{suffix}"

def checkbox(is_checked):
    return '<span class="checkbox-symbol">☒</span>' if is_checked else '<span class="checkbox-symbol">☐</span>'

def generate_print_html(data):
    verfahren_type = data.get('verfahren_type', 'ehescheidung')
    
    # German title for the sheet
    if verfahren_type in ['ehescheidung', 'freiwillige']:
        title_text = "Mandatsaufnahmebogen in Familiensache"
    elif verfahren_type == 'inso':
        title_text = "Mandatsaufnahmebogen in Insolvenzsache"
    else:
        title_text = "Mandatsaufnahmebogen in Zivilsache"

    # Parse and format birth date/place
    dob = data.get('mandant_geburtsdatum', '').strip()
    if re.match(r'^\d{4}-\d{2}-\d{2}$', dob):
        try:
            dob = datetime.strptime(dob, '%Y-%m-%d').strftime('%d.%m.%Y')
        except ValueError:
            pass
    pob = data.get('mandant_geburtsort', '').strip()
    dob_pob = f"{dob} in {pob}" if dob and pob else (dob if dob else (pob if pob else ""))

    # Parse and format phone number and label
    tel_number = data.get('mandant_tel_privat', '').strip()
    tel_typ = html.escape(str(data.get('mandant_tel_typ') or 'privat').strip())
    tel_label = f"Tel-Nr. ({tel_typ})"

    # Parse and format E-mail (with opt-out check)
    email = data.get('mandant_email_privat', '').strip()
    email_optout = data.get('mandant_email_optout') == 'true' or data.get('mandant_email_optout') is True
    email_val = "Keine E-Mail-Adresse vorhanden (abgewählt)" if email_optout else email

    # Base HTML template styling
    style_block = """
    <style>
        body {
            font-family: Arial, sans-serif;
            font-size: 11pt;
            line-height: 1.4;
            color: #000;
            margin: 0;
            padding: 2cm 2cm 2cm 2cm;
            background-color: #fff;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .header h1 {
            font-size: 14pt;
            font-weight: bold;
            margin: 0;
            text-decoration: underline;
        }
        .section {
            margin-bottom: 20px;
        }
        .section-title {
            font-weight: bold;
            font-size: 11pt;
            margin-top: 15px;
            margin-bottom: 8px;
        }
        .form-line {
            display: flex;
            align-items: flex-end;
            margin-bottom: 8px;
        }
        .form-line .label {
            white-space: nowrap;
            margin-right: 5px;
        }
        .form-line .value {
            flex-grow: 1;
            border-bottom: 1px dotted #000;
            padding-left: 5px;
            font-weight: bold;
            min-height: 1.2em;
        }
        .checkbox-symbol {
            font-family: monospace;
            font-size: 12pt;
            margin-right: 5px;
            line-height: 1;
        }
        .no-print {
            display: block;
        }
        @media print {
            body {
                padding: 0;
            }
            .no-print {
                display: none;
            }
        }
        .print-btn {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 10px 20px;
            background-color: #004b87;
            color: white;
            border: none;
            border-radius: 4px;
            font-size: 11pt;
            cursor: pointer;
            box-shadow: 0 2px 5px rgba(0,0,0,0.2);
            font-weight: bold;
            z-index: 1000;
        }
        .print-btn:hover {
            background-color: #003366;
        }
        .meta-info {
            font-size: 9pt;
            color: #666;
            margin-top: 40px;
            border-top: 1px solid #ccc;
            padding-top: 5px;
            text-align: right;
        }
    </style>
    """

    # MANDANT Section (Always included)
    mandant_html = f"""
    <div class="section">
        <div class="section-title">Mandant: (*bitte markierte Stellen ausfüllen)</div>
        <div class="form-line">
            <span class="label">Mandatsaufnahme am:</span>
            <span class="value">{clean_val(data.get('mandatsaufnahme_am'))}</span>
        </div>
        <div class="form-line">
            <span class="label">Name:</span>
            <span class="value">{clean_val(data.get('mandant_name'))}</span>
        </div>
        <div class="form-line">
            <span class="label">Geburtsname:</span>
            <span class="value">{clean_val(data.get('mandant_geburtsname'))}</span>
        </div>
        <div class="form-line">
            <span class="label">Vorname:</span>
            <span class="value">{clean_val(data.get('mandant_vorname'))}</span>
        </div>
        <div class="form-line">
            <span class="label">Straße, Hausnummer:</span>
            <span class="value">{clean_val(data.get('mandant_strasse_hausnummer'))}</span>
        </div>
        <div class="form-line">
            <span class="label">Plz., Wohnort:</span>
            <span class="value">{clean_val(data.get('mandant_plz_wohnort'))}</span>
        </div>
        <div class="form-line">
            <span class="label">{tel_label}:</span>
            <span class="value">{clean_val(tel_number)}</span>
        </div>
        <div class="form-line">
            <span class="label">E-Mail (privat):</span>
            <span class="value">{clean_val(email_val)}</span>
        </div>
        <div class="form-line">
            <span class="label">Geburtsdatum, - ort:</span>
            <span class="value">{clean_val(dob_pob)}</span>
        </div>
        <div class="form-line">
            <span class="label">Staatsangehörigkeit:</span>
            <span class="value">{clean_val(data.get('mandant_staatsangehoerigkeit'))}</span>
        </div>
        <div class="form-line">
            <span class="label">Beruf:</span>
            <span class="value">{clean_val(data.get('mandant_beruf'))}</span>
        </div>
        <div class="form-line">
            <span class="label">Arbeitgeber:</span>
            <span class="value">{clean_val(data.get('mandant_arbeitgeber'))}</span>
        </div>
        <div class="form-line">
            <span class="label">Nettoverdienst:</span>
            <span class="value">{clean_val(data.get('mandant_nettoverdienst'), ' €')}</span>
        </div>
        <div class="form-line">
            <span class="label">RS - Versicherung:</span>
            <span class="value">{clean_val(data.get('mandant_rs_versicherung'))}</span>
        </div>
    </div>
    """

    # GEGNER Section (Included if not insolvency)
    gegner_html = ""
    if verfahren_type != 'inso':
        gegner_ist_firma = data.get('gegner_ist_firma') == 'true' or data.get('gegner_ist_firma') is True
        
        name_label = "Firmenname:" if gegner_ist_firma else "Name:"
        vorname_label = "Ansprechpartner:" if gegner_ist_firma else "Vorname:"
        
        gegner_geburtsname_val = "" if gegner_ist_firma else data.get('gegner_geburtsname')
        gegner_vorname_val = data.get('gegner_vorname')
        gegner_name_val = data.get('gegner_name')
        gegner_strasse_val = data.get('gegner_strasse_hausnummer')
        gegner_plz_val = data.get('gegner_plz_wohnort')
        gegner_email_val = data.get('gegner_email_privat')
        gegner_geburtsdatum_val = "" if gegner_ist_firma else data.get('gegner_geburtsdatum_ort')
        gegner_staatsangehoerigkeit_val = "" if gegner_ist_firma else data.get('gegner_staatsangehoerigkeit')
        gegner_beruf_val = "" if gegner_ist_firma else data.get('gegner_beruf')
        gegner_arbeitgeber_val = "" if gegner_ist_firma else data.get('gegner_arbeitgeber')
        gegner_nettoverdienst_val = "" if gegner_ist_firma else data.get('gegner_nettoverdienst')

        gegner_html = f"""
    <div class="section">
        <div class="section-title">Gegner: (*bitte markierte Stellen ausfüllen)</div>
        <div class="form-line">
            <span class="label">{name_label}</span>
            <span class="value">{clean_val(gegner_name_val)}</span>
        </div>
        <div class="form-line">
            <span class="label">Geburtsname:</span>
            <span class="value">{clean_val(gegner_geburtsname_val)}</span>
        </div>
        <div class="form-line">
            <span class="label">{vorname_label}</span>
            <span class="value">{clean_val(gegner_vorname_val)}</span>
        </div>
        <div class="form-line">
            <span class="label">Straße, Hausnummer:</span>
            <span class="value">{clean_val(gegner_strasse_val)}</span>
        </div>
        <div class="form-line">
            <span class="label">Plz, Wohnort:</span>
            <span class="value">{clean_val(gegner_plz_val)}</span>
        </div>
        <div class="form-line">
            <span class="label">E-Mail (privat):</span>
            <span class="value">{clean_val(gegner_email_val)}</span>
        </div>
        <div class="form-line">
            <span class="label">Geburtsdatum, - ort:</span>
            <span class="value">{clean_val(gegner_geburtsdatum_val)}</span>
        </div>
        <div class="form-line">
            <span class="label">Staatsangehörigkeit:</span>
            <span class="value">{clean_val(gegner_staatsangehoerigkeit_val)}</span>
        </div>
        <div class="form-line">
            <span class="label">Beruf:</span>
            <span class="value">{clean_val(gegner_beruf_val)}</span>
        </div>
        <div class="form-line">
            <span class="label">Arbeitgeber:</span>
            <span class="value">{clean_val(gegner_arbeitgeber_val)}</span>
        </div>
        <div class="form-line">
            <span class="label">Nettoverdienst:</span>
            <span class="value">{clean_val(gegner_nettoverdienst_val, ' €' if gegner_nettoverdienst_val else '')}</span>
        </div>
    </div>
    """

    # Optional Family sections
    extra_sections_html = ""

    if verfahren_type == 'ehescheidung':
        who_moved_out_m = checkbox(data.get('trennungsdaten_wer_zog_aus') == 'Mandant')
        who_moved_out_g = checkbox(data.get('trennungsdaten_wer_zog_aus') == 'Gegner')
        
        # Letzte gemeinsame Adresse
        extra_sections_html += f"""
        <div class="section">
            <div class="section-title">Letzte gemeinsame Adresse (zuständiges Gericht!)</div>
            <div class="form-line">
                <span class="label">Straße, Hausnummer:</span>
                <span class="value">{clean_val(data.get('letzte_adresse_strasse_hausnummer'))}</span>
            </div>
            <div class="form-line">
                <span class="label">PLZ, Wohnort:</span>
                <span class="value">{clean_val(data.get('letzte_adresse_plz_wohnort'))}</span>
            </div>
        </div>
        """

        # Heiratsdaten
        extra_sections_html += f"""
        <div class="section">
            <div class="section-title">Heiratsdaten:</div>
            <div class="form-line">
                <span class="label">Datum der Eheschließung:</span>
                <span class="value">{clean_val(data.get('heiratsdaten_datum'))}</span>
            </div>
            <div class="form-line">
                <span class="label">Ort der Eheschließung:</span>
                <span class="value">{clean_val(data.get('heiratsdaten_ort'))}</span>
            </div>
            <div class="form-line">
                <span class="label">Heiratsregister-Nummer:</span>
                <span class="value">{clean_val(data.get('heiratsdaten_registernummer'))}</span>
            </div>
        </div>
        """

        # Trennungsdaten
        wohin_m = data.get('trennungsdaten_wohin') if data.get('trennungsdaten_wer_zog_aus') == 'Mandant' else ""
        wohin_g = data.get('trennungsdaten_wohin') if data.get('trennungsdaten_wer_zog_aus') == 'Gegner' else ""
        extra_sections_html += f"""
        <div class="section">
            <div class="section-title">Trennungsdaten:</div>
            <div class="form-line">
                <span class="label">Getrenntlebend seit:</span>
                <span class="value">{clean_val(data.get('trennungsdaten_seit'))}</span>
            </div>
            <div class="form-line">
                <span class="label">Wer zog aus?Wohin?</span>
            </div>
            <div class="form-line" style="margin-left: 20px;">
                {who_moved_out_m}
                <span class="label" style="width: 80px;">Mandant</span>
                <span class="value">{clean_val(wohin_m)}</span>
            </div>
            <div class="form-line" style="margin-left: 20px;">
                {who_moved_out_g}
                <span class="label" style="width: 80px;">Gegner</span>
                <span class="value">{clean_val(wohin_g)}</span>
            </div>
        </div>
        """

    # Kinder (For Ehescheidung and Freiwillige)
    if verfahren_type in ['ehescheidung', 'freiwillige']:
        children = data.get('children', [])
        kids_lines = ""
        for i in range(4):
            idx = i + 1
            name_val = children[i]['name'] if i < len(children) else ""
            dob_val = children[i]['dob'] if i < len(children) else ""
            
            # Format child dob
            if re.match(r'^\d{4}-\d{2}-\d{2}$', dob_val):
                try:
                    dob_val = datetime.strptime(dob_val, '%Y-%m-%d').strftime('%d.%m.%Y')
                except ValueError:
                    pass
            
            kids_lines += f"""
            <div class="form-line">
                <span class="label">{idx}) Name:</span>
                <span class="value">{clean_val(name_val)}</span>
                <span class="label" style="margin-left: 20px;">geb. am:</span>
                <span class="value" style="flex-grow: 0; width: 150px;">{clean_val(dob_val)}</span>
            </div>
            """

        kids_live_m = checkbox(data.get('kinder_bei_wem_lebt') == 'Mandant')
        kids_live_g = checkbox(data.get('kinder_bei_wem_lebt') == 'Gegner')
        sorgerecht_gemeinsam = checkbox(data.get('kinder_sorgerecht') == 'gemeinsam')
        
        besuch_klappt = checkbox(data.get('kinder_besuchsrecht') == 'klappt')
        besuch_klappt_nicht = checkbox(data.get('kinder_besuchsrecht') == 'klappt_nicht')
        besuch_zu_regeln = checkbox(data.get('kinder_besuchsrecht') == 'zu_regeln')
        
        extra_sections_html += f"""
        <div class="section">
            <div class="section-title">Kinder:</div>
            {kids_lines}
            
            <div class="form-line" style="margin-top: 12px;">
                <span class="label">Bei wem lebt das Kind / die Kinder?</span>
                <span style="margin-left: 20px;">{kids_live_m} Mandant</span>
                <span style="margin-left: 20px;">{kids_live_g} Gegner</span>
            </div>
            
            <div class="form-line">
                <span class="label">Sorgerecht:</span>
                <span style="margin-left: 20px;">{sorgerecht_gemeinsam} gemeinsam</span>
            </div>
            
            <div class="form-line">
                <span class="label">Besuchsrecht:</span>
                <span style="margin-left: 20px;">{besuch_klappt} klappt</span>
            </div>
            <div class="form-line" style="margin-left: 20px;">
                {besuch_zu_regeln} <span class="label" style="width: 120px;">zu regeln</span>
                {besuch_klappt_nicht} <span class="label">klappt nicht</span>
            </div>
        </div>
        """

    # Vermögen, Versorgungsausgleich, Unterhalt
    if verfahren_type == 'ehescheidung':
        # Diese Abschnitte werden bewusst leer gedruckt und vom Anwalt handschriftlich ausgefüllt (keine Tablet-Eingabe).
        hausrat_geteilt = checkbox(False)
        hausrat_zuteilen = checkbox(False)
        
        va_ja = checkbox(False)
        va_nein = checkbox(False)
        
        unterhalt_zu_regeln = checkbox(False)
        unterhalt_geregelt = checkbox(False)
        
        extra_sections_html += f"""
        <div class="section" style="page-break-before: always;">
            <div class="section-title">Vermögen:</div>
            <div class="form-line">
                <span class="label">Grundbesitz (Adresse):</span>
                <span class="value">{clean_val("")}</span>
            </div>
            <div class="form-line">
                <span class="label">Eigentümer:</span>
                <span class="value">{clean_val("")}</span>
            </div>
            <div class="form-line">
                <span class="label">Wert (in €):</span>
                <span class="value">{clean_val("")}</span>
            </div>
            <div class="form-line">
                <span class="label">Belastung:</span>
                <span class="value">{clean_val("")}</span>
            </div>
            <div class="form-line"><span class="value">&nbsp;</span></div>
            <div class="form-line"><span class="value">&nbsp;</span></div>
            
            <div class="form-line" style="margin-top: 10px;">
                <span class="label">Erbe/Schenkungen:</span>
            </div>
            <div class="form-line" style="margin-left: 20px;">
                <span class="label">an Ehemann:</span>
                <span class="value">{clean_val("")}</span>
            </div>
            <div class="form-line" style="margin-left: 20px;">
                <span class="label">an Ehefrau:</span>
                <span class="value">{clean_val("")}</span>
            </div>
            <div class="form-line">
                <span class="label">Lebensversicherungen:</span>
                <span class="value">{clean_val("")}</span>
            </div>
            <div class="form-line">
                <span class="label">Sonstiges Vermögen:</span>
                <span class="value">{clean_val("")}</span>
            </div>
            <div class="form-line">
                <span class="label">Hausrat:</span>
                <span style="margin-left: 20px;">{hausrat_geteilt} geteilt</span>
                <span style="margin-left: 20px;">{hausrat_zuteilen} zuteilen</span>
            </div>
        </div>

        <div class="section">
            <div class="section-title">Versorgungsausgleich:</div>
            <div class="form-line">
                <span class="label">Ausgleichspflichten</span>
            </div>
            <div class="form-line" style="margin-left: 20px;">
                {va_ja} <span class="label" style="width: 80px;">Ja Mann:</span>
                <span class="value">{clean_val("")}</span>
            </div>
            <div class="form-line" style="margin-left: 20px;">
                {va_nein} <span class="label" style="width: 80px;">Nein Frau:</span>
                <span class="value" style="width: 150px; flex-grow: 0;">{clean_val("")}</span>
                <span class="label" style="margin-left: 20px;">Differenz:</span>
                <span class="value">{clean_val("")}</span>
            </div>
        </div>

        <div class="section">
            <div class="section-title">Kindergeldbezieher:</div>
            <div class="form-line">
                <span class="value">{clean_val(data.get('kindergeldbezieher'))}</span>
            </div>
        </div>

        <div class="section">
            <div class="section-title">Unterhalt:</div>
            <div class="form-line">
                <span style="margin-left: 20px;">{unterhalt_zu_regeln} zu regeln</span>
                <span style="margin-left: 20px;">{unterhalt_geregelt} geregelt</span>
            </div>
        </div>
        """
        
    elif verfahren_type == 'freiwillige':
        extra_sections_html += """
        <div class="section">
            <div class="section-title">Unterhalt / Sonstige Regelungen (Ausfüllen durch Rechtsanwalt)</div>
            <div class="form-line">
                <span class="label">Zahlungs-/Umgangsvereinbarungen:</span>
            </div>
            <div class="form-line"><span class="value">&nbsp;</span></div>
            <div class="form-line"><span class="value">&nbsp;</span></div>
        </div>
        """
        
    elif verfahren_type == 'zivil':
        extra_sections_html += """
        <div class="section">
            <div class="section-title">Notizen / Anmerkungen des Anwalts:</div>
            <div style="border: 1px solid #000; height: 300px; margin-top: 10px;"></div>
        </div>
        """

    # HTML-escape title variables to prevent XSS
    title_vorname = html.escape(str(data.get('mandant_vorname') or '').strip())
    title_name = html.escape(str(data.get('mandant_name') or '').strip())

    html_doc = f"""<!DOCTYPE html>
<html lang="de">
<head>
    <meta charset="UTF-8">
    <title>Mandatsaufnahmeblatt - {title_vorname} {title_name}</title>
    {style_block}
</head>
<body>
    <button class="print-btn no-print" onclick="window.print()">Drucken / PDF speichern</button>

    <div class="header">
        <h1>{title_text}</h1>
    </div>

    {mandant_html}
    {gegner_html}
    {extra_sections_html}

    <div class="meta-info">
        Generiert am {datetime.now().strftime('%d.%m.%Y um %H:%M:%S Uhr')} | System: Mandatsaufnahme Web
    </div>
</body>
</html>
"""
    return html_doc

class IntakeHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        
        # Only allow whitelisted static files, everything else is 404
        if path == '/':
            self.path = '/index.html'
        elif path in ['/index.html', '/style.css', '/app.js']:
            self.path = path
        else:
            self.send_error(404, "File not found")
            return
            
        super().do_GET()

    def do_POST(self):
        if self.path == '/submit':
            try:
                content_length_str = self.headers.get('Content-Length')
                if content_length_str is None:
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    response = {'status': 'error', 'message': 'Missing Content-Length header.'}
                    self.wfile.write(json.dumps(response).encode('utf-8'))
                    return

                try:
                    content_length = int(content_length_str)
                except ValueError:
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    response = {'status': 'error', 'message': 'Invalid Content-Length header.'}
                    self.wfile.write(json.dumps(response).encode('utf-8'))
                    return

                # Check maximum size (2 MB limit)
                if content_length > 2 * 1024 * 1024:
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    response = {'status': 'error', 'message': 'Request entity too large (max 2 MB).'}
                    self.wfile.write(json.dumps(response).encode('utf-8'))
                    return

                post_data = self.rfile.read(content_length)
                data = json.loads(post_data.decode('utf-8'))
                
                # Ensure submissions dir exists
                if not os.path.exists(SUBMISSIONS_DIR):
                    os.makedirs(SUBMISSIONS_DIR)
                
                # Create filename based on timestamp and name
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                mandant_name = data.get('mandant_name', 'Unbekannt').strip()
                mandant_vorname = data.get('mandant_vorname', '').strip()
                
                safe_name = re.sub(r'[^a-zA-Z0-9_-]', '_', f"{mandant_vorname}_{mandant_name}")
                if not safe_name or safe_name == '_':
                    safe_name = "Mandant"
                
                filename_base = f"{timestamp}_{safe_name}"
                
                # 1. Save JSON
                json_path = os.path.join(SUBMISSIONS_DIR, f"{filename_base}.json")
                with open(json_path, 'w', encoding='utf-8') as f:
                    json.dump(data, f, ensure_ascii=False, indent=2)
                
                # 2. Save Print-ready HTML
                html_path = os.path.join(SUBMISSIONS_DIR, f"{filename_base}.html")
                html_content = generate_print_html(data)
                with open(html_path, 'w', encoding='utf-8') as f:
                    f.write(html_content)
                
                # Respond success
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                response = {'status': 'success', 'filename': f"{filename_base}.html"}
                self.wfile.write(json.dumps(response).encode('utf-8'))
                
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                response = {'status': 'error', 'message': str(e)}
                self.wfile.write(json.dumps(response).encode('utf-8'))
        else:
            self.send_response(404)
            self.end_headers()

class IntakeServer(socketserver.TCPServer):
    allow_reuse_address = True

def run(port=PORT):
    local_ip = get_local_ip()
    print("=" * 60)
    print("MANDATS-AUFNAHME-SERVER STARTET")
    print("=" * 60)
    print(f"Lokal erreichbar unter:  http://localhost:{port}")
    print(f"Im WLAN erreichbar unter: http://{local_ip}:{port}")
    print("-" * 60)
    print("Öffne diesen WLAN-Link auf dem Tablet im Browser,")
    print("um das Mandatsaufnahmeblatt vom Mandanten ausfüllen zu lassen.")
    print("Drücke Strg+C zum Beenden.")
    print("=" * 60)
    
    server_address = ('0.0.0.0', port)
    with IntakeServer(server_address, IntakeHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer wird beendet...")

if __name__ == '__main__':
    run()
