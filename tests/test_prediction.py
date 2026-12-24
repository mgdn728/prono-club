"""Prédiction PronoClub et modèle de cotes recalé sur les vrais résultats."""


def test_probabilites_coherentes(ouvrir):
    page = ouvrir()
    r = page.evaluate("""()=>{const m=Object.values(FIX).flat().find(m=>m.sp==='foot'&&m.o&&m.o.length===3&&m.tl);
      const P=predOf(m),inv=m.o.map(x=>1/x),s=inv.reduce((a,b)=>a+b,0);
      return {somme:P.q.reduce((a,b)=>a+b,0),ecart:Math.max(...P.q.map((x,i)=>Math.abs(x-inv[i]/s))),over:P.over,btts:P.btts,score:P.score}}""")
    assert abs(r["somme"] - 1) < 1e-9
    assert r["ecart"] < 1e-9, "les probabilités 1/N/2 doivent être les cotes sans la marge"
    assert 0 < r["over"] < 1 and 0 < r["btts"] < 1
    assert isinstance(r["score"], list) and len(r["score"]) == 2


def test_modele_buts_utilise_la_ligne(ouvrir):
    """Avec une ligne de 3,5 buts, le nouveau calcul attend plus de buts que l'ancien (qui sous-estimait de 11 points)
    et garde les mêmes chances de victoire que les cotes."""
    page = ouvrir()
    r = page.evaluate("""()=>{const o=[1.43,4.8,6.5],T=GOALS_A+GOALS_B*3.5,n=fitGoalsT(o,T),a=fitGoals(o);
      const over=l=>{let p=0;for(let i=0;i<15;i++)for(let j=0;j<15;j++)if(i+j>2)p+=pois(i,l[0])*pois(j,l[1]);return p};
      let p1=0;for(let i=0;i<15;i++)for(let j=0;j<i;j++)p1+=pois(i,n[0])*pois(j,n[1]);
      const inv=o.map(x=>1/x),q1=inv[0]/(inv[0]+inv[1]+inv[2]);
      return {nouveau:over(n),ancien:over(a),p1,q1,total:n[0]+n[1]}}""")
    assert r["nouveau"] > r["ancien"] + 0.05
    assert abs(r["p1"] - r["q1"]) < 0.02
    assert abs(r["total"] - (1.14 + 0.70 * 3.5)) < 0.01


def test_rugby_moyenne_reelle(ouvrir):
    """Sans ligne des bookmakers (46 par défaut), les cotes des totaux se calculent sur la vraie moyenne (53,5)
    mais les lignes proposées ne changent pas (les paris en cours restent réglables)."""
    page = ouvrir()
    r = page.evaluate("""()=>{FIX['2099-01-01']=[];build('2099-01-01',[{id:'r1',sp:'rugby',c:'Top 14',h:'A',a:'B',t:'2099-01-01T15:00:00Z',o:[1.8,20,2.1],tl:46}]);
      const m=FIX['2099-01-01'][0];const k=marketsOf(m).map(x=>x.key).filter(x=>x.startsWith('tp'));
      return {cles:k,plus46:oddsOf(m,'tp460','plus'),moins46:oddsOf(m,'tp460','moins')}}""")
    assert "tp460" in r["cles"], r["cles"]
    assert r["plus46"] < r["moins46"], "avec une moyenne réelle de 53,5 points, « plus de 46 » doit être le plus probable"
    assert page.erreurs == []


def test_fiche_affiche_la_prediction(ouvrir):
    page = ouvrir()
    page.evaluate("document.querySelector('#view .mc [data-fiche]').click()")
    page.wait_for_timeout(1500)
    assert page.evaluate("!!document.getElementById('fm-pred')"), "la section Prédiction n'apparaît pas dans la fiche"
    txt = page.inner_text("#fm-pred")
    assert txt.count("%") >= 2 and "Vérifié sur 947 matchs réels" in txt
    assert page.erreurs == []


def test_prediction_en_anglais(ouvrir):
    page = ouvrir(langue="en")
    page.evaluate("document.querySelector('#view .mc [data-fiche]').click()")
    page.wait_for_timeout(1500)
    txt = page.inner_text("#fm-pred")
    assert "PronoClub prediction" in txt and "Checked on" in txt, txt[:300]
