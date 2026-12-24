"""Statistiques avancées du joueur (onglet Mes paris > Mes stats)."""

# 12 paris réglés connus : 6 de foot en « Résultat » (5 gagnés), 6 de basket en « Plus / moins » (1 gagné), cotes 2,00.
PARIS = """()=>{const now=Date.now(),B=[];
  for(let i=0;i<6;i++)B.push({id:'f'+i,type:'Simple',status:i<5?'won':'lost',stake:100,odds:2,payout:i<5?200:0,placedAt:now-864e5*(i+1),settledAt:now-864e5*(i+1)+7e6,
    sels:[{matchId:'x',mk:'1x2',opt:'1',odds:2,sp:'foot',match:'A – B',market:'Résultat du match',pick:'A'}]});
  for(let i=0;i<6;i++)B.push({id:'b'+i,type:'Simple',status:i<1?'won':'lost',pay:'c',stake:50,odds:2,payout:i<1?100:0,placedAt:now-864e5*(i+10),settledAt:now-864e5*(i+10)+7e6,
    sels:[{matchId:'y',mk:'tot',opt:'plus',odds:2,sp:'basket',match:'C – D',market:'Total',pick:'Plus'}]});
  B.push({id:'v',type:'Simple',status:'void',stake:100,odds:3,payout:100,placedAt:now,sels:[{matchId:'z',mk:'1x2',opt:'1',odds:3,sp:'foot'}]});
  B.push({id:'old',type:'Simple',status:'won',stake:100,odds:4,payout:400,placedAt:now-864e5*60,sels:[{matchId:'w',mk:'1x2',opt:'1',odds:4,sp:'foot'}]});
  state.bets=B;ui.tab='paris';ui.betFilter='stats';ui.bsPer='all';renderHeader();renderView()}"""


def test_statistiques_justes(ouvrir):
    page = ouvrir(connecte=True)
    page.evaluate("try{closePop()}catch(e){}")
    page.evaluate(PARIS)
    page.wait_for_timeout(300)
    txt = page.evaluate("document.getElementById('view').innerText.replace(/\\s+/g,' ')")
    # 13 paris gagnés/perdus (le pari annulé ne compte pas) : 7 gagnés
    assert "54 %" in txt and "7 gagnés sur 13" in txt, txt[:600]
    # bilan en diamants : foot 6 paris (+500 -100... ) + vieux pari (+300) ; bilan en pièces : 1 gagné (+50) 5 perdus (-250)
    assert "+700" in txt, "bilan en diamants attendu : +700"
    assert "-200" in txt or "−200" in txt, "bilan en pièces attendu : -200"
    assert "Ton point fort" in txt and "Résultat / vainqueur" in txt
    assert "À travailler" in txt and "Plus / moins" in txt
    assert "Par sport" in txt and "Par cote" in txt
    assert page.erreurs == []


def test_periode_30_jours(ouvrir):
    page = ouvrir(connecte=True)
    page.evaluate("try{closePop()}catch(e){}")
    page.evaluate(PARIS)
    page.click("[data-bsper='30']")
    page.wait_for_timeout(300)
    txt = page.evaluate("document.getElementById('view').innerText.replace(/\\s+/g,' ')")
    assert "6 gagnés sur 12" in txt, "le pari d'il y a 60 jours ne doit plus compter"


def test_aucun_pari(ouvrir):
    page = ouvrir(connecte=True)
    page.evaluate("try{closePop()}catch(e){};state.bets=[];ui.tab='paris';ui.betFilter='stats';renderHeader();renderView()")
    page.wait_for_timeout(300)
    assert "apparaîtront dès ton premier pari réglé" in page.inner_text("#view")
    assert page.erreurs == []
