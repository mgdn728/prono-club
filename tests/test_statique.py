"""Vérifications sans navigateur : syntaxe JavaScript, fichiers présents, versions cohérentes pour le cache."""
import re
import shutil
import subprocess

import pytest

from conftest import RACINE

INDEX = (RACINE / "index.html").read_text(encoding="utf-8")
SW = (RACINE / "sw.js").read_text(encoding="utf-8")
JS = sorted(p for p in RACINE.glob("*.js"))


@pytest.mark.skipif(not shutil.which("node"), reason="Node.js absent")
@pytest.mark.parametrize("fichier", JS, ids=lambda p: p.name)
def test_syntaxe_javascript(fichier):
    r = subprocess.run(["node", "--check", str(fichier)], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr


def assets_index():
    """Fichiers locaux chargés par index.html (scripts, styles, manifeste), avec leur version ?v=."""
    out = {}
    for m in re.finditer(r'(?:src|href)="(\./)?([\w./-]+\.(?:js|css|webmanifest))(?:\?v=(\d+))?"', INDEX):
        out[m.group(2)] = m.group(3)
    return out


def test_fichiers_charges_existent():
    manquants = [f for f in assets_index() if not (RACINE / f).exists()]
    assert not manquants, f"index.html charge des fichiers absents : {manquants}"


def test_versions_identiques_dans_le_cache():
    """Un fichier mis en cache par sw.js doit avoir la même version que dans index.html,
    sinon les téléphones gardent l'ancienne version."""
    shell = dict(re.findall(r"'\./([\w./-]+\.(?:js|css))\?v=(\d+)'", SW))
    differents = {f: (v, shell[f]) for f, v in assets_index().items() if v and f in shell and shell[f] != v}
    assert not differents, f"versions différentes entre index.html et sw.js : {differents}"


def test_nom_du_cache():
    assert re.search(r"const CACHE = 'pronoclub-v\d+'", SW), "nom du cache introuvable dans sw.js"


def test_pas_de_cle_secrete():
    """Seule la clé publique Supabase peut apparaître dans le site."""
    for f in list(RACINE.glob("*.js")) + [RACINE / "index.html"]:
        txt = f.read_text(encoding="utf-8", errors="ignore")
        assert "service_role" not in txt, f"« service_role » trouvé dans {f.name}"
        assert not re.search(r"sb_secret_[A-Za-z0-9_-]{10,}", txt), f"clé secrète Supabase dans {f.name}"
        assert not re.search(r"sk_live_[A-Za-z0-9]{10,}", txt), f"clé secrète Stripe dans {f.name}"


def test_api_documentee():
    """Chaque fonction du serveur appelée par l'appli doit figurer dans la documentation de l'API (docs/api.json).
    Pour la mettre à jour : regénérer docs/api.json, docs/API.md et api.html (voir docs/API.md)."""
    import json
    doc = json.loads((RACINE / "docs" / "api.json").read_text(encoding="utf-8"))
    noms = {f["nom"] for r in doc["rubriques"] for f in r["fonctions"]}
    appels = set()
    for f in RACINE.glob("*.js"):
        appels |= set(re.findall(r"rpc\(\s*['\"]([a-z_0-9]+)['\"]", f.read_text(encoding="utf-8", errors="ignore")))
    manquantes = sorted(appels - noms)
    assert not manquantes, f"fonctions appelées par l'appli mais absentes de la documentation : {manquantes}"
    assert (RACINE / "api.html").exists() and (RACINE / "docs" / "API.md").exists()
