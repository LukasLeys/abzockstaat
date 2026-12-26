"""Erzeugt pruefung/de/referenz_gettsim.json: 220 Musterhaushalte, gerechnet mit GETTSIM.

GETTSIM (AGPL-3.0) ist nur Prüfmaßstab und kein Bestandteil des Modells. Nur nötig, wenn sich
das Recht ändert:  pip install "gettsim==1.4.0" && python pruefung/gettsim_referenz.py
"""
import json
import pathlib
import random

import numpy as np
from gettsim import InputData, TTTargets, main

random.seed(7)
STAND = "2026-07-01"
haushalte = []
TYPEN = [(1, 0), (1, 1), (1, 2), (2, 0), (2, 1), (2, 2), (2, 3)]
LOEHNE = [0, 400, 590, 900, 1400, 1900, 2300, 2800, 3300, 3900, 4600, 5500, 6500, 8000, 9500, 13000, 26000]
for n, k in TYPEN:
    for m in LOEHNE:
        zweit = 0 if n == 1 else random.choice([0, 520, 1100, 1700, 2400, 3500])
        haushalte.append(dict(n=n, k=k, lohn=[m, min(zweit, m) if m else 0], rente=0, kapital=random.choice([0, 0, 300, 4000]), kalt=420 + 130 * (n + k - 1), heiz=80 + 25 * (n + k - 1)))
for n in (1, 2):
    for rente in [600, 900, 1200, 1500, 1900, 2400, 3000]:
        for kapital in (0, 5000):
            haushalte.append(dict(n=n, k=0, lohn=[0, 0], rente=rente * n, kapital=kapital, kalt=420 + 130 * (n - 1), heiz=80 + 25 * (n - 1)))
while len(haushalte) < 220:
    n, k = random.choice(TYPEN)
    m = random.randint(700, 9000)
    haushalte.append(dict(n=n, k=k, lohn=[m, random.randint(0, m) if n == 2 else 0], rente=0, kapital=0, kalt=420 + 130 * (n + k - 1), heiz=80 + 25 * (n + k - 1)))

P = []
pid = 0
for h, hh in enumerate(haushalte):
    basis = pid
    ist_rentner = hh["rente"] > 0
    for e in range(hh["n"]):
        P.append(dict(hh=h, pid=pid, alter=70 if ist_rentner else 40, lohn=hh["lohn"][e], rente=hh["rente"] / hh["n"], kapital=hh["kapital"] / hh["n"],
                      partner=basis + 1 - e if hh["n"] == 2 else -1, e1=-1, e2=-1, empf=-1, allein=hh["n"] == 1 and hh["k"] > 0, eltern=hh["k"] > 0 or ist_rentner, hh_=hh))
        pid += 1
    for _ in range(hh["k"]):
        P.append(dict(hh=h, pid=pid, alter=8, lohn=0, rente=0, kapital=0, partner=-1, e1=basis, e2=basis + 1 if hh["n"] == 2 else -1, empf=basis, allein=False, eltern=False, hh_=hh))
        pid += 1


def f(fn, typ=float):
    return np.array([fn(p) for p in P], dtype=typ)


null, falsch, nullI, minus = f(lambda p: 0), f(lambda p: False, bool), f(lambda p: 0, int), f(lambda p: -1, int)
RENTENZEITEN = ["ersatzzeiten_monate", "freiwillige_beitragsmonate", "kinderberücksichtigungszeiten_monate",
                "krankheitszeiten_ab_16_bis_24_monate", "monate_in_arbeitslosigkeit", "monate_in_arbeitsunfähigkeit",
                "monate_in_ausbildungssuche", "monate_in_mutterschutz", "monate_in_schulausbildung",
                "monate_mit_bezug_entgeltersatzleistungen_wegen_arbeitslosigkeit", "pflegeberücksichtigungszeiten_monate",
                "pflichtbeitragsmonate"]
baum = {
    "p_id": f(lambda p: p["pid"], int), "hh_id": f(lambda p: p["hh"], int), "alter": f(lambda p: p["alter"], int),
    "alter_monate": f(lambda p: p["alter"] * 12, int), "geburtsjahr": f(lambda p: 2026 - p["alter"], int),
    "geburtsmonat": f(lambda p: 1, int), "geburtstag": f(lambda p: 1, int),
    "arbeitsstunden_w": f(lambda p: min(40, p["lohn"] / 4.33 / 14) if p["lohn"] else 0),
    "behinderungsgrad": nullI, "schwerbehindert_grad_g": falsch, "vermögen": null,
    "bürgergeld": {"p_id_einstandspartner": f(lambda p: p["partner"], int), "bezug_im_vorjahr": falsch},
    "einkommensteuer": {
        "gemeinsam_veranlagt": f(lambda p: p["partner"] >= 0, bool),
        "abzüge": {"beitrag_private_rentenversicherung_m": null, "kinderbetreuungskosten_m": null, "p_id_kinderbetreuungskostenträger": minus},
        "einkünfte": {
            "aus_forst_und_landwirtschaft": {"betrag_y": null}, "aus_gewerbebetrieb": {"betrag_y": null},
            "aus_nichtselbstständiger_arbeit": {"tatsächliche_werbungskosten_y": null},
            "aus_selbstständiger_arbeit": {"betrag_y": null}, "aus_vermietung_und_verpachtung": {"betrag_y": null},
            "ist_hauptberuflich_selbstständig": falsch,
            "sonstige": {"alle_weiteren_y": null, "rente": {"alter_beginn_leistungsbezug_sonstige_private_vorsorge": f(lambda p: 66, int)}},
        },
    },
    "einnahmen": {
        "bruttolohn_m": f(lambda p: p["lohn"]), "kapitalerträge_y": f(lambda p: p["kapital"]),
        "zurückgezahlte_lohn_und_einkommensersatzleistungen_m": null,
        "renten": {"aus_berufsständischen_versicherungen_m": null, "basisrente_m": null, "betriebliche_altersvorsorge_m": null,
                   "geförderte_private_vorsorge_m": null, "sonstige_private_vorsorge_m": null, "gesetzliche_m": f(lambda p: p["rente"])},
    },
    "familie": {"alleinerziehend": f(lambda p: p["allein"], bool), "p_id_ehepartner": f(lambda p: p["partner"], int),
                "p_id_elternteil_1": f(lambda p: p["e1"], int), "p_id_elternteil_2": f(lambda p: p["e2"], int)},
    "kindergeld": {"in_ausbildung": f(lambda p: p["alter"] < 18, bool), "p_id_empfänger": f(lambda p: p["empf"], int)},
    "lohnsteuer": {"steuerklasse": f(lambda p: 1, int)},
    "unterhalt": {"tatsächlich_erhaltener_betrag_m": null},
    "wohnen": {"bewohnt_eigentum_hh": falsch, "bruttokaltmiete_m_hh": f(lambda p: p["hh_"]["kalt"]), "heizkosten_m_hh": f(lambda p: p["hh_"]["heiz"]),
               "wohnfläche_hh": f(lambda p: 45 + 15 * (p["hh_"]["n"] + p["hh_"]["k"] - 1))},
    "wohngeld": {"mietstufe_hh": f(lambda p: 3, int)},
    "sozialversicherung": {
        "arbeitslosen": {"betrag_m": null, "insolvenzgeld_m": null, "kurzarbeitergeld_m": null},
        "kranken": {"beitrag": {"privat_versichert": falsch, "beitrag_private_basiskrankenversicherung_abzüglich_arbeitgeberanteil_m": null},
                    "krankengeld_m": null, "mutterschaftsgeld_m": null},
        "pflege": {"beitrag": {"hat_kinder": f(lambda p: p["eltern"], bool)}},
        "rente": {"altersrente": {"betrag_m": f(lambda p: p["rente"])}, "erwerbsminderung": {"betrag_m": null},
                  "bezieht_altersrente": f(lambda p: p["rente"] > 0, bool), "jahr_renteneintritt": f(lambda p: 2026, int), "monat_renteneintritt": f(lambda p: 1, int),
                  "monate_geringfügiger_beschäftigung": null, "verzichtet_auf_versicherungsfreiheit_wegen_alters": falsch,
                  "verzichtet_auf_versicherungsfreiheit_wegen_geringfügiger_beschäftigung": falsch,
                  **{k: null for k in RENTENZEITEN},
                  "grundrente": {"grundrentenzeiten_monate": nullI, "bewertungszeiten_monate": nullI, "einkommen_vorvorjahr_m_ehe": null, "mean_entgeltpunkte": null}},
        "unfall": {"verletztengeld_m": null},
    },
    "elterngeld": {"betrag_m": null, "claimed": falsch, "bisherige_bezugsmonate": nullI, "mean_nettoeinkommen_in_12_monaten_vor_geburt_m": null, "zu_versteuerndes_einkommen_vorjahr_y_sn": null},
}
ZIELE = {
    "est": ("einkommensteuer", "betrag_y_sn"), "soli": ("solidaritätszuschlag", "betrag_y_sn"),
    "kapst": ("einkommensteuer", "abgeltungssteuer", "betrag_y_sn"), "sv": ("sozialversicherung", "beiträge_versicherter_m"),
    "ag": ("sozialversicherung", "beiträge_arbeitgeber_m"), "kg": ("kindergeld", "betrag_m"),
    "bg": ("bürgergeld", "betrag_m_bg"), "gs": ("grundsicherung", "im_alter", "betrag_m_eg"),
    "wg": ("wohngeld", "betrag_m_wthh"), "kiz": ("kinderzuschlag", "betrag_m_bg"), "uv": ("unterhaltsvorschuss", "betrag_m"),
}


def baue(pfade):
    t = {}
    for name, pfad in pfade.items():
        k = t
        for s in pfad[:-1]:
            k = k.setdefault(s, {})
        k[pfad[-1]] = name
    return t


df = main(main_target=("results", "df_with_mapper"), policy_date_str=STAND, input_data=InputData.tree(baum),
          tt_targets=TTTargets(tree=baue(ZIELE)), include_warn_nodes=False, include_fail_nodes=False)
aus = []
erste = {}
for i, p in enumerate(P):
    erste.setdefault(p["hh"], []).append(i)
for h, hh in enumerate(haushalte):
    ix = erste[h]
    z = df.iloc[ix]
    jahr = lambda s: float(z[s].sum()) * 12
    eins = lambda s: float(z[s].iloc[0])
    erg = dict(est=eins("est") + eins("soli"), kapst=eins("kapst"), sv=jahr("sv"), ag=jahr("ag"), kg=jahr("kg") + jahr("uv"),
               grundsicherung=(eins("bg") + eins("gs")) * 12, wohngeldkiz=(eins("wg") + eins("kiz")) * 12)
    aus.append(dict(erwachsene=hh["n"], kinder=hh["k"], lohn=[x * 12 for x in hh["lohn"]], rente=hh["rente"] * 12, kapital=hh["kapital"],
                    warmmiete_m=hh["kalt"] + hh["heiz"], soll={k: round(v, 2) for k, v in erg.items()}))
pathlib.Path(__file__).with_name("referenz_gettsim.json").write_text(
    json.dumps({"quelle": "GETTSIM 1.4.0", "stand": STAND, "haushalte": aus}, ensure_ascii=False, separators=(",", ":")))
print(len(aus), aus[5], aus[60])
