"""ROBOX'u yerel tarayıcıda başlatır. Python 3 gerektirir."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

if __name__ == "__main__":
    handler = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parent))
    with ThreadingHTTPServer(("127.0.0.1", 8734), handler) as server:
        address = "http://127.0.0.1:8734/"
        print("ROBOX •", address, "\nOyunu kapatmak için Ctrl+C.")
        webbrowser.open(address)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
