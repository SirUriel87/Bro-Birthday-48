# Biglietto per i 48 anni di Federico

| Cosa | Dove |
|---|---|
| Testi, firma, ricordi durante il gioco | `sito/testi.js` |
| Il sito da pubblicare (solo file statici) | `sito/` |
| Generatore del QR Code | `qr/crea_qr.py` |

## Provarlo sul computer

```bash
python3 -m http.server 8048 --directory sito
```

Poi apri http://localhost:8048

## Pubblicarlo sul server

Copia la cartella (cambia utente, server e percorso):

```bash
rsync -av --delete sito/ utente@tuo-server.it:/var/www/federico/
```

Con nginx, dentro il blocco `server` del dominio che ha già l'HTTPS:

```nginx
location /federico/ {
    alias /var/www/federico/;
    index index.html;
    add_header Cache-Control "no-cache";
}
```

Con Caddy:

```
tuo-server.it {
    handle_path /federico/* {
        root * /var/www/federico
        file_server
    }
}
```

La barra finale nell'indirizzo serve: `https://tuo-server.it/federico/`.
La pagina chiede ai motori di ricerca di non indicizzarla, ma chiunque abbia il link può aprirla.

## QR Code

Solo quando l'indirizzo è definitivo:

```bash
python3 qr/crea_qr.py https://tuo-server.it/federico/
```

Stampalo largo almeno 3 cm e provalo con un iPhone prima di consegnarlo.

Font: Krona One e Albert Sans (licenza SIL OFL). Libreria QR: segno (BSD).
