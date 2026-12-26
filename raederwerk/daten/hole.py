#!/usr/bin/env python3
"""Holt die amtlichen Rohdaten (Eurostat, Bundesbank, EZB) nach daten/roh/<land>/.

Nur Standardbibliothek. Aufruf: python3 hole.py [de|at]
Quellen: Eurostat (frei nutzbar mit Quellenangabe), Deutsche Bundesbank, Europäische Zentralbank.
"""
import concurrent.futures as cf
import csv
import io
import json
import pathlib
import sys
import urllib.request

LAND = (sys.argv[1] if len(sys.argv) > 1 else "de").upper()
JAHR = 2024          # Basisjahr der Gesamtrechnungen
IO_JAHR = 2022       # letzte Input-Output-Tabelle, die Eurostat für beide Länder führt
ROH = pathlib.Path(__file__).parent / "roh" / LAND.lower()
EU = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
BB = "https://api.statistiken.bundesbank.de/rest/data/"

EUROSTAT = {
    "bip": f"nama_10_gdp?time={JAHR}&unit=CP_MEUR",
    "sektorkonten": f"nasa_10_nf_tr?time={JAHR}&unit=CP_MEUR",
    "bilanzen": f"nasa_10_f_bs?time={JAHR}&unit=MIO_EUR&co_nco=NCO",
    "steuern": f"gov_10a_taxag?time={JAHR}&unit=MIO_EUR&sector=S13",
    "staat": f"gov_10a_main?time={JAHR}&unit=MIO_EUR",
    "io": f"naio_10_cp1700?time={IO_JAHR}&unit=MIO_EUR",
    "konsum": f"nama_10_cp18?time={JAHR}&unit=CP_MEUR",
    "konsum_io": f"nama_10_co3_p3?time={IO_JAHR}&unit=CP_MEUR",
    "koerbe": "hbs_str_t223?time=2020",
    "erwerbstaetige": "nama_10_a64_e?time=2023&unit=THS_PER",
    "stunden": "nama_10_a64_e?time=2023&unit=THS_HW",
    "loehne_branchen": "earn_ses_pub2n?time=2022&unit=EUR",
    "niedriglohn": "earn_ses_pub1n?time=2022",
    "einkommen_zehntel": "ilc_di01?time=2024",
    "einkommen_typ": "ilc_di04?time=2024&unit=EUR",
    "personen_typ": "ilc_lvph02?time=2024",
    "ekv": "icw_res_02?time=2020&unit=EUR&statinfo=AVG",
    "sachvermoegen": "nama_10_nfa_bs?time=2022&unit=CP_MEUR",
    "haushalte": "lfst_hhnhtych?time=2024",
    "arbeitsmarkt": f"une_rt_a?time={JAHR}&age=Y15-74&sex=T",
}
BUNDESBANK = {
    "zins_unternehmen_neu": "BBIM1/M.DE.B.A2A.A.R.A.2240.EUR.N",
    "zins_wohnbau_neu": "BBIM1/M.DE.B.A2C.A.R.A.2250.EUR.N",
    "zins_konsum_neu": "BBIM1/M.DE.B.A2B.A.R.A.2250.EUR.N",
    "zins_tagesgeld": "BBIM1/M.DE.B.L21.A.R.A.2250.EUR.N",
    "zins_termingeld_neu": "BBIM1/M.DE.B.L22.F.R.A.2250.EUR.N",
    "rendite_bund_10j": "BBSIS/M.I.ZST.ZI.EUR.S1311.B.A604.R10XX.R.A.A._Z._Z.A",
    "einlagensatz": "BBIN1/M.D0.ECB.ECBFAC.EUR.ME",
}
EZB_AT = {
    "zins_unternehmen_neu": "MIR/M.AT.B.A2A.A.R.A.2240.EUR.N",
    "zins_wohnbau_neu": "MIR/M.AT.B.A2C.AM.R.A.2250.EUR.N",
    "zins_konsum_neu": "MIR/M.AT.B.A2B.A.R.A.2250.EUR.N",
    "zins_tagesgeld": "MIR/M.AT.B.L21.A.R.A.2250.EUR.N",
    "zins_termingeld_neu": "MIR/M.AT.B.L22.F.R.A.2250.EUR.N",
    "rendite_bund_10j": "IRS/M.AT.L.L40.CI.0000.EUR.N.Z",
    "einlagensatz": "FM/B.U2.EUR.4F.KR.DFR.LEV",
}
ZINSREIHEN = EZB_AT if LAND == "AT" else BUNDESBANK


def eurostat(eintrag):
    name, pfad = eintrag
    trenner = "&" if "?" in pfad else "?"
    d = json.load(urllib.request.urlopen(f"{EU}{pfad}{trenner}geo={LAND}", timeout=60))
    achsen = []
    for i in d["id"]:
        ix = d["dimension"][i]["category"]["index"]
        achsen.append(sorted(ix, key=ix.get) if isinstance(ix, dict) else ix)
    behalten = [k for k, a in enumerate(achsen) if len(a) > 1] or [len(achsen) - 1]
    werte = {}
    for flach, wert in d["value"].items():
        rest, koord = int(flach), []
        for groesse in reversed(d["size"]):
            koord.append(rest % groesse)
            rest //= groesse
        koord.reverse()
        werte["|".join(achsen[k][koord[k]] for k in behalten)] = wert
    aus = {"quelle": f"Eurostat {pfad.split('?')[0]}", "stand": d.get("updated"),
           "achsen": [d["id"][k] for k in behalten], "werte": werte}
    (ROH / f"{name}.json").write_text(json.dumps(aus, ensure_ascii=False, separators=(",", ":")))
    return name, len(werte)


def bundesbank(eintrag):
    name, reihe = eintrag
    text = urllib.request.urlopen(f"{BB}{reihe}?lastNObservations=1&format=csv", timeout=60).read().decode("utf-8-sig")
    zeilen = [z for z in text.splitlines() if z[:2] == "20"]  # Datenzeilen beginnen mit der Jahreszahl
    monat, wert = zeilen[-1].split(";")[:2]
    titel = text.splitlines()[1].split(";")[1]
    return name, {"reihe": reihe, "titel": titel, "monat": monat, "wert": float(wert.replace(",", "."))}


def ezb(eintrag):
    name, reihe = eintrag
    url = f"https://data-api.ecb.europa.eu/service/data/{reihe}?lastNObservations=1&format=csvdata"
    kopf, zeile = list(csv.reader(io.StringIO(urllib.request.urlopen(url, timeout=60).read().decode())))[:2]
    z = dict(zip(kopf, zeile))
    return name, {"reihe": reihe, "titel": z["TITLE"], "monat": z["TIME_PERIOD"], "wert": float(z["OBS_VALUE"])}


def main():
    ROH.mkdir(parents=True, exist_ok=True)
    with cf.ThreadPoolExecutor(8) as pool:
        e = [(n, pool.submit(eurostat, (n, p))) for n, p in EUROSTAT.items()]
        b = [(n, pool.submit(ezb if LAND == "AT" else bundesbank, (n, p))) for n, p in ZINSREIHEN.items()]
        for n, f in e:
            try:
                print(*f.result())
            except Exception as fehler:
                print("FEHLT", n, fehler)
        zinsen = {}
        for n, f in b:
            try:
                zinsen[n] = f.result()[1]
                print(n, zinsen[n]["monat"], zinsen[n]["wert"], zinsen[n]["titel"][:110])
            except Exception as fehler:
                print("FEHLT", n, fehler)
        (ROH / "zinsen.json").write_text(json.dumps(zinsen, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
