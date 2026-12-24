// ===== SUA SEMANA (10/12/2026, pedido do Anderson) =====
// Relatório semanal que "mastiga" o desempenho e traz UMA decisão pronta para aprovar.
//  - Placar por disciplina, semana a semana (domingo a sábado), calculado do registro de
//    respostas. O registro é o mesmo antes e depois de qualquer mudança de regra, então a
//    trajetória não se perde; as semanas em que a regra mudou levam a marca ⚑.
//  - Assuntos: "parece resolvido, mas o histórico é fraco", pioraram, melhoraram, pedem
//    teoria (leeches) e nunca vistos com peso alto.
//  - Decisão da semana: uma por semana, de um cardápio que o próprio site sabe aplicar
//    (memória longa do erro, despausar matéria do programa, mais assuntos novos numa
//    disciplina, teoria da semana). Toda decisão aceita vira um evento ⚑ e pode ser desfeita.
//  - Leitura do estrategista: o Claude escreve um parágrafo só com os números calculados
//    aqui (uma chamada por semana, guardada; botão para refazer).
// Nada aqui altera o SM-2 nem apaga dado. Os ajustes ficam em localStorage.questia_ajustes.

const SEM_N=6;                       // semanas fechadas no placar
const SEM_MIN_ASSUNTO=6;             // respostas mínimas por período para comparar um assunto
const SEM_EVENTOS_FIXOS=[            // mudanças de regra publicadas antes deste relatório
  {dia:'2026-11-07',txt:'Perfil pré-edital SEFAZ'},
  {dia:'2026-11-13',txt:'Leech com 3 erros; acerto em inéditas no painel'},
  {dia:'2026-11-28',txt:'Balanceamento entre disciplinas; AFO no perfil; 2 irmãs por erro'},
  {dia:'2026-11-30',txt:'Nova distribuição: pesos novos, 1 irmã por erro, erro recente (10 últimas), cobertura de assuntos novos'},
  {dia:'2026-12-01',txt:'Piso diário por disciplina'},
  {dia:'2026-12-07',txt:'Pular (⏭) passa a trocar de disciplina'},
  {dia:'2026-12-09',txt:'Pesos SEFAZ: Tributário −30%; Constitucional e Administrativo sobem'},
  {dia:'2026-12-10',txt:'Relatório “Sua semana”'},
  {dia:'2026-12-14',txt:'Analista RFB: inéditas FGV primeiro'},
  {dia:'2026-12-19',txt:'Analista RFB pós-edital: pontos do edital nº 1/2026 (Módulo II peso 2), ZFM em linha própria, IBS fora'},
  {dia:'2026-12-23',txt:'Analista RFB: só o que está no edital entra na fila; o resto fica pausado pelo perfil'}
];

function semIni(d){const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-x.getDay());return x;}
function semId(d){return ymd(semIni(d||new Date()));}
function semFmt(dia){const p=dia.split('-');return p[2]+'/'+p[1];}
function semLer(k,pad){try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?pad:v;}catch(e){return pad;}}
function semGravar(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}

function semanaEvento(txt){
  const ev=semLer('questia_eventos',[]);ev.push({dia:today(),txt:String(txt).slice(0,200)});
  semGravar('questia_eventos',ev.slice(-200));
}
function semEventos(){return SEM_EVENTOS_FIXOS.concat(semLer('questia_eventos',[])).sort((a,b)=>a.dia<b.dia?-1:1);}
function semAjustes(){return ajustesQuestia();}
function semGravarAjustes(a){semGravar('questia_ajustes',a);}

// ---------- cálculo ----------
async function semanaCalcular(){
  const L=(await lerLog()).slice().sort((a,b)=>a.ts-b.ts);
  const porId=new Map(questions.map(q=>[q.id,q]));
  const iniAtual=semIni(new Date());
  const semanas=[];
  for(let i=SEM_N;i>=0;i--){
    const a=new Date(iniAtual);a.setDate(a.getDate()-7*i);
    const b=new Date(a);b.setDate(b.getDate()+7);
    semanas.push({ini:a.getTime(),fim:b.getTime(),id:ymd(a),atual:i===0});
  }
  const idxSem=ts=>{for(let i=0;i<semanas.length;i++)if(ts>=semanas[i].ini&&ts<semanas[i].fim)return i;return -1;};
  const okDe=x=>(x.acertouClique===true||x.acertouClique===false)?(x.acertouClique?1:0):((x.nota===null||x.nota===undefined)?null:(x.nota!==0?1:0));
  const nLog=new Map();L.forEach(x=>nLog.set(x.qid,(nLog.get(x.qid)||0)+1));
  const vistoQ=new Set();
  const somaPts=EDITAL.reduce((a,d)=>a+d.pts,0)||1;
  const disc=new Map();
  const novaLinha=()=>semanas.map(()=>({n:0,ok:0,nv:0,in:0,inOk:0}));
  EDITAL.forEach(d=>disc.set(d.n,{nome:d.n,pts:d.pts,fatia:d.pts/somaPts,man:!!d.man,sem:novaLinha(),ined:[],todas:[]}));
  const getD=n=>{if(!disc.has(n))disc.set(n,{nome:n,pts:0,fatia:0,man:true,sem:novaLinha(),ined:[],todas:[]});return disc.get(n);};
  const totSem=semanas.map(()=>0);
  const ass=new Map();
  const getA=(m,s,dn)=>{const k=m+'§'+s;if(!ass.has(k))ass.set(k,{k,materia:m,subtema:s,disc:dn,log:[]});return ass.get(k);};
  for(const x of L){
    const q=porId.get(x.qid);
    const m=((q?q.materia:x.materia)||'—').trim()||'—',s=((q?q.subtema:x.subtema)||'—').trim()||'—';
    const dn=disciplinaDaMateria(m,s),ok=okDe(x),i=idxSem(x.ts);
    let ined=false;
    if(!vistoQ.has(x.qid)){vistoQ.add(x.qid);const antes=q?Math.max(0,(q.acertos||0)+(q.erros||0)-nLog.get(x.qid)):0;ined=antes===0;}
    if(ok!==null){getA(m,s,dn).log.push({ok,ts:x.ts});const D=getD(dn);D.todas.push({ok,ts:x.ts});if(ined)D.ined.push({ok,ts:x.ts});}
    if(i<0)continue;
    const c=getD(dn).sem[i];c.n++;totSem[i]++;
    if(ok!==null){c.nv++;c.ok+=ok;if(ined){c.in++;c.inOk+=ok;}}
  }
  // assuntos: histórico inteiro pelos contadores (inclui respostas de antes do registro)
  const cont=new Map();
  questions.forEach(q=>{const k=chaveAssunto(q);const o=cont.get(k)||{ac:0,er:0};o.ac+=q.acertos||0;o.er+=q.erros||0;cont.set(k,o);});
  const iniFech=semanas[SEM_N].ini;                      // início da semana atual
  const corte2=iniFech-14*86400000,corte6=iniFech-42*86400000;
  const pct=a=>a.length?a.reduce((t,y)=>t+y.ok,0)/a.length:null;
  const ativos=k=>{const d=EDITAL.find(e=>e.n===ass.get(k).disc);return !!d&&!d.man;};
  const falsoResolvido=[],piorou=[],melhorou=[];
  ass.forEach((a,k)=>{
    if(!ativos(k))return;
    const c=cont.get(k)||{ac:0,er:0},tot=c.ac+c.er,longo=tot?c.ac/tot:null;
    const ult=a.log.slice(-10),rec=pct(ult);
    if(tot>=15&&ult.length>=8&&rec>=0.7&&longo!==null&&longo<=0.55)falsoResolvido.push({k,a,rec,longo,tot});
    const B=a.log.filter(y=>y.ts>=corte2&&y.ts<iniFech),A=a.log.filter(y=>y.ts>=corte6&&y.ts<corte2);
    if(A.length>=SEM_MIN_ASSUNTO&&B.length>=SEM_MIN_ASSUNTO){
      const d=pct(B)-pct(A);
      if(d<=-0.2)piorou.push({k,a,antes:pct(A),agora:pct(B),nA:A.length,nB:B.length});
      if(d>=0.2)melhorou.push({k,a,antes:pct(A),agora:pct(B),nA:A.length,nB:B.length});
    }
  });
  falsoResolvido.sort((x,y)=>(x.longo-x.rec)-(y.longo-y.rec));
  piorou.sort((x,y)=>(x.agora-x.antes)-(y.agora-y.antes));
  melhorou.sort((x,y)=>(y.agora-y.antes)-(x.agora-x.antes));
  // pedem teoria: leeches ativos, por assunto
  const leech=new Map();
  questions.forEach(q=>{
    if(q.suspensa||materiaPausada(q)||!ehLeech(q))return;
    const dn=disciplinaDaMateria(q.materia,q.subtema),d=EDITAL.find(e=>e.n===dn);if(!d||d.man)return;
    const k=chaveAssunto(q);const o=leech.get(k)||{k,materia:(q.materia||'').trim(),subtema:(q.subtema||'').trim(),disc:dn,n:0};o.n++;leech.set(k,o);
  });
  const teoria=[...leech.values()].filter(o=>o.n>=2).sort((x,y)=>y.n*pesoDaMateria(y.materia,y.subtema)-x.n*pesoDaMateria(x.materia,x.subtema)).slice(0,6);
  // nunca vistos: assuntos com questão de banca ativa e nenhuma resposta
  const vistos=new Set();
  questions.forEach(q=>{if((q.acertos||0)||(q.erros||0)||(q.reps||0))vistos.add(chaveAssunto(q));});
  ass.forEach((_,k)=>vistos.add(k));
  const nunca=new Map();
  questions.forEach(q=>{
    if(q.fonte!=='tec'||q.suspensa||materiaPausada(q))return;
    const k=chaveAssunto(q);if(vistos.has(k))return;
    const dn=disciplinaDaMateria(q.materia,q.subtema),d=EDITAL.find(e=>e.n===dn);if(!d||d.man)return;
    const o=nunca.get(k)||{k,materia:(q.materia||'').trim(),subtema:(q.subtema||'').trim(),disc:dn,n:0};o.n++;nunca.set(k,o);
  });
  const nuncaLista=[...nunca.values()].sort((x,y)=>y.n*pesoDaMateria(y.materia,y.subtema)-x.n*pesoDaMateria(x.materia,x.subtema));
  const nuncaPorDisc=new Map();nuncaLista.forEach(o=>nuncaPorDisc.set(o.disc,(nuncaPorDisc.get(o.disc)||0)+1));
  // matérias do programa pausadas à mão
  const pausadasPrograma=[...materiasPausadas()].filter(m=>{const d=entradaEdital(m,'');return d&&!d.man&&!d.todas&&!d.fora;});
  return{semanas,disc:[...disc.values()],totSem,falsoResolvido,piorou,melhorou,teoria,nuncaLista,nuncaPorDisc,pausadasPrograma,somaPts,temLog:L.length>0};
}

// ---------- projeção: "se a prova fosse hoje" ----------
// Acerto estimado por disciplina = acerto nas INÉDITAS das últimas SEM_JANELA semanas, puxado para o
// acerto geral da disciplina na mesma janela (peso de SEM_K respostas), para poucas inéditas não
// enganarem. Sem nenhuma resposta na janela: "sem medição", conta 50% e fica marcada.
// Pontos = peso do perfil × acerto (no perfil RFB o peso é o nº de questões de 2022, soma 140).
const SEM_JANELA=8, SEM_K=5;
function semDiscProva(d){return !d.man&&d.pts>0&&!/outros concursos/i.test(d.nome);}
function semProjecao(R,ateTs){
  const ini=ateTs-SEM_JANELA*7*86400000;
  const linhas=R.disc.filter(semDiscProva).map(d=>{
    const t=d.todas.filter(x=>x.ts>=ini&&x.ts<ateTs),n=d.ined.filter(x=>x.ts>=ini&&x.ts<ateTs);
    const pg=t.length?t.reduce((a,x)=>a+x.ok,0)/t.length:null;
    const est=n.length||t.length?(n.reduce((a,x)=>a+x.ok,0)+SEM_K*(pg==null?0.5:pg))/(n.length+SEM_K):null;
    const e=est==null?0.5:est;
    return{nome:d.nome,pts:d.pts,est,nIned:n.length,nTodas:t.length,ganha:d.pts*e,perde:d.pts*(1-e),semMedicao:est==null};
  });
  const total=linhas.reduce((a,l)=>a+l.pts,0),nota=linhas.reduce((a,l)=>a+l.ganha,0);
  return{linhas,total,nota,pct:total?nota/total:null,semMedicao:linhas.filter(l=>l.semMedicao)};
}
function semDicas(R,nome){
  const out=[],d=R.disc.find(x=>x.nome===nome);
  const nv=R.nuncaPorDisc.get(nome)||0;if(nv>=3)out.push(nv+' assuntos nunca vistos');
  const t=R.teoria.filter(o=>o.disc===nome);if(t.length)out.push('pede teoria: '+t.slice(0,2).map(o=>o.subtema).join(', '));
  const p=R.piorou.filter(o=>o.a.disc===nome);if(p.length)out.push('caiu: '+p.slice(0,2).map(o=>o.a.subtema).join(', '));
  if(d){const n2=d.sem[SEM_N-2].n+d.sem[SEM_N-1].n,t2=R.totSem[SEM_N-2]+R.totSem[SEM_N-1];if(t2>=40&&n2/t2<d.fatia*0.5)out.push('recebe menos da metade do peso');}
  return out.slice(0,2);
}
// ---------- decisões ----------
function semDecisoesHist(){return semLer('questia_decisoes',[]);}
function semCandidatas(R){
  const aj=semAjustes(),out=[];
  // 10/12: oferecida sempre primeiro enquanto estiver desligada (o Anderson pediu o check-up)
  if(!aj.memoriaLonga){
    const ex=R.falsoResolvido.slice(0,3).map(o=>o.a.subtema).join(', ');
    out.push({id:'memoria_longa',titulo:'Ligar a memória longa do erro e o check-up dos assuntos recuperados?',
      porque:R.falsoResolvido.length?`${R.falsoResolvido.length} assunto${R.falsoResolvido.length>1?'s parecem resolvidos':' parece resolvido'} pelas últimas respostas, mas o histórico é fraco (ex.: ${ex}). Hoje o site olha só as 10 últimas respostas de cada assunto e esquece o resto.`:'Hoje, quando o assunto tem 5 ou mais respostas registradas, o erro dele é medido só pelas 10 últimas, e o histórico fica de fora. E o assunto recuperado perde prioridade: volta só quando cada questão vence no SM-2, sem um teste do assunto de tempos em tempos.',
      efeito:'O erro do assunto passa a misturar as 10 últimas respostas (60%) com o histórico inteiro (40%). 3 acertos no mesmo dia não contam mais como “assunto recuperado”: precisam estar em pelo menos 2 dias diferentes. E o assunto recuperado não some: depois de 45 dias sem aparecer, volta em 4 questões espaçadas (🩺 check-up). Com 3 certas, o próximo check-up fica para o dobro do prazo (90 e depois 180 dias); com menos, o assunto volta a aparecer com mais frequência.',
      aplicar(){const a=semAjustes();a.memoriaLonga={desde:today()};semGravarAjustes(a);semanaEvento('Memória longa do erro ligada');}});
  }
  R.pausadasPrograma.forEach(m=>{
    const d=entradaEdital(m,'');
    out.push({id:'despausar_'+m,titulo:`Despausar ${m}?`,
      porque:`Está pausada por você, mas vale ${d.pts} pontos no perfil ativo (${d.n}). Pausada, ela fica com zero questões por dia.`,
      efeito:'A matéria volta à fila com o peso do perfil. Nada é reagendado.',
      aplicar(){reativarMateriaPausada(m);semanaEvento('Matéria despausada: '+m);}});
  });
  const cob=aj.cobertura||{};
  R.disc.filter(d=>!d.man&&d.fatia>=0.06&&(R.nuncaPorDisc.get(d.nome)||0)>=5&&!(cob[d.nome]&&cob[d.nome].ate>=today()))
    .sort((a,b)=>(R.nuncaPorDisc.get(b.nome)||0)*b.fatia-(R.nuncaPorDisc.get(a.nome)||0)*a.fatia)
    .forEach(d=>{
      const n=R.nuncaPorDisc.get(d.nome),ex=R.nuncaLista.filter(o=>o.disc===d.nome).slice(0,4).map(o=>o.subtema).join(', ');
      out.push({id:'cobertura_'+d.nome,titulo:`Abrir mais assuntos novos em ${d.nome} nas próximas 2 semanas?`,
        porque:`${n} assuntos com questões de banca ainda nunca apareceram para você (ex.: ${ex}).`,
        efeito:'Por 14 dias, 1 a cada 2 inéditas dessa disciplina vem de assunto nunca visto (o normal é 1 a cada 3). Depois volta sozinho.',
        aplicar(){const a=semAjustes();a.cobertura=a.cobertura||{};const f=new Date();f.setDate(f.getDate()+14);a.cobertura[d.nome]={ate:ymd(f),desde:today()};semGravarAjustes(a);semanaEvento('Mais assuntos novos por 14 dias: '+d.nome);}});
    });
  const aT=aj.teoria;
  if(R.teoria.length&&!(aT&&aT.semana===semId())){
    const itens=R.teoria.slice(0,3).map(o=>o.subtema);
    out.push({id:'teoria',titulo:`Teoria da semana: ${itens.join(', ')}?`,
      porque:`São os assuntos com mais questões que você já errou 3 vezes ou mais (${R.teoria.slice(0,3).map(o=>o.n).join(', ')} questões). Repetir questão aí rende pouco: falta a regra.`,
      efeito:'O aviso aparece no topo da tela Estudar até sábado, para você ler a teoria desses assuntos antes das questões.',
      aplicar(){const a=semAjustes();a.teoria={semana:semId(),itens};semGravarAjustes(a);semanaEvento('Teoria da semana: '+itens.join(', '));}});
  }
  return out;
}
function semDecisaoDaSemana(R){
  const hist=semDecisoesHist(),sid=semId();
  const respondida=hist.find(h=>h.semana===sid);
  const recusadaRecente=id=>hist.some(h=>h.id===id&&h.resposta==='nao'&&(new Date(sid)-new Date(h.semana))<28*86400000);
  const cands=semCandidatas(R).filter(c=>!recusadaRecente(c.id));
  return{respondida,atual:respondida?null:cands[0]||null,fila:respondida?cands:cands.slice(1)};
}
let SEM_ULTIMO=null;
function semanaResponder(resp){
  const R=SEM_ULTIMO;if(!R)return;
  const {atual}=semDecisaoDaSemana(R);if(!atual)return;
  if(resp==='sim'){try{atual.aplicar();}catch(e){notify('Não foi possível aplicar: '+e.message,'err');return;}}
  const hist=semDecisoesHist();hist.push({semana:semId(),id:atual.id,titulo:atual.titulo,resposta:resp,dia:today()});
  semGravar('questia_decisoes',hist.slice(-100));
  notify(resp==='sim'?'✓ Aplicado. Vale a partir da próxima montagem da fila.':'Anotado. Esta sugestão volta só daqui a 4 semanas.','ok');
  semanaBadge();semanaAvisoTeoria();
  if(document.getElementById('semana-auto'))semanaResumoAuto(true);
  if(document.getElementById('page-semana').classList.contains('active'))renderSemana();
}
function semanaDesfazer(tipo,chave){
  const a=semAjustes();
  if(tipo==='memoria'){delete a.memoriaLonga;semanaEvento('Memória longa do erro desligada');}
  if(tipo==='cobertura'&&a.cobertura){delete a.cobertura[chave];semanaEvento('Fim do reforço de assuntos novos: '+chave);}
  if(tipo==='teoria'){delete a.teoria;}
  semGravarAjustes(a);notify('Desfeito.','ok');renderSemana();
}

// ---------- leitura do estrategista (Claude) ----------
function semResumoParaIA(R,dec){
  const f=x=>x==null?null:Math.round(x*100);
  const fech=R.semanas.slice(0,SEM_N);
  return{
    perfil:perfilAtivo(),semana_atual_desde:R.semanas[SEM_N].id,
    projecao:(()=>{const P=semProjecao(R,Date.now()),A=semProjecao(R,Date.now()-28*86400000);return{nota:Math.round(P.nota*10)/10,de:P.total,ha_4_semanas:Math.round(A.nota*10)/10,
      onde_perde:P.linhas.slice().sort((a,b)=>b.perde-a.perde).slice(0,5).map(l=>({disciplina:l.nome,perde:Math.round(l.perde*10)/10,de:l.pts,acerto_pct:l.est==null?null:Math.round(l.est*100),dicas:l.semMedicao?['sem medição']:semDicas(R,l.nome)})),
      sem_medicao:P.semMedicao.map(l=>l.nome)};})(),
    disciplinas:R.disc.filter(d=>d.pts>0).map(d=>({nome:d.nome,manutencao:d.man,peso_pct:Math.round(d.fatia*100),
      semanas:fech.map((s,i)=>({desde:s.id,respostas:d.sem[i].n,acerto_pct:d.sem[i].nv?f(d.sem[i].ok/d.sem[i].nv):null,ineditas:d.sem[i].in,acerto_ineditas_pct:d.sem[i].in?f(d.sem[i].inOk/d.sem[i].in):null}))})),
    total_respostas_por_semana:R.totSem.slice(0,SEM_N),
    parece_resolvido_mas_historico_fraco:R.falsoResolvido.slice(0,5).map(o=>({assunto:o.a.subtema,disciplina:o.a.disc,ultimas10_pct:f(o.rec),historico_pct:f(o.longo),respostas:o.tot})),
    piorou:R.piorou.slice(0,5).map(o=>({assunto:o.a.subtema,disciplina:o.a.disc,antes_pct:f(o.antes),ultimas2sem_pct:f(o.agora)})),
    melhorou:R.melhorou.slice(0,5).map(o=>({assunto:o.a.subtema,disciplina:o.a.disc,antes_pct:f(o.antes),ultimas2sem_pct:f(o.agora)})),
    pedem_teoria:R.teoria.map(o=>({assunto:o.subtema,disciplina:o.disc,questoes_com_3_erros:o.n})),
    nunca_vistos_por_disciplina:Object.fromEntries(R.nuncaPorDisc),
    materias_do_programa_pausadas:R.pausadasPrograma,
    eventos_de_regra:semEventos().filter(e=>e.dia>=R.semanas[0].id),
    decisao_proposta:dec&&dec.atual?dec.atual.titulo:null
  };
}
async function semanaLeituraIA(forcar){
  const R=SEM_ULTIMO;if(!R)return;
  const alvo=()=>document.getElementById('semana-ia')||{set innerHTML(v){}};
  const el={set innerHTML(v){alvo().innerHTML=v;}};
  const sid=semId(),cache=semLer('questia_semana_leitura',{});
  if(!forcar&&cache[sid]){el.innerHTML=semIaHtml(cache[sid]);return;}
  const temAcesso=(typeof getChaveDireta==='function'&&getChaveDireta())||(typeof getSenhaServidor==='function'&&getSenhaServidor());
  if(!temAcesso){el.innerHTML='<div class="sem-muted">Para a leitura do estrategista, grave a senha do servidor no painel 🔑 do topo.</div>';return;}
  el.innerHTML='<div class="sem-muted">Escrevendo a leitura da semana…</div>';
  const dados=semResumoParaIA(R,semDecisaoDaSemana(R));
  const system='Você é o estrategista de concursos fiscais do Anderson. Português do Brasil, frases curtas, sem títulos e sem listar números que ele já vê na tela. Escreva no máximo 3 linhas: (1) a principal conclusão da semana, usando a projeção e onde ele perde pontos; (2) e (3) as duas ações desta semana, concretas (qual disciplina/assunto, quantas questões ou que teoria). Use SOMENTE os dados do JSON; não invente notas de corte nem datas. Não repita a decisão proposta.';
  try{
    const res=await chamarClaude({model:getModelo(),max_tokens:700,system,messages:[{role:'user',content:JSON.stringify(dados)}]});
    const j=await res.json();
    if(!res.ok)throw new Error((j&&j.error&&j.error.message)||('HTTP '+res.status));
    const txt=(j.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('\n').trim();
    if(!txt)throw new Error('resposta vazia');
    cache[sid]={txt,em:new Date().toISOString()};
    const ks=Object.keys(cache).sort();while(ks.length>12)delete cache[ks.shift()];
    semGravar('questia_semana_leitura',cache);
    el.innerHTML=semIaHtml(cache[sid]);
  }catch(e){el.innerHTML=`<div class="sem-muted">Não foi possível gerar a leitura agora (${esc(e.message||e)}). <button class="btn btn-outline btn-sm" onclick="semanaLeituraIA(true)">Tentar de novo</button></div>`;}
}
function semIaHtml(c){
  return `<div style="white-space:pre-wrap;line-height:1.6;font-size:13.5px">${esc(c.txt)}</div><div class="sem-muted" style="margin-top:8px">Escrita em ${esc(new Date(c.em).toLocaleString('pt-BR'))} · <button class="btn btn-outline btn-sm" onclick="semanaLeituraIA(true)">Refazer</button></div>`;
}

// ---------- tela ----------
function semCor(p){return p==null?'var(--muted)':p<0.5?'var(--accent)':p<0.75?'var(--yellow)':'var(--green)';}
function semPct(p){return p==null?'—':Math.round(p*100)+'%';}
function semAss(o){return `<b>${esc(o.subtema||o.a&&o.a.subtema||'—')}</b> <span class="sem-muted">· ${esc(o.disc||o.a&&o.a.disc||'')}</span>`;}
function semNum(x){return (Math.round(x*10)/10).toLocaleString('pt-BR');}
function semDetalhesHtml(R){
  const ev=semEventos(),fech=R.semanas.slice(0,SEM_N);
  const evDaSem=s=>ev.filter(e=>{const t=new Date(e.dia+'T12:00:00').getTime();return t>=s.ini&&t<s.fim;});
  const cab=R.semanas.map(s=>{const e=evDaSem(s);return `<th title="${esc(e.map(x=>semFmt(x.dia)+': '+x.txt).join('\n'))}">${s.atual?'atual':semFmt(s.id)}${e.length?' <span style="color:var(--accent2)">⚑</span>':''}</th>`;}).join('');
  const linhas=R.disc.filter(d=>d.pts>0||d.sem.some(c=>c.n)).sort((a,b)=>(a.man-b.man)||(b.pts-a.pts)).map(d=>{
    const cel=d.sem.map((c,i)=>{const p=c.nv?c.ok/c.nv:null;
      return `<td title="${c.n} respostas · inéditas ${c.in?semPct(c.inOk/c.in)+' em '+c.in:'—'}" style="${R.semanas[i].atual?'opacity:.7':''}"><span style="color:${semCor(p)};font-weight:700">${semPct(p)}</span> <small class="sem-muted">${c.n||''}</small></td>`;}).join('');
    return `<tr><td>${d.man?'🔧 ':''}${esc(d.nome)}</td>${cel}</tr>`;
  }).join('');
  const lista=(tit,itens,fmt)=>itens.length?`<div class="sem-h" style="margin-top:12px">${tit}</div><ul class="sem-ul">${itens.map(o=>'<li>'+fmt(o)+'</li>').join('')}</ul>`:'';
  return `<details class="card sem-card"><summary class="sem-h" style="cursor:pointer">Ver os números (placar semana a semana e assuntos)</summary>
    <div style="overflow-x:auto;margin-top:8px"><table class="lupa-tab sem-tab"><thead><tr><th>Disciplina</th>${cab}</tr></thead><tbody>${linhas}</tbody></table></div>
    <div class="sem-muted" style="margin-top:6px">Acerto e nº de respostas por semana (domingo a sábado). ⚑ = semana com mudança de regra (passe o mouse).</div>
    ${lista('Parece resolvido, mas o histórico é fraco',R.falsoResolvido.slice(0,6),o=>`${semAss(o)} — últimas 10: ${semPct(o.rec)} · histórico: ${semPct(o.longo)}`)}
    ${lista('Pioraram (2 últimas semanas × 4 anteriores)',R.piorou.slice(0,6),o=>`${semAss(o)} — ${semPct(o.antes)} → ${semPct(o.agora)}`)}
    ${lista('Melhoraram',R.melhorou.slice(0,6),o=>`${semAss(o)} — ${semPct(o.antes)} → ${semPct(o.agora)}`)}
    ${lista('Pedem teoria (questões com 3+ erros)',R.teoria,o=>`${semAss(o)} — ${o.n} questões`)}
    ${lista('Nunca vistos com mais peso',R.nuncaLista.slice(0,8),o=>`${semAss(o)} — ${o.n} questões de banca`)}
    ${semCheckupHtml()}
  </details>`;
}
function semDecisaoHtml(dec,compacto){
  if(dec.atual)return `<div class="sem-h">✅ Decisão da semana</div>
      <div style="font-size:15px;font-weight:700;margin:2px 0 6px">${esc(dec.atual.titulo)}</div>
      <div style="font-size:13px;line-height:1.55">${esc(dec.atual.porque)}${compacto?'':'<br><span class="sem-muted">'+esc(dec.atual.efeito)+'</span>'}</div>
      <div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-primary btn-sm" onclick="semanaResponder('sim')">Sim, aplicar</button><button class="btn btn-outline btn-sm" onclick="semanaResponder('nao')">Não</button></div>`;
  return `<div class="sem-h">✅ Decisão da semana</div><div style="font-size:13px">${dec.respondida?`<b>${esc(dec.respondida.titulo)}</b> → ${dec.respondida.resposta==='sim'?'aplicada':'recusada'} em ${semFmt(dec.respondida.dia)}. A próxima vem no domingo.`:'Nada a decidir esta semana. Só estudar.'}</div>`;
}
function semTopoHtml(R,compacto){
  const P=semProjecao(R,Date.now()),A=semProjecao(R,Date.now()-28*86400000);
  // variação só nas disciplinas medidas nas duas janelas (senão entrar/sair de "sem medição" vira ruído)
  const ant=new Map(A.linhas.filter(l=>!l.semMedicao).map(l=>[l.nome,l]));
  const comuns=P.linhas.filter(l=>!l.semMedicao&&ant.has(l.nome));
  const delta=comuns.length?comuns.reduce((a,l)=>a+l.pts*(l.est-ant.get(l.nome).est),0):null;
  const perdas=P.linhas.filter(l=>!l.semMedicao).sort((a,b)=>b.perde-a.perde).slice(0,3);
  const escuro=P.semMedicao,ptsEscuro=escuro.reduce((a,l)=>a+l.pts,0);
  const nomeTot=perfilAtivo()==='rfb_at'?'questões':'pontos do perfil';
  return `<div class="sem-big"><span class="sem-num">${P.pct==null?'—':Math.round(P.pct*100)+'%'}</span>
      <span><b>Se a prova fosse hoje:</b> ≈ ${semNum(P.nota)} de ${semNum(P.total)} ${nomeTot}${delta==null?'':` <span style="color:${delta>=0?'var(--green)':'var(--accent)'};font-weight:700">${delta>=0?'▲ +':'▼ '}${semNum(delta)} em 4 semanas</span>`}</span></div>
    <div class="sem-h" style="margin-top:10px">Onde estão os pontos que você perde</div>
    <ol class="sem-ul">${perdas.map(l=>{const dic=semDicas(R,l.nome);
      return `<li><b>${esc(l.nome)}</b>: perde ≈ ${semNum(l.perde)} de ${semNum(l.pts)} <span class="sem-muted">(acerto ${semPct(l.est)})</span>${dic.length?' — '+esc(dic.join(' · ')):''}</li>`;}).join('')}</ol>
    ${escuro.length?`<div style="font-size:13px;margin-top:4px">🔦 <b>No escuro:</b> ${semNum(ptsEscuro)} ${nomeTot} sem nenhuma resposta nas últimas ${SEM_JANELA} semanas (${esc(escuro.map(l=>l.nome).join(', '))}). Na projeção contam 50%.</div>`:''}
    ${compacto?'':`<div class="sem-muted" style="margin-top:6px">Acerto estimado pelas inéditas das últimas ${SEM_JANELA} semanas; a variação compara só as disciplinas medidas nas duas datas. Questão já vista no TEC pode inflar o número.</div>`}`;
}
async function renderSemana(){
  const el=document.getElementById('semana-corpo');if(!el)return;
  el.innerHTML='<div class="sem-muted">Calculando…</div>';
  let R;
  try{R=await semanaCalcular();}catch(e){el.innerHTML='<div class="sem-muted">Erro ao calcular: '+esc(e.message||e)+'</div>';return;}
  SEM_ULTIMO=R;
  if(!R.temLog){el.innerHTML='<div class="card" style="padding:16px">Ainda não há respostas registradas neste aparelho.</div>';return;}
  const dec=semDecisaoDaSemana(R),aj=semAjustes();
  const ativos=[];
  if(aj.memoriaLonga)ativos.push(`Memória longa + check-up (desde ${semFmt(aj.memoriaLonga.desde)}) <button class="btn btn-outline btn-sm" onclick="semanaDesfazer('memoria')">desligar</button>`);
  Object.entries(aj.cobertura||{}).filter(([,v])=>v.ate>=today()).forEach(([k,v])=>ativos.push(`Mais assuntos novos em ${esc(k)} até ${semFmt(v.ate)} <button class="btn btn-outline btn-sm" onclick="semanaDesfazer('cobertura',${JSON.stringify(k).replace(/"/g,'&quot;')})">encerrar</button>`));
  if(aj.teoria&&aj.teoria.semana===semId())ativos.push(`Teoria da semana: ${esc(aj.teoria.itens.join(', '))} <button class="btn btn-outline btn-sm" onclick="semanaDesfazer('teoria')">tirar aviso</button>`);
  el.innerHTML=`
    <div class="card sem-card">${semTopoHtml(R,false)}</div>
    <div class="sem-grid">
      <div class="card sem-card sem-dec">${semDecisaoHtml(dec,false)}</div>
      <div class="card sem-card"><div class="sem-h">🧠 Leitura do estrategista</div><div id="semana-ia"></div></div>
    </div>
    ${ativos.length?`<div class="card sem-card"><div class="sem-h">⚙️ Ligado por decisão</div><ul class="sem-ul">${ativos.map(a=>'<li>'+a+'</li>').join('')}</ul></div>`:''}
    ${semExportarHtml()}
    ${semDetalhesHtml(R)}
    <div class="sem-muted" style="margin:10px 2px 24px">Números do registro de respostas deste aparelho. Esta tela abre sozinha na tela Estudar na primeira visita de cada semana.</div>`;
  semanaLeituraIA(false);
}

// Resumo que aparece sozinho no topo da tela Estudar, na 1ª visita da semana (sem botão).
// Some quando você fecha ou responde a decisão; a leitura do estrategista é gerada junto.
async function semanaResumoAuto(forcar){
  const pg=document.querySelector('#page-estudar .page-body');if(!pg)return;
  if(!forcar&&semLer('questia_semana_fechada',null)===semId())return;
  let R;try{R=await semanaCalcular();}catch(e){return;}
  if(!R.temLog)return;
  SEM_ULTIMO=R;
  const dec=semDecisaoDaSemana(R);
  let el=document.getElementById('semana-auto');
  if(!el){el=document.createElement('div');el.id='semana-auto';pg.insertBefore(el,pg.firstChild);}
  el.innerHTML=`<div class="card sem-card" style="border-left:4px solid var(--accent2)">
    <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div class="sem-h">🗓️ Sua semana</div>
    <div style="display:flex;gap:6px"><button class="btn btn-outline btn-sm" onclick="nav('semana')">Abrir</button><button class="btn btn-outline btn-sm" onclick="semanaFecharAuto()">Fechar</button></div></div>
    ${semTopoHtml(R,true)}
    <div style="margin-top:10px">${semDecisaoHtml(dec,true)}</div></div>`;
  if(!semLer('questia_semana_leitura',{})[semId()])semanaLeituraIA(false);
}
function semanaFecharAuto(){semGravar('questia_semana_fechada',semId());const el=document.getElementById('semana-auto');if(el)el.remove();}

function semCheckupHtml(){
  if(!semAjustes().memoriaLonga)return'';
  const C=lerCheckups(),hoje=today(),nome=k=>esc(k.split('§')[1]||k);
  const teste=Object.entries(C.ass).filter(([,v])=>v.fase==='teste'),espera=Object.entries(C.ass).filter(([,v])=>v.fase==='espera');
  const ini=semIni(new Date());ini.setDate(ini.getDate()-7);const desde=ymd(ini);
  const rec=(C.hist||[]).filter(h=>h.dia>=desde&&h.res!=='saiu');
  const prox=espera.map(([k,v])=>{const f=new Date(v.desde+'T12:00:00');f.setDate(f.getDate()+v.intervalo);return[k,ymd(f)];}).sort((a,b)=>a[1]<b[1]?-1:1);
  return `<div class="card sem-card"><div class="sem-h">🩺 Check-up dos assuntos recuperados</div>
    <div style="font-size:13px;line-height:1.7">
    <b>Em teste agora (${teste.length}):</b> ${teste.map(([k])=>nome(k)).join(', ')||'—'}<br>
    <b>Aguardando (${espera.length}):</b> ${prox.slice(0,8).map(([k,d])=>nome(k)+' <span class="sem-muted">('+semFmt(d)+')</span>').join(', ')||'—'}${prox.length>8?' …':''}<br>
    <b>Resultados nas 2 últimas semanas:</b> ${rec.map(h=>nome(h.k)+' '+(h.res==='passou'?'✅ '+h.ok+'/4':'❌ '+h.ok+'/4')).join(', ')||'—'}
    </div></div>`;
}

// ---------- caderno de erros: exportar para o Claude (10/12) ----------
// Gera questia-erros-AAAA-MM-DD.json com as últimas questões erradas (pela alternativa clicada;
// sem clique, nota 0), sem repetir questão. O Anderson manda o arquivo no chat e o Claude devolve
// o PDF de correção agrupado por lacuna. "marcada" fica null até o site gravar a alternativa clicada.
function semTexto(h){const d=document.createElement('div');d.innerHTML=String(h||'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|li|tr)>/gi,'\n');return d.textContent.replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n').trim();}
async function semanaExportarErros(modo){
  const L=(await lerLog()).sort((a,b)=>b.ts-a.ts),porId=new Map(questions.map(q=>[q.id,q]));
  const limTs=modo==='7d'?Date.now()-7*86400000:0,vistos=new Set(),itens=[];
  const errosNoRegistro=new Map();
  L.forEach(r=>{if(r.acertouClique===false||(r.acertouClique==null&&r.nota===0))errosNoRegistro.set(r.qid,(errosNoRegistro.get(r.qid)||0)+1);});
  for(const r of L){
    if(limTs&&r.ts<limTs)break;
    if(!(r.acertouClique===false||(r.acertouClique==null&&r.nota===0)))continue;
    if(vistos.has(r.qid))continue;const q=porId.get(r.qid);if(!q)continue;vistos.add(r.qid);
    itens.push({id:q.id,dia:r.dia,disciplina:disciplinaDaMateria(q.materia,q.subtema),materia:(q.materia||'').trim(),subtema:(q.subtema||'').trim(),
      banca:q.banca||'',origem:q.origem||'',vezes_errada:errosNoRegistro.get(q.id)||1,acertos:q.acertos||0,erros:q.erros||0,
      questao:semTexto(q.questao),alternativas:(q.alternativas||[]).map(semTexto),gabarito:typeof indiceGabarito==='function'?indiceGabarito(q):q.gabarito,
      gabarito_texto:semTexto(q.gabTexto),comentario:semTexto(q.comentario),marcada:(r.marcada===undefined?null:r.marcada)});
    if(modo==='20'&&itens.length>=20)break;
  }
  if(!itens.length){notify('Nenhum erro no período.','err');return;}
  const dados={tipo:'questia-erros',versao:1,gerado:new Date().toISOString(),perfil:perfilAtivo(),periodo:modo==='7d'?'últimos 7 dias':'últimos 20 erros',itens};
  const blob=new Blob([JSON.stringify(dados,null,1)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='questia-erros-'+today()+'.json';
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);
  notify(`✓ ${itens.length} erros exportados. Mande o arquivo para o Claude no chat.`,'ok');
}
function semExportarHtml(){
  return `<div class="card sem-card"><div class="sem-h">📦 Caderno de erros</div>
    <div style="font-size:13px;line-height:1.55">Baixa um arquivo com suas questões erradas (enunciado, alternativas, gabarito e comentário). Mande o arquivo para o Claude no chat e ele devolve o PDF de correção.</div>
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn btn-primary btn-sm" onclick="semanaExportarErros('20')">Últimos 20 erros</button><button class="btn btn-outline btn-sm" onclick="semanaExportarErros('7d')">Erros dos últimos 7 dias</button></div></div>`;
}
// ---------- avisos fora da tela ----------
function semanaBadge(){
  const b=document.getElementById('semana-badge');if(!b)return;
  const respondida=semDecisoesHist().some(h=>h.semana===semId());
  b.style.display=respondida?'none':'inline';
}
function semanaAvisoTeoria(){
  const pg=document.querySelector('#page-estudar .page-body');if(!pg)return;
  let el=document.getElementById('semana-teoria');
  const t=semAjustes().teoria;
  if(!t||t.semana!==semId()||!t.itens||!t.itens.length){if(el)el.remove();return;}
  if(!el){el=document.createElement('div');el.id='semana-teoria';pg.insertBefore(el,pg.firstChild);}
  el.innerHTML=`<div class="card" style="padding:10px 14px;margin-bottom:12px;border-left:4px solid var(--accent2);font-size:13px">📘 <b>Teoria da semana:</b> ${esc(t.itens.join(' · '))}. Leia a regra desses assuntos antes de resolver as questões deles.</div>`;
}
(function(){
  const st=document.createElement('style');
  st.textContent=`.sem-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px;margin-bottom:14px}
.sem-card{padding:14px 16px;margin-bottom:14px}.sem-grid .sem-card{margin-bottom:0}
.sem-h{font-weight:700;font-size:13.5px;margin-bottom:6px}
.sem-dec{border-left:4px solid var(--green)}
.sem-ul{margin:4px 0 0;padding-left:18px;font-size:13px;line-height:1.7}
.sem-muted{color:var(--muted);font-size:12px}
.sem-tab td,.sem-tab th{white-space:nowrap;font-size:12px}
.sem-big{display:flex;gap:14px;align-items:center;font-size:14px}.sem-num{font-size:34px;font-weight:800;line-height:1;color:var(--ink)}`;
  document.head.appendChild(st);
  try{semanaBadge();semanaAvisoTeoria();}catch(e){}
  // 1ª visita da semana: o resumo aparece sozinho (depois que o banco carregou)
  setTimeout(()=>{try{if(typeof questions!=='undefined'&&questions.length)semanaResumoAuto(false);}catch(e){}},6000);
})();
