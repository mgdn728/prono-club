"""NEXUS, l'IA de PronoClub : moteur (Node) et conversation dans le navigateur (fausse fonction serveur)."""
import re
import shutil
import subprocess

import pytest

from conftest import FIX, RACINE

FAUX = (FIX / "faux_nexus.js").read_text(encoding="utf-8")


@pytest.mark.skipif(not shutil.which("node"), reason="Node.js absent")
def test_moteur_de_nexus():
    r = subprocess.run(["node", "--test", str(RACINE / "tests" / "nexus.test.mjs")], capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stdout[-3000:] + r.stderr[-1000:]


@pytest.fixture
def nexus(ouvrir):
    def _nexus(match=False, langue="fr"):
        p = ouvrir(connecte=True, langue=langue, init=FAUX)
        p.evaluate("state.premiumUntil = Date.now() + 864e5")
        if match:
            p.evaluate("aiOpen(visibleMatches().filter(m => status(m) === 'avenir' && m.sp === 'foot')[0].id)")
        else:
            p.evaluate("aiOpen('')")
        p.wait_for_selector("#aiBox.open .ai-in")
        return p
    return _nexus


def demander(p, texte):
    p.fill(".ai-in", texte)
    p.click(".ai-go")


def erreurs(p):
    # le script de préparation des tests touche aussi localStorage dans le cadre isolé des suggestions Google : c'est refusé, et voulu
    return [e for e in p.erreurs if "document is sandboxed" not in e]


def attendre_fin(p, n=1):
    p.wait_for_function(f"document.querySelectorAll('#aiBox .nx-r:not(.nx-vif)').length === {n} && !document.querySelector('#aiBox .nx-vif')", timeout=20000)


def test_reservee_aux_abonnes(ouvrir):
    p = ouvrir(connecte=True, init=FAUX)
    p.evaluate("state.premiumUntil = 0")
    p.evaluate("aiOpen('')")
    assert p.locator("#aiBox.open").count() == 0
    assert p.evaluate("NXA.length") == 0


def test_question_reponse_en_direct(nexus):
    p = nexus()
    demander(p, "Que vaut Paris ce soir ?")
    p.wait_for_selector(".nx-vif .nx-pas:has-text('Consulte les matchs')")
    p.wait_for_function("document.querySelector('.nx-vif .ai-b')?.textContent.includes('Données')")  # le texte arrive avant la fin
    attendre_fin(p)
    r = p.locator("#aiBox .nx-r")
    assert "Victoire de Paris : 66 %" in r.inner_text()
    assert r.locator("li").count() == 2
    # contenu piégé : affiché en texte, jamais exécuté ; seuls les liens https deviennent des liens
    p.wait_for_timeout(300)
    assert p.evaluate("window.PIRATE") is None
    assert r.locator(".ai-b img").count() == 0
    assert r.locator("a").evaluate_all("l => l.every(a => a.href.startsWith('https://') && a.rel.includes('noopener'))")
    assert "allow-scripts" not in r.locator("iframe").get_attribute("sandbox")
    assert "29 questions restantes" in p.locator(".ai-rest").inner_text()
    envoi = p.evaluate("NXA.find(x => x.action === 'parler')")
    assert envoi["texte"] == "Que vaut Paris ce soir ?" and "PROGRAMME" in envoi["ctx"] and envoi["conv"] is None
    assert not erreurs(p)


def test_suite_de_la_conversation_et_refaire(nexus):
    p = nexus()
    demander(p, "Première question")
    attendre_fin(p, 1)
    demander(p, "Deuxième question")
    attendre_fin(p, 2)
    dem = p.evaluate("NXA.filter(x => x.action === 'parler')")
    assert dem[1]["conv"], "la suite doit rester dans la même conversation"
    p.click("[data-nx=refaire]")
    p.wait_for_selector(".nx-vif")
    attendre_fin(p, 2)
    assert "Réponse n° 3" in p.locator("#aiBox .nx-r").last.inner_text()
    assert p.locator("#aiBox .ai-b.u").count() == 2


def test_arreter(nexus):
    p = nexus()
    p.evaluate("NX.lent = 120")
    demander(p, "Longue réponse")
    p.wait_for_selector(".nx-vif .ai-b")
    p.click(".ai-go[aria-label='Arrêter la réponse']")
    attendre_fin(p)
    assert "Réponse arrêtée" in p.locator("#aiBox .nx-r").inner_text()


def test_coupure_reseau_pendant_la_reponse(nexus):
    p = nexus()
    p.evaluate("NX.mode = 'coupure'")
    demander(p, "Tu m'entends ?")
    attendre_fin(p)
    assert "66 %" in p.locator("#aiBox .nx-r").inner_text(), "la réponse terminée sur le serveur doit être retrouvée"
    assert p.locator("#aiBox .ai-b.u").count() == 1


@pytest.mark.parametrize("mode,attendu", [("reseau", "Connexion impossible"), ("panne", "très demandé")])
def test_erreur_puis_reessayer(nexus, mode, attendu):
    p = nexus()
    p.evaluate(f"NX.mode = '{mode}'")
    demander(p, "Bonjour")
    attendre_fin(p)
    assert attendu in p.locator("#aiBox .nx-r").inner_text()
    p.evaluate("NX.mode = 'ok'")
    p.click("[data-nx=refaire]")
    p.wait_for_function("document.querySelector('#aiBox .nx-r:not(.nx-vif)')?.textContent.includes('66 %')")
    assert p.locator("#aiBox .ai-b.u").count() == 1


def test_quota(nexus):
    p = nexus()
    p.evaluate("NX.mode = 'quota'")
    demander(p, "Encore une")
    attendre_fin(p)
    assert "30 questions du jour" in p.locator("#aiBox .nx-r").inner_text()
    assert p.locator("[data-nx=refaire]").count() == 0


def test_match_selectionne(nexus):
    p = nexus(match=True)
    assert "–" in p.locator(".ai-m").inner_text()
    p.locator(".ai-chips button").first.click()
    attendre_fin(p)
    d = p.evaluate("NXA.find(x => x.action === 'parler')")
    assert "MATCH SÉLECTIONNÉ" in d["ctx"] and d["match"]["id"]


def test_historique_et_memoire(nexus):
    p = nexus()
    p.on("dialog", lambda d: d.accept())
    demander(p, "Question à retrouver")
    attendre_fin(p)
    p.click("[data-nx=neuf]")
    assert p.locator("#aiBox .nx-acc").count() == 1
    p.click("[data-nx=liste]")
    p.click("[data-nx=ouvrir]:has-text('Question à retrouver')")
    p.wait_for_selector("#aiBox .nx-r")
    assert "66 %" in p.locator("#aiBox .nx-r").inner_text()
    p.click("[data-nx=liste]")
    p.click("[data-nx=memoire]")
    p.wait_for_selector("text=Suit le Paris Saint-Germain")
    p.click("[data-nx=bascule]")
    p.wait_for_selector("[data-nx=bascule][aria-checked=false]")
    p.click("[data-nx=oublier]")
    p.wait_for_selector("text=Rien pour le moment")
    p.click("[data-nx=chat]")
    p.click("[data-nx=supprimer]")
    p.wait_for_selector("text=Aucune conversation")
    assert not erreurs(p)


def test_analyse_premium(nexus):
    p = nexus()
    p.keyboard.press("Escape")
    assert p.locator("#aiBox.open").count() == 0
    p.evaluate("aiAnalyse(visibleMatches().filter(m => status(m) === 'avenir' && m.sp === 'foot')[0].id)")
    p.wait_for_selector("#anAI .an-card h3")
    assert p.locator("#anAI .an-card").count() == 4
    assert p.locator("#anAI .nx-so a").count() == 1
    assert not erreurs(p)


def test_en_anglais(nexus):
    p = nexus(langue="en")
    texte = p.locator("#aiBox").inner_text()
    assert "What would you like to know?" in texte
    reste = re.findall(r"[^\n]*\b(?:Que veux|Quels sont|Demande|pronostics|réel)\b[^\n]*", texte)
    assert not reste, reste
