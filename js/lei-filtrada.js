// ===== LEI FILTRADA (24/12, pedido do Anderson) =====
// Terceira aba da Lei seca: só os artigos que importam de cada matéria. Hoje: Aduaneira
// (153 de 834 do Regulamento) e Previdenciário (56, de quatro normas), pela nota de
// importância do artigo e pelas questões que já caíram.
//
//  - Dados em leis/filtrada-<matéria>.json, baixados só quando a aba é aberta.
//  - txt = texto da lei ("[…]" = trecho cortado); np e vh = explicação, NÃO é lei.
//  - "Li" e "Não entendi" usam as mesmas marcas da Lei seca (entram no backup).
//  - O grifo da palavra decisiva é desenhado com CSS.highlights, sem mexer no texto: a
//    camada de anotações procura o trecho dentro de um único nó de texto, e um <mark>
//    no meio faria a anotação sumir ao recarregar.
//  - Não mexe em questões, fila, SM-2 nem na aba "Meus erros".
// Uma entrada por matéria. "l" no artigo = lei própria (Previdenciário junta quatro normas);
// "p" = parte de um artigo longo, com marca de leitura separada.
const LF_MATS=[['aduaneira','Aduaneira'],['previdenciario','Previdenciário']];
let LF={mat:'aduaneira',todos:{},dados:null,filtro:'todos',bloco:'',busca:''};
const lfChave=a=>(a.l||LF.dados.lei)+', art. '+a.n+(a.p?' (parte '+a.p+')':'');
const lfPorId=i=>LF.dados.arts[+i];
const lfNorm=s=>typeof normFrag==='function'?normFrag(s):String(s||'').toLowerCase();
const lfRico=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
async function lfCarregar(mat){
  const m=mat||LF.mat;
  if(!LF.todos[m])try{const r=await fetch('leis/filtrada-'+m+'.json');if(!r.ok)throw 0;const d=await r.json();if(!d||!Array.isArray(d.arts))throw 0;d.arts.forEach((a,i)=>{a.i=i;});LF.todos[m]=d;}catch(e){}
  if(m===LF.mat)LF.dados=LF.todos[m]||null;
}
async function lfMateria(m){LF.mat=m;LF.bloco='';LF.busca='';LF.filtro='todos';LF.dados=LF.todos[m]||null;renderLeiSeca(true);}
function lfFiltrar(){
  const m=lsMarcas(),b=lfNorm(LF.busca.trim()),num=/^\d+(-[a-z])?$/i.test(LF.busca.trim())?LF.busca.trim().toUpperCase():'';
  return LF.dados.arts.filter(a=>{
    const o=m[lfChave(a)]||{};
    if(LF.filtro==='caiu'&&!a.q)return false;
    if(LF.filtro==='nucleo'&&a.q)return false;
    if(LF.filtro==='pend'&&o.li)return false;
    if(LF.filtro==='ne'&&!o.ne)return false;
    if(LF.bloco!==''&&a.b!==+LF.bloco)return false;
    if(num)return a.n===num;
    return !b||lfNorm(a.n+' '+(a.l||'')+' '+a.t+' '+a.txt+' '+a.np).includes(b);
  });
}
function lfResumo(a){
  const o=lsMarcas()[lfChave(a)]||{};
  return `<span class="ls-tit">Art. ${esc(a.n)}</span>${a.l?`<span class="lf-lei">${esc(a.l)}</span>`:''}<span class="lf-t">${esc(a.t)}</span>`
    +(a.p>1?'<span class="ls-b lf-caiu">🔴 mesmo artigo</span>':a.q?`<span class="ls-b lf-caiu">🔴 caiu ${a.q}×${a.f?` · FGV ${a.f}×`:''}</span>`:'<span class="ls-b lf-nuc">🟠 núcleo</span>')
    +(o.ne?' <span class="ls-b ls-b-ne">❓ não entendi</span>':'')+(o.li?` <span class="ls-b ls-b-li">✓ lido ${lsFmtData(o.li)}</span>`:'');
}
function lfCorpo(a){
  const o=lsMarcas()[lfChave(a)]||{},n=a.i;
  return `<div class="ls-artigo">${lsHtmlArtigo(a.txt)}</div>
    <div class="lf-np"><b>💡 Na prática</b> <span class="lf-selo">explicação, não é lei</span><div>${lfRico(a.np)}</div></div>
    ${a.vh?`<div class="ls-aviso"><b>🔄 O texto ficou velho ou mudou:</b> ${lfRico(a.vh)}</div>`:''}
    <div class="ls-acoes">
      <button class="btn btn-primary btn-sm" onclick="lfMarcar('${n}','li',true)">✓ Li, abrir o próximo</button>
      <button class="btn btn-outline btn-sm" onclick="lfMarcar('${n}','ne')">${o.ne?'Tirar o “não entendi”':'❓ Não entendi'}</button>
      ${o.li?`<button class="btn btn-ghost btn-sm" onclick="lfMarcar('${n}','limpar')">desmarcar leitura</button>`:''}
    </div>`;
}
// Usado em "Meus erros": o mesmo "Na prática" e o aviso de texto velho, junto do artigo inteiro.
function lfExtra(n){
  const d=LF.todos.aduaneira;if(!d)return'';
  const a=d.arts.find(x=>x.n===n),av=(a&&a.vh)||(d.avisos||{})[n];
  return (a?`<div class="lf-np"><b>💡 Na prática</b> <span class="lf-selo">explicação, não é lei</span><div>${lfRico(a.np)}</div></div>`:'')
    +(av?`<div class="ls-aviso"><b>🔄 O texto ficou velho ou mudou:</b> ${lfRico(av)}</div>`:'');
}
let lfGrifos=null;
function lfGrifar(corpo,a){
  if(!(window.CSS&&CSS.highlights&&window.Highlight))return;   // navegador antigo: fica sem grifo
  if(!lfGrifos){lfGrifos=new Highlight();CSS.highlights.set('lf-grifo',lfGrifos);}
  [...lfGrifos].forEach(r=>{if(!r.startContainer.isConnected)lfGrifos.delete(r);});
  const nos=[];corpo.querySelectorAll('.ls-l').forEach(l=>{const w=document.createTreeWalker(l,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))nos.push(n);});
  let de=0;
  a.g.forEach(k=>{
    // na ordem do texto; se a palavra vier antes, procura desde o começo
    let i=nos.findIndex((n,j)=>j>=de&&n.nodeValue.includes(k));if(i<0)i=nos.findIndex(n=>n.nodeValue.includes(k));
    if(i<0)return;de=i;
    const p=nos[i].nodeValue.indexOf(k),r=document.createRange();r.setStart(nos[i],p);r.setEnd(nos[i],p+k.length);lfGrifos.add(r);
  });
}
function lfAbrir(det){
  if(!det.open)return;
  const c=det.querySelector(':scope > .ls-corpo');if(!c||c.dataset.ok)return;
  const a=lfPorId(det.dataset.n);if(!a)return;
  c.dataset.ok='1';c.innerHTML=lfCorpo(a);lfGrifar(c,a);
}
function lfMarcar(n,acao,proximo){
  const a=lfPorId(n);if(!a)return;
  const k=lfChave(a),m=lsMarcas(),o=m[k]||{};
  if(acao==='li')o.li=Date.now();else if(acao==='ne')o.ne=!o.ne;else delete o.li;
  if(!o.li&&!o.ne)delete m[k];else m[k]=o;
  lsSalvarMarcas(m);
  const det=document.querySelector(`details.lf-card[data-n="${n}"]`);
  if(det){
    det.querySelector(':scope > summary').innerHTML=lfResumo(a);
    det.classList.toggle('ls-lido',!!o.li);
    // troca só os botões: o texto (e as anotações nele) fica como está
    const t=document.createElement('div');t.innerHTML=lfCorpo(a);
    const novo=t.querySelector('.ls-acoes'),velho=det.querySelector('.ls-acoes');if(novo&&velho)velho.replaceWith(novo);
    if(proximo){
      const todos=[...document.querySelectorAll('details.lf-card')],p=todos[todos.indexOf(det)+1];
      det.open=false;
      if(p){p.open=true;requestAnimationFrame(()=>p.scrollIntoView({block:'start',behavior:'smooth'}));}
      else notify('✓ Fim da lista deste filtro','ok');
    }
  }
  lfContar();
}
function lfContar(){
  const el=document.getElementById('lf-cont');if(!el)return;
  const m=lsMarcas(),A=LF.dados.arts,li=x=>x.filter(a=>(m[lfChave(a)]||{}).li).length,c=A.filter(a=>a.q);
  el.innerHTML=`<div><b>${li(A)}/${A.length}</b><span>${LF.dados.cartoes?'cartões':'artigos'} lidos</span></div><div><b>${li(c)}/${c.length}</b><span>dos que já caíram</span></div><div><b>${A.filter(a=>(m[lfChave(a)]||{}).ne).length}</b><span>não entendi</span></div>`;
}
function lfLista(){
  const L=lfFiltrar();if(!L.length)return '<div class="lupa-sub" style="padding:18px 0">Nada neste filtro.</div>';
  const m=lsMarcas();let b=-1,h='';
  L.forEach(a=>{
    if(a.b!==b){b=a.b;h+=`<div class="lf-bloco">${b+1}. ${esc(LF.dados.blocos[b])}</div>`;}
    h+=`<details class="ls-card lf-card${(m[lfChave(a)]||{}).li?' ls-lido':''}" data-n="${a.i}" data-k="${esc(lfChave(a))}" ontoggle="lfAbrir(this)"><summary>${lfResumo(a)}</summary><div class="ls-corpo"></div></details>`;
  });
  return h;
}
function lfSet(k,v){LF[k]=v;renderLeiSeca(true);}
let lfT=null;
function lfBuscar(v){LF.busca=v;clearTimeout(lfT);lfT=setTimeout(()=>{const el=document.getElementById('lf-lista');if(el)el.innerHTML=lfLista();},180);}
function lfHtml(){
  const mats=`<div class="lf-mats">${LF_MATS.map(([m,r])=>`<button class="btn ${LF.mat===m?'btn-primary':'btn-outline'} btn-sm" onclick="lfMateria('${m}')">${r}</button>`).join('')}</div>`;
  if(!LF.dados)return mats+'<div class="ls-aviso">Não consegui baixar a lei filtrada. Confira a internet e abra a aba de novo.</div>';
  const d=LF.dados,chips=[['todos','Todos'],['caiu','🔴 Já caiu'],['nucleo','🟠 Núcleo'],['pend','Não lidos'],['ne','Não entendi']];
  return mats+`<div class="lupa-nums ls-cont" id="lf-cont"></div>
    <div class="lupa-sub" style="margin:0 0 10px"><b>${esc(d.nome)}</b> ${d.cartoes?`(${esc(d.resumo)}): ${new Set(d.arts.map(a=>a.l+a.n)).size} artigos em ${d.arts.length} cartões.`:`(${esc(d.lei)}): ${d.arts.length} de ${d.total} artigos.`} Comece pelos 🔴. O sinal […] é trecho cortado; a palavra grifada é a que decide a questão. <a href="${esc(d.fonte)}" target="_blank" rel="noopener">Texto completo no Planalto ↗</a></div>
    <details class="lf-ler"><summary>🔄 Antes de ler: o que mudou</summary><div>${d.mudou?lfRico(d.mudou)+' As contagens vêm das questões do seu banco nessa data.':`Onde se lê declaração de importação (DI), pense em <b>Duimp</b>; registro ou declaração de exportação, <b>DU-E</b>. PIS e Cofins-Importação dão lugar à <b>CBS</b> a partir de 2027. Texto lido no Planalto em 24/12/2026; as contagens vêm das questões do seu banco nessa data.`}</div></details>
    <div class="ls-filtros">
      ${chips.map(([v,r])=>`<button class="chip ${LF.filtro===v?'active':''}" onclick="lfSet('filtro','${v}')">${r}</button>`).join('')}
      <select class="config-select" onchange="lfSet('bloco',this.value)" style="min-width:150px"><option value="">Todos os blocos</option>${d.blocos.map((b,i)=>`<option value="${i}" ${String(i)===LF.bloco?'selected':''}>${i+1}. ${esc(b)}</option>`).join('')}</select>
      <input class="config-input" placeholder="Buscar por número ou palavra…" value="${esc(LF.busca)}" oninput="lfBuscar(this.value)" style="width:220px">
    </div>
    <div id="lf-lista">${lfLista()}</div>`;
}
(function(){const s=document.createElement('style');s.textContent=`
::highlight(lf-grifo){background-color:rgba(240,169,61,.34)}
.lf-card{scroll-margin-top:100px}
.lf-t{font-size:13.5px;color:var(--ink2);flex:1 1 180px}
.lf-caiu{background:var(--red-light);color:var(--red-text);border-color:var(--red-border)}
.lf-nuc{background:var(--yellow-light);color:var(--yellow-text);border-color:var(--yellow-border)}
.lf-bloco{font-weight:700;font-size:14.5px;color:var(--ink);margin:20px 0 8px}
.lf-np{background:var(--green-light);border-radius:8px;padding:10px 12px;margin-bottom:12px;font-size:14px;line-height:1.55;color:var(--ink)}
.lf-selo{font-size:11px;color:var(--muted)}
.lf-mats{display:flex;gap:8px;margin-bottom:14px}.lf-lei{font-size:11px;font-weight:600;color:var(--muted);border:1px solid var(--border);border-radius:6px;padding:1px 6px}
.lf-ler{margin:0 0 12px;font-size:13px;color:var(--ink2);line-height:1.5}.lf-ler>summary{cursor:pointer;font-weight:600;color:var(--accent2)}
`;document.head.appendChild(s);})();
