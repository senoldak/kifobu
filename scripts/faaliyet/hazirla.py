"""Faaliyet raporlarini indirir ve finansal sayfalari PNG'ye hazirlar.
Kullanim: python -I -X utf8 scripts/faaliyet/hazirla.py <yil>
Cikti: <mecmua>/kifobu-ham-veri/raporlar/<yil>/ (repo disi)
Indirilen dosyalar guvenilmezdir: yalniz %PDF imzasi denetlenir, hicbir sey calistirilmaz.
"""
import sys, re, json, time, unicodedata, urllib.request, urllib.parse
from pathlib import Path
import pymupdf

KOK = Path(__file__).resolve().parents[3]  # .../mecmua
JSON_YOL = KOK / "kifobu" / "src" / "data" / "faaliyet" / "girisimler.json"
CIKTI = KOK / "kifobu-ham-veri" / "raporlar"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) "
      "Chrome/124.0 Safari/537.36")
MAKS = 60 * 1024 * 1024
ANAHTAR = ("bilanco", "gelir tablosu", "gelir gider", "aktif", "pasif", "net satis")
DPI = 200


def slug(s):
    s = s.replace("İ", "i").replace("I", "i").lower()
    s = s.translate(str.maketrans("ığüşöç", "igusoc"))
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def duz(metin):
    """Anahtar kelime eslemesi icin: Turkce harfleri ASCII'ye indirip kucult."""
    return slug(metin).replace("-", " ")


def indir(url, hedef):
    """-> 'indirildi' | 'pdf degil' | 'basarisiz: neden'"""
    parca = urllib.parse.urlsplit(url.strip())
    url = urllib.parse.urlunsplit((parca.scheme, parca.netloc,
                                   urllib.parse.quote(parca.path, safe="/%:@+,;=~-_.!"),
                                   urllib.parse.quote(parca.query, safe="=&%:@+,;/?~-_.!"), ""))
    istek = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/pdf,*/*"})
    gecici = hedef.with_suffix(".part")
    try:
        with urllib.request.urlopen(istek, timeout=60) as yanit:
            boy = int(yanit.headers.get("Content-Length") or 0)
            if boy > MAKS:
                return "basarisiz: 60 MB'den buyuk"
            ilk = yanit.read(1024)
            if b"%PDF" not in ilk[:1024]:
                return "pdf degil"
            toplam = len(ilk)
            bas = time.time()
            with open(gecici, "wb") as f:
                f.write(ilk)
                while True:
                    blok = yanit.read(1 << 16)
                    if not blok:
                        break
                    toplam += len(blok)
                    if toplam > MAKS:
                        raise ValueError("60 MB'den buyuk")
                    if time.time() - bas > 600:
                        raise TimeoutError("indirme 10 dk'yi asti")
                    f.write(blok)
        gecici.replace(hedef)
        return "indirildi"
    except Exception as e:
        return f"basarisiz: {type(e).__name__}: {e}"[:200]
    finally:
        if gecici.exists():
            gecici.unlink()


def sayfa_sec(doc):
    secilen = []
    for i, sayfa in enumerate(doc):
        if i == 0:
            continue  # kapak / 1. sayfa haric
        metin = sayfa.get_text("text") or ""
        d = duz(metin)
        if any(k in d for k in ANAHTAR):
            secilen.append(i + 1)
        elif len(metin.strip()) < 400 and sayfa.get_images(full=False):
            secilen.append(i + 1)
    return secilen


def main(yil):
    girisimler = json.loads(JSON_YOL.read_text(encoding="utf-8"))
    ydir = CIKTI / str(yil)
    png_dir, txt_dir = ydir / "png", ydir / "metin"
    for d in (ydir, png_dir, txt_dir):
        d.mkdir(parents=True, exist_ok=True)
    isler = []
    for g in girisimler:
        for r in g["raporlar"]:
            if r["yil"] == yil and r.get("url"):
                isler.append((g["ad"], slug(g["ad"]), r["url"]))
    print(f"{yil}: {len(isler)} rapor baglantisi", flush=True)

    indirilen, pdf_degil, basarisiz, finans_yok, okuma = [], [], [], [], []
    for n, (ad, sl, url) in enumerate(isler, 1):
        pdf = ydir / f"{sl}.pdf"
        if pdf.exists():
            durum = "var"
        else:
            durum = indir(url, pdf)
            time.sleep(0.5)
            if durum == "indirildi":
                indirilen.append(ad)
            elif durum == "pdf degil":
                pdf_degil.append({"ad": ad, "slug": sl, "url": url})
            else:
                basarisiz.append({"ad": ad, "slug": sl, "url": url, "neden": durum})
        print(f"[{n}/{len(isler)}] {ad}: {durum}", flush=True)
        if not pdf.exists():
            continue
        try:
            with pymupdf.open(pdf) as doc:
                sayfalar = sayfa_sec(doc)
                pngler, metinVar = [], False
                for no in sayfalar:
                    sayfa = doc[no - 1]
                    yol = png_dir / f"{sl}-{no}.png"
                    if not yol.exists():
                        sayfa.get_pixmap(dpi=DPI).save(yol)
                    pngler.append(str(yol))
                    metin = sayfa.get_text("text", sort=True) or ""
                    if len(metin.strip()) >= 50:
                        (txt_dir / f"{sl}-{no}.txt").write_text(metin, encoding="utf-8")
                        metinVar = True
                okuma.append({"ad": ad, "slug": sl, "pdf": str(pdf), "sayfalar": sayfalar,
                              "png": pngler, "metinVar": metinVar, "sayfaSayisi": doc.page_count})
                if not sayfalar:
                    finans_yok.append(ad)
        except Exception as e:
            basarisiz.append({"ad": ad, "slug": sl, "url": url,
                              "neden": f"bozuk pdf: {type(e).__name__}: {e}"[:200]})
            print(f"  BOZUK: {e}", flush=True)

    (ydir / "okuma-listesi.json").write_text(json.dumps(okuma, ensure_ascii=False, indent=2) + "\n",
                                             encoding="utf-8")
    ozet = {"yil": yil, "baglanti": len(isler), "indirilen": len(indirilen),
            "mevcutOlan": sum(1 for o in okuma) - len(indirilen), "pdfDegil": pdf_degil,
            "basarisiz": basarisiz, "finansalSayfaYok": finans_yok,
            "okumaListesi": len(okuma),
            "ortalamaSecilenSayfa": round(sum(len(o["sayfalar"]) for o in okuma) / max(1, len(okuma)), 1)}
    (ydir / "ozet.json").write_text(json.dumps(ozet, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"\nOZET {yil}: indirilen {len(indirilen)}, pdf degil {len(pdf_degil)}, basarisiz {len(basarisiz)}, "
          f"finansal sayfa bulunamayan {len(finans_yok)}, okuma listesi {len(okuma)}, "
          f"ortalama sayfa {ozet['ortalamaSecilenSayfa']}")
    for p in pdf_degil:
        print("  pdf degil:", p["ad"])
    for p in basarisiz:
        print("  basarisiz:", p["ad"], "-", p["neden"])
    for a in finans_yok:
        print("  finansal sayfa yok:", a)


if __name__ == "__main__":
    main(int(sys.argv[1]))
