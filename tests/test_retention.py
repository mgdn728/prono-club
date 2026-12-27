"""Rétention : on ne perd plus ses pièces après une absence, et on se compare à ses amis.

Audit du 27/12/2026 (document « PronoClub — Audit de rétention et plan d'action ») :
- l'ancienne règle remettait les pièces à zéro après 5 jours d'absence ;
- aucun classement « moi contre mes amis » n'existait.
"""

AMIS = [
    {"pseudo": "Yanis", "diamants": 900, "gagnes": 7, "hebdo": 450, "deco": {}},
    {"pseudo": "Karim", "diamants": 500, "gagnes": 5, "hebdo": 300, "deco": {}},
    {"pseudo": "Lina", "diamants": 100, "gagnes": 1, "hebdo": 0, "deco": {}},
    {"pseudo": "mgdn367", "diamants": 0, "gagnes": 0, "hebdo": 0, "deco": {"adm": 1}},
]


def test_retour_apres_absence_garde_les_pieces(ouvrir):
    page = ouvrir()
    page.evaluate("""() => {
        try { closePop() } catch (e) {}
        const d = new Date(); d.setDate(d.getDate() - 8);
        state.day = d.toISOString().slice(0, 10);
        state.coins = 50000;
        state.bets.push({id: 'absent1', status: 'won', stake: 100, payout: 250, odds: 2.5, sels: [], placedAt: Date.now() - 6 * 864e5, settledAt: Date.now() - 2 * 864e5});
        daily();
    }""")
    page.wait_for_function("() => /Bon retour/.test(document.body.innerText)", timeout=5000)
    texte = page.inner_text("body")
    assert "repartent de zéro" not in texte
    assert "1 pari a été réglé : 1 gagné, 0 perdu" in texte
    assert page.evaluate("state.coins") >= 50000, "les pièces ne doivent plus être perdues après une absence"
    assert page.erreurs == []


def test_regles_ne_parlent_plus_de_remise_a_zero(ouvrir):
    page = ouvrir()
    page.evaluate("try{closePop()}catch(e){};ui.tab='regles';renderView()")
    texte = page.inner_text("body")
    assert "Vous ne perdez jamais vos pièces" in texte
    assert "repart de zéro" not in texte


def test_classement_entre_amis(ouvrir):
    page = ouvrir(connecte=True, reponses={"classement_amis": (200, AMIS)})
    # carte de l'accueil : 2e sur 3 (le compte admin n'est pas compté), à 150 💎 de Yanis
    page.wait_for_selector(".am-card", timeout=8000)
    carte = page.inner_text(".am-card")
    assert "2e sur 3" in carte and "150" in carte and "Yanis" in carte, carte
    page.click(".am-card")
    page.wait_for_function("() => document.querySelector('.seg.mini button.on') && /Amis/.test(document.querySelector('.seg.mini button.on').textContent)", timeout=5000)
    page.wait_for_selector(".board .brow", timeout=5000)
    lignes = page.locator(".board .brow").all_inner_texts()
    assert len(lignes) == 4
    assert "Yanis" in lignes[0] and "Karim" in lignes[1] and "mgdn367" in lignes[-1]
    assert "classement_amis" in page.appels
    assert page.erreurs == []


def test_classement_amis_sans_ami(ouvrir):
    seul = [{"pseudo": "Karim", "diamants": 0, "gagnes": 0, "hebdo": 0, "deco": {}}]
    page = ouvrir(connecte=True, reponses={"classement_amis": (200, seul)})
    page.wait_for_timeout(500)
    assert page.locator(".am-card").count() == 0, "pas de carte sans ami"
    page.evaluate("try{closePop()}catch(e){};ui.tab='chat';ui.social='board';ui.boardMode='amis';loadBoard();renderView()")
    page.wait_for_selector(".am-vide", timeout=5000)
    assert "Ajoute des amis" in page.inner_text(".am-vide")
    assert page.erreurs == []
