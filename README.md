# Sito personale (GitHub Pages)

Sito statico, senza build e senza dipendenze: HTML + CSS + un po' di JS.
La galleria legge `photos.json`; il JSON lo genera (e aggiorna) lo script `scripts/build_photos.py`.

## 1. Pubblicare su github.io (gratis)

1. Su GitHub crea un repository **pubblico** chiamato esattamente `MarcoNapoleone.github.io`
   (`<tuo-username>.github.io`), senza README iniziale.
2. In questa cartella:
   ```bash
   git init -b main
   git add .
   git commit -m "Primo commit"
   git remote add origin https://github.com/MarcoNapoleone/MarcoNapoleone.github.io.git
   git push -u origin main
   ```
3. Su GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   branch `main`, cartella `/ (root)`. Dopo ~1 minuto il sito e' su `https://marconapoleone.github.io`.

Per vederlo in locale (il `fetch` del JSON non funziona aprendo il file con doppio click):
```bash
python3 -m http.server 8000   # poi apri http://localhost:8000
```

## 2. Aggiungere foto

```bash
pip install Pillow
# 1. copia le foto originali in photos/_incoming/   (cartella ignorata da git)
python scripts/build_photos.py
# 2. apri photos.json e compila titolo, caption, luogo, pellicola, tag
git add . && git commit -m "Nuove foto" && git push
```

Lo script, per ogni foto:

- crea `photos/full/` (max 2400 px) e `photos/thumbs/` (max 800 px), **senza EXIF e senza GPS**,
  cosi' gli originali pesanti non finiscono nel repo e la posizione non viene pubblicata;
- legge dall'originale fotocamera, obiettivo, focale, diaframma, tempo, ISO e data;
- **non sovrascrive mai** quello che hai scritto a mano: l'EXIF riempie solo i campi vuoti.

Opzioni: `--gps` (scrive le coordinate nel JSON, di default no), `--force` (rigenera le immagini),
`--prune` (toglie dal JSON le voci senza piu' la foto).

Per le **foto analogiche** (niente EXIF) compila a mano `camera`, `lens`, `film`, `date`, `location`.

### Formato di una voce in `photos.json`

```json
{
  "id": "tevere-sera",
  "file": "photos/full/tevere-sera.jpg",
  "thumb": "photos/thumbs/tevere-sera.jpg",
  "width": 2400, "height": 1600,
  "title": "Tevere, sera",
  "caption": "Testo libero mostrato nel viewer.",
  "alt": "Descrizione per screen reader",
  "date": "2026-09-11",
  "location": "Roma",
  "camera": "Pentax K1000",
  "lens": "SMC 50mm f/2",
  "focal_length": "50 mm",
  "aperture": "f/4",
  "shutter": "1/125 s",
  "iso": 400,
  "film": "Kodak Portra 400",
  "tags": ["analog", "roma"]
}
```

I filtri della pagina (tag, camera, film) si costruiscono da soli dai valori presenti.
Link diretto a una foto: `photos.html#tevere-sera`.

## 3. Aggiungere altre sezioni

Copia `index.html`, cambia contenuto e titolo, e aggiungi il link nella `<nav>` di ogni pagina.
Lo stile e' tutto in `assets/style.css` (colori e font in cima, nelle variabili `:root`).
