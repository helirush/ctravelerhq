#!/usr/bin/env python3
"""Serve CognitionTraveler over HTTPS :8442 (iPhone mic / same-origin voice)."""
import http.server
import os
import ssl
import sys

ROOT = "/Users/mdhowell/eestream/eWebmaster/CognitionTraveler"
CERT = "/Users/mdhowell/eestream/eWebmaster/.local-https/cert.pem"
KEY = "/Users/mdhowell/eestream/eWebmaster/.local-https/key.pem"
PORT = 8442


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))


def main():
    os.chdir(ROOT)
    httpd = http.server.HTTPServer(("0.0.0.0", PORT), Handler)
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(CERT, KEY)
    httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)
    print("CT HTTPS listening on %s" % PORT, flush=True)
    httpd.serve_forever()


if __name__ == "__main__":
    main()
