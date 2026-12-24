/* Fausse fonction « nexus » pour les tests : même format que supabase/functions/nexus/service.js, tout en mémoire.
   window.NX règle son comportement ; window.NXA garde les demandes reçues. */
(function(){
  const vrai=window.fetch.bind(window),enc=new TextEncoder(),nap=ms=>new Promise(r=>setTimeout(r,ms));
  window.NX={mode:'ok',lent:15,n:0};window.NXA=[];
  const convs={},souv={actif:true,souvenirs:[{id:1,texte:'Suit le Paris Saint-Germain',motif:'Équipe favorite'}]};let num=100,arret=false;
  const json=(o,s)=>new Response(JSON.stringify(o),{status:s||200,headers:{'Content-Type':'application/json'}});
  const REP='📊 **Données réelles**\n- Paris reçoit Lens à 21 h, cote **1,45**\n- Forme : V V N V V\n\n🔮 **Estimations**\nVictoire de Paris : 66 %. <img src=x onerror="window.PIRATE=1"> Voir [L\'Équipe](https://www.lequipe.fr/a) et [piège](javascript:window.PIRATE=1).';
  window.fetch=async function(u,o){
    if(!String(u).includes('/functions/v1/nexus'))return vrai(u,o);
    const b=JSON.parse(o.body);window.NXA.push(b);await nap(5);
    if(!b.action)return json({text:'## Forme et contexte\nParis est en forme.\n## Points clés\n- Un\n- Deux\n## Scénario probable\n2-1\n## Verdict\nParis gagne, confiance 7/10.',restant:28,sources:[{url:'https://www.lequipe.fr/a',titre:'L\'Équipe'}]});
    if(b.action==='liste')return json({conversations:Object.values(convs).map(c=>({id:c.id,titre:c.titre,match:c.match,maj:c.maj})).reverse()});
    if(b.action==='ouvrir'){const c=convs[b.conv];return c?json(c):json({error:'Cette conversation n\'existe plus.',code:'introuvable'},404)}
    if(b.action==='supprimer'){if(b.conv)delete convs[b.conv];else for(const k in convs)delete convs[k];return json({ok:true})}
    if(b.action==='arreter'){arret=true;return json({ok:true})}
    if(b.action==='souvenirs')return json(JSON.parse(JSON.stringify(souv)));
    if(b.action==='oublier'){souv.souvenirs=b.id?souv.souvenirs.filter(x=>x.id!==b.id):[];return json({ok:true})}
    if(b.action==='memoire'){souv.actif=b.val;return json({ok:true})}
    if(NX.mode==='reseau')throw new TypeError('Failed to fetch');
    if(NX.mode==='quota')return json({error:'Tu as utilisé tes 30 questions du jour. Reviens demain !',restant:0,code:'quota'},429);
    arret=false;NX.n++;
    let c=convs[b.conv];if(!c){const id='11111111-1111-4111-8111-'+String(++num).padStart(12,'0');c=convs[id]={id,titre:b.texte.slice(0,70),match:b.match||null,messages:[]}}
    c.maj=new Date().toISOString();
    if(b.action==='refaire')while(c.messages.length&&c.messages[c.messages.length-1].role!=='user')c.messages.pop();else c.messages.push({id:++num,role:'user',texte:b.texte,meta:{},statut:'fini'});
    const rep={id:++num,role:'assistant',texte:'',meta:{},statut:'encours'};c.messages.push(rep);
    const mode=NX.mode;
    const flux=new ReadableStream({async start(k){
      const dit=e=>{try{k.enqueue(enc.encode(JSON.stringify(e)+'\n'))}catch(_){}};
      dit({t:'debut',conv:c.id,titre:c.titre,restant:30-NX.n,rep:rep.id});await nap(NX.lent);
      dit({t:'etape',libelle:'Consulte les matchs',detail:'Paris Saint-Germain'});await nap(NX.lent*4);
      const texte=(NX.n>1?'Réponse n° '+NX.n+'. ':'')+REP;let coupe=false;
      for(let i=0;i<texte.length&&!arret;i+=9){rep.texte+=texte.slice(i,i+9);if(!coupe)dit({t:'texte',d:texte.slice(i,i+9)});await nap(NX.lent);if(mode==='coupure'&&i>60&&!coupe){coupe=true;try{k.error(new TypeError('network error'))}catch(_){}}}
      if(mode==='panne'){rep.statut='erreur';rep.texte='';dit({t:'fin',restant:30,message:{...rep,erreur:'NEXUS est très demandé en ce moment. Réessaie dans quelques secondes : ta question n\'a pas été décomptée.'}});try{k.close()}catch(_){}return}
      rep.statut=arret?'arrete':'fini';rep.meta={etapes:[{nom:'chercher_matchs',libelle:'Consulte les matchs',detail:'Paris Saint-Germain',ok:true}],sources:[{url:'https://www.lequipe.fr/a',titre:'L\'Équipe'},{url:'javascript:window.PIRATE=1',titre:'piège'}]};
      dit({t:'fin',restant:30-NX.n,message:{...rep,suggestions:'<div class="container"><a class="chip" href="https://www.google.com/search?q=psg">psg lens</a></div><script>parent.PIRATE=1<\/script>'}});try{k.close()}catch(_){}
    }});
    return new Response(flux,{headers:{'Content-Type':'application/x-ndjson; charset=utf-8'}});
  };
})();
