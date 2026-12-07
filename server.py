"""Kvanta – lokální server: servíruje index.html a přeposílá dotazy na Alpha Vantage s klíčem z .env.

Spuštění:  python3 server.py   →  http://127.0.0.1:8765 (úvod), /terminal/ (terminál s živými daty)
.env:      AV_KEY=tvuj_klic    (zdarma na https://www.alphavantage.co/support/#api-key)
"""
import json, os, ssl, time, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get('PORT', 8765))
# názvy nástrojů MCP → funkce REST API (liší se jen OVERVIEW)
FUNCS = {'COMPANY_OVERVIEW': 'OVERVIEW'}
ALLOWED = {'TIME_SERIES_DAILY', 'TIME_SERIES_WEEKLY', 'DIGITAL_CURRENCY_DAILY', 'DIGITAL_CURRENCY_WEEKLY',
           'GLOBAL_QUOTE', 'COMPANY_OVERVIEW', 'NEWS_SENTIMENT', 'CPI', 'FEDERAL_FUNDS_RATE', 'UNEMPLOYMENT',
           'TREASURY_YIELD', 'REAL_GDP', 'INFLATION'}
PARAMS = {'symbol', 'market', 'outputsize', 'interval', 'maturity', 'tickers', 'limit'}
CTX = ssl.create_default_context()
if os.path.exists('/etc/ssl/cert.pem'):  # Python z python.org na Macu nemá vlastní certifikáty → systémové
    CTX.load_verify_locations('/etc/ssl/cert.pem')
CACHE = {}  # shortcut: jen v paměti, po restartu serveru se stahuje znovu (prohlížeč si ceny drží v localStorage)


def load_key():
    if os.environ.get('AV_KEY'):
        return os.environ['AV_KEY']
    try:
        with open(os.path.join(ROOT, '.env')) as f:
            for line in f:
                k, _, v = line.strip().partition('=')
                if k in ('AV_KEY', 'ALPHAVANTAGE_API_KEY') and v:
                    return v.strip().strip('"\'')
    except FileNotFoundError:
        pass
    return ''


def build_url(qs, key):
    """Z dotazu stránky udělá URL na Alpha Vantage; vrátí (url, cache_klíč) nebo vyhodí ValueError."""
    fn = qs.get('function', [''])[0]
    if fn not in ALLOWED:
        raise ValueError('Nepovolená funkce: ' + fn)
    args = {k: v[0] for k, v in qs.items() if k in PARAMS}
    ck = fn + '?' + urllib.parse.urlencode(sorted(args.items()))
    args.update(function=FUNCS.get(fn, fn), apikey=key)
    return 'https://www.alphavantage.co/query?' + urllib.parse.urlencode(args), ck


TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
         '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg'}


def static_file(path):
    """Soubor webu pro danou cestu, nebo None. Jen povolené přípony, žádné skryté soubory (.env) a nic mimo ROOT."""
    parts = [p for p in urllib.parse.unquote(path).split('/') if p]
    if any(p.startswith('.') for p in parts) or (parts and parts[0] == 'tests'):
        return None
    f = os.path.realpath(os.path.join(ROOT, *parts))
    if os.path.isdir(f):
        f = os.path.join(f, 'index.html')
    if not f.startswith(ROOT + os.sep) or os.path.splitext(f)[1] not in TYPES or not os.path.isfile(f):
        return None
    return f


class H(BaseHTTPRequestHandler):
    def send(self, code, body, ctype='application/json; charset=utf-8', extra=()):
        b = body if isinstance(body, bytes) else body.encode()
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Cache-Control', 'no-store')
        for k, v in extra:
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        f = static_file(u.path)
        if f:
            with open(f, 'rb') as fh:
                return self.send(200, fh.read(), TYPES[os.path.splitext(f)[1]])
        if u.path == '/api/ping':
            return self.send(200, json.dumps({'key': bool(KEY)}))
        if u.path == '/api/av':
            if not KEY:
                return self.send(503, json.dumps({'Information': 'Chybí klíč AV_KEY v .env'}))
            qs = urllib.parse.parse_qs(u.query)
            try:
                url, ck = build_url(qs, KEY)
                ttl = float(qs.get('ttl', ['43200'])[0])
            except ValueError as e:
                return self.send(400, json.dumps({'Error Message': str(e)}))
            hit = CACHE.get(ck)
            if hit and time.time() - hit[0] < ttl:
                return self.send(200, hit[1], extra=[('X-Cache', str(int(hit[0] * 1000)))])
            try:
                with urllib.request.urlopen(url, timeout=30, context=CTX) as r:
                    body = r.read()
            except Exception as e:
                return self.send(502, json.dumps({'Information': 'Alpha Vantage neodpovídá: ' + str(e)}))
            try:  # limit/chyba se do mezipaměti neukládá
                j = json.loads(body)
                bad = isinstance(j, dict) and len(j) <= 2 and any(k in j for k in ('Information', 'Note', 'Error Message'))
            except ValueError:
                bad = False
            if not bad:
                CACHE[ck] = (time.time(), body)
            return self.send(200, body)
        self.send(404, '{}')

    def log_message(self, fmt, *a):  # nevypisuj klíč z URL – logujeme jen cestu bez dotazu
        print(self.command, urllib.parse.urlparse(self.path).path, a[1] if len(a) > 1 else '')


KEY = load_key()

if __name__ == '__main__':
    print(f'Kvanta běží na http://127.0.0.1:{PORT}  ·  Alpha Vantage klíč: {"ano" if KEY else "CHYBÍ (.env → AV_KEY=…)"}')
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
