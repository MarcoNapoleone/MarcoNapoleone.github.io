#!/usr/bin/env python3
"""
Genera photos.json + versioni web delle foto.

Uso:
    pip install Pillow
    # metti le foto originali in photos/_incoming/ (non viene committata)
    python scripts/build_photos.py

Le sottocartelle di _incoming/ indicano la fotocamera (es. _incoming/Rollei 35/).

Per ogni foto in photos/_incoming/:
  - crea photos/full/<nome>.jpg   (max 2400 px, senza EXIF/GPS)
  - crea photos/thumbs/<nome>.jpg (max 800 px)
  - legge l'EXIF dall'originale e aggiorna photos.json

Regola di merge: i campi che compili a mano in photos.json (title, caption,
location, film, tags, ...) NON vengono mai sovrascritti. L'EXIF riempie solo
i campi ancora vuoti. Le foto analogiche (senza EXIF) le descrivi a mano.

Opzioni:
    --gps      scrive le coordinate GPS (se presenti) nel campo "gps". Di default NO.
    --force    rigenera full/thumbs anche se esistono gia'.
    --prune    rimuove da photos.json le voci la cui foto non esiste piu'.
"""
import argparse
import json
import re
import sys
from datetime import datetime
from pathlib import Path

from PIL import ExifTags, Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
INCOMING = ROOT / "photos" / "_incoming"
FULL = ROOT / "photos" / "full"
THUMBS = ROOT / "photos" / "thumbs"
JSON_PATH = ROOT / "photos.json"
EXTS = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp"}
FULL_MAX, THUMB_MAX = 2400, 800

# Campi compilabili a mano / da EXIF, nell'ordine in cui compaiono nel JSON.
TEMPLATE = {
    "id": "", "file": "", "thumb": "", "width": 0, "height": 0,
    "title": "", "caption": "", "alt": "", "date": "", "location": "",
    "camera": "", "lens": "", "focal_length": "", "aperture": "",
    "shutter": "", "iso": None, "film": "", "tags": [],
}
AUTO_ALWAYS = ("id", "file", "thumb", "width", "height")  # sempre aggiornati dallo script


def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "photo"


def fnum(v):
    try:
        return float(v)
    except Exception:
        return None


def fmt_shutter(t):
    t = fnum(t)
    if not t or t <= 0:
        return ""
    return f"1/{round(1 / t)} s" if t < 0.4 else f"{t:g} s"


def clean(s):
    return str(s).replace("\x00", "").strip() if s else ""


def read_exif(img: Image.Image, want_gps: bool) -> dict:
    ex = img.getexif()
    if not ex:
        return {}
    sub = {}
    try:
        sub = ex.get_ifd(ExifTags.IFD.Exif)
    except Exception:
        pass
    get = lambda tag: sub.get(tag, ex.get(tag))  # noqa: E731

    out = {}
    make, model = clean(ex.get(271)), clean(ex.get(272))
    if model:
        out["camera"] = model if model.lower().startswith(make.lower()) or not make else f"{make} {model}"
    lens = clean(get(42036))
    if lens:
        out["lens"] = lens
    fl = fnum(get(37386))
    if fl:
        out["focal_length"] = f"{fl:g} mm"
    fn = fnum(get(33437))
    if fn:
        out["aperture"] = f"f/{fn:g}"
    sh = fmt_shutter(get(33434))
    if sh:
        out["shutter"] = sh
    iso = get(34855)
    if isinstance(iso, (tuple, list)):
        iso = iso[0] if iso else None
    if iso:
        out["iso"] = int(iso)
    raw = clean(get(36867) or get(36868) or ex.get(306))
    if raw:
        try:
            out["date"] = datetime.strptime(raw[:19], "%Y:%m:%d %H:%M:%S").strftime("%Y-%m-%d")
        except ValueError:
            pass
    if want_gps:
        try:
            g = ex.get_ifd(ExifTags.IFD.GPSInfo)
            if g and 2 in g and 4 in g:
                dms = lambda v, ref: (  # noqa: E731
                    (float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600) * (-1 if ref in ("S", "W") else 1)
                )
                out["gps"] = [round(dms(g[2], g.get(1)), 6), round(dms(g[4], g.get(3)), 6)]
        except Exception:
            pass
    return out


def save_jpeg(img: Image.Image, path: Path, max_side: int, quality: int):
    im = img.copy()
    im.thumbnail((max_side, max_side), Image.LANCZOS)
    if im.mode not in ("RGB", "L"):
        im = im.convert("RGB")
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, "JPEG", quality=quality, optimize=True, progressive=True)  # niente EXIF
    return im.size


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--gps", action="store_true")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--prune", action="store_true")
    args = ap.parse_args()

    existing = []
    if JSON_PATH.exists() and JSON_PATH.read_text().strip():
        existing = json.loads(JSON_PATH.read_text())
    by_id = {p["id"]: p for p in existing}

    sources = sorted(p for p in INCOMING.rglob("*") if p.suffix.lower() in EXTS)
    if not sources and not existing:
        print(f"Nessuna foto in {INCOMING.relative_to(ROOT)}/")

    seen = set()
    for src in sources:
        folder = src.parent.name if src.parent != INCOMING else ""  # sottocartella = fotocamera
        pid = slugify(f"{folder} {src.stem}")
        seen.add(pid)
        full_p, thumb_p = FULL / f"{pid}.jpg", THUMBS / f"{pid}.jpg"
        with Image.open(src) as raw:
            exif = read_exif(raw, args.gps)
            img = ImageOps.exif_transpose(raw)
            if args.force or not full_p.exists():
                size = save_jpeg(img, full_p, FULL_MAX, 86)
            else:
                with Image.open(full_p) as f:
                    size = f.size
            if args.force or not thumb_p.exists():
                save_jpeg(img, thumb_p, THUMB_MAX, 80)

        entry = by_id.get(pid)
        is_new = entry is None
        if is_new:
            entry = json.loads(json.dumps(TEMPLATE))
            existing.append(entry)
            by_id[pid] = entry
        entry.update({"id": pid, "file": f"photos/full/{pid}.jpg", "thumb": f"photos/thumbs/{pid}.jpg",
                      "width": size[0], "height": size[1]})
        if folder:  # scansioni: EXIF di fotocamera e data sono quelli dello scanner
            exif = {k: v for k, v in exif.items() if k == "gps"}
            exif["camera"] = folder
        for k, v in exif.items():  # EXIF riempie solo i campi vuoti
            if entry.get(k) in (None, "", [], 0):
                entry[k] = v
        for k, v in TEMPLATE.items():  # garantisce che tutte le chiavi esistano
            entry.setdefault(k, json.loads(json.dumps(v)))
        print(("+ nuova   " if is_new else "~ aggiorn.") + f" {src.name} -> {pid}")

    # voci senza piu' una foto corrispondente
    missing = [p for p in existing if not (ROOT / p["file"]).exists()]
    for p in missing:
        if args.prune:
            existing.remove(p)
            print(f"- rimossa  {p['id']}")
        else:
            print(f"! file mancante per '{p['id']}' (usa --prune per rimuovere la voce)")

    # ordine chiavi stabile -> diff git leggibili
    keys = list(TEMPLATE) + ["gps"]
    ordered = [{k: p[k] for k in keys if k in p} | {k: v for k, v in p.items() if k not in keys} for p in existing]
    ordered.sort(key=lambda p: (p.get("date") or "", p["id"]), reverse=True)
    JSON_PATH.write_text(json.dumps(ordered, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"photos.json: {len(ordered)} foto")


if __name__ == "__main__":
    sys.exit(main())
