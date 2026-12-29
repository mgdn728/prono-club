"""PronoClub 4.0 : navigation, tableau de bord, animations. Rien d'inventé à l'écran, rien d'inaccessible."""
import time

FERME = "try{closePop()}catch(e){};PCv4.menu(false)"


def en_direct(score):
    m = int(time.time() * 1000)
    return {"now": m, "ev": [{"id": "901", "sp": "foot", "lp": "soccer/fra.1", "lg": "Ligue 1", "h": "Paris Saint-Germain",
                              "a": "Olympique Lyonnais", "s": score, "clk": "67'", "det": "67'", "st": "in", "t": m - 3600000,
                              "ls": None, "maj": m, "bo": 3, "o": None}]}


def test_menu_du_telephone_mene_partout(ouvrir):
    page = ouvrir(connecte=True)
    page.evaluate(FERME)
    page.click("#bnMenu")
    page.wait_for_selector("#v4Menu.open")
    n = page.locator("#v4Menu .vm-g button").count()
    assert n >= 12
    pages = {"boutique": "boutique", "prog": "prog", "club": "club", "surv": "surv", "regles": "regles"}
    for tab, attendu in pages.items():
        page.evaluate(FERME + ";PCv4.menu(true)")
        page.evaluate(f"document.querySelector('#v4Menu [data-tab={tab}]:not([data-social])').click()")
        page.wait_for_timeout(250)
        assert page.evaluate("ui.tab") == attendu
        assert not page.evaluate("document.querySelector('#v4Menu').classList.contains('open')")
        assert len(page.inner_text("#view")) > 40
    for social in ("board", "amis", "ligues"):
        page.evaluate(FERME + f";PCv4.menu(true);document.querySelector('#v4Menu [data-social={social}]').click()")
        page.wait_for_timeout(250)
        assert page.evaluate("[ui.tab,ui.social]") == ["chat", social]
    assert page.erreurs == []


def test_barre_laterale_ordinateur(ouvrir):
    page = ouvrir(connecte=True)
    page.set_viewport_size({"width": 1366, "height": 800})
    page.evaluate(FERME)
    for sel, tab in (("#nav [data-tab=paris]", "paris"), ("#nav [data-tab=bj]", "bj"), ("#nav2 [data-nv=board]", "chat"), ("#nav2 [data-nv=prog]", "prog")):
        page.click(sel)
        page.wait_for_timeout(300)
        assert page.evaluate("ui.tab") == tab
        actifs = page.evaluate("[...document.querySelectorAll('.side-n button.on')].length")
        assert actifs == 1, (sel, actifs)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert page.erreurs == []


def test_nexus_sans_premium_montre_les_offres(ouvrir):
    page = ouvrir(connecte=True)
    page.evaluate(FERME + ";state.premiumUntil=0;PCv4.menu(true);document.querySelector('#v4Menu [data-v4=nexus]').click()")
    page.wait_for_timeout(500)
    assert "Premium" in page.inner_text(".popbox")
    assert page.erreurs == []


def test_tableau_de_bord_affiche_les_vrais_chiffres(ouvrir):
    page = ouvrir(connecte=True)
    page.evaluate("state.coins=31234;state.diamonds=4321;state.stats={won:3,lost:1,earned:900,best:2.5};renderAll()")
    page.wait_for_timeout(1800)
    chiffres = "".join(c for c in page.inner_text("#dash4 .d4-carte") if c.isdigit())
    assert "31234" in chiffres and "4321" in chiffres
    st = " ".join(page.inner_text("#dash4 .d4-st").split())
    assert "75 %" in st and "3 gagnés sur 4" in st and "2,50" in st, st
    assert page.erreurs == []


def test_visiteur_sans_tableau_de_bord(ouvrir):
    page = ouvrir()
    assert page.inner_text("#dash4").strip() == ""
    assert "Créer mon compte gratuit" in page.inner_text("#heroC")
    page.evaluate("document.querySelector('#heroC [data-auth]').click()")
    page.wait_for_selector("#authForm")
    assert page.erreurs == []


def test_la_page_nest_pas_redessinee_pour_rien(ouvrir):
    """Les décorations de la 4.0 ne doivent pas obliger l'appli à tout redessiner toutes les 20 secondes."""
    page = ouvrir(connecte=True)
    page.evaluate("ui.tab='regles';renderHeader();renderView()")
    page.wait_for_timeout(2500)
    page.evaluate("document.querySelector('#view').firstElementChild.__temoin=1;_vMO.takeRecords();renderView()")
    assert page.evaluate("document.querySelector('#view').firstElementChild.__temoin") == 1


def test_but_annonce_seulement_si_le_score_change(ouvrir):
    direct = {"live_liste": (200, en_direct([0, 0]))}
    page = ouvrir(connecte=True, reponses=direct)
    page.evaluate(FERME + ";ui.tab='live';renderHeader();renderView()")
    page.wait_for_selector("#view .mc", timeout=9000)
    compte = "window.__buts=0;new MutationObserver(L=>L.forEach(m=>m.addedNodes.forEach(n=>{if(n.className==='v4-but'){window.__buts++;window.__txt=n.textContent}}))).observe(document.body,{childList:true})"
    page.evaluate(compte)
    page.evaluate("renderHeader();renderView()")
    page.wait_for_timeout(400)
    assert page.evaluate("window.__buts") == 0
    direct["live_liste"] = (200, en_direct([1, 0]))
    page.evaluate("liveLoad(true)")
    page.wait_for_function("window.__buts===1", timeout=12000)
    assert "Paris" in page.evaluate("window.__txt") and "1 – 0" in page.evaluate("window.__txt")
    # un score corrigé à la baisse n'est pas un but
    direct["live_liste"] = (200, en_direct([0, 0]))
    page.evaluate("liveLoad(true)")
    page.wait_for_timeout(1500)
    assert page.evaluate("window.__buts") == 1
    assert page.erreurs == []


def test_ticket_reprend_la_mise_reelle(ouvrir):
    page = ouvrir(connecte=True)
    page.evaluate(FERME + ";document.querySelectorAll('#view .mc .odd')[0].click()")
    page.wait_for_timeout(300)
    page.evaluate("for(const k in ui.stakes)ui.stakes[k]=700;ui.slip.forEach(s=>ui.stakes[selKey(s)]=700);placeBetsNow()")
    page.wait_for_selector(".tk")
    b = page.evaluate("(b=>[b.stake,nf(b.stake*b.odds)])(state.bets[state.bets.length-1])")
    assert b[0] == 700
    pied = page.inner_text(".tk-f")
    assert "700" in pied and b[1] in pied
    assert page.erreurs == []


def test_retour_visuel_gagne_et_perdu(ouvrir):
    page = ouvrir(connecte=True)
    page.evaluate(FERME)
    page.evaluate("PCv4.resultat([{status:'lost',payout:0,sels:[{match:'Lens – Nice'}]}])")
    assert "Prono perdu" in page.inner_text("#v4Res") and "Lens – Nice" in page.inner_text("#v4Res")
    page.evaluate("PCv4.resultat([{status:'won',payout:1500,sels:[{match:'Lens – Nice'}]}])")
    t = page.inner_text("#v4Res")
    assert "Prono gagné" in t and "500" in t
    assert page.locator("#v4Res").count() == 1


def test_places_gagnees_depuis_la_derniere_visite(ouvrir):
    page = ouvrir(connecte=True, init="localStorage.setItem('pc_rg_week',JSON.stringify({d:'2026-01-01',r:{Lucas:2,'Inès':1,Karim:3}}))")
    page.evaluate(FERME + ";ui.boards.week=[['Lucas',900],['Inès',800],['Karim',700]].map(x=>({pseudo:x[0],deco:{},hebdo:x[1],diamants:x[1],gagnes:3}));ui.tab='chat';ui.social='board';ui.boardMode='week';renderHeader();renderView()")
    page.wait_for_timeout(300)
    d = page.evaluate("Object.fromEntries([...document.querySelectorAll('.board .brow')].map(e=>[e.dataset.prof,(e.querySelector('.rg-d')||{}).textContent||'']))")
    assert d == {"Lucas": "▲1", "Inès": "▼1", "Karim": ""}


def test_mouvement_reduit_sans_3d_ni_gsap(ouvrir):
    page = ouvrir(connecte=True, init="const mm=window.matchMedia.bind(window);window.matchMedia=q=>/reduced-motion/.test(q)?{matches:true,media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm(q)")
    assert page.evaluate("PCv4.niveau()") == 0
    assert page.evaluate("typeof window.gsap") == "undefined"
    assert page.locator("#heroB canvas").count() == 0
    assert page.locator("#heroB img").is_visible()
    page.evaluate("document.querySelectorAll('[data-tab=paris]')[0].click()")
    page.wait_for_timeout(200)
    assert page.evaluate("document.querySelector('#view').getAnimations({subtree:true}).filter(a=>!(a instanceof CSSAnimation)&&!(a instanceof CSSTransition)).length") == 0
    assert page.erreurs == []


def test_anglais_accueil(ouvrir):
    page = ouvrir(connecte=True, langue="en")
    page.wait_for_timeout(500)
    t = page.inner_text("#dash4") + page.inner_text("#v4Hero")
    for fr in ("Derniers pronos", "Événements", "À suivre", "Voir les matchs", "Meilleure cote"):
        assert fr not in t
    assert "Latest picks" in t and "See the matches" in t


def test_reglement_reel_annonce_une_seule_fois(ouvrir):
    page = ouvrir(connecte=True)
    r = page.evaluate("""() => {
      try{closePop()}catch(e){}
      const dits=[],t0=toast;window.toast=toast=m=>{dits.push(String(m));t0(m)};
      const M=visibleMatches().filter(m=>status(m)==='avenir'&&m.sp==='foot').slice(0,2),d0=state.diamonds;
      state.bets=M.map((m,i)=>{const k=marketsOf(m)[0],o=k.opts(m)[0];return{id:'t'+i,type:'Simple',status:'pending',stake:100,odds:2,placedAt:Date.now()-9e6,sels:[{matchId:m.id,mk:k.key,opt:o.id,odds:2,sp:m.sp,match:m.home+' – '+m.away,pick:o.label,ko:m.ko}]}});
      M.forEach((m,i)=>{m.ko=Date.now()-3*36e5;m.s=i?[0,2]:[2,0]});
      settle();
      return {st:state.bets.map(b=>b.status),gain:state.diamonds-d0,dits:dits.filter(x=>/Pari gagné/.test(x)).length,apres:toast.toString().length>0}}""")
    assert r["st"] == ["won", "lost"] and r["gain"] == 200 and r["dits"] == 0, r
    page.wait_for_selector("#v4Res")
    t = page.inner_text("#v4Res")
    assert "Prono gagné" in t and "+200" in t and "1 perdu" in t, t
    assert page.erreurs == []


def test_classement_se_charge_depuis_la_nouvelle_navigation(ouvrir):
    joueurs = [{"pseudo": p, "deco": {}, "hebdo": h, "diamants": h, "gagnes": 4} for p, h in (("Lucas", 900), ("Inès", 800), ("Yanis", 700), ("Karim", 600))]
    rep = {f: (200, joueurs) for f in ("classement", "classement_semaine", "classement_hebdo", "classement_reputation", "classement_saison")}
    for ordi in (False, True):
        page = ouvrir(connecte=True, reponses=rep)
        page.evaluate(FERME)
        if ordi:
            page.set_viewport_size({"width": 1366, "height": 800})
            page.click("#nav2 [data-nv=board]")
        else:
            page.click("#bnMenu")
            page.click("#v4Menu [data-social=board]")
        page.wait_for_function("ui.social==='board'")
        page.wait_for_timeout(800)
        # chargé dès l'arrivée, sans autre clic
        assert [e for e in page.appels if e.startswith("classement")], page.appels
        page.evaluate("document.querySelector('[data-bmode=week]').click()")
        page.wait_for_selector(".board .brow", timeout=6000)
        assert page.locator(".board .brow").count() >= 3
        assert page.erreurs == []


def test_logo_ramene_a_laccueil(ouvrir):
    page = ouvrir(connecte=True)
    page.set_viewport_size({"width": 1366, "height": 800})
    page.evaluate(FERME)
    for geste in (lambda: page.click(".side-b"), lambda: page.press(".side-b", "Enter")):
        page.evaluate("ui.tab='regles';renderHeader();renderView()")
        geste()
        page.wait_for_function("ui.tab==='matchs'", timeout=4000)
    assert page.erreurs == []


def test_aucun_faux_bouton(ouvrir):
    """L'appli n'écoute que les <button> et <label> : un data-tab, data-auth… posé ailleurs ne ferait rien."""
    page = ouvrir(connecte=True)
    page.evaluate(FERME)
    faux = "[...document.querySelectorAll('[data-tab],[data-social],[data-auth],[data-popclose],[data-bmode],[data-express]')].filter(e=>e!==document.documentElement&&!e.closest('button,label')).map(e=>e.outerHTML.slice(0,110))"
    for tab in ("matchs", "live", "paris", "boutique", "bj", "prog", "club", "surv", "regles"):
        page.evaluate(f"ui.tab='{tab}';renderHeader();renderView()")
        page.wait_for_timeout(150)
        assert page.evaluate(faux) == [], tab
    for s in ("chat", "fil", "experts", "board", "amis", "ligues"):
        page.evaluate(f"ui.tab='chat';ui.social='{s}';renderHeader();renderView()")
        page.wait_for_timeout(150)
        assert page.evaluate(faux) == [], s
    page.evaluate("PCv4.menu(true)")
    assert page.evaluate(faux) == []


def test_classement_niveau_xp_reussite(ouvrir):
    """Niveau, XP et réussite viennent du serveur ; s'ils manquent, on garde l'ancien texte sans rien inventer."""
    B = ("ui.boards.week=[['Lucas',900,46,{xp:1240,perdus:31}],['Inès',800,1,{xp:0,perdus:2}],['Yanis',700,12,{}],['Karim',600,0,{xp:99,perdus:0}]]"
         ".map(x=>({pseudo:x[0],hebdo:x[1],diamants:x[1],gagnes:x[2],deco:x[3]}));ui.tab='chat';ui.social='board';ui.boardMode='week';renderHeader();renderView()")
    lire = "Object.fromEntries([...document.querySelectorAll('.board .brow')].map(e=>[e.dataset.prof,[...e.querySelectorAll('.wn > small')].map(s=>s.textContent.replace(/\\s/g,' '))]))"
    page = ouvrir(connecte=True)
    page.evaluate(FERME + ";" + B)
    d = page.evaluate(lire)
    niveau = page.evaluate("lvInfo(1240).L")
    assert d["Lucas"] == [f"Niv. {niveau} · 1 240 XP", "60 % de réussite · 46 gagnés sur 77"], d
    assert d["Inès"] == ["Niv. 1 · 0 XP", "33 % de réussite · 1 gagné sur 3"], d
    assert d["Yanis"] == ["12 paris gagnés"], d
    assert d["Karim"] == ["Niv. 1 · 99 XP", "0 paris gagnés"], d
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert page.erreurs == []
    page = ouvrir(connecte=True, langue="en")
    page.evaluate(FERME + ";" + B)
    page.wait_for_timeout(400)
    d = page.evaluate(lire)
    assert d["Lucas"][0].startswith(f"Lv. {niveau} · ") and d["Lucas"][1] == "60% win rate · 46 won out of 77", d
