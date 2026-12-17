#!/usr/bin/env python3
"""Crea il QR Code del biglietto.  Uso:  python3 qr/crea_qr.py https://tuo-server.it/federico/"""
import pathlib, sys
QUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(QUI / "lib"))
import segno

if len(sys.argv) != 2 or not sys.argv[1].startswith(("https://", "http://")):
    sys.exit(__doc__)
url = sys.argv[1]
qr = segno.make(url, error="q", micro=False)  # legge anche se il 25% è rovinato o coperto
stile = dict(border=4, dark="#06141b", light="#fff8ea")
qr.save(QUI / "qr-federico.png", scale=max(1, 1600 // qr.symbol_size(border=4)[0]), **stile)
qr.save(QUI / "qr-federico.svg", scale=10, **stile)
print(f"Fatto: qr/qr-federico.png (stampa) e qr/qr-federico.svg (vettoriale)\nPorta a: {url}")
