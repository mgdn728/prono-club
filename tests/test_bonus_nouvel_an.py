"""Bonus du Nouvel An : ×356 de 00h00 à 00h05 (heure de Paris), panneau, minuteur, retour à la normale."""
import json

import pytest

DEB = 1798758000000  # 01/01/2027 00:00 à Paris

# horloge de la page décalée : elle avance normalement à partir de l'instant choisi
HORLOGE = """;(()=>{const D0=Date,ec=__T__-D0.now();const D=class extends D0{constructor(...a){a.length?super(...a):super(D0.now()+ec)}static now(){return D0.now()+ec}};window.Date=D;})();"""
MATCHS = [{"id": f"t{i}", "t": f"2027-01-02T1{i}:00:00.000Z", "c": "Ligue 1", "sp": "foot", "h": h, "a": a, "o": [2, 3.4, 3.5]}
          for i, (h, a) in enumerate([("Lyon", "Nice"), ("Lille", "Lens"), ("Brest", "Metz")])]


@pytest.fixture
def a_l_heure(ouvrir, programme):
    def _f(decalage_ms, panneau=False, reponses=None, langue="fr"):
        jour = next(iter(programme.values()))
        modele = next((m for m in jour if len(m.get("o") or []) == 3), jour[0])
        ms = [{**{k: v for k, v in modele.items() if k not in ("s", "x")}, **m} for m in MATCHS]
        rep = {"fix_auto_liste": (200, {"2027-01-02": ms}), **(reponses or {})}
        init = HORLOGE.replace("__T__", str(DEB + decalage_ms))
        if panneau:
            init += "sessionStorage.removeItem('pc_nx_0');sessionStorage.removeItem('pc_nx_1');"
        return ouvrir(connecte=True, reponses=rep, init=init, langue=langue)
    return _f


PARIER = """(combi)=>{const L=visibleMatches().filter(m=>status(m)==='avenir').slice(0,2);state.coins=20000;ui.slip=[];ui.stakes={};
  (combi?L:L.slice(0,1)).forEach(m=>{const s={matchId:m.id,mk:'1x2',opt:'1'};ui.slip.push(s);ui.stakes[selKey(s)]=100});
  ui.mode=combi?'combi':'simple';ui.combi=100;renderSlip();const c=slipCalc();placeBetsNow();return{c:{gain:c.gain,nx:c.nx,err:c.err},b:state.bets[state.bets.length-1]}}"""


def cote(page):
    return page.evaluate("()=>{const m=visibleMatches().filter(m=>status(m)==='avenir')[0];return [m.o[0],oddBtn(m,'1x2',marketsOf(m)[0].opts(m)[0],false,null).match(/<b>(.*)<\\/b>/)[1]]}")


def test_avant_minuit_panneau_et_cotes_normales(a_l_heure):
    p = a_l_heure(-60_000, panneau=True)
    assert "×356" in p.inner_text(".nya-pan") and "Le bonus commence dans" in p.inner_text(".nya-pan")
    assert p.inner_text(".nya-bar b").startswith("00:5")
    assert cote(p) == [2, "2,00"]
    p.click(".nya-go")
    assert p.locator(".nya-pan").count() == 0
    r = p.evaluate(PARIER, False)
    assert r["b"]["odds"] == 2 and "nx" not in r["b"]
    assert not p.erreurs


def test_minuit_pile(a_l_heure):
    p = a_l_heure(-6_000)
    p.wait_for_function("nxNow()>=%d-400" % DEB, polling=20)
    assert cote(p)[1] == "2,00"
    p.wait_for_function("nxNow()>=%d+300" % DEB, polling=20)
    assert cote(p)[1] == "712,00"
    assert "712,00" in p.inner_text("#view"), "l'écran s'est mis à jour tout seul"
    assert p.inner_text(".nya-bar b") in ("05:00", "04:59")
    assert not p.erreurs


def test_minuit_cinq_pile(a_l_heure):
    p = a_l_heure(294_000)
    p.wait_for_function("nxNow()>=%d+299500" % DEB, polling=20)
    assert cote(p)[1] == "712,00"
    p.wait_for_function("nxNow()>=%d+300300" % DEB, polling=20)
    assert cote(p)[1] == "2,00"
    assert "712,00" not in p.inner_text("#view")
    assert p.locator(".nya-bar").count() == 0
    assert p.evaluate(PARIER, False)["b"]["odds"] == 2
    assert not p.erreurs


def test_apres_plus_rien(a_l_heure):
    p = a_l_heure(3600_000, panneau=True)
    assert p.locator(".nya-pan,.nya-bar").count() == 0 and cote(p)[1] == "2,00"


@pytest.mark.parametrize("combi", [False, True])
def test_pari_paye_une_seule_fois_356(a_l_heure, combi):
    p = a_l_heure(60_000)
    r = p.evaluate(PARIER, combi)
    base = 4 if combi else 2
    b = r["b"]
    assert not r["c"]["err"] and r["c"]["gain"] == 100 * base * 356
    assert b["odds"] == base * 356 and b["nx"] == 356 and b["sels"][0]["nb"] == 2
    assert sum("nb" in s for s in b["sels"]) == 1
    # le bonus ne compte pas dans l'encaissement immédiat
    assert p.evaluate("cashValue(state.bets[state.bets.length-1])") == 94
    # réglé après le bonus : payé ×356
    g = p.evaluate("""()=>{const b=state.bets[state.bets.length-1],d=state.diamonds;for(const s of b.sels)findMatch(s.matchId).s=[2,0];settle();return [b.status,b.payout,state.diamonds-d,oBase(b)]}""")
    assert g == ["won", 100 * base * 356, 100 * base * 356, base]
    assert not p.erreurs


def test_match_annule_garde_le_bonus(a_l_heure):
    p = a_l_heure(60_000)
    p.evaluate(PARIER, True)
    assert p.evaluate("""()=>{const b=state.bets[state.bets.length-1];findMatch(b.sels[0].matchId).x='Reporté';findMatch(b.sels[1].matchId).s=[2,0];settle();return b.payout}""") == 100 * 2 * 356


def test_heure_du_serveur_et_non_du_telephone(a_l_heure):
    # téléphone en avance de 10 minutes : pour le serveur, il est encore 23h58
    p = a_l_heure(480_000, reponses={"live_liste": (200, {"now": DEB - 120_000, "ev": []})})
    p.wait_for_timeout(300)
    assert cote(p)[1] == "2,00" and p.inner_text(".nya-bar b").startswith("0")


def test_express_et_anglais(a_l_heure):
    p = a_l_heure(60_000, langue="en", panneau=True)
    t = p.inner_text(".nya-pan")
    assert "All odds" in t and "Bet now" in t and "coupon" not in t
    p.click(".nya-go")
    p.evaluate("pxOpen('all')")
    assert "712.00" in p.inner_text("#pxp")
    assert not p.erreurs
