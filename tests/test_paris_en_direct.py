"""Suivi en direct de ses paris sur l'accueil (bloc « Mes paris en cours »)."""
import json

# Prépare dans la page : un match du programme commencé il y a 30 min (pari dessus), un match à venir (pari dessus).
PREPARER = """()=>{
  const all=Object.values(FIX).flat().filter(m=>m.sp==='foot'&&m.e&&!m.s&&m.o&&m.o.length===3);
  const A=all[0],B=all[1];
  A.ko=Date.now()-30*60e3;delete A.s;
  const sel=(m,opt,odds,pick)=>({matchId:m.id,mk:'1x2',opt,odds,sp:m.sp,match:m.home+' – '+m.away,market:'Résultat du match',pick,comp:m.flag+' '+m.comp,ko:m.ko});
  state.bets=[
    {id:'t1',type:'Simple',status:'pending',stake:1000,odds:2,placedAt:Date.now()-40*60e3,sels:[sel(A,'1',2,A.home)]},
    {id:'t2',type:'Simple',status:'pending',stake:500,odds:3,placedAt:Date.now(),sels:[sel(B,'2',3,B.away)]}];
  return {e:A.e,home:A.home,away:A.away,lg:A.comp}}"""


def ligne_direct(info, score, clk="67'"):
    return [{"id": info["e"], "sp": "foot", "lp": "soccer/all", "lg": info["lg"], "h": info["home"], "a": info["away"],
             "t": "2026-12-24T18:00:00+00:00", "st": "in", "per": 2, "clk": clk, "det": clk, "s": score,
             "ls": None, "win": 0, "bo": 0, "o": None, "fin": 0, "chg": None, "buts": [], "chgs": []}]


def test_bloc_mes_paris_en_direct(ouvrir):
    etat = {"score": [2, 1]}
    reponses = {}
    page = ouvrir(connecte=True, reponses=reponses)
    page.evaluate("try{closePop()}catch(e){}")
    info = page.evaluate(PREPARER)
    reponses["live_res"] = lambda r: (200, ligne_direct(info, etat["score"]))
    page.evaluate("liveLoad().then(()=>renderView())")
    page.wait_for_timeout(1200)
    assert page.evaluate("!!document.getElementById('myLive')"), "le bloc « Mes paris en cours » n'apparaît pas"
    cartes = page.evaluate("[...document.querySelectorAll('#myLive .ml-c')].map(c=>c.innerText.replace(/\\s+/g,' '))")
    assert len(cartes) == 2
    hauteurs = page.evaluate("[...document.querySelectorAll('#myLive .ml-c')].map(c=>c.getBoundingClientRect().height)")
    assert min(hauteurs) > 80, f"une carte est écrasée : {hauteurs}"  # (une classe en commun avec un autre style l'avait réduite à 28 px)
    assert "2 – 1" in cartes[0] and "67'" in cartes[0], cartes[0]  # le match en direct passe en premier, avec score et minute
    assert "Gagnant pour l'instant" in cartes[0]
    assert "Début" in cartes[1] or "/" in cartes[1], cartes[1]  # le match à venir montre son heure
    assert "1 en direct" in page.inner_text("#myLive .ml-h")
    # le score change : la carte se met à jour sans recharger la page
    etat["score"] = [2, 3]
    page.evaluate("liveLast=0;liveLoad()")
    page.wait_for_timeout(1000)
    c0 = page.evaluate("document.querySelector('#myLive .ml-c').innerText.replace(/\\s+/g,' ')")
    assert "2 – 3" in c0 and "Perdant pour l'instant" in c0, c0
    # « Tout voir » ouvre Mes paris, avec le score en direct sur la ligne
    page.click("#myLive .ml-h button")
    page.wait_for_timeout(500)
    assert page.evaluate("ui.tab") == "paris"
    assert "2-3" in page.inner_text("#view") and "Perdant pour l'instant" in page.inner_text("#view")
    assert page.erreurs == []


def test_pas_de_bloc_sans_pari(ouvrir):
    page = ouvrir(connecte=True)
    page.evaluate("try{closePop()}catch(e){};state.bets=[];renderView()")
    page.wait_for_timeout(300)
    assert not page.evaluate("!!document.getElementById('myLive')")
