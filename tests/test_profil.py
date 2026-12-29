"""Profils enrichis : profil de pronostiqueur (tous les profils) et progression (son propre profil)."""
import json

from conftest import MOCKS

PRO = {"n": 55, "w": 34, "e": 24.6, "cote": 2.31,
       "sports": [{"sp": "foot", "n": 40, "w": 27, "e": 17.5}, {"sp": "basket", "n": 12, "w": 5, "e": 6.1},
                  {"sp": "combi", "n": 3, "w": 2, "e": 1.0}]}


def profil(pseudo, pro=PRO):
    p = dict(MOCKS["profil"])
    p["pseudo"] = pseudo
    p["pro"] = pro
    return p


def test_profil_pronostiqueur_d_un_autre_joueur(ouvrir):
    page = ouvrir(connecte=True, reponses={"profil": (200, profil("Lucas"))})
    page.evaluate("try{closePop()}catch(e){};openProfil('Lucas')")
    page.wait_for_timeout(1200)
    txt = page.evaluate("document.getElementById('profBox').innerText.replace(/\\s+/g,' ')")
    assert "Profil de pronostiqueur" in txt
    assert "62 %" in txt and "34 / 55" in txt, txt[:800]
    assert "25 → 34" in txt, "gagnés prévus par les cotes → gagnés"
    assert "Gagne plus souvent que ce que prévoyaient les cotes" in txt
    assert "Spécialité" in txt and "Football" in txt
    assert "Ma progression" not in txt, "la progression n'est montrée que sur son propre profil"
    assert page.erreurs == []


def test_ma_progression(ouvrir):
    page = ouvrir(connecte=True, reponses={"profil": (200, profil("Karim"))})
    page.evaluate("try{closePop()}catch(e){};state.xp=260;state.badges=['bet1','win1'];state.stats.won=7;openProfil('Karim')")
    page.wait_for_timeout(1200)
    txt = page.evaluate("document.getElementById('profBox').innerText.replace(/\\s+/g,' ')")
    # 260 XP : niveau 1 (100) + niveau 2 (150) passés, 10 XP dans le niveau 3 (200 nécessaires)
    assert "Niveau 3" in txt and "10 / 200 XP" in txt, txt[:900]
    assert "Encore 190 XP pour le niveau 4" in txt
    assert "2 / " in txt and "Habitué" in txt and "7 / 10" in txt, "le badge 10 paris gagnés doit montrer 7 / 10"
    page.click("[data-pfprog]")
    page.wait_for_timeout(600)
    assert page.evaluate("ui.tab") == "prog", "le bouton doit ouvrir la page Progression"
    assert not page.evaluate("document.getElementById('profView').classList.contains('open')")
    assert page.erreurs == []


def test_profil_sans_pari(ouvrir):
    page = ouvrir(connecte=True, reponses={"profil": (200, profil("Ines", {"n": 0, "w": 0, "e": 0, "cote": None, "sports": []}))})
    page.evaluate("try{closePop()}catch(e){};openProfil('Ines')")
    page.wait_for_timeout(1000)
    assert "Profil de pronostiqueur" not in page.inner_text("#profBox")
    assert page.erreurs == []


def test_profil_ne_glisse_pas_sur_telephone(ouvrir):
    """5 derniers paris (pas 10) et rien qui dépasse à droite : l'écran du profil doit rester droit."""
    p = profil("Lucas")
    p["forme"] = ["won", "lost", "void", "won", "lost", "won", "lost", "won", "lost", "won"]
    page = ouvrir(connecte=True, reponses={"profil": (200, p)})
    page.evaluate("try{closePop()}catch(e){};openProfil('Lucas')")
    page.wait_for_selector(".pf-form span")
    assert page.locator(".pf-form span").all_inner_texts() == ["G", "P", "A", "G", "P"]
    assert "Ses 5 derniers paris" in page.inner_text("#profBox")
    for largeur in (320, 360, 390, 430):
        page.set_viewport_size({"width": largeur, "height": 800})
        page.wait_for_timeout(150)
        depasse = page.evaluate("""() => {const V=document.querySelector('#profView');V.scrollLeft=99;const g=V.scrollLeft;V.scrollLeft=0;
          return [g,V.scrollWidth-V.clientWidth,[...V.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+1}).map(e=>e.className).slice(0,5)]}""")
        assert depasse == [0, 0, []], (largeur, depasse)
    assert page.erreurs == []
