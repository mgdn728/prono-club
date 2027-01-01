"""Tests de l'appli dans un vrai navigateur (Chromium), avec un Supabase simulé.

Chaque test correspond à un parcours réel : ouvrir l'accueil, parier sans compte, Prono Express,
anglais, connexion bloquée après trop d'essais, sauvegarde corrigée par le serveur, tableau de bord admin.
"""
import json

S_ADMIN = {"total": 143, "new_today": 1, "new7": 12, "new30": 36, "act_today": 5, "act7": 15, "act30": 48,
           "bets_today": 12, "bets7": 95,
           "days": [{"d": "2026-12-23", "nouveaux": 0, "actifs": 5, "paris": 13},
                    {"d": "2026-12-24", "nouveaux": 1, "actifs": 5, "paris": 12}]}
T_ADMIN = {"actifs": {"jour": 4, "semaine": 14, "mois": 32},
           "entonnoir": {"inscrits": 20, "ont_parie": 5, "elig1": 19, "j1": 9, "elig7": 9, "j7": 1},
           "semaines": [{"lundi": "2026-12-21", "inscrits": 3, "ont_parie": 2, "elig1": 2, "j1": 2, "elig7": 0, "j7": 0}],
           "triche": {"n7": 1, "retire7": 1000, "liste": [{"le": "2026-12-24T11:40:00Z", "pseudo": "joueur_test",
                                                          "demande": 1000, "accepte": 0, "raisons": "resultat"}]},
           "sante": {"programme_maj": "2026-12-24T11:34:03Z", "matchs_aujourdhui": 15, "paris_bloques": 2,
                     "bugs_non_lus": 0, "signalements": 0}}


def test_accueil_sans_erreur(ouvrir):
    page = ouvrir()
    assert page.erreurs == []
    assert page.evaluate("document.querySelectorAll('#view .mc').length") > 10, "aucun match affiché"
    assert page.evaluate("ui.sport") == "all", "l'onglet « Tout » doit être choisi au départ"
    assert "fix_auto_liste" in page.appels


def test_chaque_onglet_s_affiche(ouvrir):
    page = ouvrir(connecte=True)
    onglets = page.evaluate("[...new Set([...document.querySelectorAll('nav [data-tab],footer [data-tab],#tabs [data-tab],[data-tab]')].map(e=>e.dataset.tab))]")
    assert len(onglets) >= 5
    for o in onglets:
        page.evaluate("t=>{const e=document.querySelector('[data-tab=\"'+t+'\"]');if(e)e.click()}", o)
        page.wait_for_timeout(400)
        page.evaluate("try{closePop()}catch(e){}")
        assert page.evaluate("document.getElementById('view').innerHTML.length") > 50, f"onglet {o} vide"
    assert page.erreurs == [], page.erreurs


def _remplir_coupon(page):
    page.click("#view .mc .odd")
    page.wait_for_timeout(300)
    assert page.evaluate("ui.slip.length") == 1, "la cote touchée n'est pas dans le coupon"
    page.evaluate("const b=document.getElementById('bnSlip')||document.getElementById('fab');b&&b.click()")
    page.fill("input[data-stake]", "100")
    page.wait_for_timeout(200)


def test_pari_sans_compte_demande_un_compte(ouvrir):
    """Sans compte, « Valider le pari » ouvre la création de compte et garde le coupon."""
    page = ouvrir()
    _remplir_coupon(page)
    page.click("#place")
    page.wait_for_timeout(400)
    assert page.evaluate("document.getElementById('authModal').classList.contains('open')")
    assert page.evaluate("ui.slip.length") == 1, "le coupon doit être gardé"
    assert page.evaluate("state.bets.length") == 0
    assert page.erreurs == []


def test_pari_avec_compte(ouvrir):
    page = ouvrir(connecte=True)
    page.evaluate("try{closePop()}catch(e){}")
    avant = page.evaluate("state.coins")
    _remplir_coupon(page)
    page.appels.clear()
    page.click("#place")
    page.wait_for_timeout(2000)  # l'appli regroupe les sauvegardes (envoi 1,2 s après le dernier changement)
    assert page.evaluate("state.bets.length") == 1, "le pari n'a pas été enregistré"
    assert page.evaluate("state.bets[0].stake") == 100
    assert page.evaluate("state.coins") == avant - 100, "la mise n'a pas été retirée du solde"
    assert "sauver" in page.appels, "le pari doit être envoyé au serveur"
    assert page.erreurs == []


def test_prono_express(ouvrir):
    page = ouvrir(chemin="index.html?express")
    page.wait_for_timeout(800)
    assert page.evaluate("!!document.getElementById('pxp')"), "Prono Express ne s'ouvre pas"
    assert page.evaluate("document.querySelectorAll('#pxp .px-card, #pxp [class*=card]').length") > 0, "aucune carte"
    assert page.erreurs == []


def test_anglais(ouvrir):
    page = ouvrir(langue="en")
    assert page.evaluate("document.documentElement.lang") == "en"
    assert "My bets" in page.evaluate("document.body.innerText"), "le menu n'est pas traduit"
    assert page.erreurs == []


def test_connexion_trop_de_tentatives(ouvrir):
    for langue, attendu in (("fr", "Trop de tentatives : réessaie dans 15 minutes."),
                            ("en", "Too many attempts: try again in 15 minutes.")):
        page = ouvrir(langue=langue, reponses={"connexion2": (429, {"message": "trop_de_tentatives"})})
        page.evaluate("openAuth();ui.authMode='login'")
        # l'appli place le curseur dans « Pseudo » 50 ms après l'ouverture : l'attendre, sinon le mot de passe peut y être tapé
        page.wait_for_function("(document.activeElement||{}).id==='fPseudo'", timeout=5000)
        page.fill("#fPseudo", "quelquun")
        page.fill("#fMdp", "x123456")
        for _ in range(2):  # un second essai si la page était encore occupée (machine de test chargée)
            page.evaluate("document.getElementById('authForm').requestSubmit()")
            try:
                page.wait_for_function("t=>document.getElementById('authErr').textContent===t", arg=attendu, timeout=5000)
                break
            except Exception:
                pass
        assert page.inner_text("#authErr") == attendu, (page.erreurs, page.appels[-5:])


BANNI_FR = "Ce compte est suspendu. Si c'est une erreur, écris-nous depuis la page Contact."
BANNI_EN = "This account is suspended. If this is a mistake, write to us from the Contact page."


def test_connexion_compte_suspendu(ouvrir):
    """Faux parrainage : le serveur répond 403 « banni », l'appli l'explique (français et anglais)."""
    for langue, attendu in (("fr", BANNI_FR), ("en", BANNI_EN)):
        page = ouvrir(langue=langue, reponses={"connexion2": (403, {"message": "banni", "code": "banni"})})
        page.evaluate("openAuth();ui.authMode='login'")
        # l'appli place le curseur dans « Pseudo » 50 ms après l'ouverture : l'attendre, sinon le mot de passe peut y être tapé
        page.wait_for_function("(document.activeElement||{}).id==='fPseudo'", timeout=5000)
        page.fill("#fPseudo", "faux_compte")
        page.fill("#fMdp", "x123456")
        for _ in range(3):
            page.evaluate("document.getElementById('authForm').requestSubmit()")
            try:
                page.wait_for_function("t=>document.getElementById('authErr').textContent===t", arg=attendu, timeout=8000)
                break
            except Exception:
                pass
        assert page.inner_text("#authErr") == attendu, (page.erreurs, page.appels[-5:])


def test_compte_suspendu_pendant_la_partie(ouvrir):
    """Compte suspendu pendant qu'il joue : la session se ferme et le message s'affiche."""
    page = ouvrir(connecte=True, reponses={"sauver": (400, {"message": "banni"})})
    page.evaluate("synced=true;pushRemote()")
    page.wait_for_function("!session", timeout=5000)
    page.wait_for_function("t=>(document.getElementById('authErr')||{}).textContent===t", arg=BANNI_FR, timeout=5000)
    assert page.evaluate("session===null")
    assert page.erreurs == []


def test_tableau_admin_parrainages_sans_bonus(ouvrir):
    """Tableau de bord : parrainages sans bonus (même connexion internet) et « Accorder le bonus » en 2 appuis."""
    refus = [{"le": "2026-12-27T15:00:00Z", "moment": "inscription", "filleul": "cousin_karim", "parrain": "vrai_joueur"}]
    t = dict(T_ADMIN, fraudes={"n7": 1, "bannis": []})
    page = ouvrir(connecte=True, reponses={"admin_stats": (200, S_ADMIN), "admin_tableau": (200, t),
                                           "admin_parrainages_refuses": (200, refus),
                                           "admin_parrainage_accorder": (200, {"ok": True, "pseudo": "cousin_karim"})})
    page.evaluate("try{closePop()}catch(e){};openStats()")
    page.wait_for_selector("[data-accorder]")
    txt = page.inner_text("#stL")
    assert "Parrainages sans bonus" in txt and "cousin_karim" in txt and "vrai_joueur" in txt and "à l'inscription" in txt
    assert "suspendu" not in txt.lower()
    page.click("[data-accorder]")
    assert page.inner_text("[data-accorder]") == "Confirmer"
    assert "admin_parrainage_accorder" not in page.appels, "le premier appui doit seulement demander confirmation"
    page.click("[data-accorder]")
    page.wait_for_function("!document.querySelector('[data-accorder]')", timeout=5000)
    assert "admin_parrainage_accorder" in page.appels
    assert page.erreurs == []


def test_inscription_parrainage_sans_bonus(ouvrir):
    """Même connexion que le parrain : le compte est créé et le joueur est prévenu qu'il n'a pas de bonus."""
    page = ouvrir()
    page.evaluate("""() => { try { closePop() } catch (e) {}
        startSession({token: '00000000-0000-4000-8000-000000000001', pseudo: 'cousin_karim', etat: null, parrainage_refuse: true}) }""")
    page.wait_for_function("() => /Pas de bonus de parrainage/.test(document.getElementById('toast').textContent)", timeout=6000)
    assert page.evaluate("session && session.pseudo") == "cousin_karim"
    assert page.erreurs == []


def test_sauvegarde_corrigee_par_le_serveur(ouvrir):
    page = ouvrir(connecte=True, reponses={"sauver": (200, {"earned": 5, "week": 5, "month": 5})})
    page.evaluate("state.stats.earned=999999;state.week={id:'x',earned:999999};state.month={id:'y',earned:999999};synced=true;pushRemote()")
    page.wait_for_timeout(600)
    assert page.evaluate("[state.stats.earned,state.week.earned,state.month.earned]") == [5, 5, 5]


def test_mise_trop_haute_recharge_le_compte(ouvrir):
    page = ouvrir(connecte=True, reponses={"sauver": (400, {"message": "mise_trop_haute"})})
    page.appels.clear()
    page.evaluate("synced=true;pushRemote()")
    page.wait_for_timeout(800)
    assert "charger" in page.appels, "l'appli doit recharger le compte depuis le serveur"


def test_tableau_de_bord_admin(ouvrir):
    page = ouvrir(connecte=True, reponses={"admin_stats": (200, S_ADMIN), "admin_tableau": (200, T_ADMIN)})
    page.evaluate("try{closePop()}catch(e){};openStats()")
    page.wait_for_timeout(1000)
    txt = page.inner_text("#stL")
    assert "Entonnoir" in txt and "Santé du serveur" in txt
    assert "2 paris encore en attente" in txt
    assert "résultat faux" in txt, "la raison anti-triche doit être traduite en clair"
    assert page.evaluate("document.querySelectorAll('#stL .st-s').length") == 5
    assert page.erreurs == []


def test_tableau_de_bord_refuse_un_non_admin(ouvrir):
    page = ouvrir(connecte=True, reponses={"admin_stats": (400, {"message": "pas_admin"}),
                                           "admin_tableau": (400, {"message": "pas_admin"})})
    page.evaluate("try{closePop()}catch(e){};openStats()")
    page.wait_for_timeout(800)
    assert "administrateur" in page.inner_text("#stL")


def test_page_api(site, navigateur):
    """La page de documentation de l'API s'affiche et la recherche filtre les fonctions."""
    c = navigateur.new_context(viewport={"width": 390, "height": 844})
    p = c.new_page()
    err = []
    p.on("pageerror", lambda e: err.append(str(e)))
    p.route("**/*", lambda r: r.continue_() if r.request.url.startswith(site) else r.abort())
    p.goto(site + "/api.html")
    total = p.evaluate("document.querySelectorAll('.fn').length")
    assert total > 100
    p.fill("#q", "classement")
    vis = p.evaluate("[...document.querySelectorAll('.fn')].filter(a=>a.style.display!=='none').length")
    assert 0 < vis < total
    assert err == []
    c.close()


def test_limite_du_jour_tient_compte_du_cashout(ouvrir):
    """Un pari encaissé ne compte que pour ce qu'il a coûté dans la limite de mises du jour."""
    page = ouvrir()
    n = page.evaluate("""() => { const t = Date.now();
        state.bets = [{id: 'c1', status: 'cash', stake: 20000, payout: 18000, placedAt: t, sels: []},
                      {id: 'c2', status: 'cash', stake: 20000, payout: 25000, placedAt: t, sels: []},
                      {id: 'p1', status: 'pending', stake: 20000, placedAt: t, sels: []}];
        return stakedToday() }""")
    assert n == 2000 + 0 + 20000


def test_cashout_toujours_en_pieces(ouvrir):
    """Un pari payé en diamants, encaissé avant la fin, rapporte des pièces (pas des diamants)."""
    page = ouvrir()
    r = page.evaluate("""() => { try { closePop() } catch (e) {}
        state.bets.push({id: 'cx1', status: 'pending', stake: 20000, odds: 2, pay: 'd', sels: [], placedAt: Date.now()});
        const c0 = state.coins, d0 = state.diamonds;
        cashValue = () => 16000;   // valeur d'encaissement fixe pour l'essai
        doCash('cx1');
        const b = state.bets.find(x => x.id === 'cx1');
        return {coins: state.coins - c0, dia: state.diamonds - d0, st: b.status, cur: b.cashCur} }""")
    assert r == {"coins": 16000, "dia": 0, "st": "cash", "cur": "c"}, r
