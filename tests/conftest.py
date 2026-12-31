"""Outils communs aux tests de PronoClub.

- Le site est servi depuis le dossier du dépôt par un petit serveur local.
- Supabase n'est jamais appelé : chaque appel /rest/v1/rpc/<fonction> reçoit une réponse fabriquée
  (programme des matchs réel mais décalé à la date du jour, joueurs fictifs du fichier mocks.json).
- Les tests tournent dans Chromium (Playwright), en français, fuseau Europe/Paris, écran de téléphone.
"""
import datetime
import functools
import http.server
import json
import pathlib
import threading

import pytest
from playwright.sync_api import sync_playwright

RACINE = pathlib.Path(__file__).resolve().parent.parent
FIX = pathlib.Path(__file__).resolve().parent / "fixtures"
JETON = "00000000-0000-0000-0000-000000000000"


def programme_du_jour():
    """Programme réel enregistré le 24/12/2026, décalé pour que ses jours tombent autour d'aujourd'hui."""
    brut = json.loads((FIX / "programme.json").read_text(encoding="utf-8"))
    paris = datetime.timezone(datetime.timedelta(hours=1))
    ecart = datetime.timedelta(days=(datetime.datetime.now(paris).date() - datetime.date(2026, 12, 24)).days)
    out = {}
    for jour, matchs in brut.items():
        nj = (datetime.date.fromisoformat(jour) + ecart).isoformat()
        liste = []
        for m in matchs:
            m = dict(m)
            t = datetime.datetime.fromisoformat(m["t"].replace("Z", "+00:00")) + ecart
            m["t"] = t.strftime("%Y-%m-%dT%H:%M:%S.000Z")
            if t > datetime.datetime.now(datetime.timezone.utc):
                m.pop("s", None)  # un match à venir n'a pas encore de score
            liste.append(m)
        out[nj] = liste
    return out


MOCKS = json.loads((FIX / "mocks.json").read_text(encoding="utf-8"))


class Serveur(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


@pytest.fixture(scope="session")
def site():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Serveur, directory=str(RACINE)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{srv.server_address[1]}"
    srv.shutdown()


@pytest.fixture(scope="session")
def navigateur():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.fixture(scope="session")
def programme():
    return programme_du_jour()


@pytest.fixture
def ouvrir(site, navigateur, programme):
    """ouvrir(connecte=False, langue='fr', reponses={}, chemin='index.html') -> page Playwright.

    reponses : {nom_de_fonction: (code_http, corps)} ou {nom: fonction(requete) -> (code, corps)}
    page.erreurs : erreurs JavaScript de la page ; page.appels : fonctions Supabase appelées.
    """
    contextes = []

    def _ouvrir(connecte=False, langue="fr", reponses=None, chemin="index.html", init=""):
        reponses = {} if reponses is None else reponses
        c = navigateur.new_context(viewport={"width": 390, "height": 844}, locale="fr-FR",
                                   timezone_id="Europe/Paris", is_mobile=True, has_touch=True)
        contextes.append(c)
        js = ["Object.defineProperty(navigator,'webdriver',{get:()=>false})",
              # pas de connexion temps réel vers le vrai Supabase pendant les tests
              "window.WebSocket=class{constructor(){this.readyState=3;setTimeout(()=>{try{this.onclose&&this.onclose({code:1000})}catch(e){}},0)}send(){}close(){}addEventListener(){}removeEventListener(){}}",
              "localStorage.setItem('pc_installed','1')", "localStorage.setItem('pc_fre','1')",
              "localStorage.setItem('pc_welcome','1')", "localStorage.setItem('pc_tuto','1')",
              "sessionStorage.setItem('pc_land','1')", "sessionStorage.setItem('pc_nx_0','1')", "sessionStorage.setItem('pc_nx_1','1')", "localStorage.setItem('pc_snow','0')",
              f"localStorage.setItem('pc_lang','{langue}')"]
        if connecte:
            js += [f"localStorage.setItem('pronoclub_session',JSON.stringify({{token:'{JETON}',pseudo:'Karim'}}))",
                   "localStorage.setItem('pc_nask1_karim','1')", "localStorage.setItem('pc_mailask_karim','9999999999999')"]
        c.add_init_script(";".join(js) + ";" + init)
        page = c.new_page()
        page.erreurs, page.appels = [], []
        page.on("pageerror", lambda e: page.erreurs.append(str(e)))

        def route(r):
            u = r.request.url
            if "/rest/v1/rpc/" in u:
                fn = u.split("/rpc/")[-1].split("?")[0]
                page.appels.append(fn)
                if fn in reponses:
                    rep = reponses[fn]
                    code, corps = rep(r) if callable(rep) else rep
                    return r.fulfill(status=code, content_type="application/json", body=json.dumps(corps))
                if fn == "fix_auto_liste":
                    return r.fulfill(status=200, content_type="application/json", body=json.dumps(programme))
                if fn == "fix_res_liste":
                    return r.fulfill(status=200, content_type="application/json", body="{}")
                if fn == "live_liste":
                    return r.fulfill(status=200, content_type="application/json", body='{"now":0,"ev":[]}')
                if fn in MOCKS:
                    return r.fulfill(status=200, content_type="application/json", body=json.dumps(MOCKS[fn]))
                vide = "[]" if ("liste" in fn or "classement" in fn) else "{}"
                return r.fulfill(status=200, content_type="application/json", body=vide)
            if not u.startswith(site):
                return r.abort()  # aucun appel réseau extérieur pendant les tests
            return r.continue_()

        page.route("**/*", route)
        page.goto(f"{site}/{chemin}")
        page.wait_for_timeout(2500)
        return page

    yield _ouvrir
    for c in contextes:
        c.close()
