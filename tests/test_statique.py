"""Vérifications sans navigateur : syntaxe JavaScript, fichiers présents, versions cohérentes pour le cache."""
import re
import shutil
import subprocess

import pytest

from conftest import RACINE

INDEX = (RACINE / "index.html").read_text(encoding="utf-8")
SW = (RACINE / "sw.js").read_text(encoding="utf-8")
JS = sorted(list(RACINE.glob("*.js")) + list(RACINE.glob("js/*.js")))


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
    for f in JS + [RACINE / "index.html"]:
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
    for f in JS:
        appels |= set(re.findall(r"rpc\(\s*['\"]([a-z_0-9]+)['\"]", f.read_text(encoding="utf-8", errors="ignore")))
    manquantes = sorted(appels - noms)
    assert not manquantes, f"fonctions appelées par l'appli mais absentes de la documentation : {manquantes}"
    assert (RACINE / "api.html").exists() and (RACINE / "docs" / "API.md").exists()


def test_ordre_des_fichiers_js():
    """Le code de l'appli est découpé en fichiers js/ chargés dans l'ordre. Le code exécuté au chargement d'un fichier
    ne doit pas appeler une fonction déclarée seulement dans un fichier suivant (elle n'existerait pas encore)."""
    fichiers = re.findall(r'<script src="(js/[\w.-]+\.js)', INDEX)
    assert fichiers == sorted(fichiers) and len(fichiers) >= 2, fichiers
    decl = {}
    for k, f in enumerate(fichiers):
        for n in re.findall(r"^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)", (RACINE / f).read_text(encoding="utf-8"), re.M):
            decl.setdefault(n, k)
    problemes = []
    for k, f in enumerate(fichiers):
        for i, l in enumerate((RACINE / f).read_text(encoding="utf-8").split("\n"), 1):
            if not l or l[0] in " \t}/)*" or re.match(r"(async\s+)?function\b|class\b", l):
                continue
            for n in set(re.findall(r"\b([A-Za-z_$][\w$]*)\s*\(", l)) | set(re.findall(r"=\s*([A-Za-z_$][\w$]*)\s*[;,)]", l)):
                avant = l[: l.find(n)]
                if n in decl and decl[n] > k and "=>" not in avant and "function" not in avant:
                    problemes.append(f"{f}:{i} appelle {n} (déclarée dans {fichiers[decl[n]]})")
    assert not problemes, problemes


def test_app_js_ne_revient_pas():
    """Le code est dans js/ depuis le 24/12/2026. Un app.js recréé (par exemple en résolvant un conflit git)
    ne serait plus chargé : les modifications qu'il contient seraient perdues sans que personne ne le voie."""
    assert not (RACINE / "app.js").exists(), (
        "app.js est revenu : le code de l'appli est maintenant dans js/ (voir CLAUDE.md et js/LISEZMOI.md). "
        "Reporter la modification dans le bon fichier js/ puis supprimer app.js.")
    assert 'src="app.js' not in INDEX, "index.html charge encore app.js : utiliser les fichiers js/"


def test_pages_generees_toutes_enregistrees():
    """Chaque page écrite par scripts/gen-matchs.mjs à la racine doit être ajoutée au dépôt par le workflow,
    sinon le « git pull --rebase » échoue et les pages restent bloquées (pronostics du jour figés au 20/12/2026)."""
    import fnmatch, re
    gen = (RACINE / "scripts" / "gen-matchs.mjs").read_text(encoding="utf-8")
    wf = (RACINE / ".github" / "workflows" / "site.yml").read_text(encoding="utf-8")
    ligne = next(l for l in wf.splitlines() if "git add -A" in l)
    motifs = [m for m in ligne.split() if not m.startswith(("git", "-A", "$(", "2>"))]
    # pages écrites : writeIf(path.join(ROOT, 'x.html'), …) et les pages de compétition ('pronostic(s)-….html')
    pages = set(re.findall(r"writeIf\(path\.join\(ROOT, '([a-z0-9-]+\.html)'\)", gen)) | set(re.findall(r"'(pronostics?-[a-z0-9-]+\.html)'", gen))
    assert "pronostics-du-jour.html" in pages and "pronostic-hockey.html" in pages
    oubliees = [p for p in sorted(pages) if not any(fnmatch.fnmatch(p, m) for m in motifs + ["pronos-des-experts.html", "meilleurs-pronostiqueurs.html"])]
    assert not oubliees, f"pages générées mais jamais enregistrées : {oubliees}"
    # dossiers de pages générées (pages des matchs, bilans de chaque semaine)
    for dossier in re.findall(r"path\.join\(ROOT, '([a-z]+)'\)", gen):
        if dossier in ("prono", "bilan"):
            assert dossier in motifs, f"le dossier {dossier}/ n'est pas enregistré par le workflow"
