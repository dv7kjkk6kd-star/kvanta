"""Self-check server.py bez sítě: python3 tests/test_server.py"""
import io, json, os, sys, threading, urllib.request
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import server

calls = []
real_urlopen = urllib.request.urlopen
def fake(url, timeout=0, context=None):
    calls.append(url)
    body = b'{"Information":"rate limit"}' if 'LIMIT' in url else b'{"Global Quote":{"05. price":"123.4"}}'
    return io.BytesIO(body)

server.KEY = 'TESTKEY'
srv = server.ThreadingHTTPServer(('127.0.0.1', 0), server.H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{srv.server_port}'
get = lambda p: real_urlopen(base + p)

server.urllib.request.urlopen = fake
assert json.load(get('/api/ping')) == {'key': True}
r = get('/api/av?function=GLOBAL_QUOTE&symbol=AAPL&ttl=60'); assert r.headers['X-Cache'] is None
r = get('/api/av?function=GLOBAL_QUOTE&symbol=AAPL&ttl=60'); assert r.headers['X-Cache']  # z mezipaměti
assert len(calls) == 1 and 'apikey=TESTKEY' in calls[0]
get('/api/av?function=COMPANY_OVERVIEW&symbol=AAPL'); assert 'function=OVERVIEW' in calls[-1]
get('/api/av?function=GLOBAL_QUOTE&symbol=LIMIT'); get('/api/av?function=GLOBAL_QUOTE&symbol=LIMIT')
assert sum('LIMIT' in c for c in calls) == 2  # chyba/limit se nekešuje
for bad in ('/api/av?function=LISTING_STATUS', '/.env', '/server.py', '/.git/config', '/%2e%2e/etc/passwd', '/tests/test_server.py', '/../kvanta/server.py'):
    try: get(bad); assert False, bad
    except urllib.error.HTTPError as e: assert e.code in (400, 404), bad
assert b'Kvanta' in get('/').read()
assert b'KVANTA' in get('/terminal/').read() and get('/app.js').headers['Content-Type'].startswith('text/javascript')
print('server OK')
