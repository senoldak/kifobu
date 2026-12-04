"""Tek seferlik: sahibin iki Excel dosyasindan girisimler.json uretir.
Kullanim: python -I -X utf8 scripts/faaliyet/excel-aktar.py <ham-veri klasoru> <cikti.json>
Excel rakamlari (cari/onceki) JSON'a girmez; <ham-veri klasoru>/excel-referans.json'a
({"<ad>|<yil>": {cari, onceki}}) yazilir (repo disi, yalniz karsilastirma icin).
"""
import sys, re, json, datetime
from pathlib import Path
from openpyxl import load_workbook
from openpyxl.utils import column_index_from_string as ci

TR = str.maketrans({"İ": "I", "Ş": "S", "Ğ": "G", "Ü": "U", "Ö": "O", "Ç": "C",
                    "ı": "I", "ş": "S", "ğ": "G", "ü": "U", "ö": "O", "ç": "C"})
ALIAS = {"NTRGA": "NATURİGA", "ATRMC": "ATRONMAC", "TCHNO": "SCOPER", "GURLR": "BEBEHUM",
         "SECUR": "SECURIFY IDENTITY", "SECURİFYID": "SECURIFY IDENTITY", "AUTHT": "AUTHTAKE",
         "MITAS": "MACELLAN SUPERAPP", "MACELLAN": "MACELLAN SUPERAPP", "İPEKYOLU1": "İPEKYOLU",
         "EVBEE": "EVBEE"}


def anahtar(s):
    s = ALIAS.get(str(s).strip(), str(s).strip())
    return re.sub(r"[^A-Z0-9]", "", s.upper().translate(TR))


def tur_ayir(ad):
    m = re.match(r"^(.*?)\s*\((\d+)\)\s*$", str(ad).strip())
    return (m.group(1).strip(), m.group(2)) if m else (str(ad).strip(), None)


def sayi(v):
    if v is None or isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).split("(")[0].strip()
    s = s.replace("₺", "").replace("TL", "").replace(" ", "")
    if not s or s in ("-", "N/A", "#N/A"):
        return None
    if "," in s:
        s = s.replace(".", "").replace(",", ".")
    elif re.fullmatch(r"-?\d{1,3}(\.\d{3})+", s):
        s = s.replace(".", "")
    try:
        return float(s)
    except ValueError:
        return None


def temiz(x):
    if x is None:
        return None
    x = round(x, 2)
    return int(x) if x == int(x) else x


def toplam(*vs):
    if all(v is None for v in vs):
        return None
    return sum(v or 0 for v in vs)


def platform_duz(p):
    p = str(p or "").strip().lower()
    return "valü" if p == "valu" else p


def tarih(v):
    if isinstance(v, datetime.datetime):
        return v.date().isoformat()
    if isinstance(v, datetime.date):
        return v.isoformat()
    return None


def url_mu(v):
    return isinstance(v, str) and v.strip().lower().startswith("http")


def hucre_urller(c):
    """Hucredeki tum http(s) baglantilari: gorunen deger + gercek hiperlink hedefi."""
    out = []
    if url_mu(c.value):
        out.append(c.value.strip())
    try:
        t = c.hyperlink.target if c.hyperlink else None
    except Exception:
        t = None
    if isinstance(t, str) and t.strip().lower().startswith("http") and t.strip() not in out:
        out.append(t.strip())
    return out


def belge_mi(u):
    """Rapor.url yalniz belge baglantisi olabilir (.pdf ya da dosya yukleme yolu)."""
    k = u.lower().split("#")[0]
    return (".pdf" in k or "/uploads/" in k or "drive.google.com/file" in k or "/files?file=" in k
            or "/downloadfiles/" in k or "/archive/updates/" in k)


def norm(u):
    return re.sub(r"^https?://(www\.)?", "", u.strip().lower().split("#")[0]).rstrip("/")


def main(ham, cikti):
    ham = Path(ham)
    wy = load_workbook(ham / "ÖZETYZ.xlsx", data_only=True)
    wy_ham = load_workbook(ham / "ÖZETYZ.xlsx")  # hiperlink hedefleri icin
    tum_urller = {}  # url -> [(sayfa, hucre)]
    for ws in wy_ham:
        for row in ws.iter_rows():
            for c in row:
                for u in hucre_urller(c):
                    tum_urller.setdefault(u, []).append(f"{ws.title}!{c.coordinate}")
    tasinmayan_iflas = []
    wf = load_workbook(ham / "ÖZET FİNANSAL RAPOR.xlsx", data_only=True)
    wf_ham = load_workbook(ham / "ÖZET FİNANSAL RAPOR.xlsx")
    tum_urller_f = {}
    for ws in wf_ham:
        for row in ws.iter_rows():
            for c in row:
                for u in hucre_urller(c):
                    tum_urller_f.setdefault(u, []).append(f"{ws.title}!{c.coordinate}")
    eslesmeyen = []
    referans = {}

    # --- Turlar (ÖZETYZ / VERİ) ---
    girisimler = {}

    def kampanya_ekle(g, u):
        """Turda url yoksa oraya; varsa ve farkliysa girisimin kampanyaLinkleri listesine."""
        if any(t.get("url") and norm(t["url"]) == norm(u) for t in g["turlar"]):
            return
        for t in g["turlar"]:
            if not t.get("url"):
                t["url"] = u
                return
        l = g.setdefault("kampanyaLinkleri", [])
        if not any(norm(x) == norm(u) for x in l):
            l.append(u)

    v = wy["VERİ"]
    for r in range(2, v.max_row + 1):
        ham_ad = v.cell(r, 1).value
        if not ham_ad or not str(ham_ad).strip():
            continue
        ad, _ = tur_ayir(ham_ad)
        k = anahtar(ad)
        g = girisimler.setdefault(k, {"ad": ad, "platform": platform_duz(v.cell(r, 2).value),
                                      "turlar": [], "raporlar": []})
        t = {"ad": str(ham_ad).strip()}
        for key, col in (("ytb", 4), ("kfp", 6), ("sermaye", 8), ("payFiyati", 3)):
            x = sayi(v.cell(r, col).value)
            if x is not None:
                t[key] = round(x, 6) if key in ("kfp", "payFiyati") else temiz(x)
        d = tarih(v.cell(r, 9).value)
        if d:
            t["fat"] = d
        us = hucre_urller(wy_ham["VERİ"].cell(r, 10))
        if us:
            t["url"] = us[-1] if len(us) > 1 and not belge_mi(us[0]) else us[0]
            for ek in us:
                if ek != t["url"]:
                    kampanya_ekle(g, ek)
        g["turlar"].append(t)

    eslesme_log = []

    def sade(k):
        return k.replace("AND", "")

    def bul(ad, kaynak, platform=None):
        ham_ad = str(ad).strip()
        k = anahtar(tur_ayir(ham_ad)[0])
        if k in girisimler:
            return girisimler[k]
        # trailing digit = tur suffix (SUPERFARM2 -> SUPERFARM)
        adaylar = [k]
        if re.search(r"\d+$", k):
            adaylar.append(re.sub(r"\d+$", "", k))
        for a in adaylar[1:]:
            if a in girisimler:
                eslesme_log.append((kaynak, ham_ad, girisimler[a]["ad"], "son rakam"))
                return girisimler[a]
        # AND stripped (SIZEANDME vs SIZEME)
        for a in adaylar:
            m = [kk for kk in girisimler if sade(kk) == sade(a)]
            if len(m) == 1:
                eslesme_log.append((kaynak, ham_ad, girisimler[m[0]]["ad"], "AND"))
                return girisimler[m[0]]
        # unique prefix either direction, min 4 chars
        for a in adaylar:
            m = [kk for kk in girisimler if min(len(kk), len(a)) >= 4 and (kk.startswith(a) or a.startswith(kk))]
            if len(m) == 1:
                eslesme_log.append((kaynak, ham_ad, girisimler[m[0]]["ad"], "onek"))
                return girisimler[m[0]]
        # new girisim from the row
        g = {"ad": tur_ayir(ham_ad)[0], "platform": platform_duz(platform), "turlar": [], "raporlar": []}
        girisimler[k] = g
        eslesmeyen.append((kaynak, ham_ad))
        return g

    def rapor_ekle(g, yil, durum, url, kaynak):
        for r in g["raporlar"]:
            if r["yil"] == yil:
                return r, False
        r = {"yil": yil, "durum": durum, "kaynak": kaynak}
        if url:
            r["url"] = url
        g["raporlar"].append(r)
        return r, True

    # --- 2023 durumu (TAKİP) ---
    t23 = {"bulundu": 0, "bulunamadi": 0}
    ts = wf["TAKİP"]
    for r in range(2, ts.max_row + 1):
        ad = ts.cell(r, 1).value
        if not ad or not str(ad).strip():
            continue
        g = bul(ad, "TAKİP", ts.cell(r, 4).value)
        if g is None:
            continue
        us = hucre_urller(wf_ham["TAKİP"].cell(r, 6))
        belgeler = [u for u in us if belge_mi(u)]
        for u in us:
            if not belge_mi(u):
                kampanya_ekle(g, u)
        for u in belgeler[1:]:
            kampanya_ekle(g, u)
        durum = "bulundu" if us else "bulunamadi"
        _, yeni = rapor_ekle(g, 2023, durum, belgeler[0] if belgeler else None, "excel-2023")
        if yeni:
            t23[durum] += 1

    # --- 2024 durumu (BİL) ---
    t24 = {"bulundu": 0, "bulunamadi": 0}
    iflas = 0
    b = wy["BİL"]
    for r in range(2, b.max_row + 1):
        ad = b.cell(r, 2).value
        if not ad or not str(ad).strip():
            continue
        e = b.cell(r, 5).value
        bh = wy_ham["BİL"]
        if isinstance(e, str) and e.strip().upper() == "İFLAS":
            iflas += 1
            for c in range(1, bh.max_column + 1):
                tasinmayan_iflas.extend(hucre_urller(bh.cell(r, c)))
            continue
        g = bul(ad, "BİL", b.cell(r, 3).value)
        if g is None:
            continue
        # D = kampanya sayfasi; diger sutunlardaki (E, F, H ...) baglantilar: belge ise rapor, degilse kampanya
        for u in hucre_urller(bh.cell(r, 4)):
            kampanya_ekle(g, u)
        diger = []
        e_url = False
        for c in range(1, bh.max_column + 1):
            if c in (4,):
                continue
            for u in hucre_urller(bh.cell(r, c)):
                diger.append(u)
                if c == 5:
                    e_url = True
        belgeler = [u for u in diger if belge_mi(u)]
        for u in diger:
            if not belge_mi(u):
                kampanya_ekle(g, u)
        rapor_url = belgeler[0] if belgeler else None
        for u in belgeler[1:]:
            kampanya_ekle(g, u)
        durum = "bulundu" if (e_url or rapor_url) else "bulunamadi"
        _, yeni = rapor_ekle(g, 2024, durum, rapor_url, "excel-2024")
        if yeni:
            t24[durum] += 1
            fat = tarih(b.cell(r, 6).value)
            if fat:
                for t in g["turlar"]:
                    if "fat" not in t:
                        t["fat"] = fat
                        break

    # --- 2023 rakamları (ÖZET FİNANSAL RAPOR / VERİ 10-17) ---
    def k23(ws, r, cols):
        s, br, fa, ne, am, do, du, nb, oz = cols
        g = lambda c: sayi(ws.cell(r, ci(c)).value)
        parts = [g(c) for c in nb]
        nbv = None
        if any(p is not None for p in parts):
            nbv = (parts[0] or 0) + (parts[1] or 0) - (parts[2] or 0) - (parts[3] or 0)
        return {"satis": temiz(g(s)), "brut": temiz(g(br)), "faaliyet": temiz(g(fa)), "net": temiz(g(ne)),
                "amortisman": temiz(toplam(g(am[0]), g(am[1]))), "donen": temiz(g(do)), "duran": temiz(g(du)),
                "netBorc": temiz(nbv), "ozkaynak": temiz(g(oz))}

    cari_c = ("I", "J", "L", "M", ("AX", "AY"), "X", "Y", ("AA", "AB", "AC", "AD"), "AF")
    onc_c = ("N", "O", "Q", "R", ("BD", "BE"), "AG", "AH", ("AJ", "AK", "AL", "AM"), "AO")
    n23 = 0
    vf = wf["VERİ"]
    for r in range(10, 18):
        ad = vf.cell(r, 1).value
        if not ad:
            continue
        g = bul(ad, "VERİ-2023")
        if g is None:
            continue
        rp, _ = rapor_ekle(g, 2023, "bulundu", None, "excel-2023")
        rp["durum"] = "bulundu"
        referans[f'{g["ad"]}|2023'] = {"cari": k23(vf, r, cari_c), "onceki": k23(vf, r, onc_c)}
        n23 += 1

    # --- 2024 rakamları (ÖZETYZ / TABLO) ---
    tb = wy["TABLO"]
    gorulen = set()
    n24 = 0
    for top in (1, 16, 31, 46):
        for col in (1, 5, 9, 13, 17):
            ad = tb.cell(top, col).value
            if not ad or not str(ad).strip():
                continue
            ad = str(ad).strip()
            if top == 1 and col == 1 and ad == "Kalem":
                ad = "KİVİERP"
            if anahtar(ad) == "POCKET":
                continue
            kn = anahtar(ad)
            if kn in gorulen:
                continue
            gorulen.add(kn)
            g = bul(ad, "TABLO")
            if g is None:
                continue

            def kalem(c, top=top, col=col):
                gt = lambda o: sayi(tb.cell(top + o, col + c).value)
                return {"satis": temiz(gt(2)), "brut": temiz(gt(3)), "faaliyet": temiz(gt(5)),
                        "net": temiz(gt(6)), "amortisman": None, "donen": temiz(gt(8)),
                        "duran": temiz(gt(9)), "netBorc": temiz(gt(11)), "ozkaynak": temiz(gt(12))}
            rp, _ = rapor_ekle(g, 2024, "bulundu", None, "excel-2024")
            rp["durum"] = "bulundu"
            referans[f'{g["ad"]}|2024'] = {"cari": kalem(1), "onceki": kalem(2)}
            n24 += 1

    # --- ATRONMAC sayfasi (ÖZET FİNANSAL RAPOR): pay grubu, yatirimci sayisi, KBG, tanitim ---
    at = wf["ATRONMAC"]
    ga = bul("ATRONMAC", "ATRONMAC-sayfasi")
    if ga is not None and ga["turlar"]:
        # sayfadaki KBG 2022-10-10 ilk turdur (ad soneki yok); bulunamazsa listenin ilki
        t0 = next((t for t in ga["turlar"] if t["ad"] == "ATRONMAC"), ga["turlar"][0])
        if at["F5"].value:
            t0["payGrubu"] = str(at["F5"].value).strip()
        yat = sayi(at["G5"].value)
        if yat is not None:
            t0["yatirimciSayisi"] = int(yat)
        kbg = tarih(at["H5"].value)
        if kbg:
            t0["kbg"] = kbg
        tan = at["A3"].value
        if isinstance(tan, str) and tan.strip():
            # kisi adi icermez kurali: yonetici adlarinin gectigi cumle atilir
            tan = re.sub(r"[^.\n]*(Genel Müdür|Yönetim Kurulu Başkanı)[^.\n]*\.[ \t]*", "", tan).strip()
            ga["tanitim"] = tan

    liste = sorted(girisimler.values(), key=lambda g: g["ad"].translate(TR).upper())
    for g in liste:
        g["raporlar"].sort(key=lambda r: r["yil"])
    out = Path(cikti)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(liste, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    for sayfa in ("Y1", "TEMİZ"):
        referans["_" + sayfa] = [[(x if isinstance(x, (int, float, str)) else str(x)) for x in
                                  (c.value for c in row)] for row in wy[sayfa].iter_rows()
                                 if any(c.value is not None for c in row)]
    (ham / "excel-referans.json").write_text(
        json.dumps(referans, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    for kay, ad, hedef, yol in eslesme_log:
        print(f"ESLESTI [{kay}] {ad} -> {hedef} ({yol})", file=sys.stderr)
    for kay, ad in eslesmeyen:
        print(f"YENI GIRISIM [{kay}] {ad}", file=sys.stderr)
    print(f"girisim: {len(liste)}")
    print(f"2023: bulundu {t23['bulundu']}, bulunamadi {t23['bulunamadi']}")
    print(f"2024: bulundu {t24['bulundu']}, bulunamadi {t24['bulunamadi']} (IFLAS {iflas} atlandi)")
    print(f"rakamli rapor 2023: {n23}, 2024: {n24}")
    print(f"eslesmeyen ad: {len(eslesmeyen)}")

    # --- Tamlik denetimi: OZETYZ'deki her baglanti repoda ya da referans dosyasinda mi? ---
    metin = json.dumps(liste, ensure_ascii=False) + (ham / "excel-referans.json").read_text(encoding="utf-8")
    bulunan = {norm(u) for g in liste for u in
               [t.get("url") for t in g["turlar"]] + g.get("kampanyaLinkleri", []) +
               [r.get("url") for r in g["raporlar"]] if u}
    iflas_set = {norm(u) for u in tasinmayan_iflas}
    tum_urller_f_ek = {u: y for u, y in tum_urller_f.items()}
    tasinmayan_f = [u for u in tum_urller_f_ek if norm(u) not in bulunan]
    print(f"TAMLIK (ÖZET FİNANSAL RAPOR): {len(tum_urller_f_ek)} ayri baglanti; tasinmayan {len(tasinmayan_f)}")
    for u in tasinmayan_f:
        print("  TASINMADI:", u, tum_urller_f_ek[u])
    tasinmayan = [u for u in tum_urller if norm(u) not in bulunan]
    aciklanan = [u for u in tasinmayan if norm(u) in iflas_set]
    aciklanmayan = [u for u in tasinmayan if norm(u) not in iflas_set]
    print(f"TAMLIK: OZETYZ'de {len(tum_urller)} ayri baglanti; JSON'da {len(tum_urller) - len(tasinmayan)}; "
          f"tasinmayan {len(tasinmayan)} (IFLAS satiri nedeniyle {len(aciklanan)}, aciklanmayan {len(aciklanmayan)})")
    for u in aciklanan:
        print("  IFLAS-atlandi:", tum_urller[u], file=sys.stderr)
    for u in aciklanmayan:
        print("  TASINMADI:", u, tum_urller[u])
    sayfa_disi = [(u, y) for u, y in tum_urller.items() if not any(x.startswith(("VERİ!", "BİL!")) for x in y)]
    print(f"VERI/BIL disi sayfalarda baglanti: {len(sayfa_disi)}")
    for u, y in sayfa_disi:
        print("  ", y, u)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
