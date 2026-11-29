(function(){"use strict";
const TK_RASCUNHO_DB_="tk_po_rascunho_v1";

let tkRascunhoTimer_=null,tkRascunhoPendente_=false;
function abrirDbRascunho_(){
  return new Promise((resolve,reject)=>{
    if(!("indexedDB" in window))return reject(new Error("Armazenamento local indisponível"));
    const req=indexedDB.open(TK_RASCUNHO_DB_,1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("rascunhos"))req.result.createObjectStore("rascunhos")};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error("Não foi possível abrir o armazenamento"));
  });
}
function copiarRascunho_(v,seen){
  if(v===null||v===void 0||typeof v==="string"||typeof v==="number"||typeof v==="boolean")return v;
  if(typeof v==="function")return void 0;
  if(typeof Blob!=="undefined"&&v instanceof Blob)return v;
  if(v instanceof Date)return new Date(v.getTime());
  if(typeof Node!=="undefined"&&v instanceof Node)return void 0;
  seen=seen||new WeakMap();if(seen.has(v))return seen.get(v);
  if(Array.isArray(v)){const a=[];seen.set(v,a);v.forEach(x=>{const y=copiarRascunho_(x,seen);if(y!==void 0)a.push(y)});return a}
  const proto=Object.getPrototypeOf(v);if(proto!==Object.prototype&&proto!==null)return void 0;
  const o={};seen.set(v,o);Object.keys(v).forEach(k=>{const y=copiarRascunho_(v[k],seen);if(y!==void 0)o[k]=y});return o;
}
async function guardarRascunhoAgora_(){
  if(!nova)return;
  let db;
  try{
    db=await abrirDbRascunho_();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction("rascunhos","readwrite");
      tx.objectStore("rascunhos").put({versao:1,em:Date.now(),nova:copiarRascunho_(nova)},"postagem-atual");
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error("Falha ao salvar"));tx.onabort=()=>reject(tx.error||new Error("Salvamento cancelado"));
    });
    tkRascunhoPendente_=false;return true;
  }catch(e){
    tkRascunhoPendente_=true;
    console.warn("[TENKiTER] Não foi possível salvar o rascunho local:",e);return false;
  }finally{db&&db.close()}
}
function blobUrl_(b){const u=URL.createObjectURL(b);if(nova){(nova.blobs=nova.blobs||{})[u]=b;agendarRascunho_()}return u}
function agendarRascunho_(){
  if(!nova)return;
  clearTimeout(tkRascunhoTimer_);
  tkRascunhoTimer_=setTimeout(guardarRascunhoAgora_,350);
}
async function limparRascunho_(){
  clearTimeout(tkRascunhoTimer_);
  let db;
  try{
    db=await abrirDbRascunho_();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction("rascunhos","readwrite");
      tx.objectStore("rascunhos").delete("postagem-atual");
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error("Falha ao limpar"));
    });
  }catch(e){console.warn("[TENKiTER] Não foi possível limpar o rascunho:",e)}
  finally{db&&db.close()}
}
async function restaurarRascunho_(){
  let db;
  try{
    db=await abrirDbRascunho_();
    const salvo=await new Promise((resolve,reject)=>{
      const tx=db.transaction("rascunhos","readonly"),req=tx.objectStore("rascunhos").get("postagem-atual");
      req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);
    });
    if(!salvo||!salvo.nova||typeof salvo.nova!=="object")return false;
    nova=salvo.nova;
    const renovarUrl=m=>{if(m&&m.gerada)delete m.gerada;const b=m&&(m.file instanceof Blob?m.file:m.blob instanceof Blob?m.blob:null);if(!b)return;if(m.url&&String(m.url).startsWith("blob:"))try{URL.revokeObjectURL(m.url)}catch(e){}m.url=URL.createObjectURL(b)};
    if(nova.blobs&&typeof nova.blobs==="object"){const mapa={},novos={};Object.keys(nova.blobs).forEach(k=>{const b=nova.blobs[k];if(b instanceof Blob){const u=URL.createObjectURL(b);mapa[k]=u;novos[u]=b}});nova.blobs=novos;const troca=v=>{if(typeof v==="string")return mapa[v]||v;if(Array.isArray(v)){for(let i=0;i<v.length;i++)v[i]=troca(v[i]);return v}if(v&&typeof v==="object"&&!(v instanceof Blob)){Object.keys(v).forEach(k=>{if(k!=="blobs")v[k]=troca(v[k])})}return v};Object.keys(nova).forEach(k=>{if(k!=="blobs")nova[k]=troca(nova[k])})}
    (nova.colUndo||[]).forEach(renovarUrl);
    (nova.livre||[]).forEach(renovarUrl);
    (nova.midias||[]).forEach(renovarUrl);
    if(nova.livre||nova.midias){aviso="Rascunho anterior recuperado automaticamente neste aparelho.";avisoErro=false}
    return true;
  }catch(e){
    console.warn("[TENKiTER] Não foi possível recuperar o rascunho:",e);
    return false;
  }finally{db&&db.close()}
}
const $=id=>document.getElementById(id),esc=v=>escaparHtml(v),TIPOS=[["feed","🖼️ Feed"],["carrossel","🗂️ Carrossel"],["reels","🎬 Reels"],["story","📱 Story"]],semPrecoIds={},ehSemPreco_=p=>!!(p&&(semPrecoIds[String(p.ID)]||!(Number(p.Preco)>0))),CFG_VIS_KEY="tk_po_visuais_v1";function lerCfgVis_(){try{return JSON.parse(localStorage.getItem(CFG_VIS_KEY)||"{}")||{}}catch(e){return{}}}function salvarCfgVis_(c){try{localStorage.setItem(CFG_VIS_KEY,JSON.stringify(c))}catch(e){}agendarEnvioVisuais_()}const CUSTOM_KEY="tk_po_visuais_custom_v1",NOMES_KEY="tk_po_visuais_nomes_v1",CTA_KEY="tk_po_cta_v1",CTA_PADRAO="www.tenkitermodas.com.br",CHAVES_SYNC_=["tk_po_visuais_v1","tk_po_visuais_custom_v1","tk_po_visuais_nomes_v1","tk_po_cta_v1","tk_po_elementos_v1"];let sincTimer_=null,sincAtivo_=!0,sincPuxando_=null;const VSYNC_KEY="tk_po_sync_v1",vSync_=()=>{try{const n=Number(localStorage.getItem(VSYNC_KEY));return isFinite(n)?n:0}catch(e){return 0}},vSyncGravar_=v=>{try{localStorage.setItem(VSYNC_KEY,String(Number(v)||0))}catch(e){}},dadosLocais_=()=>{const d={};return CHAVES_SYNC_.forEach(k=>{try{d[k]=JSON.parse(localStorage.getItem(k)||"null")}catch(e){d[k]=null}}),d};function aplicarRemoto_(dados){CHAVES_SYNC_.forEach(k=>{try{dados[k]==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(dados[k]))}catch(e){}})}function juntarCustom_(local,remoto){const mapa={};return(Array.isArray(remoto)?remoto:[]).forEach(c=>{c&&c.id&&(mapa[c.id]=c)}),(Array.isArray(local)?local:[]).forEach(c=>{c&&c.id&&(!mapa[c.id]||(Number(c.em)||0)>(Number(mapa[c.id].em)||0))&&(mapa[c.id]=c)}),Object.keys(mapa).map(k=>mapa[k])}function juntarElementos_(local,remoto){const m={};return[].concat(Array.isArray(remoto)?remoto:[],Array.isArray(local)?local:[]).forEach(q=>{q&&q.url&&(!m[q.url]||(Number(q.em)||0)>(Number(m[q.url].em)||0))&&(m[q.url]=q)}),Object.keys(m).map(k=>m[k]).sort((a,b)=>(Number(b.em)||0)-(Number(a.em)||0)).slice(0,40)}function agendarEnvioVisuais_(){sincAtivo_&&(clearTimeout(sincTimer_),sincTimer_=setTimeout(enviarVisuais_,900))}async function enviarVisuais_(){if(sincPuxando_)try{await sincPuxando_}catch(e){}const r=await ig("/fotos/visuais","POST",{dados:dadosLocais_(),base:vSync_()});if(r&&r.ok){r.v!=null&&vSyncGravar_(r.v);return}if(r&&r.conflito&&r.dados&&typeof r.dados=="object"){const loc=dadosLocais_(),jun=Object.assign({},r.dados);jun.tk_po_visuais_custom_v1=juntarCustom_(loc.tk_po_visuais_custom_v1,r.dados.tk_po_visuais_custom_v1),jun.tk_po_elementos_v1=juntarElementos_(loc.tk_po_elementos_v1,r.dados.tk_po_elementos_v1),aplicarRemoto_(jun),vSyncGravar_(r.v),aviso="Outra pessoa alterou os visuais ao mesmo tempo. Juntei as duas versões (os seus visuais próprios foram mantidos).",avisoErro=!1;const r2=await ig("/fotos/visuais","POST",{dados:dadosLocais_(),base:vSync_()});r2&&r2.ok&&r2.v!=null&&vSyncGravar_(r2.v),(abaAtual==="nova"||abaAtual==="config")&&desenhar()}}async function puxarVisuais_(){if(sincPuxando_)return sincPuxando_;sincPuxando_=(async()=>{const r=await ig("/fotos/visuais");if(!r||!r.ok)return sincAtivo_=!1,!1;if(sincAtivo_=!0,r.v!=null&&r.v===vSync_()&&r.dados)return!1;if(r.dados&&typeof r.dados=="object"){if(sincTimer_){clearTimeout(sincTimer_),sincTimer_=null;const loc=dadosLocais_(),jun=Object.assign({},r.dados);return jun.tk_po_visuais_custom_v1=juntarCustom_(loc.tk_po_visuais_custom_v1,r.dados.tk_po_visuais_custom_v1),jun.tk_po_elementos_v1=juntarElementos_(loc.tk_po_elementos_v1,r.dados.tk_po_elementos_v1),aplicarRemoto_(jun),vSyncGravar_(r.v),agendarEnvioVisuais_(),!0}const igual=JSON.stringify(dadosLocais_())===JSON.stringify(Object.assign({},...CHAVES_SYNC_.map(k=>({[k]:r.dados[k]==null?null:r.dados[k]}))));return aplicarRemoto_(r.dados),r.v!=null&&vSyncGravar_(r.v),!igual}return CHAVES_SYNC_.some(k=>{try{return!!localStorage.getItem(k)}catch(e){return!1}})&&agendarEnvioVisuais_(),!1})();try{return await sincPuxando_}finally{sincPuxando_=null}}const lerJ_=(k,def)=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v==null?def:v}catch(e){return def}},gravarJ_=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}CHAVES_SYNC_.indexOf(k)!==-1&&agendarEnvioVisuais_()},lerCustom_=()=>{const l=lerJ_(CUSTOM_KEY,[]);return Array.isArray(l)?l.filter(c=>c&&c.id&&c.spec):[]},customPorId_=id=>lerCustom_().find(c=>c.id===id)||null,ctaOpcoes_=id=>{const c=lerJ_(CTA_KEY,{}),v=c&&c[id],l=(Array.isArray(v)?v:typeof v=="string"?[v]:[]).map(x=>String(x||"").trim().slice(0,40)).filter(Boolean).slice(0,8);return l.length?l:[CTA_PADRAO]},ctaDoVisual_=id=>{const l=ctaOpcoes_(id),i=typeof nova=="object"&&nova&&Number(nova.ctaI)||0;return l[Math.min(Math.max(i,0),l.length-1)]};function todosVisuais_(){const nomes=lerJ_(NOMES_KEY,{});return TEMPLATES.map(t=>[t[0],nomes&&nomes[t[0]]||t[1]]).concat(lerCustom_().map(c=>[c.id,c.nome||"Meu visual"]))}function visuaisDoTipo_(tipo){const todos=todosVisuais_(),c=lerCfgVis_()[tipo];if(!Array.isArray(c))return todos;const l=todos.filter(t=>c.indexOf(t[0])!==-1);return l.length?l:todos}const TEMPLATES=[["original","Original"],["classico","1 · Vitrine em arco"],["promo","2 · Preço em destaque"],["minimal","3 · Cartão central"],["rodape","4 · Faixa e detalhes"],["lateral","5 · Preço no canto"],["cabecalho","6 · Título grande"],["energia","7 · Laranja e detalhes"],["blocos","8 · Palavras empilhadas"],["editorial","9 · Editorial vertical"],["cartao","10 · Elegante"]],ST_TXT={convertendo:"🎬 Aguardando conversão no servidor…",transcodificando:"🎬 Convertendo vídeo no servidor…",agendado:"⏳ Agendado",processando:"⚙️ Enviando ao destino — aguarde a confirmação",manual_pendente:"✋ Falta você postar",manual_feito:"✅ Postado à mão",publicado:"✅ Publicado",erro:"⚠️ Deu problema",cancelado:"Cancelado"},HASHTAGS="#tenkitermodas #modacrateus #crateús #lookdodia #modafeminina #modainfantil #modamasculina";let abaAtual="nova",fila=null,conectado=null,usuarioIg="",pollTimer=null,ocupado=!1,aviso="",avisoErro=!1,nova=null,fotosNovas=null,fotos=null,fotosFiltro="nova",fotosConta={},selFotos=new Set,formFoto={aberto:!1,whats:"",ig:"",obs:"",msg:"",erro:!1,ocupado:!1};function sessao(){const s=typeof getSessao=="function"?getSessao():null;return s&&/^tk[123]\./.test(String(s.sessao))?s:null}async function ig(caminho,metodo,corpo){const s=sessao();if(!s)return{ok:!1,erro:"Entre com o seu login (não vale só o PIN) para usar esta tela."};try{return await(await fetch(INSTAGRAM_URL+caminho,{method:metodo||"GET",headers:{"X-TK-Whats":s.whatsapp,"X-TK-Sessao":s.sessao,"Content-Type":"application/json"},body:corpo?JSON.stringify(corpo):void 0})).json()}catch(e){return{ok:!1,erro:"Sem conexão. Verifique a internet e tente de novo.",semRede:!0}}}const erroTxt=r=>r&&r.erro||"Não foi possível agora. Tente de novo.";function podePostar(){try{return typeof temPermissao=="function"&&typeof usuarioAdmin!="undefined"&&!!usuarioAdmin&&(temPermissao(usuarioAdmin,"gerir_acessos")||(usuarioAdmin.acessosConfiguraveis?temPermissao(usuarioAdmin,"postador"):temPermissao(usuarioAdmin,"catalogo_cadastrar")))}catch(e){return!1}}function css(){if($("po-css"))return;const s=document.createElement("style");s.id="po-css",s.textContent=`
#overlay-postagens input[type=file]{min-height:48px}#overlay-postagens input[type=file]::file-selector-button{min-height:44px;padding:8px 12px}
.po-video-item{display:flex;align-items:flex-start;gap:8px;padding:12px 0;border-bottom:1px solid #ddd}.po-video-item button,.po-video-recuperar>button{min-height:48px;min-width:48px}.po-video-selecao{display:flex;gap:8px;align-items:center;min-height:48px}.po-video-recuperar{margin-top:8px;border-top:1px solid #ddd;padding-top:8px}.po-video-item small{display:block}.po-video-item>button{width:auto!important;flex:none;padding:8px 12px}.po-video-item>div{flex:1 1 0;min-width:0}.po-video-item progress{display:block;min-width:0}.po-video-item progress[hidden]{display:none}

      .po-fila-modos{margin-bottom:16px}
      .po-midia-intro{margin:0 0 8px}
      .po-midia-grupo{border:1px solid #e3ddd3;border-radius:12px;margin:0 0 8px;background:#fff}
      .po-midia-grupo.aberto{border-color:#cfc6b6}
      .po-midia-topo{display:grid;grid-template-columns:56px minmax(0,1fr) 20px;grid-template-rows:auto 1fr;column-gap:12px;row-gap:8px;align-items:start;width:100%;min-height:94px;margin:0;padding:12px;border:0;border-radius:12px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
      .po-midia-topo:hover{background:#faf8f4}.po-midia-topo:focus-visible{outline:3px solid var(--laranja-txt);outline-offset:-3px}
      .po-midia-grupo.aberto .po-midia-topo{border-radius:12px 12px 0 0}
      .po-mini{grid-row:1/3;position:relative;display:block;width:56px;height:70px;border-radius:8px;overflow:hidden;background:#efebe4}
      .po-mini img,.po-mini video{display:block;width:100%;height:100%;object-fit:cover}
      .po-mini-play{position:absolute;left:4px;bottom:4px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:rgba(20,20,20,.78);color:#fff}
      .po-mini-vazia{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:2px 4px;border:1px dashed #c9bfae;background:#f6f3ee;color:#5a5247;font-size:.66rem;font-weight:700;line-height:1.1;text-align:center}
      .po-th .po-th-vazia{width:52px;height:65px;border-radius:6px}.po-item .po-th video{width:52px;height:65px;object-fit:cover;border-radius:6px;background:#eee}
      .po-mc-txt{display:block;min-width:0}
      .po-mc-tit{display:block;font-size:1rem;font-weight:800;color:#141414;line-height:1.3}
      .po-mc-ord{display:inline-block;min-width:28px;margin-right:4px;padding:0 6px;border-radius:6px;background:#141414;color:#fff;font-size:.8rem;line-height:1.6;text-align:center;vertical-align:1px}
      .po-mc-meta{display:block;margin-top:4px;font-size:.8rem;color:#555;overflow-wrap:anywhere}
      .po-mc-chips{grid-column:2/4;align-self:end;display:flex;flex-wrap:wrap;gap:4px}
      .po-mc-chip{display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:2px 8px 2px 6px;border:1px solid #ddd6ca;border-radius:999px;background:#f6f3ee;color:#3d3a34;font-size:.75rem;font-weight:600;line-height:1.2;white-space:normal;flex-wrap:wrap;max-width:100%;overflow-wrap:anywhere}
      .po-mc-chip b{font-weight:800}.po-mc-chip .po-ico{flex:none}
      .po-mc-env{background:#fff3e5;border-color:#efc79a;color:#7a3e00}.po-mc-man{background:#fff3e5;border-color:#e6a35c;color:#7a3e00}
      .po-mc-ok{background:#eaf4ec;border-color:#b9d9bf;color:#1b5e20}.po-mc-erro{background:#fbeceb;border-color:#e6b3ae;color:#8a1c1c}
      .po-mc-proc{border-style:dashed;color:#4d4840}.po-mc-canc{color:#666;text-decoration:line-through}
      .po-mc-seta{align-self:start;margin-top:2px;justify-self:end;font-size:.9rem;color:#555;transition:transform .18s}
      .po-midia-topo[aria-expanded="true"] .po-mc-seta{transform:rotate(180deg)}
      @media (prefers-reduced-motion:reduce){.po-mc-seta{transition:none}}
      .po-midia-corpo{border-top:1px solid #e7e2d8}
      .po-vh{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
      .po-midia-canal{padding:12px 16px;border-top:1px solid #efeae1;overflow-wrap:anywhere}.po-midia-canal:first-child{border-top:0}
      .po-midia-canal h5{font:inherit;font-weight:800;margin:0 0 4px}
      .po-midia-canal .po-meta{margin:0 0 4px;font-size:.85rem;color:#555}
      .po-mc-st{display:flex;align-items:center;gap:6px;font-weight:700}.po-mc-st-env,.po-mc-st-man{color:#7a3e00!important}.po-mc-st-ok{color:#1b5e20!important}.po-mc-st-erro{color:#8a1c1c!important}
      .po-midia-canal .po-th{display:none}.po-midia-canal .po-item{border-radius:0;border:0;border-top:1px solid #e8e3d9;padding:12px 0;margin:12px 0 0}
      .po-midia-canal .po-acoes{flex-wrap:wrap}.po-midia-canal button{min-height:44px}.po-midia-opcoes summary{min-height:48px;align-content:center;cursor:pointer;font-weight:700}
      .po-mc-bar{padding:12px 16px;border-bottom:1px solid #efeae1;background:#fbfaf7}.po-mc-bar .po-acoes{display:flex;flex-wrap:wrap;gap:8px;margin:0}.po-mc-bar button{min-height:44px;min-width:44px}.po-mc-bar-nota{margin:8px 0 0;font-size:.8rem}
      .po-dest{padding:8px 0;border-top:1px solid #f1ede5}.po-dest:first-of-type{border-top:0}.po-dest .po-meta{margin:0 0 4px}.po-dest .po-acoes{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.po-dest button{min-height:44px}.po-cota-ig .po-acoes{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.po-cota-ig button{min-height:44px}
      .po-mc-via{font-weight:600;font-size:.78rem;color:#5a5247}
      .po-saude{border:1px solid #d9e6d9;background:#f6fbf6;color:#24452a;border-radius:12px;padding:8px 12px;margin:0 0 10px;font-size:.88rem}.po-saude.pausa{border-color:#e7c98f;background:#fff8ea;color:#5c3d00}.po-saude.atencao{border-color:#efc0b8;background:#fff4f2;color:#7a2416}.po-saude-tit{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-weight:700;margin:0}.po-saude-tit span{font-weight:400}.po-saude ul{list-style:none;padding:0;margin:6px 0 0;display:grid;gap:3px}.po-saude li{display:flex;gap:6px;flex-wrap:wrap;overflow-wrap:anywhere}.po-saude li b{min-width:9.5em}.po-saude .po-acoes{margin-top:6px}.po-saude details{margin-top:4px}.po-saude summary{min-height:44px;display:flex;align-items:center;cursor:pointer}.po-espera-ig{display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border:1px dashed #b98a3e;border-radius:999px;background:#fffaf0;color:#6b4300;font-weight:700;font-size:.82rem}.po-atencao{background:#fff4e0;border:1px solid #f0c987;color:#6b4300;border-radius:8px;padding:6px 9px;font-size:.82rem;margin:4px 0 6px}
.po-semconf{display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border:1px dashed #b98a3e;border-radius:999px;background:#fffaf0;color:#6b4300;font-weight:700;font-size:.82rem}
      .po-mc-sc{background:#fffaf0;border-color:#d9b46e;border-style:dashed;color:#6b4300}.po-mc-st-sc{color:#6b4300!important}
      .po-fg-sc{display:inline-flex;align-items:center;gap:2px;color:#6b4300;font-size:.8rem;font-weight:700}

      .po-escolhida button[data-lm] { min-width:44px; min-height:44px; }
      .sheet-po { max-width: 760px; height: 94vh; max-height: 94vh; }
      #po-corpo { flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch; padding-bottom: 8px; }
      .po-abas { margin: 0 0 10px; padding-bottom: 4px; }
      .po-passo { border: 1px solid #e3e3e3; border-radius: 12px; background: #fff; padding: 10px 12px; margin: 0 0 10px; }
      .po-passo h4 { margin: 0 0 8px; font-size: 0.92rem; }
      .po-chips { display: flex; gap: 6px; flex-wrap: wrap; }
      .po-chips button { width: auto; flex: none; padding: 9px 13px; border-radius: 999px; border: 1px solid #ccc; background: #fff; color: #222; font-size: 0.85rem; font-weight: 700; cursor: pointer; min-height: 44px; }
      .po-chips button[aria-pressed="true"] { background: var(--laranja); border-color: var(--laranja); color: #0d0d0d; }
      .po-lista-pecas { max-height: 220px; overflow-y: auto; border: 1px solid #eee; border-radius: 10px; margin-top: 8px; }
      .po-peca { display: flex; gap: 10px; align-items: center; width: 100%; text-align: left; background: #fff; border: 0; border-bottom: 1px solid #f0f0f0; padding: 8px 10px; cursor: pointer; min-height: 56px; color: #111; border-radius: 0; }
      .po-peca img { width: 40px; height: 50px; object-fit: cover; border-radius: 6px; background: #eee; flex: none; }
      .po-peca small { color: #555; display: block; }
      .po-escolhida { display: flex; gap: 10px; align-items: center; background: #fff3e0; border: 1px solid #ffcc80; border-radius: 10px; padding: 8px 10px; margin-bottom: 8px; }
      .po-escolhida button { width: auto; flex: none; margin-left: auto; padding: 8px 12px; min-height: 40px; border-radius: 8px; border: 0; background: #eee; color: #222; cursor: pointer; }
      .po-midias { display: flex; gap: 6px; flex-wrap: wrap; }
      .po-m { position: relative; width: 78px; height: 98px; border-radius: 8px; overflow: hidden; border: 3px solid transparent; background: #eee; cursor: pointer; padding: 0; }
      .po-m[aria-pressed="true"] { border-color: var(--laranja); }
      .po-m img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .po-m .po-n { position: absolute; left: 3px; top: 3px; background: var(--laranja); color: #0d0d0d; font-weight: 800; font-size: 0.75rem; border-radius: 999px; min-width: 20px; height: 20px; display: inline-flex; align-items: center; justify-content: center; }
      .po-m .po-postada { position: absolute; left: 0; right: 0; bottom: 0; background: rgba(20,17,15,.88); color: #fff; font-size: .66rem; font-weight: 800; line-height: 1.15; text-align: center; padding: 3px 2px; white-space: pre-line; pointer-events: none; }
      .po-m.tem-postada .po-v { bottom: 34px; }
      .po-m.tem-postada .po-c { bottom: 30px; }
      .po-postadas-aviso { margin: 4px 0 8px; padding: 8px 10px; border-radius: 10px; background: #fff3e0; border: 1px solid #e8b679; color: #3d2410; font-size: .85rem; line-height: 1.35; }
      .po-postadas-dica { margin: 2px 0 6px; }
      .po-sinal { display: inline-block; align-self: flex-start; margin-top: 2px; padding: 2px 7px; border-radius: 999px; font-size: .7rem; font-weight: 700; line-height: 1.3; }
      .po-sinal-novas { background: #fff1e0; color: #7a3a00; border: 1px solid #f0c08a; }
      .po-sinal-ok { background: #f2f2f2; color: #4a4a4a; border: 1px solid #ddd; }
      .po-m .po-v { position: absolute; right: 3px; bottom: 3px; background: rgba(0,0,0,.75); color: #fff; font-size: 0.7rem; padding: 1px 6px; border-radius: 8px; }
      .po-sticky { padding: 4px 0 8px; }
      .po-chips-h { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 6px; -webkit-overflow-scrolling: touch; }
      .po-chips-h button { white-space: nowrap; min-height: 40px; padding: 7px 12px; }
      .po-previa-btn { width: auto; margin: 2px 0 4px; padding: 6px 12px; min-height: 36px; border-radius: 8px; border: 1px solid #ccc; background: #fff; font-size: .8rem; cursor: pointer; }
      .po-sticky .po-previa { flex-wrap: nowrap; overflow-x: auto; gap: 8px; justify-content: flex-start; }
      .po-sticky .po-previa canvas { width: auto; max-width: none; height: min(40vh, 380px); }
      .po-det { margin: 6px 0; border: 1px solid #e3e3e3; border-radius: 10px; padding: 0 10px; }
      .po-det > summary { cursor: pointer; font-weight: 700; font-size: .9rem; min-height: 44px; display: flex; align-items: center; }
      .po-it { margin: 0 0 8px; }
      .po-it-top { display: grid; grid-template-columns: 4.6rem 1fr 3.2rem; align-items: center; gap: 10px; min-height: 60px; margin: 0; padding: 8px 0; border-top: 1px solid #ececec; }
      .po-it-top label { font-weight: 700; font-size: .85rem; margin: 0; color: #333; }
      .po-it-v { font-size: .85rem; font-weight: 700; color: #222; text-align: right; font-variant-numeric: tabular-nums; }
      .po-it-top input[type=range] { -webkit-appearance: none; appearance: none; width: 100%; height: 44px; margin: 0; padding: 0; background: transparent; touch-action: pan-y; }
      .po-it-top input[type=range]::-webkit-slider-runnable-track { height: 8px; border-radius: 4px; background: #d6d6d6; }
      .po-it-top input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 32px; height: 32px; margin-top: -12px; border-radius: 50%; background: var(--laranja,#E67E22); border: 3px solid #0d0d0d; box-shadow: 0 1px 3px rgba(0,0,0,.35); }
      .po-it-top input[type=range]::-moz-range-track { height: 8px; border-radius: 4px; background: #d6d6d6; }
      .po-it-top input[type=range]::-moz-range-thumb { width: 26px; height: 26px; border-radius: 50%; background: var(--laranja,#E67E22); border: 3px solid #0d0d0d; }
      .po-it-top input[type=range]:focus-visible { outline: 3px solid var(--tk-foco-cor,#A85200); outline-offset: 2px; border-radius: 6px; }

      .po-addlinha { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 6px 0; }
      .po-add-b { width: auto; min-height: 44px; padding: 8px 16px; border-radius: 10px; border: 2px solid #0d0d0d; background: var(--laranja,#E67E22); color: #0d0d0d; font-weight: 700; cursor: pointer; }
      .po-nud { gap: 4px; flex-wrap: wrap; margin-top: 6px; }
      .po-nud-t { font-size: .78rem; color: #444; margin-right: 2px; }
      .po-nud button { width: 44px; min-height: 44px; padding: 0; border-radius: 10px; border: 1px solid #bbb; background: #fff; color: #111; font-size: 1rem; cursor: pointer; }
      .overlay-sheet.po-add { z-index: var(--z-folha-2, 110); }
      .po-addsheet { width: 100%; max-width: 640px; max-height: 92dvh; overflow-y: auto; background: #fff; color: #111; border-radius: 16px 16px 0 0; padding: 12px 14px calc(16px + env(safe-area-inset-bottom)); box-sizing: border-box; }
      .po-addsheet .btn-fechar { width: 44px; flex: 0 0 44px; min-height: 44px; }
      .po-addsheet .sheet-topo h3 { flex: 1; min-width: 0; }
      .po-addsheet .sheet-topo { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
      .po-addsheet button { cursor: pointer; }
      .po-add-cores { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
      .po-add-sw { width: 44px; min-height: 44px; height: 44px; border-radius: 50%; border: 2px solid #999; padding: 0; }
      .po-add-sw[aria-pressed=true] { border: 4px solid #0d0d0d; box-shadow: 0 0 0 2px var(--laranja, #E67E22); }
      .po-add-grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
      .po-add-card { display: flex; flex-direction: column; gap: 4px; padding: 6px; width: auto; border: 1px solid #bbb; border-radius: 10px; background: #fff; color: #111; text-align: left; min-height: 44px; }
      .po-add-card canvas { width: 100%; height: auto; border-radius: 6px; background: #8a7358; }
      .po-add-card span { font-size: .78rem; line-height: 1.25; }
      .po-add-rapidos, .po-add-cham { display: flex; flex-wrap: wrap; gap: 6px; }
      .po-add-rapidos button, .po-add-cham button { width: auto; min-height: 44px; padding: 6px 12px; border-radius: 10px; border: 1px solid #bbb; background: #fff; color: #111; font-size: .85rem; }
      .po-add-emojis button { font-size: 1.5rem; padding: 4px 10px; }
      .po-add-up { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; }
      .po-add-arq { display: flex; align-items: center; min-height: 44px; padding: 8px 12px; border-radius: 10px; border: 2px dashed #888; background: #fafafa; color: #111; font-weight: 600; cursor: pointer; }
      .po-ajuda.erro { color: #a40000; font-weight: 600; }
      .po-it-row { display: flex; gap: 6px; align-items: center; }
      .po-it-row input[type=text] { flex: 1; width: auto; min-width: 0; min-height: 40px; padding: 6px 10px; }
      .po-it-row .po-oc { min-height: 40px; padding: 4px 10px; font-size: .75rem; white-space: nowrap; }
      .po-reset { width: auto; padding: 8px 14px; min-height: 40px; border-radius: 8px; border: 1px solid #ccc; background: #fff; cursor: pointer; font-size: .85rem; }
      .po-col { margin: 10px 0; padding: 10px; border: 2px dashed var(--laranja,#E67E22); border-radius: 12px; background: #FFFAF3; }
      .po-col h4 { margin: 0 0 6px; }
      .po-col .po-chips button { min-height: 44px; display: inline-flex; flex-direction: column; align-items: center; gap: 0; padding: 4px 10px; }
      .po-col .po-chips button small { font-size: .7rem; }
      .po-col-b { width: auto; min-height: 44px; padding: 6px 12px; border-radius: 10px; border: 1px solid var(--laranja-txt,#A85200); background: #FFF3E6; cursor: pointer; font-weight: 700; }
      .po-col-cv { display: block; margin: 10px auto; width: min(100%, 240px); height: auto; border: 1px solid #ccc; border-radius: 8px; background: #eee; }
      .po-gerar { border-top: 1px dashed #ccc; padding-top: 6px; }
      .po-ger-l { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
      .po-ger-i { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .po-ger-i img { border-radius: 6px; object-fit: cover; }
      .po-ger-i button { width: auto; min-height: 44px; padding: 4px 12px; border-radius: 8px; border: 1px solid #ccc; background: #fff; cursor: pointer; }
      .po-ger-i a { min-height: 44px; display: inline-flex; align-items: center; padding: 0 8px; }
      .po-pk { margin: 6px 0; }
      .po-pk button { width: auto; min-height: 44px; padding: 6px 10px; border-radius: 10px; border: 1px solid #ccc; background: #fff; cursor: pointer; font-size: .9rem; }
      .po-pk button[aria-pressed=true] { background: var(--laranja,#E67E22); color: #0d0d0d; font-weight: 800; border-color: var(--laranja-txt,#A85200); }
      .po-pk button[disabled] { opacity: .35; cursor: default; }
      .po-pk-dias { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 6px; -webkit-overflow-scrolling: touch; }
      .po-pk-dias button { white-space: nowrap; flex: none; }
      .po-pk-hs { display: grid; grid-template-columns: repeat(auto-fit, minmax(44px, 1fr)); gap: 4px; margin: 6px 0; }
      .po-pk-hs button { padding: 4px 0; min-height: 44px; font-size: .82rem; }
      .po-pk-ms { display: grid; grid-template-columns: repeat(auto-fit, minmax(44px, 1fr)); gap: 4px; }
      .po-pk-ms button { padding: 4px 0; min-height: 44px; }
      .po-pk-res { margin: 8px 0 0; font-size: .95rem; }
      .po-hm { margin: 4px 0 2px; }
      .po-hm .po-hm-b, .po-hm-a button { width: auto; min-height: 44px; padding: 8px 12px; border: 1.5px solid #c9c9c9; border-radius: 10px; background: #fff; color: #222; font: inherit; font-size: .82rem; font-weight: 700; text-align: left; cursor: pointer; }
      .po-hm .po-hm-b[aria-expanded="true"] { border-color: var(--laranja, #E67E22); }
      .po-hm-a { display: flex; gap: 8px; flex-wrap: wrap; margin: 8px 0 2px; }
      .po-hm-a .po-ok { background: var(--laranja, #E67E22); border-color: var(--laranja, #E67E22); color: #0d0d0d; }
      .po-pk-av { color: #8a4b00; font-weight: 700; font-size: .85rem; }
      .po-pk-edit { margin-top: 8px; padding-top: 8px; border-top: 1px dashed #ccc; }
      .po-urg-p { margin: 12px 0 0; }
      .po-urg { width: auto; min-height: 40px; padding: 6px 12px; border-radius: 8px; border: 1px dashed #999; background: #fff; color: #555; font-size: .8rem; cursor: pointer; }
      .po-urg-on { margin-top: 10px; padding: 8px 10px; border-radius: 10px; background: #fde3e3; border: 1px solid #f5b5b5; color: #5b1111; font-size: .9rem; }
      .po-urg-on button { width: auto; min-height: 36px; margin-left: 6px; padding: 4px 10px; border-radius: 8px; border: 1px solid #b00020; background: #fff; cursor: pointer; }
      .po-conf { margin-top: 10px; padding: 12px; border-radius: 12px; background: #fff8e1; border: 2px solid var(--laranja,#E67E22); font-size: .9rem; }
      .po-conf p { margin: 6px 0 10px; }
      .po-conf-b { display: flex; flex-wrap: wrap; gap: 8px; }
      .po-conf-b button { width: auto; flex: 1 1 140px; min-height: 48px; padding: 8px 10px; border-radius: 10px; border: 1px solid #aaa; background: #fff; cursor: pointer; font-weight: 700; }
      .po-conf-b .po-ok { background: var(--laranja,#E67E22); color: #0d0d0d; border-color: var(--laranja-txt,#A85200); }
      .po-fil { margin: 4px 0 8px; }
      .po-fil-mais { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; }
      .po-fil-mais label { display: flex; flex-direction: column; gap: 2px; font-size: .8rem; font-weight: 700; }
      .po-fil-mais input { min-height: 44px; font-size: 1rem; padding: 6px 8px; border-radius: 8px; border: 1px solid #aaa; background: #fff; }
      .po-fil-res { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .po-fg { border: 1px solid #d8d8d8; border-radius: 12px; margin: 8px 0; background: #fff; }
      .po-fg .po-fg-tit { margin: 0; font-size: 1rem; }
      .po-fg-h { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 52px; padding: 8px 12px; border: 0; background: transparent; color: inherit; text-align: left; font: inherit; font-weight: 800; cursor: pointer; border-radius: 12px; }
      .po-fg-n { min-width: 0; }
      .po-fg-c { min-width: 26px; height: 26px; padding: 0 8px; border-radius: 13px; background: #0d0d0d; color: #fff; font-size: .8rem; display: inline-flex; align-items: center; justify-content: center; }
      .po-fg-e { color: #8b1a1a; font-size: .8rem; white-space: nowrap; }
      .po-fg-s2 { color: #1f6b3a; font-size: .8rem; white-space: nowrap; }
      .po-fg-p { margin-left: auto; font-size: .8rem; font-weight: 600; color: #555; white-space: nowrap; }
      .po-fg-seta { transition: transform .18s; font-size: .9rem; }
      .po-fg-h:not(:has(.po-fg-p)) .po-fg-seta { margin-left: auto; }
      .po-fg-h[aria-expanded="true"] .po-fg-seta { transform: rotate(180deg); }
      .po-fg-b { padding: 0 10px 10px; }
      .po-sel { margin: 0; display: flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 700; font-size: .85rem; }
      .po-sel input { width: 24px; height: 24px; margin: 0; }
      .po-sel-on { outline: 2px solid var(--laranja); outline-offset: -2px; border-radius: 12px; }
      .po-lote { position: sticky; bottom: 0; z-index: 3; background: #fff; border: 1px solid #0d0d0d; border-radius: 12px; padding: 8px 10px; margin-top: 8px; box-shadow: 0 -4px 14px rgba(0, 0, 0, .14); }
      .po-lote.po-lote-edit { position: static; }
      .po-midia-cabecalho { display: flex; align-items: stretch; }
      .po-midia-cabecalho > .po-midia-topo { flex: 1; min-width: 0; }
      .po-midia-selecao { flex: 0 0 44px; justify-content: center; }
      .po-lote .po-acoes { margin: 6px 0 0; gap: 6px; }
      .po-lote .po-acoes button { flex: 1 1 auto; min-height: 44px; padding: 6px 10px; font-size: .85rem; }
      .po-lote-t { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .po-lote button[disabled] { opacity: .35; }
      @media (prefers-reduced-motion: reduce) { .po-fg-seta { transition: none; } }
      .po-grupo { margin: 14px 0 6px; font-size: .95rem; }
      .po-acoes button[disabled] { opacity: .35; }
      .po-rg h4 { margin: 14px 0 4px; }
      .po-rg-sw { display: flex; gap: 8px; align-items: center; min-height: 44px; font-weight: 700; }
      .po-rg-pausa { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 2px 0 8px; }
      .po-rg select { width: auto; min-height: 44px; padding: 4px 8px; }
      .po-rg-l { display: block; font-weight: 700; font-size: .85rem; margin: 8px 0 2px; }
      .po-rg-n { display: flex; gap: 8px; align-items: center; }
      .po-rg-n input { width: 120px; min-height: 44px; }
      .po-rg-c { border: 1px solid #d8d8d8; border-radius: 12px; margin: 12px 0; padding: 8px 12px 12px; }
      .po-rg-c legend { font-weight: 800; padding: 0 6px; }
      .po-rg-par { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin: 8px 0; }
      @media (max-width: 600px) { .po-rg-par { display: grid; grid-template-columns: minmax(0, 1fr) 96px; } .po-rg-par > span { grid-column: 1 / -1; } }
      .po-rg-par label { font-weight: 700; font-size: .85rem; }
      #overlay-postagens .po-rg-par input { width: 96px; min-height: 48px; font-size: 1rem; }
      .po-rg-lbl { margin: 2px 0 6px; font-size: .85rem; color: #444; }
      .po-rg-uso { font-size: .85rem; color: #444; }
      .po-previa { display: flex; gap: 10px; flex-wrap: wrap; padding: 4px 0; }
      .po-previa canvas { width: calc(50% - 5px); max-width: 260px; height: auto; border-radius: 8px; border: 1px solid #ddd; background: #f4f4f4; flex: none; }
      .po-previa canvas.arrastando { outline: 3px solid var(--laranja); }
      .po-previa canvas.ativa { outline: 2px solid var(--laranja); outline-offset: 1px; }
      .po-zoom { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin: 4px 0 2px; }
      .po-zoom label { font-weight: 700; font-size: .9em; }
      .po-zoom input[type=range] { flex: 1 1 120px; width: auto; min-width: 100px; }
      .po-zoom button { width: auto; min-width: 44px; min-height: 44px; }
      .po-sheet textarea, .po-sheet input[type=datetime-local], .po-sheet input[type=search] { width: 100%; box-sizing: border-box; font-size: 1rem; padding: 10px; border: 1px solid #ccc; border-radius: 8px; }
      .po-sheet textarea { min-height: 150px; font-family: inherit; }
      .po-ajuda { font-size: 0.8rem; color: #444; margin: 6px 0 0; }
      .po-ajuda > button[data-a="retoma-abrir"] { min-height: 48px; }
      .po-aviso { border-radius: 10px; padding: 9px 12px; margin: 0 0 10px; font-size: 0.9rem; background: #e8f5e9; border: 1px solid #a5d6a7; color: #1b4d1f; }
      .po-aviso.erro { background: #fde3e3; border-color: #f5b5b5; color: #8a1c1c; }
      .po-enviar { width: 100%; padding: 14px; border-radius: 10px; border: 0; background: var(--laranja); color: #0d0d0d; font-weight: 800; font-size: 1rem; cursor: pointer; min-height: 52px; }
      .po-enviar[disabled] { opacity: .55; cursor: wait; }
      .po-item { border: 1px solid #e3e3e3; border-radius: 12px; background: #fff; padding: 10px; margin: 0 0 10px; }
      .po-item .po-th { display: flex; gap: 4px; margin-bottom: 6px; }
      .po-item .po-th img { width: 52px; height: 65px; object-fit: cover; border-radius: 6px; background: #eee; }
      .po-item .po-meta { font-size: 0.8rem; color: #555; margin: 0 0 4px; overflow-wrap: anywhere; }
      .po-item .po-leg { font-size: 0.85rem; margin: 0 0 6px; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
      .po-st { font-weight: 800; font-size: 0.85rem; margin-bottom: 4px; }
      .po-st.erro { color: #8a1c1c; } .po-st.ok { color: #1b5e20; }
      .po-erro { background: #fde3e3; border: 1px solid #f5b5b5; color: #8a1c1c; border-radius: 8px; padding: 6px 9px; font-size: 0.82rem; margin: 4px 0 6px; }
      .po-acoes { display: flex; gap: 8px; flex-wrap: wrap; }
      .po-acoes button, .po-acoes a { width: auto; flex: none; padding: 10px 14px; border-radius: 8px; border: 0; font-size: 0.85rem; min-height: 44px; cursor: pointer; background: #eee; color: #222; text-decoration: none; display: inline-flex; align-items: center; font-weight: 700; box-sizing: border-box; }
      .po-acoes .po-ok { background: var(--laranja); color: #0d0d0d; } .po-acoes .po-ruim { background: #fde3e3; color: #8a1c1c; }
      .po-lista-pecas { max-height: none; }
      .po-grade { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; max-height: calc(94vh - 300px); min-height: 280px; overflow-y: auto; padding: 4px; border: 1px solid #eee; border-radius: 10px; margin-top: 8px; -webkit-overflow-scrolling: touch; }
      .po-card { position: relative; display: flex; flex-direction: column; gap: 4px; text-align: left; background: #fff; border: 2px solid #e6e6e6; border-radius: 10px; padding: 6px; cursor: pointer; color: #111; width: auto; min-height: 44px; }
      .po-card[aria-pressed="true"] { border-color: var(--laranja); background: #fff3e0; }
      .po-card img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: 7px; background: #eee; }
      .po-card b { font-size: .8rem; line-height: 1.15; overflow-wrap: anywhere; } .po-card small { color: #555; font-size: .72rem; }
      .po-card .po-ck { position: absolute; left: 10px; top: 10px; width: 24px; height: 24px; border-radius: 6px; background: #fff; border: 2px solid #999; display: inline-flex; align-items: center; justify-content: center; font-weight: 900; font-size: .9rem; }
      .po-card[aria-pressed="true"] .po-ck { background: var(--laranja); border-color: var(--laranja); color: #0d0d0d; }
      .po-barra-sel { position: sticky; bottom: 0; background: #fff; padding: 8px 0 2px; display: flex; gap: 8px; flex-wrap: wrap; z-index: 2; }
      .po-barra-sel button { flex: 1 1 140px; }
      .po-filtros { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin: 6px 0; }
      .po-filtros select { flex: 1 1 140px; min-height: 44px; font-size: .9rem; padding: 6px 8px; border-radius: 8px; border: 1px solid #ccc; background: #fff; }
      .po-oc { width: auto; flex: none; min-height: 44px; padding: 6px 12px; border-radius: 8px; border: 1px solid #ccc; background: #fff; color: #222; font-size: .8rem; font-weight: 700; cursor: pointer; }
      .po-oc[aria-pressed="true"] { background: #333; color: #fff; border-color: #333; }
      .po-presets button { font-size: .78rem; padding: 8px 10px; }
      .po-passos-man { background: #fff3e0; border: 1px solid #ffcc80; border-radius: 10px; padding: 8px 10px; font-size: 0.85rem; margin: 6px 0; }
      .po-passos-man ol { margin: 4px 0 0; padding-left: 20px; }
      /* v4.11 (FE-07): seletor de destinos de postagem independentes */
      #po-titulo { flex:1; min-width:0; }
      .po-canal { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 4px 0 2px; }
      .po-canal .po-canal-rot { font-weight: 800; font-size: .82rem; color: #333; margin-right: 2px; }
      .po-canal button { width: auto; flex: none; min-height: 44px; padding: 8px 14px; border-radius: 999px; border: 1px solid #ccc; background: #fff; color: #222; font-size: .85rem; font-weight: 700; cursor: pointer; }
      .po-canal button[aria-pressed="true"] { background: #c13584; color: #fff; border-color: #c13584; }
      .po-canal button[data-canal="whatsapp"][aria-pressed="true"] { background: #25d366; color: #0d0d0d; border-color: #25d366; }
      .po-canal button[data-canal="ambos"][aria-pressed="true"] { background: linear-gradient(90deg,#c13584 0 50%,#25d366 50% 100%); color: #fff; border-color: #c13584; }
      .po-canal button[data-destino="whatsapp"][aria-pressed="true"], .po-canal button[data-destino="whatsapp2"][aria-pressed="true"], .po-canal button[data-destino="grupo"][aria-pressed="true"] { background:#167344; border-color:#167344; color:#fff; }
      .po-canal button[data-destino="todos"][aria-pressed="true"] { background:var(--laranja,#E67E22); border-color:var(--laranja-txt,#A85200); color:#0d0d0d; }
      .po-canal .po-canal-aviso { flex-basis: 100%; margin: 2px 0 0; font-size: .78rem; color: #555; }
    
      html.po-ct-trava, html.po-ct-trava body { overflow: hidden !important; overscroll-behavior: none; }
      .overlay-sheet.po-ct { background: #1e1e1e; align-items: stretch; justify-content: stretch; z-index: var(--z-folha-2, 110); }
      .po-ct-in { display: flex; flex-direction: column; width: 100%; height: 100dvh; max-height: 100dvh; background: #1e1e1e; color: #fff; }
      .po-ct-top { flex: 0 0 auto; display: flex; align-items: center; gap: 6px; padding: 6px 8px; background: #fff; color: #111; border-bottom: 1px solid #ddd; }
      .po-ct-top h3 { margin: 0; flex: 1; font-size: 1rem; text-align: center; }
      .po-ct-top button { width: auto; min-height: 44px; padding: 6px 12px; border-radius: 10px; border: 1px solid #999; background: #f3f3f3; color: #111; font-weight: 700; cursor: pointer; }
      .po-ct-top button.ok { background: var(--laranja,#E67E22); border-color: var(--laranja-txt,#A85200); color: #0d0d0d; }
      .po-ct-top button:disabled { opacity: .45; cursor: default; }
      @media (max-width: 420px) { .po-ct-top { flex-wrap: wrap; justify-content: space-between; gap: 6px; } .po-ct-top h3 { order: -1; flex: 1 0 100%; text-align: left; } .po-ct-top button { flex: 1 1 auto; padding: 6px 8px; font-size: .85rem; } .po-ct-top button.ok { flex-grow: 1.4; } }
      .po-ct-palco { flex: 1 1 0; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 8px; overflow: hidden; }
      .po-ct-cv { display: block; touch-action: none; background: #444; box-shadow: 0 0 0 1px #000; user-select: none; -webkit-user-select: none; }
      .po-ct-dica { margin: 0; padding: 6px 12px; font-size: .82rem; line-height: 1.35; text-align: center; color: #f5f5f5; background: #333; }
      .po-ct-linha { flex: 0 0 auto; display: flex; gap: 8px; align-items: center; justify-content: center; flex-wrap: wrap; padding: 2px 8px 6px; font-size: .82rem; color: #e6e6e6; }
      .po-ct-linha button { width: auto; min-height: 44px; padding: 6px 14px; border-radius: 10px; border: 1px solid #777; background: #2b2b2b; color: #fff; font-weight: 700; cursor: pointer; }
      .po-ct-linha button[aria-pressed="false"] { background: var(--laranja,#E67E22); border-color: var(--laranja-txt,#A85200); color: #0d0d0d; }
      #po-ct-st { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 70vw; }
      .po-ct-palco { position: relative; }
      .po-ct-toast { position: absolute; left: 12px; right: 12px; bottom: 12px; padding: 8px 12px; border-radius: 10px; background: rgba(0,0,0,.85); color: #fff; font-size: .85rem; text-align: center; opacity: 0; pointer-events: none; transition: opacity .15s; }
      .po-ct-toast.on { opacity: 1; }
      .po-ct-toast.erro { background: #8a1c0c; font-weight: 700; }
      .po-ct-baixo { flex: 0 1 auto; max-height: 44dvh; overflow-y: auto; background: #fff; color: #111; padding: 8px 10px calc(10px + env(safe-area-inset-bottom)); border-top: 3px solid var(--laranja,#E67E22); }
      .po-ct-abas { display: flex; gap: 6px; margin-bottom: 8px; }
      .po-ct-abas button { flex: 1 1 0; width: auto; min-height: 44px; padding: 4px 4px; border-radius: 10px; border: 1px solid #bbb; background: #f6f6f6; color: #111; font-weight: 700; font-size: .85rem; cursor: pointer; }
      .po-ct-abas button[aria-pressed="true"] { background: var(--laranja,#E67E22); border-color: var(--laranja-txt,#A85200); color: #0d0d0d; }
      .po-ct-baixo .po-ajuda { color: #444; }
      .po-ct-modelos { display: flex; gap: 8px; overflow-x: auto; padding: 2px 2px 8px; -webkit-overflow-scrolling: touch; }
      .po-ct-modelos button { flex: 0 0 auto; width: auto; min-width: 84px; min-height: 96px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 6px 8px; border-radius: 12px; border: 2px solid #ccc; background: #fff; color: #444; cursor: pointer; }
      .po-ct-modelos button b { font-size: .8rem; color: #111; }
      .po-ct-modelos button small { font-size: .7rem; color: #555; max-width: 92px; text-align: center; line-height: 1.1; }
      .po-ct-modelos button[aria-pressed="true"] { border-color: var(--laranja,#E67E22); background: #FFF3E6; color: var(--laranja-txt,#A85200); }
      .po-ct-modelos button:disabled { opacity: .4; cursor: default; }
      .po-ct-slots, .po-ct-fotos { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0; }
      .po-ct-slot, .po-ct-foto { position: relative; width: 64px; min-height: 0; aspect-ratio: var(--asp, .5625); padding: 0; border: 3px solid transparent; border-radius: 8px; overflow: hidden; background: #eee; cursor: pointer; }
      .po-ct-slot { touch-action: none; border-color: #ccc; }
      .po-ct-slot img, .po-ct-foto img { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
      .po-ct-slot[aria-pressed="true"], .po-ct-foto[aria-pressed="true"] { border-color: var(--laranja,#E67E22); }
      .po-ct-slot .vazio { display: flex; align-items: center; justify-content: center; height: 100%; font-size: 1.6rem; color: #777; }
      .po-ct-slot.arrastando { opacity: .55; outline: 2px dashed var(--laranja-txt,#A85200); }
      .po-ct-slot.alvo { outline: 3px solid #1b7f3b; }
      .po-ct-slot .po-n, .po-ct-foto .po-n { position: absolute; left: 3px; top: 3px; }
      .po-ct-acoes { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; }
      .po-ct-acoes button { width: auto; min-height: 44px; padding: 6px 14px; border-radius: 10px; border: 1px solid #999; background: #f6f6f6; color: #111; font-weight: 700; cursor: pointer; }
      .po-ct-acoes button:disabled { opacity: .45; cursor: default; }
      .po-ct-h { margin: 10px 0 2px; font-size: .9rem; }
      .po-ct-sl { display: grid; grid-template-columns: 1fr auto; gap: 2px 10px; align-items: center; margin: 0 0 16px; }
      .po-ct-sl label { font-weight: 700; font-size: .9rem; }
      .po-ct-sl output { min-width: 52px; text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
      .po-ct-sl input[type=range] { grid-column: 1 / -1; width: 100%; height: 44px; margin: 0; accent-color: var(--laranja,#E67E22); }
      .po-ct-sl input[type=color] { grid-column: 1 / -1; width: 100%; height: 44px; padding: 2px; border: 1px solid #999; border-radius: 8px; background: #fff; }
      .po-ct-cor { display: inline-flex; align-items: center; gap: 6px; }
      .po-ct-cor i { width: 18px; height: 18px; border-radius: 50%; border: 1px solid #777; display: inline-block; }
      .po-midias.asp-9 .po-m { width: 62px; height: 110px; }
      .po-midias.asp-4 .po-m { width: 80px; height: 100px; }
      .po-mo { display: flex; flex-direction: column; align-items: center; gap: 4px; }
      .po-mo .po-m { touch-action: none; cursor: grab; }
      .po-mo .po-m img { pointer-events: none; }
      .po-m.arrastando { opacity: .5; outline: 2px dashed var(--laranja-txt,#A85200); }
      .po-m.alvo { outline: 3px solid #1b7f3b; }
      .po-mo-b { display: flex; gap: 4px; }
      .po-mo-b button { width: 44px; min-height: 44px; padding: 0; border-radius: 8px; border: 1px solid #999; background: #fff; font-size: 1rem; cursor: pointer; }
      .po-mo-b button:disabled { opacity: .35; cursor: default; }
      .po-gerar.asp-9 .po-ger-i img { width: 48px; height: 85px; }
      .po-gerar.asp-4 .po-ger-i img { width: 48px; height: 60px; }
      .po-sheet { position: relative; }
      .po-terminou { flex: 0 0 auto; margin: 6px 0 0; background: #1e1e1e; color: #fff; border-radius: 14px; padding: 10px 12px; box-shadow: 0 -4px 14px rgba(0,0,0,.25); }
      .po-terminou[hidden] { display: none; }
      .po-terminou p { margin: 0 0 8px; font-size: .9rem; }
      .po-terminou-b { display: flex; gap: 8px; flex-wrap: wrap; }
      .po-terminou-b button { width: auto; min-height: 44px; padding: 6px 14px; border-radius: 10px; border: 1px solid #777; background: #2b2b2b; color: #fff; font-weight: 700; cursor: pointer; }
      .po-terminou-b button.ok { background: var(--laranja,#E67E22); border-color: var(--laranja-txt,#A85200); color: #0d0d0d; }
      .po-m .po-c { position: absolute; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,.75); color: #fff; font-size: .6rem; text-align: center; padding: 1px 0; pointer-events: none; }
      .po-multi .po-escolhida button[data-mx] { width: 44px; min-height: 44px; }
    `,document.head.appendChild(s)}function montar(){if($("overlay-postagens"))return;css();const o=document.createElement("div");o.className="overlay-sheet",o.id="overlay-postagens",o.innerHTML='<div class="sheet sheet-po po-sheet" role="dialog" aria-modal="true" aria-labelledby="po-titulo"><div class="sheet-topo"><h3 id="po-titulo" style="margin:0;">📸 Postagens</h3><button type="button" class="btn-fechar tk-fechar" id="po-fechar" aria-label="Fechar">✕</button></div><div class="po-abas tk-abas" role="tablist" id="po-abas"></div><div id="po-corpo"></div></div>',document.body.appendChild(o),o.addEventListener('toggle',e=>{const k=e.target.dataset?.filaDetalhe;if(k)e.target.open?filaDetalhesAbertos_.add(k):filaDetalhesAbertos_.delete(k);},true),$("po-fechar").addEventListener("click",fechar),ligarConfigVisuais_(),ligarOrdem_(),ligarTerminou_(),$("po-corpo").addEventListener("change",ev=>{const sp=ev.target.closest&&ev.target.closest("[data-sp]");if(sp){const id=sp.dataset.sp;return sp.checked?semPrecoIds[id]=!0:delete semPrecoIds[id],nova&&nova.p&&!nova.legendaMexida&&(nova.legenda=legendaPadrao()),nova&&(nova.previa=!1),desenhar()}const cb=ev.target.closest&&ev.target.closest("[data-cv-tipo]");if(!cb)return;const tipo=cb.dataset.cvTipo,c=lerCfgVis_(),marcados=Array.from(document.querySelectorAll('[data-cv-tipo="'+tipo+'"]')).filter(x=>x.checked).map(x=>x.dataset.cvId);if(!marcados.length){cb.checked=!0;return}c[tipo]=marcados,salvarCfgVis_(c)}),$("po-abas").addEventListener("click",ev=>{const b=ev.target.closest("[data-aba]");b&&(abaAtual=b.dataset.aba,aviso="",abaAtual==="regras"&&(rgForm=null,rgMsg="",rgReorg=null),desenhar(),(abaAtual==="config"||abaAtual==="nova")&&puxarVisuais_().then(mudou=>{mudou&&abaAtual===b.dataset.aba&&desenhar()}),abaAtual==="videos"&&($("po-corpo").scrollTop=0),abaAtual==="fotos"?carregarFotos():abaAtual!=="nova"&&abaAtual!=="videos"&&carregarFila())}),$("po-corpo").addEventListener("change",ev=>{const t=ev.target;if(t.dataset.vlibSel){t.checked?videosSelecionados_.add(t.dataset.vlibSel):videosSelecionados_.delete(t.dataset.vlibSel);}if(t.id==="po-videos-arq"&&t.files?.length){adicionarBibliotecaVideos_(Array.from(t.files));t.value="";}}),$("po-corpo").addEventListener("click",clique),$("po-corpo").addEventListener("click",()=>{abaAtual==="nova"&&agendarRascunho_()}),$("po-corpo").addEventListener("input",entrada),$("po-corpo").addEventListener("input",()=>{abaAtual==="nova"&&agendarRascunho_()}),$("po-corpo").addEventListener("input",e=>{e.target&&e.target.matches&&e.target.matches(".po-it-top input[type=range]")&&leituras_()}),$("po-corpo").addEventListener("toggle",e=>{e.target&&e.target.id==="po-det"&&nova&&(nova.detTx=e.target.open)},!0),document.addEventListener("tk:camada-fechada",ev=>{ev.detail.chave==="overlay-postagens"&&parar()})}function fechar(){document.querySelectorAll("#overlay-postagens video").forEach(v=>v.pause());parar(),fecharComHistorico_("overlay-postagens")}function parar(){pollTimer&&(clearInterval(pollTimer),pollTimer=null)}async function abrir(){postadasPedido_=null,carregarPostadas_(),window.TKFotosNovas&&TKFotosNovas.carregar(()=>{const f=document.activeElement;abaAtual==="nova"&&nova&&!nova.p&&!(f&&/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName))&&desenhar()}),montar(),abrirComHistorico_("overlay-postagens"),nova||await restaurarRascunho_(),nova||novaVazia(),await carregarBibliotecaVideos_().catch(()=>{aviso="Não consegui abrir a biblioteca de vídeos. Tente de novo.";avisoErro=true;}),desenhar(),retomarPreparacoes_(),puxarVisuais_().then(mudou=>{mudou&&(abaAtual==="nova"||abaAtual==="config")&&desenhar()}),document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"&&abaAtual==="nova")guardarRascunhoAgora_();document.visibilityState==="visible"&&!document.querySelector(".ed-wrap.full")&&puxarVisuais_().then(mudou=>{mudou&&(abaAtual==="nova"||abaAtual==="config")&&!document.querySelector(".ed-wrap.full")&&desenhar()})}),window.addEventListener("pagehide",()=>{abaAtual==="nova"&&guardarRascunhoAgora_()}),await carregarFila(),carregarFotos(!0),parar(),pollTimer=setInterval(()=>{$("overlay-postagens").classList.contains("aberto")&&abaAtual!=="nova"&&abaAtual!=="regras"&&abaAtual!=="videos"&&!ocupado&&carregarFila(!0)},window.TK_POSTAGENS_POLL_MS||15e3)}function novaVazia(lote){if(nova)for(const m of [...(nova.livre||[]),...(nova.midias||[])])preparacoesAtivas_.get(m)?.abort();nova={lote:lote||nova&&nova.lote||[],modoLivre:!1,modoCli:!1,tx:{},tam:{},larg:{},todos:!1,ajuste:"inteira",moverFoto:!1,itemSel:null,ext:[],liberados:{},livre:[],seqAgenda:!0,link:"",p:null,midias:[],tipo:"story",template:"classico",legenda:"",quando:"sequencia",data:"",manual:!1,busca:"",legendaMexida:!1,previa:!1,oculto:{},preset:{},fg:"",fc:"",selPecas:[],grupoClientes:!0,status2:!0,canal:"ambos",destTocado:!1},aplicarDestinos_(nova,destinosPadrao_())}async function carregarFila(silencioso){const r=await ig("/posts?limite=250"),antes=JSON.stringify([fila,conectado,usuarioIg,regrasCfg,usoCanais,saudePo_]);r&&r.ok?(fila=r.posts||[],conectado=!!r.conectado,motivo2_=String(r.status2Motivo||""),disp_={instagram:!!r.conectado,whatsapp2:r.status2Disponivel!==void 0?!!r.status2Disponivel:null,grupo:r.grupoClientesDisponivel!==void 0?!!r.grupoClientesDisponivel:null},nova&&!nova.destTocado&&aplicarDestinos_(nova,destinosPadrao_()),usuarioIg=r.usuario||"",regrasOk=r.regras===1&&!!r.config,regrasCfg=regrasOk?r.config:null,usoCanais=r.uso24h||null,cotaIgInfo=r.cotaIg||null,podeRegras=!!r.podeRegras,saudePo_=r.saude||null):silencioso||(fila=[],aviso=erroTxt(r),avisoErro=!0),!(silencioso&&antes===JSON.stringify([fila,conectado,usuarioIg,regrasCfg,usoCanais,saudePo_]))&&abaAtual!=="videos"&&desenhar()}async function carregarFotos(silencioso){const r=await ig("/fotos?status="+encodeURIComponent(fotosFiltro)+"&limite=80");r&&r.ok?(fotos=r.fotos||[],fotosConta=r.contagens||{}):silencioso||(fotos=fotos||[],aviso=erroTxt(r),avisoErro=!0),abaAtual==="fotos"&&desenhar()}function whatsBonito(w){return TKPadrao.telefone(w)}function htmlFotos(){const f=formFoto,c=fotosConta||{};let h='<div class="po-chips" role="group" aria-label="Filtrar fotos" style="margin-bottom:8px">'+[["nova","Novas"],["usada","Já usadas"],["descartada","Descartadas"]].map(x=>'<button type="button" data-ff="'+x[0]+'" aria-pressed="'+(fotosFiltro===x[0])+'">'+x[1]+(c[x[0]]?" ("+c[x[0]]+")":"")+"</button>").join("")+'<button type="button" data-a="fotoform" style="background:#fde7f3;border-color:#c13584">➕ Adicionar foto recebida</button></div>';return f.aberto&&(h+='<div class="po-passo" style="border-color:#c13584"><h4>➕ Foto que um cliente mandou</h4><label for="po-f-arq" class="po-ajuda" style="font-weight:700;margin:0 0 4px;display:block">Foto(s) (JPG, PNG ou WEBP)</label><input type="file" id="po-f-arq" accept="image/jpeg,image/png,image/webp,image/*" multiple><label for="po-f-whats" class="po-ajuda" style="font-weight:700;margin:8px 0 2px;display:block">WhatsApp de quem mandou (com DDD)</label><input type="tel" id="po-f-whats" value="'+esc(f.whats)+'" placeholder="(88) 99999-9999" autocomplete="off"><label for="po-f-ig" class="po-ajuda" style="font-weight:700;margin:8px 0 2px;display:block">Instagram (se não tiver o WhatsApp)</label><input type="text" id="po-f-ig" value="'+esc(f.ig)+'" placeholder="@usuario" autocomplete="off" autocapitalize="none"><label for="po-f-obs" class="po-ajuda" style="font-weight:700;margin:8px 0 2px;display:block">Observação (opcional)</label><input type="text" id="po-f-obs" value="'+esc(f.obs)+'" maxlength="300" autocomplete="off"><p class="po-ajuda"><b>Obrigatório:</b> o WhatsApp <b>ou</b> o Instagram (pelo menos um). Se o WhatsApp já tem cadastro no site, a foto é ligada à conta sozinha. Se só tiver o Instagram e já houve foto dessa pessoa, uso os mesmos dados.</p>'+(f.msg?'<div class="po-aviso'+(f.erro?" erro":"")+'" role="status">'+esc(f.msg)+"</div>":"")+'<button type="button" class="po-enviar" data-a="fotosalvar"'+(f.ocupado?" disabled":"")+">"+(f.ocupado?"Enviando…":"Salvar foto(s)")+"</button></div>"),fotos===null?h+'<p class="po-ajuda">Carregando…</p>':fotos.length?(h+='<p class="po-ajuda" role="status">Toque na caixa ao lado da foto para selecionar. Toque na imagem para ampliar.</p>'+fotos.map(x=>'<div class="po-item" data-fid="'+x.id+'" style="outline-offset:2px;border-color:'+(selFotos.has(x.id)?"#c13584":"#e3e3e3")+'"><div style="display:flex;gap:10px;align-items:flex-start"><label style="display:flex;align-items:center;min-height:44px;min-width:32px"><input type="checkbox" data-fsel="'+x.id+'"'+(selFotos.has(x.id)?" checked":"")+' aria-label="Escolher a foto de '+esc(x.nome||x.instagram||x.whats||"cliente")+'"></label><a href="'+esc(x.url)+'" target="_blank" rel="noopener" aria-label="Abrir a foto inteira"><img ' + atribSrc(x.url) + ' alt="" loading="lazy" style="width:72px;height:96px;object-fit:cover;border-radius:8px;background:#eee"></a><div style="flex:1;min-width:0"><div class="po-st">'+esc(x.nome||(x.vinculo==="nenhum"?"Sem cadastro":"Cliente"))+'</div><p class="po-meta">'+(x.whats?"📱 "+esc(whatsBonito(x.whats)):"")+(x.instagram?" · 📷 @"+esc(x.instagram):"")+'</p><p class="po-meta">'+(x.origem==="cliente"?"🧡 Enviada pelo cliente no site":"👤 Anexada pela equipe"+(x.criadoPor?" ("+esc(x.criadoPor)+")":""))+" · "+({conta:"ligada à conta",historico:"dados de foto anterior",nenhum:"só com os dados informados"}[x.vinculo]||"")+"</p>"+(x.obs?'<p class="po-leg">“'+esc(x.obs)+"”</p>":"")+'</div></div><div class="po-acoes" style="margin-top:6px">'+(fotosFiltro==="nova"?'<button type="button" class="po-ruim" data-fa="descartar" data-id="'+x.id+'">Descartar</button>':'<button type="button" data-fa="restaurar" data-id="'+x.id+'">Voltar para novas</button>')+"</div></div>").join(""),selFotos.size&&(h+='<div style="position:sticky;bottom:0;background:#fff;padding:8px 0"><button type="button" class="po-enviar" data-a="fotousar">📱 Colocar '+selFotos.size+" na fila de Story</button></div>"),h):h+'<p class="po-ajuda">'+{nova:"Nenhuma foto nova. Os clientes mandam pela conta deles no site, e você também pode adicionar as que chegam pelo WhatsApp.",usada:"Nenhuma foto usada ainda.",descartada:"Nenhuma foto descartada."}[fotosFiltro]+"</p>"}function reduzirFoto(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),img=new Image;img.onload=()=>{try{const r=Math.min(1,1280/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(img.width*r)),c.height=Math.max(1,Math.round(img.height*r));const x=c.getContext("2d");x.fillStyle="#fff",x.fillRect(0,0,c.width,c.height),x.drawImage(img,0,0,c.width,c.height);let q=.86;const t=()=>c.toBlob(b=>{if(!b){URL.revokeObjectURL(url),rej(new Error("Não consegui preparar a foto."));return}if(b.size>2.4*1048576&&q>.5){q-=.12,t();return}URL.revokeObjectURL(url),res(b)},"image/jpeg",q);t()}catch(e){URL.revokeObjectURL(url),rej(new Error("Não consegui preparar a foto."))}},img.onerror=()=>{URL.revokeObjectURL(url),rej(new Error("Não consegui abrir "+(file.name||"a foto")+". Use JPG, PNG ou WEBP."))},img.src=url})}async function salvarFotosEquipe(){const f=formFoto,arq=$("po-f-arq"),lista=arq&&arq.files?Array.from(arq.files):[],s=sessao(),whats=String(f.whats||"").replace(/\D/g,""),ig2=String(f.ig||"").trim(),falha=t=>{f.msg=t,f.erro=!0,desenhar()};if(!lista.length)return falha("Escolha a foto.");if(!whats&&!ig2)return falha("Coloque o WhatsApp ou o Instagram de quem mandou a foto (pelo menos um).");if(whats&&whats.length<10)return falha("WhatsApp incompleto: coloque com DDD (ex.: 88 99999-9999).");if(!s)return falha("Entre com o seu login para anexar a foto.");f.ocupado=!0,f.msg="",desenhar();let ok=0,ultimo=null,erro="";for(const file of lista)try{const blob=await reduzirFoto(file),q="?whats="+encodeURIComponent(whats)+"&ig="+encodeURIComponent(ig2)+"&obs="+encodeURIComponent(f.obs||"")+"&por="+encodeURIComponent((typeof funcionarioNome!="undefined"?funcionarioNome:"")||""),r=await fetch(INSTAGRAM_URL+"/fotos/nova"+q,{method:"POST",headers:{"X-TK-Whats":s.whatsapp,"X-TK-Sessao":s.sessao,"Content-Type":"image/jpeg"},body:blob}),j=await r.json();if(r.ok&&j&&j.ok)ok++,ultimo=j;else{erro=j&&j.erro||"Não consegui enviar agora.";break}}catch(e){erro=e&&e.message||"Sem conexão. Verifique a internet e tente de novo.";break}if(f.ocupado=!1,erro&&!ok)return falha(erro);const vinc=ultimo&&{conta:"Ligada à conta de "+(ultimo.nome||"cliente")+".",historico:"Usei os dados de uma foto anterior"+(ultimo.nome?" ("+ultimo.nome+")":"")+".",nenhum:"Salva só com os dados informados (não achei cadastro)."}[ultimo.vinculo]||"";f.msg=ok+(ok>1?" fotos salvas. ":" foto salva. ")+vinc+(erro?" Parei em um erro: "+erro:""),f.erro=!!erro,f.whats="",f.ig="",f.obs="",fotosFiltro="nova",await carregarFotos(!0)}function fotoParaLivre(x){return{fotoId:x.id,tipo:"imagem",url:x.url,nome:x.nome||(x.instagram?"@"+x.instagram:"")||whatsBonito(x.whats)||"Cliente",hora:"",pos:{}}}function usarFotos(){const ids=Array.from(selFotos),escolhidas=(fotos||[]).filter(x=>ids.indexOf(x.id)!==-1);escolhidas.length&&(nova||novaVazia(),nova.modoCli||(nova.livre.forEach(m=>{try{m.fotoId||URL.revokeObjectURL(m.url)}catch(e){}}),nova.livre=[]),nova.modoCli=!0,nova.modoLivre=!1,nova.p=null,nova.multi=!1,nova.midias=[],nova.tipo="story",nova.template="elausa",nova.manual=!1,nova.previa=!1,escolhidas.forEach(x=>{nova.livre.some(m=>m.fotoId===x.id)||nova.livre.push(fotoParaLivre(x))}),selFotos.clear(),abaAtual="nova",carregarFotosNovas(),aviso=escolhidas.length+(escolhidas.length>1?" fotos prontas":" foto pronta")+" para o Story. Ajuste o texto, arraste na foto e escolha o horário.",avisoErro=!1,desenhar())}function pecasAtivas(){let l=[];try{l=typeof produtos!="undefined"&&Array.isArray(produtos)?produtos:[]}catch(e){l=[]}return l.filter(p=>!(typeof ehInativo_=="function"&&ehInativo_(p)))}function semAc(s){return String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase()}function pecaDe_(m){return m&&m.peca||nova&&nova.p||null}
function juntarMidias_(ps){const out=[];ps.forEach(p=>{let primeira=!0;midiasDaPeca(p).forEach(m=>{m.peca=p;const ok=m.tipo==="imagem"&&primeira&&!postadaDaPeca_(p,m.url);m.sel=ok,ok&&(primeira=!1),out.push(m)})});return out}
/* v7.49.0: fotos já postadas (qualquer canal; publicado ou "Publicado sem confirmação") vêm desmarcadas, com o selo "Postada há N dias".
 * A pessoa pode marcar e usar normalmente. A postagem leva as fotos ORIGINAIS usadas (inclusive as de colagem) em `fotosOrigem`. */
var postadasRes_=null,postadasPedido_=null;
function resolvPostadas_(){return postadasRes_&&window.TKFotosNovas?postadasRes_:null}
function postadaDaPeca_(p,u){const r=resolvPostadas_();return r&&p&&u?r.em(p,u):""}
function postadaEm_(m){if(!m||m.tipo==="video"||m.colagem||Array.isArray(m.origens)||!/^https:\/\//i.test(String(m.url||"")))return"";return postadaDaPeca_(pecaDe_(m),m.url)}
function origensDe_(m){if(!m||m.tipo==="video")return[];if(Array.isArray(m.origens))return m.origens.slice();const p=pecaDe_(m);if(!p||!window.TKFotosNovas)return[];return TKFotosNovas.fotosDe(p).indexOf(String(m.url||""))!==-1?[{u:String(m.url),p:String(p.ID)}]:[]}
function carregarPostadas_(){if(postadasPedido_)return postadasPedido_;postadasPedido_=ig("/post/fotos-postadas").then(r=>{if(r&&r.ok&&window.TKFotosNovas){postadasRes_=TKFotosNovas.resolvedor(r);aplicarPostadasTarde_();return!0}postadasPedido_=null;return!1}).catch(()=>{postadasPedido_=null;return!1});return postadasPedido_}
function aplicarPostadasTarde_(){if(!nova)return;const livre=nova.modoLivre||nova.modoCli;if(!livre&&nova.p&&nova.postadasPendente&&!nova.selMexida&&!nova.colUndo&&!nova.multi){nova.midias.forEach(m=>{m.tipo==="imagem"&&!m.colagem&&!Array.isArray(m.origens)&&(m.sel=!postadaEm_(m))}),ajustarSelecao()}nova.postadasPendente=!1;const foco=document.activeElement;abaAtual==="nova"&&!(foco&&/^(INPUT|TEXTAREA|SELECT)$/.test(foco.tagName))&&desenhar()}
function htmlAvisoPostadas_(n){if(!resolvPostadas_())return"";const cat=n.midias.filter(m=>m.tipo==="imagem"&&!m.colagem&&!Array.isArray(m.origens)&&/^https:\/\//i.test(String(m.url||""))),pos=cat.map(postadaEm_).filter(Boolean);if(!cat.length||!pos.length)return"";if(pos.length===cat.length){const ult=pos.slice().sort().pop();return'<p class="po-postadas-aviso" role="status"><b>'+(n.multi?"Todas as fotos destes produtos já foram postadas":cat.length>1?"Todas as "+cat.length+" fotos deste produto já foram postadas":"A foto deste produto já foi postada")+"</b> (a mais recente "+esc(TKFotosNovas.quando(ult))+"). Toque numa foto para usar de novo.</p>"}return'<p class="po-ajuda po-postadas-dica">'+(cat.length-pos.length===1?"1 foto nova":cat.length-pos.length+" fotos novas")+" para postar. As já postadas vêm desmarcadas, com o selo “Postada”: toque para usar mesmo assim.</p>"}
function sinalPeca_(p){const r=resolvPostadas_();if(!r)return"";const s=r.resumo(p);return s?'<span class="po-sinal'+(s.todas?" po-sinal-ok":" po-sinal-novas")+'">'+esc(s.texto)+"</span>":""}
function defsAtivos_(m){try{const[W,H]=tamanhoAlvo(),l=itensTemplate(nova.template,infoPeca(pecaDe_(m)),W,H),o={};return l.forEach(it=>{o[it.k]=it.t}),o}catch(e){return{}}}
function alvosEscopo_(m){if(!nova.todos)return m?[m]:[];const l=itensDaPostagem();return nova.multi&&nova.escopo!=="todas"&&m?l.filter(x=>x.tipo==="imagem"&&pecaDe_(x)===pecaDe_(m)):l}
function htmlMulti_(){const ps=nova.pecasMulti||[];return'<div class="po-multi"><p class="po-ajuda" style="margin:0 0 6px">'+ps.length+" produtos juntos. As fotos de todos aparecem juntas abaixo e cada foto leva os dados do seu produto.</p>"+ps.map(p=>'<div class="po-escolhida" style="margin-bottom:6px"><img ' + atribSrc(fotoMini(p.Foto_URL,120)) + ' alt="" width="40" height="50" style="border-radius:6px;object-fit:cover"><div><b>'+esc(p.Nome)+'</b><small style="display:block;color:#555">'+esc(p.Codigo||"")+" · "+esc(ehSemPreco_(p)?"Consulte valor":formatarReal(precoAvista(p))+" à vista")+'</small></div><button type="button" data-mx="'+esc(p.ID)+'" aria-label="Tirar '+esc(p.Nome)+' desta postagem">✕</button></div>').join("")+'<button type="button" data-a="trocar">Trocar os produtos</button></div>'}
function midiasDaPeca(p){const out=TKPadrao.fotos(p,u=>/^https:\/\//i.test(u)).slice(0,10).map(u=>({url:u,tipo:"imagem",sel:!postadaDaPeca_(p,u)})),v=String(p.Video_URL||"").trim();return/^https:\/\//i.test(v)&&typeof ehVideoDireto=="function"&&ehVideoDireto(v)&&out.push({url:v,tipo:"video",sel:!1}),out}function escolherPeca(id){const p=pecasAtivas().find(x=>String(x.ID)===String(id));p&&(nova.p=p,nova.multi=!1,nova.selMexida=!1,nova.postadasPendente=!resolvPostadas_(),nova.midias=midiasDaPeca(p),nova.col=null,nova.colUndo=null,nova.legendaMexida=!1,nova.previa=!1,ajustarSelecao(),nova.legenda=legendaPadrao(),desenhar())}function ajustarSelecao(){const m=nova.midias,sel=m.filter(x=>x.sel);if(nova.tipo==="feed"){let achou=!1;if(m.forEach(x=>{x.sel=x.tipo==="imagem"&&x.sel&&!achou?achou=!0:!1}),!achou){const f=m.find(x=>x.tipo==="imagem"&&!postadaEm_(x));f&&(f.sel=!0)}}else if(nova.tipo==="reels"){const v=m.find(x=>x.tipo==="video");m.forEach(x=>{x.sel=x===v})}else if(nova.tipo==="carrossel"){sel.length<2&&m.filter(x=>x.tipo==="imagem"&&!postadaEm_(x)).slice(0,10).forEach(x=>{x.sel=!0});let n=0;m.forEach(x=>{x.sel&&++n>10&&(x.sel=!1)})}else nova.tipo==="story"&&(sel.length||m.filter(x=>x.tipo==="imagem"&&!postadaEm_(x)).slice(0,3).forEach(x=>{x.sel=!0}))}function precoAvista(p){return Number(p.Preco)*(1-DESCONTO_AVISTA)}function legendaBloco_(p){const l=[String(p.Nome||"").trim(),""];ehSemPreco_(p)?l.push("💰 Consulte valor pelo WhatsApp"):Number(p.Preco)>0&&l.push("💰 "+formatarReal(precoAvista(p))+" à vista ("+(window.TKPadrao?TKPadrao.descontoTxt():"10%")+" de desconto) · "+formatarReal(p.Preco)+" no cartão");const tam=typeof textoPlano=="function"?textoPlano(p.Tamanhos):p.Tamanhos;return String(tam||"").trim()&&l.push("📏 Tamanhos: "+String(tam).trim()),l.push("🛍️ Código: "+(p.Codigo||""),"📍 Rua Dr. Moreira da Rocha 759, Crateús-CE","👉 "+linkProduto(p)),l.join(`
`)}
function legendaPadrao(){const p=nova.p;if(!p)return"";if(nova.multi){const ps=[];itensDaPostagem().forEach(m=>{const q=pecaDe_(m);q&&ps.indexOf(q)===-1&&ps.push(q)});return ps.length||ps.push(p),ps.map(legendaBloco_).join(`

`)+`

`+HASHTAGS}return legendaBloco_(p)+`

`+HASHTAGS}
function desenhar(){for(const [m,c] of preparacoesAtivas_)if(!nova||![...(nova.livre||[]),...(nova.midias||[])].includes(m))c.abort();const abas=$("po-abas"),corpo=$("po-corpo");if(!abas||!corpo)return;const nMan=(fila||[]).filter(x=>x.status==="manual_pendente").length,nFila=(fila||[]).filter(x=>["agendado","processando","erro"].indexOf(x.status)!==-1||zapPendentePub_(x)).length;abas.innerHTML=[["nova","Nova postagem"],["videos","Vídeos"],["fila","Fila"+(nFila?" ("+nFila+")":"")],["manual","Postar à mão"+(nMan?" ("+nMan+")":"")],["fotos","Fotos de clientes"+(fotosConta.nova?" ("+fotosConta.nova+")":"")],["hist","Já postadas"],["regras","🛡️ Regras"],["config","⚙️ Visuais"]].map(a=>'<button type="button" role="tab" data-aba="'+a[0]+'" aria-selected="'+(abaAtual===a[0])+'">'+esc(a[1])+"</button>").join("");const topo=(aviso?'<div class="po-aviso'+(avisoErro?" erro":"")+'" role="status">'+esc(aviso)+"</div>":"")+(conectado===!1?'<div class="po-aviso erro">O Instagram não está conectado. Só o Admin total conecta (Conexões → Instagram). Enquanto isso, só dá para preparar Story com link para postar à mão.</div>':""),chipsAntes=corpo.querySelector(".po-chips-h"),rolou=chipsAntes?chipsAntes.scrollLeft:0;corpo.innerHTML=topo+(abaAtual==="nova"?htmlNova():abaAtual==="videos"?htmlBibliotecaVideos_():abaAtual==="fila"?htmlFila(["agendado","processando","erro"],"Nada na fila agora."):abaAtual==="manual"?htmlManual():abaAtual==="fotos"?htmlFotos():abaAtual==="config"?htmlConfigVisuais_():abaAtual==="regras"?htmlRegras_():htmlFila(["publicado","manual_feito"],"Ainda não há postagens feitas por aqui."));hidratarMinisFila_(corpo);const chipsDepois=corpo.querySelector(".po-chips-h");if(chipsDepois){chipsDepois.scrollLeft=rolou;const sel=chipsDepois.querySelector('[aria-pressed="true"]');if(sel){const a=sel.offsetLeft,b=a+sel.offsetWidth;(a<chipsDepois.scrollLeft||b>chipsDepois.scrollLeft+chipsDepois.clientWidth)&&(chipsDepois.scrollLeft=a-12)}}abaAtual==="config"&&setTimeout(pintarAbertas_,0),abaAtual==="nova"&&nova&&nova.p!==void 0&&deveMostrarPrevia()&&pintarPrevia(),_gerHtml=abaAtual==="nova"&&nova?htmlGerar_(nova):"",terminouChecar_(),abaAtual==="nova"&&agendarRascunho_()}const vzTrab={},vzAbertos={},FUNDOS_OK=["foto","baixo","baixo-leve","ambos","topo","baixo-dir","direita","rodape","energia","arte"],INFO_AMOSTRA={nome:"Vestido Longo Floral",avista:"R$ 89,90",cheio:"R$ 99,89",codigo:"TK-0000",tam:"P, M, G",cores:"Branco, preto",cat:"Vestidos",gen:"Feminino Adulto",comLink:!1,semPreco:!1},NOMES_AMOSTRA={curto:"Vestido Floral",medio:"Vestido Longo Floral",longo:"Conjunto Feminino Alfaiataria Premium Manga Longa"},infoAmostraDe_=id=>Object.assign({},INFO_AMOSTRA,{nome:NOMES_AMOSTRA[EDT.sel[id]&&EDT.sel[id].amostra||"medio"]||INFO_AMOSTRA.nome});function contLetras_(id,c){if(!c||c.tipo!=="texto")return"";const info=infoAmostraDe_(id),t=String(c.t==null?"":c.t).replace(/\{(nome|avista|cheio|codigo|tam|cores|cat|gen)\}/g,(m,k)=>info[k]==null?"":info[k]),mx=c.max==null?MAX_PADRAO[c.papel||"extra"]||60:Number(c.max)||0;return mx>0&&t.length>mx?"Mostra "+mx+" de "+t.length+" letras do exemplo (o resto vira “…”).":"Exemplo com "+t.length+" letras"+(mx>0?" (cabe nas "+mx+")":" (sem limite)")+"."}const INFO_MOLDE={nome:"{nome}",avista:"{avista}",cheio:"{cheio}",codigo:"{codigo}",tam:"{tam}",cores:"{cores}",cat:"{cat}",gen:"{gen}",comLink:!1,semPreco:!1},CAMPOS_NOVOS=[["extra","Texto extra (livre)","Seu texto"],["nome","Nome do produto","{nome}"],["preco","Preço","{avista} à vista"],["codigo","Código","Código {codigo}"],["tam","Tamanhos","Tamanhos: {tam}"],["cores","Cores","Cores: {cores}"],["cat","Categoria e gênero","{cat} · {gen}"],["zona","Botão / zona do link","Compre online"]],novoIdVisual_=()=>"c_"+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36);function validarSpec_(sp){if(!sp||typeof sp!="object"||Array.isArray(sp))return"O código precisa ser um objeto { … }.";if(sp.camadas!==void 0)return validarCamadas_(sp);if(!Array.isArray(sp.grupos)||!sp.grupos.length)return'Falta a lista "grupos" (pelo menos 1).';if(!Array.isArray(sp.itens)||!sp.itens.length)return'Falta a lista "itens" (pelo menos 1 campo).';const ids=sp.grupos.map(g=>g&&g.id);if(ids.some(x=>!x))return'Todo grupo precisa de "id".';for(let i=0;i<sp.itens.length;i++){const it=sp.itens[i];if(!it||!it.k)return"O campo "+(i+1)+' precisa de "k" (um nome curto único).';if(ids.indexOf(it.grp)===-1)return'O campo "'+it.k+'" aponta para um grupo que não existe ("'+it.grp+'").'}const ks=sp.itens.map(it=>it.k);return ks.some((k,i)=>ks.indexOf(k)!==i)?'Dois campos com o mesmo "k".':sp.fundo&&FUNDOS_OK.indexOf(sp.fundo)===-1?"Fundo inválido. Use: "+FUNDOS_OK.join(", ")+".":sp.fundo==="arte"&&!ARTES[sp.base]?'Fundo "arte" precisa de "base" com o id de um visual pronto (ex.: classico).':""}const FORMAS_=[["ret","Retângulo","▭"],["elipse","Círculo","⬭"],["linha","Linha","―"],["coracao","Coração","❤"],["estrela","Estrela","★"],["losango","Losango","◆"],["triangulo","Triângulo","▲"],["seta","Seta","➜"],["faisca","Faísca","✦"],["pin","Local","📍"],["caminhao","Entrega","🚚"],["sacola","Sacola","🛍"],["cabide","Cabide","👗"],["balao","Balão","💬"],["setacurva","Seta curva","↷"],["setachevron","Seta »","»"]];function mesmaOrigem_(u){try{const q=new URL(u,location.href);return q.origin===location.origin&&/^https?:$/.test(q.protocol)}catch(e){return!1}}function validarCamadas_(sp){if(!Array.isArray(sp.camadas))return'A lista "camadas" precisa ser uma lista [ … ].';if(sp.fundo&&FUNDOS_OK.indexOf(sp.fundo)===-1)return"Fundo inválido. Use: "+FUNDOS_OK.join(", ")+".";if(sp.fundo==="arte"&&!ARTES[sp.base])return'Fundo "arte" precisa de "base" com o id de um visual pronto (ex.: classico).';const ks={},num=v=>typeof v=="number"&&isFinite(v),formas=FORMAS_.map(f=>f[0]);for(let i=0;i<sp.camadas.length;i++){const c=sp.camadas[i],n="A camada "+(i+1)+(c&&c.k?' ("'+c.k+'")':"");if(!c||typeof c!="object")return n+" não é um objeto { … }.";if(!c.k||typeof c.k!="string"||!/^[a-z0-9_]{1,30}$/.test(c.k))return n+' precisa de "k" único (minúsculas, números e _, sem espaço).';if(ks[c.k])return'Duas camadas com o mesmo "k": "'+c.k+'".';if(ks[c.k]=1,c.tipo!=="texto"&&c.tipo!=="forma"&&c.tipo!=="imagem"&&c.tipo!=="foto")return n+': "tipo" precisa ser "texto", "forma", "imagem" ou "foto".';if(c.tipo==="foto"){if(sp.camadas.filter(q=>q&&q.tipo==="foto").length>1)return'Só pode haver UMA camada "foto" (a foto do produto).';if(c.forma!=null&&["ret","elipse","arco"].indexOf(c.forma)===-1)return n+' (foto): "forma" precisa ser ret, elipse ou arco.';if(sp.fundo==="arte")return'A foto como elemento não combina com o fundo "arte" (a arte já tem a janela da foto). Troque o fundo.'}if(!num(c.x)||!num(c.y)||!num(c.w)||!num(c.h))return n+" precisa de números em x, y, w e h.";if(c.w<=0||c.h<=0||c.w>4||c.h>4)return n+": w e h precisam ficar entre 0 e 4 (fração da largura).";if(c.tipo==="texto"){if(typeof c.t!="string")return n+' precisa de "t" (o texto, entre aspas).';if(c.tam!=null&&(!num(c.tam)||c.tam<8||c.tam>500))return n+': "tam" precisa ficar entre 8 e 500.'}else if(c.tipo==="imagem"){if(typeof c.src!="string"||!(/^https:\/\//.test(c.src)||/^data:image\/(png|jpeg|webp);base64,/.test(c.src)||mesmaOrigem_(c.src)))return n+' (imagem) precisa de "src" com o endereço https:// da imagem (não invente: use o que já está no código ou envie pelo botão Imagem).';if(c.src.length>9e4)return n+": a imagem embutida é grande demais; envie pelo botão Imagem.";if(c.fit!=null&&c.fit!=="contain"&&c.fit!=="cover")return n+': "fit" precisa ser contain ou cover.'}else if(c.tipo==="forma"&&c.forma&&formas.indexOf(c.forma)===-1)return n+': "forma" precisa ser '+formas.join(", ")+".";if(c.tipo==="texto"&&c.fam!=null&&c.fam!==""&&!FAMS[c.fam])return n+': "fam" precisa ser '+Object.keys(FAMS).join(", ")+".";if(c.giro!=null&&!num(c.giro))return n+': "giro" precisa ser número (graus).';if(c.opac!=null&&(!num(c.opac)||c.opac<0||c.opac>1))return n+': "opac" precisa ficar entre 0 e 1.'}const ix=sp.camadas.findIndex(q=>q.tipo==="foto");return ix>0&&sp.camadas.unshift(sp.camadas.splice(ix,1)[0]),""}const EDT={sel:{},drag:null};function edE_(id){return EDT.sel[id]||(EDT.sel[id]={sel:"",fmt:"feed",guia:null,prop:!0,imas:!0,full:!1,mais:!0,add:!0,dica:""})}function formatarSpec_(spec){const o=Object.assign({_guia:GUIA_CODIGO},spec),partes=[];return Object.keys(o).forEach(k=>{k==="camadas"?partes.push(` "camadas": [
`+o.camadas.map(c=>"  "+JSON.stringify(c)).join(`,
`)+`
 ]`):k==="_guia"?partes.push(` "_guia": [
`+o._guia.map(l=>"  "+JSON.stringify(l)).join(`,
`)+`
 ]`):partes.push(" "+JSON.stringify(k)+": "+JSON.stringify(o[k]))}),`{
`+partes.join(`,
`)+`
}`}function promptIA_(id){return`Você vai editar o código de um visual de postagem do Instagram da TENKiTER Modas. Leia o guia dentro do JSON, aplique SÓ o pedido no final e devolva o JSON inteiro, válido, sem explicações. Não crie camadas de imagem com endereços inventados (use só os "src" que já existem). Não apague nenhuma camada que o pedido não mencione.

CÓDIGO ATUAL:
`+formatarSpec_(vzTrab[id].spec)+`

PEDIDO: (escreva aqui o que quer mudar)`}function novoSpecCamadas_(){return{versao:2,fundo:"baixo",fundoCor:"#F5F1E8",camadas:[{k:"foto",tipo:"foto",rot:"Foto do produto",cheia:!0,x:.5,y:.5,w:1,h:1.25,fit:"cover",forma:"ret",raio:0},{k:"faixa",tipo:"forma",rot:"Faixa laranja",forma:"ret",x:.5,y:.905,w:1,h:.13,cor:"#E67E22",opac:.95},{k:"nome",tipo:"texto",rot:"Nome do produto",papel:"nome",t:"{nome}",x:.5,y:.79,w:.88,h:.15,tam:66,cor:"#F5F1E8",peso:"bold",al:"center",linhas:2,max:40,sombra:!0},{k:"preco",tipo:"texto",rot:"Preço",papel:"preco",t:"{avista} à vista",x:.5,y:.905,w:.9,h:.1,tam:78,cor:"#0d0d0d",peso:"bold",al:"center",linhas:1,max:16,sombra:!1},{k:"zona",tipo:"texto",rot:"Botão / zona do link",papel:"zona",t:"Compre online",x:.5,y:.69,w:.6,h:.07,tam:36,cor:"#0d0d0d",peso:"bold",al:"center",linhas:1,max:26,bg:"#E67E22",raio:40,sombra:!1}]}}function converterParaCamadas_(spec){const raw=JSON.parse(JSON.stringify(spec)),W=1080,H=1350,sub=especCustom_({spec:JSON.parse(JSON.stringify(spec))},INFO_AMOSTRA),lista=layoutItens(sub,W,H,{}),cams=[],papeis=["nome","preco","codigo","tam","cores","cat","zona","selo"],f=n2=>Math.round(n2*1e4)/1e4;let n=0;lista.forEach(it=>{if(it.deco==="caixa"){cams.push({k:"caixa"+ ++n,tipo:"forma",rot:"Caixa "+n,forma:"ret",x:f((it.x0+it.x1)/2/W),y:f((it.y0+it.y1)/2/H),w:f((it.x1-it.x0)/W),h:f((it.y1-it.y0)/W),cor:it.cx.cor,raio:it.cx.r||0,sombra:!!it.cx.sombra});return}const r=it.r,m=it.m,ri=raw.itens.find(q=>q.k===it.k)||it,cx=(r.x0+r.x1)/2/W,cy=(r.y0+r.y1)/2/H;it.bg&&!ESPECIAL(it)&&cams.push({k:"fundo_"+it.k,tipo:"forma",rot:"Fundo de "+(it.rot||it.k),forma:"ret",x:f(cx),y:f(cy),w:f((r.x1-r.x0)/W),h:f((r.y1-r.y0)/W),cor:it.bg,raio:Math.round((it.radius||0)*m.tam*2)});const al=it.alinhaTexto||(it.wz?it.txtAl||"center":it.bg?"center":it.ial||"left"),papel=papeis.indexOf(it.k)!==-1?it.k:"extra",espC=ESPECIAL(it)?{}:null;espC&&["big","pill","chip","track","vert","stack","seta","estilo","alP","vistaAl","corBorda","sombraCx","rpx","borda2","vmax","padX","padY","wz"].forEach(q=>{it[q]!=null&&(espC[q]=it[q])}),espC&&/\{[A-Z]{2,}\}/.test(String(ri.t||""))&&(espC.up=!0),cams.push(Object.assign({k:String(it.k).toLowerCase().replace(/[^a-z0-9_]/g,"")||"txt"+ ++n,tipo:"texto",rot:it.rot||it.k,papel,t:String(ri.t==null?"":ri.t).replace(/\{([A-Za-z]+)\}/g,(mm,q)=>"{"+q.toLowerCase()+"}"),x:f(cx),y:f(cy),w:f(Math.min(1.2,(r.x1-r.x0)/W*(it.wz?1:espC?1.12:1.08)+(it.wz?0:.012))),h:f((r.y1-r.y0)/W),tam:Math.round(m.tam),cor:it.cor||"#ffffff",peso:it.peso||"bold",al,linhas:Math.max(it.linhas||1,(m.linhas||[]).length||1),max:espC?0:Number(it.max)||MAX_PADRAO[papel]||60,sombra:!!it.sombra},espC?{esp:espC,cor2:it.cor2,bg:it.bg}:{}))});const out={versao:2,fundo:raw.fundo||"foto",camadas:cams};return raw.base&&(out.base=raw.base),out}const RASC_KEY="tk_po_rascunho_visuais_v1";let guardaSujo_=null;const rascunhos_=()=>{const r=lerJ_(RASC_KEY,{});return r&&typeof r=="object"&&!Array.isArray(r)?r:{}},rascGravar_=r=>{try{localStorage.setItem(RASC_KEY,JSON.stringify(r))}catch(e){}};function guardaSujoAtualizar_(){const algum=Object.keys(vzTrab).some(k=>vzTrab[k]&&vzTrab[k].sujo);algum&&!guardaSujo_&&window.TKOcupado?guardaSujo_=TKOcupado.inicio():!algum&&guardaSujo_&&(guardaSujo_(),guardaSujo_=null)}function rascunhoSalvar_(id){const tr=vzTrab[id],c=customPorId_(id);if(!tr||!tr.spec||!c)return;const sujo=JSON.stringify(tr.spec)!==JSON.stringify(c.spec)||tr.nome!==c.nome,r=rascunhos_();sujo?r[id]={nome:tr.nome,spec:tr.spec,em:Date.now()}:delete r[id],rascGravar_(r),tr.sujo=sujo,guardaSujoAtualizar_(),document.querySelectorAll('[data-vz-sujo="'+id+'"]').forEach(el=>{el.hidden=!sujo})}function trabDe_(id){if(!vzTrab[id]){const c=customPorId_(id);if(!c)return null;vzTrab[id]={nome:c.nome,spec:JSON.parse(JSON.stringify(c.spec)),erro:""};const rd=rascunhos_()[id];if(rd&&rd.spec&&!validarSpec_(rd.spec)&&(JSON.stringify(rd.spec)!==JSON.stringify(c.spec)||rd.nome!==c.nome)){const tr=vzTrab[id];tr.nome=rd.nome||c.nome,tr.spec=JSON.parse(JSON.stringify(rd.spec)),tr.sujo=!0,vzAbertos["v:"+id]=!0,tr.nota="↺ Recuperei suas alterações que ainda não tinham sido salvas. Toque em 💾 Salvar visual para guardar (ou Descartar para voltar ao salvo).",guardaSujoAtualizar_()}}return vzTrab[id]}function especDoCard_(id){const tr=vzTrab[id];if(tr){const r=especCustom_({spec:tr.spec},INFO_AMOSTRA);return tr.spec.base&&(r.base=tr.spec.base),posEspec_(r,INFO_AMOSTRA,id)}return especTemplate(id,INFO_AMOSTRA,1080,1350)}function fotoAmostra_(){const c=document.createElement("canvas");c.width=1080,c.height=1350;const x=c.getContext("2d"),g=x.createLinearGradient(0,0,1080,1350);return g.addColorStop(0,"#e8d5c4"),g.addColorStop(1,"#9c7b64"),x.fillStyle=g,x.fillRect(0,0,1080,1350),x.fillStyle="rgba(255,255,255,.35)",x.beginPath(),x.ellipse(540,520,190,250,0,0,7),x.fill(),x.fillRect(380,700,320,560),c}async function pintarAmostra_(id){if(vzTrab[id]&&vzTrab[id].spec&&vzTrab[id].spec.camadas)return pintarEditor_(id);const cv=document.querySelector('[data-vz-cv="'+id+'"]');if(cv)try{await carregarFontes_(),cv.width=1080,cv.height=1350;const x=cv.getContext("2d");if(id==="original"){x.drawImage(fotoAmostra_(),0,0);return}const sp=especDoCard_(id);if(!sp)return;sp.itens=sp.itens.map(it=>Object.assign({mult:1},it));const ef={fundo:sp.fundo,arteBase:sp.base,lista:layoutItens(sp,1080,1350,{})};desenharTemplate(x,fotoAmostra_(),1080,1350,id,ef,"preencher");const erro=document.querySelector('[data-vz-erro="'+id+'"]');erro&&vzTrab[id]&&(erro.textContent=vzTrab[id].erro||"")}catch(e){const erro=document.querySelector('[data-vz-erro="'+id+'"]');erro&&(erro.textContent="Não consegui desenhar: "+(e&&e.message?e.message:e))}}const fotoAmostraCache_={};function fotoAmostraUma_(){return fotoAmostraCache_.c||(fotoAmostraCache_.c=fotoAmostra_())}function edTam_(id){return edE_(id).fmt==="story"?[1080,1920]:[1080,1350]}function edCam_(id){const tr=vzTrab[id];return tr&&tr.spec.camadas?tr.spec.camadas.find(c=>c.k===edE_(id).sel):null}const arred_=v=>Math.round(v*1e4)/1e4,IMGCAM_={};let EDITANDO_=!1,repintarImgT_=0;function imgCam_(src){if(!src)return null;let e=IMGCAM_[src];return e||(e=IMGCAM_[src]={img:null,falhou:!1,p:null},e.p=new Promise(res=>{const i=new Image;i.crossOrigin="anonymous",i.onload=()=>{e.img=i,res(!0),repintarImgs_()},i.onerror=()=>{e.falhou=!0,res(!1)},i.src=src})),e.img}function repintarImgs_(){clearTimeout(repintarImgT_),repintarImgT_=setTimeout(()=>{document.querySelectorAll("[data-ed-cv]").forEach(cv=>pintarEditor_(cv.dataset.edCv)),typeof pintarPrevia=="function"&&$("po-previa")&&nova&&pintarPrevia()},60)}async function precarregarImgs_(){const srcs={};lerCustom_().forEach(c=>(c.spec&&c.spec.camadas||[]).forEach(q=>{q&&q.tipo==="imagem"&&q.src&&!q.oculto&&(srcs[q.src]=1)}));const ps=Object.keys(srcs).map(u=>(imgCam_(u),IMGCAM_[u].p));ps.length&&await Promise.race([Promise.all(ps),new Promise(r=>setTimeout(r,8e3))])}function caminhoForma_(ctx,forma,w,h,rad){const pol=pts=>{ctx.beginPath(),pts.forEach((q,i)=>{const X=q[0]*w/2,Y=q[1]*h/2;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)}),ctx.closePath()};if(forma==="elipse")ctx.beginPath(),ctx.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);else if(forma==="coracao"){const P=(u,v)=>[u*w/2,v*h/2];ctx.beginPath(),ctx.moveTo.apply(ctx,P(0,1)),ctx.bezierCurveTo.apply(ctx,[].concat(P(-.35,.72),P(-1,.2),P(-1,-.35))),ctx.bezierCurveTo.apply(ctx,[].concat(P(-1,-.85),P(-.4,-1),P(0,-.55))),ctx.bezierCurveTo.apply(ctx,[].concat(P(.4,-1),P(1,-.85),P(1,-.35))),ctx.bezierCurveTo.apply(ctx,[].concat(P(1,.2),P(.35,.72),P(0,1))),ctx.closePath()}else if(forma==="estrela"){const pts=[];for(let i=0;i<10;i++){const r=i%2?.42:1,a=-Math.PI/2+i*Math.PI/5;pts.push([Math.cos(a)*r,Math.sin(a)*r])}pol(pts)}else if(forma==="losango")pol([[0,-1],[1,0],[0,1],[-1,0]]);else if(forma==="triangulo")pol([[0,-1],[1,1],[-1,1]]);else if(forma==="seta")pol([[-1,-.32],[.15,-.32],[.15,-.95],[1,0],[.15,.95],[.15,.32],[-1,.32]]);else if(forma==="setacurva"){const P=(u,v)=>[u*w/2,v*h/2],a=P(-1,.75),c=P(-.1,-1.05),b=P(.85,.1),th=Math.max(2,Math.min(w,h)*.09),B=t=>[(1-t)*(1-t)*a[0]+2*(1-t)*t*c[0]+t*t*b[0],(1-t)*(1-t)*a[1]+2*(1-t)*t*c[1]+t*t*b[1]],D=t=>[2*(1-t)*(c[0]-a[0])+2*t*(b[0]-c[0]),2*(1-t)*(c[1]-a[1])+2*t*(b[1]-c[1])],L=[],R=[],tE=.82;for(let i=0;i<=20;i++){const t=tE*i/20,p=B(t),d=D(t),n=Math.hypot(d[0],d[1])||1,nx=-d[1]/n,ny=d[0]/n,wd=th*(.35+.65*i/20);L.push([p[0]+nx*wd/2,p[1]+ny*wd/2]),R.push([p[0]-nx*wd/2,p[1]-ny*wd/2])}const pe=B(tE),de=D(tE),ne=Math.hypot(de[0],de[1])||1,ux=de[0]/ne,uy=de[1]/ne,hl=th*3.2,hw=th*2.6;ctx.beginPath(),L.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])),ctx.lineTo(pe[0]-uy*hw/2,pe[1]+ux*hw/2),ctx.lineTo(pe[0]+ux*hl,pe[1]+uy*hl),ctx.lineTo(pe[0]+uy*hw/2,pe[1]-ux*hw/2),R.reverse().forEach(q=>ctx.lineTo(q[0],q[1])),ctx.closePath()}else if(forma==="setachevron")ctx.beginPath(),[0,1].forEach(o=>pol2_(ctx,w,h,[[-1+o,-1],[-.55+o,-1],[-.05+o,0],[-.55+o,1],[-1+o,1],[-.5+o,0]]));else if(forma==="faisca"){const P=(u,v)=>[u*w/2,v*h/2];ctx.beginPath(),ctx.moveTo.apply(ctx,P(0,-1)),[[.1,-.1,1,0],[.1,.1,0,1],[-.1,.1,-1,0],[-.1,-.1,0,-1]].forEach(q=>ctx.quadraticCurveTo.apply(ctx,[].concat(P(q[0],q[1]),P(q[2],q[3])))),ctx.closePath()}else if(forma==="pin"){const P=(u,v)=>[u*w/2,v*h/2];ctx.beginPath(),ctx.moveTo.apply(ctx,P(0,1)),ctx.bezierCurveTo.apply(ctx,[].concat(P(-.2,.6),P(-.8,.2),P(-.8,-.3))),ctx.bezierCurveTo.apply(ctx,[].concat(P(-.8,-.75),P(-.45,-1),P(0,-1))),ctx.bezierCurveTo.apply(ctx,[].concat(P(.45,-1),P(.8,-.75),P(.8,-.3))),ctx.bezierCurveTo.apply(ctx,[].concat(P(.8,.2),P(.2,.6),P(0,1))),ctx.closePath(),ctx.moveTo(.3*w/2,-.3*h/2),ctx.ellipse(0,-.3*h/2,.3*w/2,.3*h/2,0,0,Math.PI*2)}else if(forma==="caminhao"){const R=(u0,v0,u1,v1)=>ctx.rect(u0*w/2,v0*h/2,(u1-u0)*w/2,(v1-v0)*h/2);ctx.beginPath(),R(-1,-.7,.1,.35),pol2_(ctx,w,h,[[.18,-.4],[.62,-.4],[1,.05],[1,.35],[.18,.35]]),[-.55,.55].forEach(u=>{ctx.moveTo((u+.22)*w/2,.62*h/2),ctx.ellipse(u*w/2,.62*h/2,.22*w/2,.22*h/2,0,0,Math.PI*2)})}else if(forma==="sacola"){const P=(u,v)=>[u*w/2,v*h/2];ctx.beginPath(),ctx.rect(-.85*w/2,-.45*h/2,1.7*w/2,1.45*h/2),ctx.moveTo.apply(ctx,P(-.5,-.45)),ctx.bezierCurveTo.apply(ctx,[].concat(P(-.5,-1.05),P(.5,-1.05),P(.5,-.45))),ctx.lineTo.apply(ctx,P(.3,-.45)),ctx.bezierCurveTo.apply(ctx,[].concat(P(.3,-.8),P(-.3,-.8),P(-.3,-.45))),ctx.closePath(),coracaoSub_(ctx,w,h,0,.3,.34)}else if(forma==="cabide")ctx.beginPath(),pol2_(ctx,w,h,[[0,-.15],[1,.9],[-1,.9]]),pol2_(ctx,w,h,[[0,.16],[.7,.75],[-.7,.75]]),ctx.moveTo(.2*w/2,-.55*h/2),ctx.ellipse(0,-.55*h/2,.2*w/2,.2*h/2,0,0,Math.PI*2),ctx.moveTo(.1*w/2,-.55*h/2),ctx.ellipse(0,-.55*h/2,.1*w/2,.1*h/2,0,0,Math.PI*2),ctx.rect(-.06*w/2,-.4*h/2,.12*w/2,.3*h/2);else if(forma==="balao"){const x0=-w/2,y0=-.9*h/2,x1=w/2,y1=.5*h/2,r=Math.min(.3*h/2,w/4);ctx.beginPath(),ctx.moveTo(x0+r,y0),ctx.arcTo(x1,y0,x1,y1,r),ctx.arcTo(x1,y1,x0,y1,r),ctx.arcTo(x0,y1,x0,y0,r),ctx.arcTo(x0,y0,x1,y0,r),ctx.closePath(),pol2_(ctx,w,h,[[-.6,.5],[-.25,.5],[-.7,1]]),coracaoSub_(ctx,w,h,0,-.2,.34)}else caixaArredondada(ctx,-w/2,-h/2,w/2,h/2,forma==="linha"?Math.min(w,h)/2:rad)}function pol2_(ctx,w,h,pts){pts.forEach((q,i)=>{const X=q[0]*w/2,Y=q[1]*h/2;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)}),ctx.closePath()}function coracaoSub_(ctx,w,h,cu,cv,k){const P=(u,v)=>[(cu+u*k)*w/2,(cv+v*k)*h/2];ctx.moveTo.apply(ctx,P(0,1)),ctx.bezierCurveTo.apply(ctx,[].concat(P(-.35,.72),P(-1,.2),P(-1,-.35))),ctx.bezierCurveTo.apply(ctx,[].concat(P(-1,-.85),P(-.4,-1),P(0,-.55))),ctx.bezierCurveTo.apply(ctx,[].concat(P(.4,-1),P(1,-.85),P(1,-.35))),ctx.bezierCurveTo.apply(ctx,[].concat(P(1,.2),P(.35,.72),P(0,1))),ctx.closePath()}function escalaTela_(cv){const r=cv.getBoundingClientRect();return r.width?cv.width/r.width:1}function alcasDe_(cv,c){const W=cv.width,H=cv.height,esc2=escalaTela_(cv),b=caixaDaCamada_(c,W,H),co=Math.cos(b.a),si=Math.sin(b.a),out=[],mundo=(lx,ly)=>({x:b.cx+lx*co-ly*si,y:b.cy+lx*si+ly*co});return out.push(Object.assign({n:"giro"},mundo(0,-b.h/2-40*esc2))),[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(q=>out.push(Object.assign({n:"canto",sx:q[0],sy:q[1]},mundo(q[0]*b.w/2,q[1]*b.h/2)))),b.w>70*esc2&&[[0,-1],[0,1]].forEach(q=>out.push(Object.assign({n:"borda",sx:q[0],sy:q[1]},mundo(0,q[1]*b.h/2)))),b.h>70*esc2&&[[-1,0],[1,0]].forEach(q=>out.push(Object.assign({n:"borda",sx:q[0],sy:q[1]},mundo(q[0]*b.w/2,0)))),{b,esc:esc2,lista:out}}function desenharSelecao_(x,id,W,H){const st=edE_(id),c=edCam_(id),cv=x.canvas,esc2=escalaTela_(cv);if(c){const b=caixaDaCamada_(c,W,H),trava=!!c.bloq;if(x.save(),x.translate(b.cx,b.cy),x.rotate(b.a),x.lineWidth=4*esc2,x.strokeStyle="#fff",x.strokeRect(-b.w/2,-b.h/2,b.w,b.h),x.lineWidth=2*esc2,x.strokeStyle=trava?"#888":"#E67E22",x.setLineDash([9*esc2,6*esc2]),x.strokeRect(-b.w/2,-b.h/2,b.w,b.h),x.setLineDash([]),trava&&(x.font=Math.round(18*esc2)+"px sans-serif",x.textBaseline="top",x.textAlign="left",x.fillStyle="#fff",x.fillText("🔒",-b.w/2+4*esc2,-b.h/2+4*esc2)),x.restore(),!trava){const g=alcasDe_(cv,c),ro=g.lista.find(q=>q.n==="giro");x.save(),x.strokeStyle="#E67E22",x.lineWidth=2*esc2,x.beginPath(),x.moveTo(b.cx+-b.h/2*-Math.sin(b.a),b.cy+-b.h/2*Math.cos(b.a)),x.lineTo(ro.x,ro.y),x.stroke(),x.restore(),g.lista.forEach(q=>{if(x.save(),x.translate(q.x,q.y),x.lineWidth=2.5*esc2,x.strokeStyle="#E67E22",q.n==="giro")x.fillStyle="#E67E22",x.beginPath(),x.arc(0,0,12*esc2,0,Math.PI*2),x.fill(),x.strokeStyle="#fff",x.stroke(),x.strokeStyle="#0d0d0d",x.lineWidth=2*esc2,x.beginPath(),x.arc(0,0,5.5*esc2,-2.4,1.2),x.stroke();else if(q.n==="canto")x.fillStyle="#fff",x.beginPath(),x.arc(0,0,10*esc2,0,Math.PI*2),x.fill(),x.stroke();else{x.rotate(b.a),x.fillStyle="#fff";const ww=(q.sx?8:20)*esc2,hh=(q.sx?20:8)*esc2;caixaArredondada(x,-ww/2,-hh/2,ww/2,hh/2,4*esc2),x.fill(),x.stroke()}x.restore()})}}const gu=st.guia;if(gu&&(x.save(),x.strokeStyle="#00c2d1",x.lineWidth=2*esc2,x.setLineDash([8*esc2,6*esc2]),(gu.v||[]).forEach(px=>{x.beginPath(),x.moveTo(px,0),x.lineTo(px,H),x.stroke()}),(gu.h||[]).forEach(py=>{x.beginPath(),x.moveTo(0,py),x.lineTo(W,py),x.stroke()}),x.restore()),st.dica&&c){const b=caixaDaCamada_(c,W,H);x.save(),x.font="700 "+Math.round(15*esc2)+"px Inter,sans-serif";const tw=x.measureText(st.dica).width+16*esc2,hh=26*esc2,px=Math.max(4,Math.min(W-tw-4,b.cx-tw/2)),py=Math.max(4,Math.min(H-hh-4,b.cy+b.h/2+50*esc2));x.fillStyle="rgba(13,13,13,.85)",caixaArredondada(x,px,py,px+tw,py+hh,8*esc2),x.fill(),x.fillStyle="#fff",x.textBaseline="middle",x.textAlign="center",x.fillText(st.dica,px+tw/2,py+hh/2),x.restore()}}const HIST_={};function histDe_(id){return HIST_[id]||(HIST_[id]={p:[],i:-1,t:0})}function histGuardar_(id,junta){const tr=vzTrab[id];if(!tr||!tr.spec||!tr.spec.camadas)return;const h=histDe_(id),s=JSON.stringify(tr.spec);h.i>=0&&h.p[h.i]===s||(junta&&h.i>=1&&h.i===h.p.length-1&&Date.now()-h.t<700?h.p[h.i]=s:(h.p.length=h.i+1,h.p.push(s),h.p.length>80&&h.p.shift(),h.i=h.p.length-1),h.t=Date.now())}function histIr_(id,dir){const tr=vzTrab[id],h=histDe_(id);if(!tr||h.i+dir<0||h.i+dir>=h.p.length)return;h.i+=dir,tr.spec=JSON.parse(h.p[h.i]);const st=edE_(id);tr.spec.camadas.some(q=>q.k===st.sel)||(st.sel=""),tr.erro="",edSyncCodigo_(id),edPainel_(id),pintarEditor_(id),edBarra_(id)}async function pintarEditor_(id){const cv=document.querySelector('[data-ed-cv="'+id+'"]'),tr=vzTrab[id];if(!(!cv||!tr))try{await carregarFontes_();const[W,H]=edTam_(id);(cv.width!==W||cv.height!==H)&&(cv.width=W,cv.height=H,edAjustar_(id));const ar=cv.parentElement;edRO_&&ar&&!ar._obs&&(ar._obs=1,edRO_.observe(ar));const IA_=infoAmostraDe_(id),sp=posEspec_(especCustom_({spec:tr.spec},IA_),IA_,id);tr.spec.base&&(sp.base=tr.spec.base);const ef={fundo:sp.fundo,arteBase:sp.base,bgCor:sp.fundoCor,lista:layoutItens(sp,W,H,{})};EDITANDO_=!0;try{desenharTemplate(cv.getContext("2d"),fotoAmostraUma_(),W,H,id,ef,"preencher")}finally{EDITANDO_=!1}desenharSelecao_(cv.getContext("2d"),id,W,H);const erro=document.querySelector('[data-vz-erro="'+id+'"]');erro&&(erro.textContent=tr.erro||tr.nota||"")}catch(e){const erro=document.querySelector('[data-vz-erro="'+id+'"]');erro&&(erro.textContent="Não consegui desenhar: "+(e&&e.message?e.message:e))}}function toHex_(c){return c=String(c||""),/^#[0-9a-f]{6}/i.test(c)?c.slice(0,7):/^#[0-9a-f]{3}$/i.test(c)?"#"+c[1]+c[1]+c[2]+c[2]+c[3]+c[3]:"#000000"}const PALETA_=[["#E67E22","Laranja Energia"],["#F39C12","Ouro Quente"],["#F5F1E8","Bege Neutro"],["#2C2C2C","Cinza Escuro"],["#0d0d0d","Preto"],["#ffffff","Branco"]],ESTILOS_=[["titulo","Título"],["corpo","Texto"],["manuscrito","Manuscrito"],["elegante","Elegante"],["chamada","Chamada"],["selo","Selo"]],ESTILO_DEF_={titulo:{fam:"poppins",peso:"800",estilo:null,caixa:null,espac:0},corpo:{fam:"inter",peso:"normal",estilo:null,caixa:null,espac:0},manuscrito:{fam:"dancing",peso:"bold",estilo:null,caixa:null,espac:0,cor:"#E67E22"},elegante:{fam:"playfair",peso:"bold",estilo:"italic",caixa:null,espac:0},chamada:{fam:"oswald",peso:"bold",estilo:null,caixa:"alta",espac:4},selo:{fam:"poppins",peso:"800",estilo:null,caixa:"alta",espac:3,bg:"#E67E22",cor:"#0d0d0d",raio:40}};function aplicarEstilo_(c,nome){const d=ESTILO_DEF_[nome];!d||!c||(delete c.esp,Object.keys(d).forEach(k=>{d[k]==null||d[k]===0?delete c[k]:c[k]=d[k]}),nome!=="selo"&&(delete c.bg,delete c.raio))}const FRASES_MARCA_=[["Moda que acolhe","Moda que acolhe","titulo"],["Preços que cabem","Preços que cabem","titulo"],["Atendimento que aproxima","Atendimento que aproxima","titulo"],["Compre fácil, receba rápido","Compre fácil, receba rápido","titulo"],["Seu estilo, sua melhor versão","Seu estilo, sua melhor versão","titulo"],["Moda feminina casual e trendy…","Moda feminina casual e trendy para o seu dia a dia.","corpo"],["Novos looks, novas histórias","Novos looks, novas histórias.","chamada"],["Do seu jeito. No seu tempo.","Do seu jeito. No seu tempo.","corpo"],["Com você, todos os dias ♡","Com você, todos os dias. ♡","manuscrito"],["Estamos aqui pra te ajudar!","Estamos aqui pra te ajudar! ♥","manuscrito"],["Feito com carinho pra você","Feito com carinho pra você ♡","manuscrito"],["Se vestir bem é sobre se sentir bem","Se vestir bem é sobre se sentir bem todos os dias.","elegante"],["Do interior do Ceará para você","Do interior do Ceará para você","corpo"],["Compre pelo site ou fale no WhatsApp","Compre pelo site ou fale no WhatsApp","corpo"],["Entrega rápida","Entrega rápida","chamada"],["VEM VER ♥","Vem ver ♥","selo"],["NOVIDADE","Novidade","selo"],["TENKiTER Modas ♥","TENKiTER Modas ♥","titulo"],["Crateús, Ceará","Crateús, Ceará","corpo"]],ELEM_KEY="tk_po_elementos_v1",elementosLib_=()=>{const l=lerJ_(ELEM_KEY,[]);return Array.isArray(l)?l.filter(q=>q&&typeof q.url=="string"&&/^https:\/\//.test(q.url)).slice(0,40):[]};function elementosAdd_(url,nome){if(!/^https:\/\//.test(url))return;const l=elementosLib_().filter(q=>q.url!==url);l.unshift({url,nome:String(nome||"Elemento").slice(0,40),em:Date.now()}),gravarJ_(ELEM_KEY,l.slice(0,40))}function edCampo_(id,f,rotulo,tipo,val,extra){const at=' data-ed-id="'+esc(id)+'" data-ed-p="'+f+'" data-ed-t="'+tipo+'"';return tipo==="bool"?'<label class="ed-chk"><input type="checkbox"'+at+(val?" checked":"")+"> "+esc(rotulo)+"</label>":tipo==="cor"?'<span class="ed-cw"><label class="ed-c">'+esc(rotulo)+'<input type="color"'+at+' value="'+esc(toHex_(val))+'"></label><span class="ed-sw" role="group" aria-label="Cores da marca">'+PALETA_.map(q=>'<button type="button" class="ed-swb" data-ed-sw="'+q[0]+'" title="'+q[1]+'" aria-label="'+q[1]+'" style="background:'+q[0]+'"></button>').join("")+"</span></span>":tipo==="sel"?'<label class="ed-c">'+esc(rotulo)+"<select"+at+">"+extra.map(o=>'<option value="'+o[0]+'"'+(String(val)===o[0]?" selected":"")+">"+esc(o[1])+"</option>").join("")+"</select></label>":'<label class="ed-c">'+esc(rotulo)+'<input type="'+(tipo==="txt"?"text":"number")+'"'+at+' value="'+esc(val==null?"":val)+'"'+(extra||"")+"></label>"}function glifoCamada_(c){return c.tipo==="texto"?"✏️":c.tipo==="imagem"?"🖼":c.tipo==="foto"?"📷":(FORMAS_.find(f=>f[0]===(c.forma||"ret"))||FORMAS_[0])[2]}function htmlPropsEd_(id,c){const pct=v=>Math.round((Number(v)||0)*1e3)/10,isT=c.tipo==="texto",isI=c.tipo==="imagem",isF=c.tipo==="foto",st=edE_(id);let h='<details class="ed-mais" data-ed-det="mais"'+(st.mais!==!1?" open":"")+'><summary class="ed-mais-s">⚙️ Ajustes de “'+esc(c.rot||c.k)+"”"+(c.bloq?" 🔒":"")+'</summary><div class="ed-props"><h5>'+(isT?"✏️ Texto":isI?"🖼 Imagem":isF?"📷 Foto do produto":"🔷 Forma")+": "+esc(c.rot||c.k)+"</h5>";return c.esp&&(h+='<p class="po-ajuda" style="margin:0 0 6px">✨ Estilo especial (copiado do visual pronto). Tamanho, cor e texto funcionam; caixa de fundo, linhas, alinhamento, peso e sombra transformam em texto comum. <button type="button" data-ed-a="espoff" data-id="'+esc(id)+'" style="min-height:40px">Virar texto comum</button></p>'),c.bloq&&(h+='<p class="po-ajuda" style="margin:0 0 6px">🔒 Travado: não se move ao arrastar (fica fixo). Desmarque “Travar” para mexer.</p>'),isT?(h+=edCampo_(id,"t","Texto (use {nome} {avista} {codigo}…)","txt",c.t,' maxlength="140"'),h+='<div class="ed-lin">'+edCampo_(id,"tam","Tamanho da letra","num",c.tam||40,' min="10" max="400" step="1"')+'<button type="button" data-ed-a="tam-" data-id="'+esc(id)+'" aria-label="Diminuir a letra">A−</button><button type="button" data-ed-a="tam+" data-id="'+esc(id)+'" aria-label="Aumentar a letra">A+</button>'+edCampo_(id,"cor","Cor da letra","cor",c.cor||"#ffffff")+"</div>",h+='<div class="ed-estilos" role="group" aria-label="Estilos prontos da marca"><span>Estilo da marca:</span>'+ESTILOS_.map(q=>'<button type="button" data-ed-a="estilo" data-est="'+q[0]+'" data-id="'+esc(id)+'" data-k="'+esc(c.k)+'">'+q[1]+"</button>").join("")+"</div>",h+='<div class="ed-lin">'+edCampo_(id,"fam","Tipografia","sel",c.fam||"",FAMS_ROT)+edCampo_(id,"peso","Peso","sel",c.peso||"bold",PESOS_ROT)+"</div>",h+='<div class="ed-lin">'+edCampo_(id,"italico","Itálico","bool",c.estilo==="italic")+edCampo_(id,"caixa","MAIÚSCULAS","bool",c.caixa==="alta")+edCampo_(id,"espac","Espaço entre letras","num",c.espac||0,' min="0" max="30" step="1"')+"</div>",h+='<div class="ed-lin">'+edCampo_(id,"contOn","Contorno na letra","bool",!!c.contorno)+(c.contorno?edCampo_(id,"contCor","Cor do contorno","cor",c.contorno.cor||"#0d0d0d")+edCampo_(id,"contW","Espessura (px)","num",c.contorno.w||4,' min="1" max="30"'):"")+"</div>",h+='<div class="ed-lin"><label class="ed-c">Exemplo na prévia<select data-ed-amostra="'+esc(id)+'"><option value="curto"'+(st.amostra==="curto"?" selected":"")+'>Nome curto</option><option value="medio"'+(!st.amostra||st.amostra==="medio"?" selected":"")+'>Nome médio</option><option value="longo"'+(st.amostra==="longo"?" selected":"")+">Nome bem longo</option></select></label></div>",h+='<div class="ed-lin">'+edCampo_(id,"max","Máx. letras (0 = sem limite) · padrão "+(MAX_PADRAO[c.papel||"extra"]||60),"num",c.max==null?MAX_PADRAO[c.papel||"extra"]||60:c.max,' min="0" max="200"')+edCampo_(id,"linhas","Linhas","num",c.linhas||1,' min="1" max="8"')+"</div>",h+='<p class="po-ajuda" data-ed-cont="'+esc(id)+'" style="margin:0 0 6px">'+esc(contLetras_(id,c))+"</p>",h+='<div class="ed-lin">'+edCampo_(id,"al","Alinhar","sel",c.al||"center",[["left","Esquerda"],["center","Centro"],["right","Direita"]])+edCampo_(id,"sombra","Sombra","bool",!!c.sombra)+"</div>",h+='<div class="ed-lin">'+edCampo_(id,"bgOn","Caixa atrás do texto","bool",!!c.bg)+(c.bg?edCampo_(id,"bg","Cor da caixa","cor",c.bg)+edCampo_(id,"raio","Canto (px)","num",c.raio||0,' min="0" max="300"'):"")+"</div>"):isF?(h+='<p class="po-ajuda" style="margin:0 0 6px">A foto do produto é sempre a camada MAIS AO FUNDO: nada fica atrás dela. Defina o espaço que ela ocupa (arraste, puxe os cantos ou digite). Em cada postagem dá para mover/aproximar a foto dentro desse espaço.</p>',h+='<div class="ed-lin"><button type="button" data-ed-a="fotocheia" data-id="'+esc(id)+'">⛶ Ocupar a tela toda</button>'+(c.cheia?'<span class="po-ajuda">✔ ocupando a tela toda</span>':"")+"</div>",h+='<div class="ed-lin">'+edCampo_(id,"forma","Formato","sel",c.forma||"ret",[["ret","Retângulo"],["elipse","Círculo / oval"],["arco","Arco"]])+edCampo_(id,"fit","Encaixe","sel",c.fit||"cover",[["cover","Preencher (corta)"],["contain","Inteira (fundo desfocado)"]])+edCampo_(id,"raio","Canto (px)","num",c.raio||0,' min="0" max="600"')+"</div>",h+='<div class="ed-lin">'+edCampo_(id,"bordaCor","Cor da borda","cor",c.borda&&c.borda.cor||"#ffffff")+edCampo_(id,"bordaW","Borda (px, 0 = sem)","num",c.borda&&c.borda.w||0,' min="0" max="60"')+edCampo_(id,"sombra","Sombra","bool",!!c.sombra)+"</div>",h+='<div class="ed-lin">'+edCampo_(id,"fundoCor","Cor atrás da foto (fundo do visual)","cor",vzTrab[id]&&vzTrab[id].spec.fundoCor||"#F5F1E8")+"</div>"):isI?(h+='<div class="ed-lin"><label class="ed-arq">🔄 Trocar imagem<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-ed-img="'+esc(id)+'" data-ed-troca="1"></label>'+edCampo_(id,"fit","Encaixe","sel",c.fit||"contain",[["contain","Inteira (sem cortar)"],["cover","Preencher (corta)"]])+"</div>",h+='<div class="ed-lin">'+edCampo_(id,"flip","Espelhar","bool",!!c.flip)+edCampo_(id,"sombra","Sombra","bool",!!c.sombra)+edCampo_(id,"raio","Canto (px)","num",c.raio||0,' min="0" max="600"')+"</div>"):(h+='<div class="ed-lin">'+edCampo_(id,"forma","Forma","sel",c.forma||"ret",FORMAS_.map(f=>[f[0],f[1]]))+edCampo_(id,"cor","Cor","cor",c.cor||"#E67E22")+"</div>",h+='<div class="ed-lin">'+edCampo_(id,"gradOn","Degradê","bool",!!c.cor2)+(c.cor2?edCampo_(id,"cor2","Cor final","cor",c.cor2):"")+edCampo_(id,"sombra","Sombra","bool",!!c.sombra)+"</div>",h+='<div class="ed-lin">'+edCampo_(id,"bordaCor","Cor da borda","cor",c.borda&&c.borda.cor||"#ffffff")+edCampo_(id,"bordaW","Borda (px, 0 = sem)","num",c.borda&&c.borda.w||0,' min="0" max="60"')+(c.forma==="ret"||!c.forma?edCampo_(id,"raio","Canto (px)","num",c.raio||0,' min="0" max="400"'):"")+"</div>"),isF&&(h+='<p class="po-ajuda" style="margin:0 0 4px">Espaço da foto: X/Y = centro, Largura/Altura em % da largura.</p>'),h+='<div class="ed-lin">'+edCampo_(id,"x","X (%)","num",pct(c.x),' step="0.5"')+edCampo_(id,"y","Y (%)","num",pct(c.y),' step="0.5"')+edCampo_(id,"w","Largura (%)","num",pct(c.w),' min="2" step="0.5"')+edCampo_(id,"h","Altura (%)","num",pct(c.h),' min="0.5" step="0.5"')+"</div>",h+='<div class="ed-lin">'+edCampo_(id,"giro","Girar (graus)","num",Math.round((Number(c.giro)||0)*10)/10,' min="-180" max="180" step="1"')+edCampo_(id,"opac","Opacidade (%)","num",Math.round((c.opac==null?1:c.opac)*100),' min="5" max="100" step="5"')+edCampo_(id,"bloq","🔒 Travar (fica fixo)","bool",!!c.bloq)+"</div>",h+='<div class="ed-alinhar" role="group" aria-label="Alinhar na tela"><span>Alinhar na tela:</span>'+[["l","⇤","à esquerda"],["ch","↔","centro na horizontal"],["r","⇥","à direita"],["t","⤒","no topo"],["cv","↕","centro na vertical"],["b","⤓","embaixo"]].map(q=>'<button type="button" data-ed-a="al" data-al="'+q[0]+'" data-id="'+esc(id)+'" aria-label="Alinhar '+q[2]+'" title="'+q[2]+'">'+q[1]+"</button>").join("")+"</div>",h+"</div></details>"}function htmlRapido_(id,c){const bt=(a,ic,tx,extra)=>'<button type="button" class="ed-q" data-ed-a="'+a+'" data-id="'+esc(id)+'" data-k="'+esc(c.k)+'"'+(extra||"")+"><b>"+ic+"</b><span>"+tx+"</span></button>";return c.tipo==="foto"?'<div class="ed-rapido" role="toolbar" aria-label="Ações da foto do produto">'+bt("qlock",c.bloq?"🔓":"🔒",c.bloq?"Soltar":"Travar")+bt("qvis","👁",c.oculto?"Mostrar":"Ocultar")+bt("qdel","🗑","Tirar",' style="color:#b00020"')+"</div>":'<div class="ed-rapido" role="toolbar" aria-label="Ações do elemento “'+esc(c.rot||c.k)+'”">'+bt("qlock",c.bloq?"🔓":"🔒",c.bloq?"Soltar":"Travar")+bt("qdup","⧉","Copiar")+bt("qup","⬆","Frente")+bt("qdown","⬇","Trás")+bt("qvis","👁",c.oculto?"Mostrar":"Ocultar")+bt("qdel","🗑","Excluir",' style="color:#b00020"')+"</div>"}function htmlPainelEd_(id){const tr=vzTrab[id],st=edE_(id),cams=tr.spec.camadas,c=edCam_(id),I=' data-id="'+esc(id)+'"';let h="";if(PEND_&&PEND_.id===id){const nm=PEND_.fmt==="story"?"Story":"Feed",ou=PEND_.fmt==="story"?"Feed":"Story";h+='<div class="ed-pergunta" role="alert"><b>Você ajustou “'+esc(PEND_.c.rot||PEND_.c.k)+"” no "+nm+".</b> Fazer o mesmo no "+ou+'?<div class="ed-lin"><button type="button" data-ed-a="perg" data-v="dois"'+I+'>✔ Nos dois</button><button type="button" data-ed-a="perg" data-v="este"'+I+">Só no "+nm+"</button></div></div>"}h+='<div class="ed-dock" role="listbox" aria-label="Elementos (toque para escolher)">'+(cams.length?cams.map((q,i)=>i).reverse().map(i=>{const q=cams[i],nome=String(q.rot||q.k);return'<button type="button" role="option" aria-selected="'+(q.k===st.sel)+'" class="ed-pill'+(q.k===st.sel?" sel":"")+(q.oculto?" off":"")+'" data-ed-a="seld" data-k="'+esc(q.k)+'"'+I+'><i style="background:'+esc(q.tipo==="imagem"?"#bbb":q.cor||"#999")+'"></i>'+glifoCamada_(q)+" "+esc(nome.length>16?nome.slice(0,15)+"…":nome)+(q.bloq?" 🔒":"")+"</button>"}).join(""):'<span class="po-ajuda">Sem elementos. Use “Adicionar elemento”.</span>')+"</div>",c?h+=htmlRapido_(id,c)+htmlPropsEd_(id,c):h+='<p class="po-ajuda ed-dica">Toque num elemento da prévia (ou na lista) para editar. Arraste para mover; bolinhas dos cantos = tamanho; bolinha laranja de cima = girar. Setas do teclado movem.<br>🧲 <b>Ímã</b> (ligado = laranja): ao arrastar, o elemento “gruda” no centro, nas bordas e nos outros elementos (aparecem linhas azuis). 🔗 <b>Proporção</b> (ligado = laranja): ao puxar um canto, mantém a forma. Ao terminar de ajustar um elemento o editor pergunta se vale para os dois formatos ou só para o que você está vendo.</p>',h+='<details class="ed-addbox" data-ed-det="add"'+(st.add!==!1?" open":"")+"><summary>➕ Adicionar elemento</summary>",cams.some(q=>q.tipo==="foto")||(h+='<div class="ed-add" role="group" aria-label="Foto do produto"><button type="button" data-ed-a="addfoto"'+I+">📷 Foto do produto como elemento (define o espaço da foto)</button></div>"),h+='<div class="ed-add" role="group" aria-label="Adicionar texto"><select data-ed-papel="'+esc(id)+'" aria-label="Tipo de texto">'+PAPEIS.map(q=>'<option value="'+q[0]+'">'+esc(q[1])+"</option>").join("")+'</select><button type="button" data-ed-a="addtxt"'+I+">+ Texto</button></div>",h+='<div class="ed-add" role="group" aria-label="Frases da marca"><select data-ed-frase="'+esc(id)+'" aria-label="Frase da marca">'+FRASES_MARCA_.map((q,i)=>'<option value="'+i+'">'+esc(q[0])+"</option>").join("")+'</select><button type="button" data-ed-a="addfrase"'+I+">+ Frase da marca</button></div>",h+='<p class="po-ajuda" style="margin:2px 0">Elementos da marca:</p><div class="ed-add" role="group" aria-label="Adicionar forma ou elemento da marca">'+FORMAS_.map(f=>'<button type="button" data-ed-a="addforma" data-forma="'+f[0]+'"'+I+">"+f[2]+" "+f[1]+"</button>").join("")+'<button type="button" data-ed-a="addforma" data-forma="coracao" data-contorno="1"'+I+">♡ Coração contorno</button></div>",h+='<div class="ed-add" role="group" aria-label="Adicionar imagem">'+(ehAdminTotal_()?'<label class="ed-arq">📁 Subir PNG do celular<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-ed-img="'+esc(id)+'"></label>':'<span class="po-ajuda" style="margin:0">Só o Admin total sobe imagens fixas nos visuais.</span>')+'<button type="button" data-ed-a="addlogo"'+I+">+ Logo da loja</button></div>";const lib=elementosLib_();return lib.length&&(h+='<p class="po-ajuda" style="margin:2px 0">Meus elementos (guardados no servidor, valem para todos que postam):</p><div class="ed-lib" role="group" aria-label="Meus elementos">'+lib.map((q,i)=>'<span class="ed-lib-i"><button type="button" data-ed-a="addlib" data-i="'+i+'"'+I+' aria-label="Inserir '+esc(q.nome||"elemento")+'"><img ' + atribSrc(q.url) + ' alt="" loading="lazy"></button>'+(ehAdminTotal_()?'<button type="button" class="ed-lib-x" data-ed-a="dellib" data-i="'+i+'"'+I+' aria-label="Tirar da lista">×</button>':"")+'</span>').join("")+"</div>"),h+='<p class="po-ajuda" style="margin:4px 0 0">PNGs enviados ficam no servidor e fixos em todas as postagens que usarem este visual. Use PNG com fundo transparente. Para travar a posição, toque em “Travar”.</p></details>',h+='<label class="po-vz-l">Efeito sobre a foto<select data-ed-fundo="'+esc(id)+'">'+FUNDOS_OK.filter(f=>f!=="arte"||tr.spec.base).map(f=>'<option value="'+f+'"'+((tr.spec.fundo||"foto")===f?" selected":"")+">"+f+"</option>").join("")+"</select></label>",h+='<h5 class="ed-h-cam" style="margin:12px 0 2px">Elementos deste visual</h5><p class="po-ajuda ed-h-cam">Toque no nome para escolher o elemento e editar (cor, tamanho, texto) logo acima. “Frente/Trás” muda quem fica por cima.</p><div class="ed-camadas" role="list" aria-label="Camadas (de cima para baixo)">'+(cams.length?cams.map((q,i)=>i).reverse().map(i=>{const q=cams[i],K=' data-k="'+esc(q.k)+'"'+I;return'<div class="ed-cam'+(q.k===st.sel?" sel":"")+'" role="listitem"><button type="button" class="ed-cam-n" data-ed-a="sel"'+K+">"+glifoCamada_(q)+" "+esc(q.rot||q.k)+(q.oculto?" (oculto)":"")+(q.bloq?" 🔒":"")+'</button><div class="ed-cam-b">'+(q.tipo==="foto"?'<span class="po-ajuda" style="flex:1 1 100%;margin:0">📷 Sempre a camada mais ao fundo.</span>':'<button type="button" data-ed-a="up"'+K+' aria-label="Trazer para frente">▲ Frente</button><button type="button" data-ed-a="down"'+K+' aria-label="Enviar para trás">▼ Trás</button>')+'<button type="button" data-ed-a="vis"'+K+' aria-label="Mostrar ou esconder">👁 Ocultar</button>'+(q.tipo==="foto"?"":'<button type="button" data-ed-a="dupcam"'+K+' aria-label="Duplicar">⧉ Copiar</button>')+'<button type="button" data-ed-a="delcam"'+K+' aria-label="Remover">✕ Remover</button></div></div>'}).join(""):'<p class="po-ajuda">Nenhum elemento ainda.</p>')+"</div>",h}function htmlEditor_(id){const st=edE_(id),I=' data-id="'+esc(id)+'"',[W,H]=edTam_(id);histGuardar_(id);const hi=histDe_(id),b=(a,tx,aria,extra)=>'<button type="button" data-ed-a="'+a+'"'+I+' aria-label="'+aria+'"'+(extra||"")+">"+tx+"</button>";return'<div class="ed-wrap'+(st.full?" full":"")+'" data-ed-wrap="'+esc(id)+'"><div class="ed-barra" role="toolbar" aria-label="Ferramentas do editor"><div class="ed-fmt" role="group" aria-label="Formato da prévia"><button type="button" data-ed-a="fmt" data-v="feed"'+I+' aria-pressed="'+(st.fmt==="feed")+'">Feed<span class="x"> 4:5</span></button><button type="button" data-ed-a="fmt" data-v="story"'+I+' aria-pressed="'+(st.fmt==="story")+'">Story<span class="x"> 9:16</span></button></div>'+b("undo","↶","Desfazer",hi.i>0?"":" disabled")+b("redo","↷","Refazer",hi.i<hi.p.length-1?"":" disabled")+b("imas",'🧲<span class="x"> Ímã</span>',"Ímãs de alinhamento",' aria-pressed="'+(st.imas!==!1)+'" title="Ímãs: encaixa no centro e nas bordas"')+b("prop",'🔗<span class="x"> Proporção</span>',"Manter a proporção ao puxar o canto",' aria-pressed="'+(st.prop!==!1)+'" title="Manter a proporção"')+'<button type="button" class="ed-sv" data-ed-a="salvarv"'+I+' aria-label="Salvar visual">💾 Salvar</button><button type="button" class="ed-tela" data-ed-a="tela"'+I+' aria-label="Editar em tela cheia">'+(st.full?"✓ Concluir":"⛶ Tela cheia")+'</button></div><div class="ed-area"><canvas class="ed-cv" data-ed-cv="'+esc(id)+'" width="'+W+'" height="'+H+'" tabindex="0" role="group" aria-label="Editor visual. Toque num elemento para selecionar; arraste para mover; setas do teclado movem; Delete apaga; Ctrl+Z desfaz."></canvas></div><div class="ed-baixo" data-ed-dyn="'+esc(id)+'">'+htmlPainelEd_(id)+"</div></div>"}const geoDe_=c=>{const g={};return GEO_.forEach(k=>{c[k]!=null&&(g[k]=c[k])}),g};function edMudouGeo_(){if(!LD_)return null;const n=geoDe_(LD_.c),m=GEO_.filter(k=>n[k]!==LD_.snap[k]);return m.length?m:null}function edCarregar_(id,c){const o=c.ov&&c.ov[edE_(id).fmt],bk=geoDe_(c);o&&Object.assign(c,o),LD_={id,c,fmt:edE_(id).fmt,bk,snap:geoDe_(c)}}function edParaPend_(){const m=edMudouGeo_();m?PEND_={id:LD_.id,c:LD_.c,fmt:LD_.fmt,bk:LD_.bk,snap:LD_.snap,mud:m,novo:geoDe_(LD_.c)}:LD_.c.ov&&LD_.c.ov[LD_.fmt]&&Object.assign(LD_.c,LD_.bk),LD_=null}function edResolver_(escolha){const p=PEND_;if(!p)return;PEND_=null;const c=p.c,outro=p.fmt==="feed"?"story":"feed";GEO_.forEach(k=>{p.mud.indexOf(k)===-1&&p.bk[k]!=null&&(c[k]=p.bk[k])}),escolha==="dois"?p.mud.forEach(k=>{[p.fmt,outro].forEach(f=>{c.ov&&c.ov[f]&&delete c.ov[f][k]})}):(GEO_.forEach(k=>{p.bk[k]!=null&&(c[k]=p.bk[k])}),c.ov=c.ov||{},c.ov[p.fmt]=c.ov[p.fmt]||{},p.mud.forEach(k=>{c.ov[p.fmt][k]=p.novo[k]})),c.ov&&(["feed","story"].forEach(f=>{c.ov[f]&&!Object.keys(c.ov[f]).length&&delete c.ov[f]}),Object.keys(c.ov).length||delete c.ov)}function edVigia_(id){const tr=vzTrab[id];if(!tr||!tr.spec.camadas)return;const cur=edCam_(id),cams=tr.spec.camadas;LD_&&LD_.id===id&&LD_.c!==cur&&(cams.indexOf(LD_.c)===-1?LD_=null:(PEND_&&edResolver_("este"),edParaPend_())),PEND_&&cams.indexOf(PEND_.c)===-1&&(PEND_=null),cur&&PEND_&&PEND_.c===cur&&!PEND_.espera&&(LD_={id,c:cur,fmt:PEND_.fmt,bk:PEND_.bk,snap:PEND_.snap},PEND_=null),cur&&cur.tipo!=="foto"&&!ativo_(cur)&&edCarregar_(id,cur)}function edAntes_(id,depois){return LD_&&LD_.id===id&&edParaPend_(),PEND_&&PEND_.id===id?(PEND_.espera=!0,PEND_.depois=depois,edPainel_(id),!1):!0}function edAutoResolver_(id){LD_&&LD_.id===id&&edParaPend_(),PEND_&&PEND_.id===id&&edResolver_("este")}function edPainel_(id){edVigia_(id);const d=document.querySelector('[data-ed-dyn="'+id+'"]');if(d){const t=d.scrollTop,dk=d.querySelector(".ed-dock"),sl=dk?dk.scrollLeft:0;d.innerHTML=htmlPainelEd_(id),d.scrollTop=t;const dk2=d.querySelector(".ed-dock");if(dk2){dk2.scrollLeft=sl;const se=dk2.querySelector('[aria-selected="true"]');if(se){const a=se.offsetLeft-dk2.offsetLeft,b=a+se.offsetWidth;a<dk2.scrollLeft?dk2.scrollLeft=Math.max(0,a-8):b>dk2.scrollLeft+dk2.clientWidth&&(dk2.scrollLeft=b-dk2.clientWidth+8)}}}}function edBarra_(id){const hi=histDe_(id),w=document.querySelector('[data-ed-wrap="'+id+'"]');if(!w)return;const st=edE_(id),u=w.querySelector("[data-ed-a=undo]"),r=w.querySelector("[data-ed-a=redo]");u&&(u.disabled=!(hi.i>0)),r&&(r.disabled=!(hi.i<hi.p.length-1));const im=w.querySelector("[data-ed-a=imas]"),pr=w.querySelector("[data-ed-a=prop]");im&&im.setAttribute("aria-pressed",String(st.imas!==!1)),pr&&pr.setAttribute("aria-pressed",String(st.prop!==!1))}function edSyncCodigo_(id){const ta=document.querySelector('[data-vz-json="'+id+'"]');ta&&document.activeElement!==ta&&vzTrab[id]&&(ta.value=formatarSpec_(vzTrab[id].spec))}function edSyncCampos_(id){const c=edCam_(id);if(!c)return;{const ct=document.querySelector('[data-ed-cont="'+id+'"]');ct&&(ct.textContent=contLetras_(id,c))}const pct=v=>Math.round((Number(v)||0)*1e3)/10;document.querySelectorAll('[data-ed-id="'+id+'"][data-ed-p]').forEach(el=>{if(document.activeElement===el)return;const f=el.dataset.edP;f==="x"||f==="y"||f==="w"||f==="h"?el.value=pct(c[f]):f==="giro"?el.value=Math.round((Number(c.giro)||0)*10)/10:f==="tam"&&(el.value=c.tam||40)})}function edMudou_(id,painel,junta){const tr=vzTrab[id];tr&&(tr.erro="",rascunhoSalvar_(id)),histGuardar_(id,junta),edSyncCodigo_(id),painel?edPainel_(id):edSyncCampos_(id),edBarra_(id),pintarEditor_(id)}function fotoMat_(id,c){if(c&&c.tipo==="foto"&&c.cheia){const[W,H]=edTam_(id);c.x=.5,c.y=.5,c.w=1,c.h=arred_(H/W),delete c.cheia}}function edNovoK_(spec,base){let k=base,n=1;for(;spec.camadas.some(c=>c.k===k);)k=base+ ++n;return k}function edProp_(t){const id=t.dataset.edId,tr=vzTrab[id],c=edCam_(id);if(!tr||!c)return;const f=t.dataset.edP,k=t.dataset.edT;let v=k==="bool"?t.checked:k==="txt"||k==="cor"||k==="sel"?t.value:Number(t.value),repintaPainel=!1;if(k==="num"&&(t.value===""||!isFinite(v)))return;const lim=(a,b)=>Math.max(a,Math.min(b,v));if(c.esp&&["bgOn","bg","raio","linhas","al","peso","sombra","fam","italico","caixa","espac","contOn","contCor","contW"].indexOf(f)!==-1){delete c.esp,repintaPainel=!0;const msg2="✔ Esse texto tinha um estilo especial (preço grande, botão, ícone…). Virou texto comum para aceitar essa mudança.";tr.nota=msg2,setTimeout(()=>{tr.nota===msg2&&(tr.nota="")},7e3)}if(c.tipo==="foto"&&["x","y","w","h"].indexOf(f)!==-1&&fotoMat_(id,c),f==="x"||f==="y"?c[f]=arred_(lim(-20,120)/100):f==="w"?c.w=arred_(lim(2,400)/100):f==="h"?c.h=arred_(lim(.5,400)/100):f==="opac"?(c.opac=lim(5,100)/100,c.opac>=1&&delete c.opac):f==="giro"?(c.giro=lim(-180,180),c.giro||delete c.giro):f==="tam"?c.tam=Math.round(lim(10,400)):f==="max"?c.max=Math.round(lim(0,200)):f==="linhas"?c.linhas=Math.round(lim(1,8)):f==="raio"?c.raio=Math.round(lim(0,400)):f==="bgOn"?(v?c.bg=c.bg||"#2C2C2C":(delete c.bg,delete c.raio),repintaPainel=!0):f==="gradOn"?(v?c.cor2=c.cor2||"#C0392B":delete c.cor2,repintaPainel=!0):f==="bordaCor"?c.borda={cor:v,w:c.borda&&c.borda.w||4}:f==="bordaW"?v>0?c.borda={cor:c.borda&&c.borda.cor||"#ffffff",w:Math.round(lim(1,60))}:delete c.borda:f==="forma"?(c.forma=v,repintaPainel=!0):f==="bloq"?(v?c.bloq=!0:delete c.bloq,repintaPainel=!0):f==="flip"?v?c.flip=!0:delete c.flip:f==="fit"?c.fit=v:f==="sombra"?c.sombra=!!v:f==="fam"?v?c.fam=v:delete c.fam:f==="italico"?v?c.estilo="italic":delete c.estilo:f==="caixa"?v?c.caixa="alta":delete c.caixa:f==="espac"?(c.espac=Math.round(lim(0,30)),c.espac||delete c.espac):f==="contOn"?(v?c.contorno=c.contorno||{cor:"#0d0d0d",w:4}:delete c.contorno,repintaPainel=!0):f==="contCor"?c.contorno={cor:v,w:c.contorno&&c.contorno.w||4}:f==="contW"?c.contorno={cor:c.contorno&&c.contorno.cor||"#0d0d0d",w:Math.round(lim(1,30))}:f==="fundoCor"?tr.spec.fundoCor=v:c[f]=v,edMudou_(id,repintaPainel,!0),f==="t"){const h5=document.querySelector('[data-ed-dyn="'+id+'"] .ed-props h5');h5&&(h5.textContent="✏️ Texto: "+(c.rot||c.k))}}function ptEd_(cv,e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*cv.width,y:(e.clientY-r.top)/r.height*cv.height}}function localDe_(b,p){const dx=p.x-b.cx,dy=p.y-b.cy,co=Math.cos(-b.a),si=Math.sin(-b.a);return{x:dx*co-dy*si,y:dx*si+dy*co}}function camadasEm_(tr,p,W,H,esc2){const out=[];for(let i=tr.spec.camadas.length-1;i>=0;i--){const q=tr.spec.camadas[i];if(q.oculto||q.bloq)continue;const b=caixaDaCamada_(q,W,H),l=localDe_(b,p);Math.abs(l.x)<=Math.max(b.w/2,10*esc2)&&Math.abs(l.y)<=Math.max(b.h/2,10*esc2)&&out.push(q)}return out}function imas_(tr,c,cx,cy,W,H,esc2){const b=caixaDaCamada_(c,W,H),cs=Math.abs(Math.cos(b.a)),sn=Math.abs(Math.sin(b.a)),bw=b.w*cs+b.h*sn,bh=b.w*sn+b.h*cs,lim=8*esc2,ax=[0,W/2,W],ay=[0,H/2,H];tr.spec.camadas.forEach(q=>{if(q===c||q.oculto)return;const o=caixaDaCamada_(q,W,H),c2=Math.abs(Math.cos(o.a)),s2=Math.abs(Math.sin(o.a)),ow=o.w*c2+o.h*s2,oh=o.w*s2+o.h*c2;ax.push(o.cx-ow/2,o.cx,o.cx+ow/2),ay.push(o.cy-oh/2,o.cy,o.cy+oh/2)});const achar=(meus,alvos)=>{let best=null;return meus.forEach(m=>alvos.forEach(a=>{const d=a-m;Math.abs(d)<lim&&(!best||Math.abs(d)<Math.abs(best.d))&&(best={d,alvo:a})})),best},gx=achar([cx-bw/2,cx,cx+bw/2],ax),gy=achar([cy-bh/2,cy,cy+bh/2],ay),guia={v:[],h:[]};return gx&&(cx+=gx.d,guia.v.push(gx.alvo)),gy&&(cy+=gy.d,guia.h.push(gy.alvo)),{cx,cy,guia:guia.v.length||guia.h.length?guia:null}}function edDown_(e){const cv=e.target.closest&&e.target.closest("[data-ed-cv]");if(!cv||e.pointerType==="mouse"&&e.button>0)return;const id=cv.dataset.edCv,tr=vzTrab[id];if(!tr||!tr.spec.camadas)return;const st=edE_(id),p=ptEd_(cv,e),W=cv.width,H=cv.height,esc2=escalaTela_(cv),toque=e.pointerType!=="mouse";let c=edCam_(id),modo="",alca=null,jaSel=!1;if(c&&!c.bloq){const g=alcasDe_(cv,c),R=(toque?26:16)*esc2;let bd=1e9;if(g.lista.forEach(a=>{const d=Math.hypot(a.x-p.x,a.y-p.y),lim=a.n==="giro"?R:Math.min(R,.6*Math.hypot(a.x-g.b.cx,a.y-g.b.cy));d<lim&&d<bd&&(alca=a,bd=d)}),alca)modo=alca.n;else{const l=localDe_(g.b,p);Math.abs(l.x)<=Math.max(g.b.w/2,10*esc2)&&Math.abs(l.y)<=Math.max(g.b.h/2,10*esc2)&&(modo="mover",jaSel=!0)}}if(modo||(c=camadasEm_(tr,p,W,H,esc2)[0]||null,c?(modo="mover",st.sel!==c.k&&(st.sel=c.k,edPainel_(id))):st.sel&&(st.sel="",edPainel_(id))),modo&&c){try{cv.setPointerCapture(e.pointerId)}catch(er){}EDT.drag={id,k:c.k,modo,alca,p0:p,x0:c.x,y0:c.y,b0:caixaDaCamada_(c,W,H),c0:JSON.parse(JSON.stringify(c)),moved:!1,jaSel,esc:esc2}}cv.focus({preventScroll:!0}),e.cancelable&&e.preventDefault(),pintarEditor_(id)}function edMove_(e){const d=EDT.drag;if(!d)return;const cv=document.querySelector('[data-ed-cv="'+d.id+'"]'),tr=vzTrab[d.id];if(!cv||!tr)return;const c=tr.spec.camadas.find(q=>q.k===d.k);if(!c)return;const p=ptEd_(cv,e),W=cv.width,H=cv.height,st=edE_(d.id),esc2=d.esc;if(!d.moved){if(Math.hypot(p.x-d.p0.x,p.y-d.p0.y)<5*esc2)return;d.moved=!0,fotoMat_(d.id,c)}if(st.guia=null,st.dica="",d.modo==="mover"){let cx=d.b0.cx+(p.x-d.p0.x),cy=d.b0.cy+(p.y-d.p0.y);if(e.shiftKey&&(Math.abs(p.x-d.p0.x)>Math.abs(p.y-d.p0.y)?cy=d.b0.cy:cx=d.b0.cx),st.imas!==!1&&!e.altKey){const r=imas_(tr,c,cx,cy,W,H,esc2);cx=r.cx,cy=r.cy,st.guia=r.guia}c.x=arred_(Math.max(-.2,Math.min(1.2,cx/W))),c.y=arred_(Math.max(-.2,Math.min(1.2,cy/H)))}else if(d.modo==="canto"||d.modo==="borda"){const b0=d.b0,l=localDe_(b0,p),a=d.alca,sx=a.sx,sy=a.sy,prop=d.modo==="canto"&&st.prop!==!1!=!!e.shiftKey,ax=sx?-sx*b0.w/2:0,ay=sy?-sy*b0.h/2:0,mw=.03*W,mh=.012*W;let nw=b0.w,nh=b0.h;sx&&(nw=Math.max(mw,(l.x-ax)*sx)),sy&&(nh=Math.max(mh,(l.y-ay)*sy));let s=1;prop&&(s=((l.x-ax)*sx*b0.w+(l.y-ay)*sy*b0.h)/(b0.w*b0.w+b0.h*b0.h),s=Math.max(s,mw/b0.w,mh/b0.h),nw=b0.w*s,nh=b0.h*s);const ncx=sx?ax+sx*nw/2:0,ncy=sy?ay+sy*nh/2:0,co=Math.cos(b0.a),si=Math.sin(b0.a);c.x=arred_((b0.cx+ncx*co-ncy*si)/W),c.y=arred_((b0.cy+ncx*si+ncy*co)/H),c.w=arred_(nw/W),c.h=arred_(nh/W),prop&&(c.tipo==="texto"&&d.c0.tam&&(c.tam=Math.max(10,Math.min(500,Math.round(d.c0.tam*s)))),d.c0.raio&&(c.raio=Math.round(d.c0.raio*s))),st.dica=Math.round(nw/W*100)+"% × "+Math.round(nh/W*100)+"%"}else if(d.modo==="giro"){let ang=Math.atan2(p.y-d.b0.cy,p.x-d.b0.cx)*180/Math.PI+90;ang>180&&(ang-=360),ang<-180&&(ang+=360);const m15=Math.round(ang/15)*15;Math.abs(ang-m15)<6&&(ang=m15),c.giro=Math.round(ang*10)/10,c.giro||delete c.giro,st.dica="↻ "+Math.round(ang)+"°"}d.raf||(d.raf=requestAnimationFrame(()=>{d.raf=0,edSyncCodigo_(d.id),edSyncCampos_(d.id),pintarEditor_(d.id)})),e.cancelable&&e.preventDefault()}function edUp_(){const d=EDT.drag;if(!d)return;EDT.drag=null;const st=edE_(d.id),tr=vzTrab[d.id];if(st.guia=null,st.dica="",!d.moved&&d.modo==="mover"&&d.jaSel&&tr){const cv=document.querySelector('[data-ed-cv="'+d.id+'"]');if(cv){const lista=camadasEm_(tr,d.p0,cv.width,cv.height,d.esc),i=lista.findIndex(q=>q.k===d.k);if(i>=0&&lista[i+1])return st.sel=lista[i+1].k,edMudou_(d.id,!0)}}d.moved?edMudou_(d.id,!1):pintarEditor_(d.id)}function edTecla_(e){const cv=e.target.closest&&e.target.closest("[data-ed-cv]");if(!cv)return;const id=cv.dataset.edCv;if((e.ctrlKey||e.metaKey)&&(e.key==="z"||e.key==="Z"))return e.preventDefault(),histIr_(id,e.shiftKey?1:-1);if((e.ctrlKey||e.metaKey)&&(e.key==="y"||e.key==="Y"))return e.preventDefault(),histIr_(id,1);const c=edCam_(id);if(!c)return;const passo=e.shiftKey?.02:.004;let usou=!0;if(c.tipo==="foto"&&e.key.indexOf("Arrow")===0&&fotoMat_(id,c),e.key==="Delete"||e.key==="Backspace"){vzTrab[id].spec.camadas=vzTrab[id].spec.camadas.filter(q=>q!==c),edE_(id).sel="",edMudou_(id,!0),e.preventDefault();return}c.bloq||(e.key==="ArrowLeft"?c.x=arred_(c.x-passo):e.key==="ArrowRight"?c.x=arred_(c.x+passo):e.key==="ArrowUp"?c.y=arred_(c.y-passo):e.key==="ArrowDown"?c.y=arred_(c.y+passo):usou=!1,usou&&(e.preventDefault(),edMudou_(id,!1,!0)))}const edRO_=typeof ResizeObserver=="function"?new ResizeObserver(es=>es.forEach(en=>{const w=en.target.closest("[data-ed-wrap]");w&&edAjustar_(w.dataset.edWrap)})):null;function edAjustar_(id){const w=document.querySelector('[data-ed-wrap="'+id+'"]');if(!w)return;const cv=w.querySelector("[data-ed-cv]"),ar=w.querySelector(".ed-area");if(!cv||!ar)return;if(!w.classList.contains("full")){cv.style.width="",cv.style.height="";return}const cs=getComputedStyle(ar),aw=ar.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),ah=ar.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);if(aw<50||ah<50)return;const sc=Math.min(aw/cv.width,ah/cv.height);cv.style.width=Math.floor(cv.width*sc)+"px",cv.style.height=Math.floor(cv.height*sc)+"px"}function edTelaSair_(id){const st=edE_(id),w=document.querySelector('[data-ed-wrap="'+id+'"]');if(st.full=!1,st.mais=!0,st.add=!0,document.documentElement.classList.remove("ed-travado"),w){w.classList.remove("full");const b=w.querySelector("[data-ed-a=tela]");b&&(b.textContent="⛶ Tela cheia"),edAjustar_(id),edPainel_(id),pintarEditor_(id)}}function edTela_(id){const st=edE_(id),w=document.querySelector('[data-ed-wrap="'+id+'"]');if(!w)return;if(st.full){window.TKCamadas&&TKCamadas.aberta("edtela:"+id)?TKCamadas.desempilhar("edtela:"+id):edTelaSair_(id);return}st.full=!0,st.mais=!1,st.add=!1,w.classList.add("full"),document.documentElement.classList.add("ed-travado");const b=w.querySelector("[data-ed-a=tela]");b&&(b.textContent="✓ Concluir"),window.TKCamadas&&TKCamadas.empilhar("edtela:"+id,()=>edTelaSair_(id)),edPainel_(id),edAjustar_(id),pintarEditor_(id)}async function subirFixa_(blob){const s=sessao();if(!s)throw new Error("Entre com o seu login para enviar imagens.");const r=await fetch(MIDIA_URL+"/u",{method:"POST",headers:{"X-TK-Whats":s.whatsapp,"X-TK-Sessao":s.sessao},body:blob}),j=await r.json().catch(()=>null);if(r.ok&&j&&j.ok&&j.url)return j.url;throw new Error(j&&j.erro&&!/^\s*[\[{<]/.test(String(j.erro))?j.erro:r.status===413?"A imagem é grande demais. Escolha uma menor.":"O servidor não aceitou a imagem. Tente outra, menor.")}const blobParaDataUrl_=b=>new Promise((res,rej)=>{const f=new FileReader;f.onload=()=>res(f.result),f.onerror=()=>rej(new Error("leitura")),f.readAsDataURL(b)});function edDizer_(id,t){const er=document.querySelector('[data-vz-erro="'+id+'"]');er&&(er.textContent=t||"")}async function edImagem_(id,file,troca){const tr=vzTrab[id];if(!(!tr||!tr.spec.camadas||!file)){if(!ehAdminTotal_())return edDizer_(id,"Só o Admin total coloca imagens fixas nos visuais.");if(!/^image\/(png|jpeg|webp)$/.test(file.type))return edDizer_(id,"Use uma imagem PNG, JPG ou WEBP.");edDizer_(id,"Preparando a imagem…");try{const u=URL.createObjectURL(file);let img;try{img=await carregarImagem(u)}finally{URL.revokeObjectURL(u)}const r=Math.min(1,1e3/Math.max(img.width,img.height)),cw=Math.max(1,Math.round(img.width*r)),ch=Math.max(1,Math.round(img.height*r)),cv=document.createElement("canvas");cv.width=cw,cv.height=ch,cv.getContext("2d").drawImage(img,0,0,cw,ch);const jpg=file.type==="image/jpeg",tb=(t,q)=>new Promise(res=>cv.toBlob(res,t,q));let blob=await tb(jpg?"image/jpeg":"image/png",.9);if(blob&&blob.size>23e5&&(blob=await tb("image/webp",.85)),!blob)throw new Error("não consegui preparar a imagem");let src;try{src=await subirFixa_(blob)}catch(e){if(blob.size<=45e3)src=await blobParaDataUrl_(blob);else throw e}/^https:\/\//.test(src)&&elementosAdd_(src,(file.name||"Elemento").replace(/\.[a-z0-9]+$/i,""));const ratio=cw/ch,st=edE_(id);let c;if(troca){if(c=edCam_(id),!c||c.tipo!=="imagem")return;c.src=src,c.h=arred_(c.w/ratio)}else{const nk=edNovoK_(tr.spec,"img");c={k:nk,tipo:"imagem",rot:"Imagem",src,fit:"contain",x:.5,y:.5,w:arred_(ratio>=1?.3:.3*ratio),h:arred_(ratio>=1?.3/ratio:.3)},tr.spec.camadas.push(c),st.sel=nk}edDizer_(id,""),edMudou_(id,!0)}catch(e){edDizer_(id,"Não consegui enviar a imagem. "+(window.TKPadrao?TKPadrao.erro(e,"Tente uma imagem menor."):"Tente uma imagem menor."))}}}function edAlinhar_(id,c,al){fotoMat_(id,c);const[W,H]=edTam_(id),b=caixaDaCamada_(c,W,H),cs=Math.abs(Math.cos(b.a)),sn=Math.abs(Math.sin(b.a)),bw=b.w*cs+b.h*sn,bh=b.w*sn+b.h*cs;al==="l"?c.x=arred_(bw/2/W):al==="r"?c.x=arred_(1-bw/2/W):al==="ch"?c.x=.5:al==="t"?c.y=arred_(bh/2/H):al==="b"?c.y=arred_(1-bh/2/H):al==="cv"&&(c.y=.5)}const ALIAS_ACAO_={qlock:"lock",qdup:"dupcam",qup:"up",qdown:"down",qvis:"vis",qdel:"delcam",seld:"sel"};function edAcao_(b){let a=b.dataset.edA;const id=b.dataset.id,tr=vzTrab[id];if(!tr||!tr.spec.camadas)return;const st=edE_(id),cams=tr.spec.camadas,k=b.dataset.k||st.sel;a=ALIAS_ACAO_[a]||a;const i=cams.findIndex(q=>q.k===k);if(a==="perg"){const p=PEND_,d=p&&p.depois;edResolver_(b.dataset.v),edMudou_(id,!0),d&&d();return}if(a==="fmt"){if(st.fmt===b.dataset.v||!edAntes_(id,()=>b.click()))return;st.fmt=b.dataset.v,document.querySelectorAll('[data-ed-a="fmt"][data-id="'+id+'"]').forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.v===st.fmt)));const[W,H]=edTam_(id),cv=document.querySelector('[data-ed-cv="'+id+'"]');return cv&&(cv.width=W,cv.height=H),edAjustar_(id),pintarEditor_(id)}if(a==="undo")return histIr_(id,-1);if(a==="redo")return histIr_(id,1);if(a==="imas")return st.imas=st.imas===!1,edBarra_(id);if(a==="prop")return st.prop=st.prop===!1,edBarra_(id);if(a==="tela")return edAntes_(id,()=>b.click())?edTela_(id):void 0;if(a==="salvarv"){if(!edAntes_(id,()=>b.click()))return;const bs=document.querySelector('[data-vza=salvar][data-id="'+id+'"]');bs&&bs.click();return}if(a==="al"){const c=edCam_(id);c&&(edAlinhar_(id,c,b.dataset.al),edMudou_(id,!1));return}if(a==="addtxt"){const sel=document.querySelector('[data-ed-papel="'+id+'"]'),papel=sel?sel.value:"extra",def=PAPEIS.find(q=>q[0]===papel)||PAPEIS[0],nk=edNovoK_(tr.spec,papel);return cams.push({k:nk,tipo:"texto",rot:def[1],papel,t:def[2],x:.5,y:.5,w:.8,h:papel==="nome"?.15:.1,tam:papel==="preco"?90:papel==="nome"?66:44,cor:"#F5F1E8",peso:"bold",al:"center",linhas:papel==="nome"?2:1,max:MAX_PADRAO[papel]||60,sombra:!0}),st.sel=nk,edMudou_(id,!0)}if(a==="addforma"){const fm=b.dataset.forma,ff=FORMAS_.find(q=>q[0]===fm)||FORMAS_[0],nk=edNovoK_(tr.spec,"forma"),linha=fm==="linha",contorno=b.dataset.contorno==="1",larga=fm==="caminhao"||fm==="balao",cam={k:nk,tipo:"forma",rot:contorno?"Coração contorno":ff[1],forma:fm,x:.5,y:.5,w:linha?.5:fm==="seta"?.35:larga?.3:.2,h:linha?.006:fm==="seta"?.18:larga?.22:fm==="pin"||fm==="sacola"||fm==="cabide"?.24:.2,cor:fm==="estrela"||fm==="faisca"?"#F39C12":"#E67E22",raio:fm==="ret"?24:0};return contorno&&(cam.cor="rgba(0,0,0,0)",cam.borda={cor:"#E67E22",w:10}),cams.push(cam),st.sel=nk,edMudou_(id,!0)}if(a==="addfoto")return cams.some(q=>q.tipo==="foto")?void 0:(tr.spec.fundo==="arte"&&(tr.spec.fundo="foto",delete tr.spec.base,tr.nota="O desenho de fundo pronto foi trocado por cor lisa, porque a foto agora é um elemento."),cams.unshift({k:"foto",tipo:"foto",rot:"Foto do produto",cheia:!0,x:.5,y:.5,w:1,h:1.25,fit:"cover",forma:"ret",raio:0}),tr.spec.fundoCor||(tr.spec.fundoCor="#F5F1E8"),st.sel="foto",edMudou_(id,!0));if(a==="fotocheia"){const c=edCam_(id);return c&&c.tipo==="foto"?(c.cheia=!0,c.x=.5,c.y=.5,c.w=1,c.h=1.25,delete c.giro,edMudou_(id,!0)):void 0}if(a==="estilo"){const c=edCam_(id);return c&&c.tipo==="texto"?(aplicarEstilo_(c,b.dataset.est),edMudou_(id,!0)):void 0}if(a==="addfrase"){const sel=document.querySelector('[data-ed-frase="'+id+'"]'),fr=FRASES_MARCA_[Number(sel?sel.value:0)]||FRASES_MARCA_[0],nk=edNovoK_(tr.spec,"frase"),c={k:nk,tipo:"texto",rot:fr[0].slice(0,28),papel:"extra",t:fr[1],x:.5,y:.5,w:.8,h:.1,tam:52,cor:"#F5F1E8",peso:"bold",al:"center",linhas:2,max:80,sombra:!0};return aplicarEstilo_(c,fr[2]),fr[2]==="selo"&&(c.w=.4,c.h=.06,c.linhas=1,c.sombra=!1,c.cor="#0d0d0d"),cams.push(c),st.sel=nk,edMudou_(id,!0)}if(a==="addlib"){const q=elementosLib_()[Number(b.dataset.i)];if(!q)return;carregarImagem(q.url).then(im=>{const ratio=(im.width||1)/(im.height||1),nk=edNovoK_(tr.spec,"img");cams.push({k:nk,tipo:"imagem",rot:q.nome||"Elemento",src:q.url,fit:"contain",x:.5,y:.5,w:arred_(ratio>=1?.3:.3*ratio),h:arred_(ratio>=1?.3/ratio:.3)}),st.sel=nk,edMudou_(id,!0)}).catch(()=>edDizer_(id,"Não consegui abrir essa imagem. Ela pode ter sido apagada."));return}if(a==="dellib"){if(!ehAdminTotal_())return;const l=elementosLib_();return l.splice(Number(b.dataset.i),1),gravarJ_(ELEM_KEY,l),edPainel_(id)}if(a==="addlogo"){const nk=edNovoK_(tr.spec,"logo");return cams.push({k:nk,tipo:"imagem",rot:"Logo da loja",src:new URL("logo-mark.png",location.href).href,fit:"contain",x:.88,y:.07,w:.16,h:.16}),st.sel=nk,edMudou_(id,!0)}if(a==="sel")return st.sel=k,edMudou_(id,!0);if(!(i<0&&a!=="tam-"&&a!=="tam+")){if(a==="espoff")return delete cams[i].esp,edMudou_(id,!0);if(a==="lock")return cams[i].bloq?delete cams[i].bloq:cams[i].bloq=!0,edMudou_(id,!0);if(!(cams[i]&&cams[i].tipo==="foto"&&(a==="up"||a==="down"||a==="dupcam"))){if(a==="up"&&i<cams.length-1){const t=cams[i];return cams[i]=cams[i+1],cams[i+1]=t,edMudou_(id,!0)}if(a==="down"&&i>0&&cams[i-1].tipo!=="foto"){const t=cams[i];return cams[i]=cams[i-1],cams[i-1]=t,edMudou_(id,!0)}if(a==="vis")return cams[i].oculto?delete cams[i].oculto:cams[i].oculto=!0,edMudou_(id,!0);if(a==="dupcam"){const cp=JSON.parse(JSON.stringify(cams[i]));return delete cp.bloq,cp.k=edNovoK_(tr.spec,cp.k.replace(/\d+$/,"")),cp.x=arred_(cp.x+.03),cp.y=arred_(cp.y+.02),cams.splice(i+1,0,cp),st.sel=cp.k,edMudou_(id,!0)}if(a==="delcam")return cams.splice(i,1),st.sel===k&&(st.sel=""),edMudou_(id,!0);if(a==="tam+"||a==="tam-"){const c=edCam_(id);c&&c.tipo==="texto"&&(c.tam=Math.max(10,Math.min(400,Math.round((c.tam||40)*(a==="tam+"?1.1:1/1.1)))),edMudou_(id,!1));return}if(a==="copiarIA")return copiar(promptIA_(id))}}}window.__tkEdAlcas=function(id){const cv=document.querySelector('[data-ed-cv="'+id+'"]'),c=edCam_(id);if(!cv||!c)return null;const r=cv.getBoundingClientRect(),g=alcasDe_(cv,c),f=q=>({n:q.n,sx:q.sx,sy:q.sy,x:r.left+q.x/cv.width*r.width,y:r.top+q.y/cv.height*r.height});return{alcas:g.lista.map(f),rect:{x:r.left,y:r.top,w:r.width,h:r.height},esc:g.esc}};function pintarAbertas_(){document.querySelectorAll('details[data-vz-det^="v:"][open]').forEach(d=>pintarAmostra_(d.dataset.vzDet.slice(2)))}function htmlCardVisual_(v){const id=v[0],custom=id.indexOf("c_")===0,tr=custom?trabDe_(id):null,aberto=vzAbertos["v:"+id]?" open":"",nomes=lerJ_(NOMES_KEY,{}),nomeAtual=custom?tr?tr.nome:v[1]:nomes&&nomes[id]||v[1];let h='<details class="po-vz" data-vz-det="v:'+esc(id)+'"'+aberto+"><summary>"+esc(nomeAtual)+(custom?" <small>(seu)</small>":"")+(custom?' <small class="vz-sujo" data-vz-sujo="'+esc(id)+'" style="color:var(--laranja-txt,#A85200)"'+(tr&&tr.sujo?"":" hidden")+">● não salvo</small>":"")+'</summary><div class="po-vz-corpo">';h+='<label class="po-vz-l">Nome do visual<input type="text" data-vz-nome="'+esc(id)+'" value="'+esc(nomeAtual)+'" maxlength="40"></label>',h+='<label class="po-vz-l">Opções de texto do botão quando NÃO há link (uma por linha, até 8)<textarea data-vz-cta="'+esc(id)+'" rows="3" style="width:100%" placeholder="'+CTA_PADRAO+'">'+esc(ctaOpcoes_(id).join(`
`))+'</textarea></label><p class="po-ajuda" style="margin:0 0 6px">Quem monta a postagem escolhe qual usar. A última opção, “Usar o link no Instagram”, sempre existe no Story.</p>';const ehCam=!!(custom&&tr&&tr.spec.camadas);return h+=ehCam?'<div class="po-vz-prev ed">'+htmlEditor_(id)+"</div>":'<div class="po-vz-prev"><canvas data-vz-cv="'+esc(id)+'" aria-label="Prévia do visual '+esc(nomeAtual)+'" style="width:100%;max-width:280px;border-radius:12px;border:1px solid #ddd"></canvas></div>',custom&&(h+='<p class="po-ajuda" data-vz-sujo="'+esc(id)+'" style="color:var(--laranja-txt,#A85200);font-weight:700;margin:6px 0"'+(tr&&tr.sujo?"":" hidden")+">● Alterações ainda não salvas (guardadas neste aparelho; só valem nas postagens depois de 💾 Salvar visual).</p>"),h+='<div class="po-vz-erro" data-vz-erro="'+esc(id)+'" role="status" style="color:#b00020;font-size:.82rem"></div>',ehCam?(h+='<details class="po-vz-cod" open><summary>🧩 Código do visual (muda junto com a prévia)</summary><p class="po-ajuda" style="margin:6px 0">Edite aqui ou arraste na prévia: um atualiza o outro na hora. O guia dentro do código explica cada campo para pessoas e IAs.</p><textarea data-vz-json="'+esc(id)+'" spellcheck="false" rows="14" style="width:100%;font-family:monospace;font-size:.76rem" aria-label="Código do visual">'+esc(formatarSpec_(tr.spec))+'</textarea><div class="po-vz-acoes"><button type="button" data-ed-a="copiarIA" data-id="'+esc(id)+'">📋 Copiar guia + código para uma IA</button></div></details>',h+='<div class="po-vz-acoes"><button type="button" class="po-vz-ok" data-vza="salvar" data-id="'+esc(id)+'">💾 Salvar visual</button><button type="button" data-vza="descartar" data-id="'+esc(id)+'">Descartar alterações</button><button type="button" data-vza="dup" data-id="'+esc(id)+'">Duplicar</button><button type="button" data-vza="excluir" data-id="'+esc(id)+'" style="color:#b00020">Excluir</button></div>'):custom&&tr?(h+='<h5 style="margin:10px 0 4px">Campos deste visual</h5>',h+=tr.spec.itens.map((it,i)=>'<div class="po-vz-f"><b>'+esc(it.rot||it.k)+'</b><input type="text" data-vz-f="'+esc(id)+"|"+i+'|t" value="'+esc(it.t)+'" aria-label="Texto de '+esc(it.rot||it.k)+'"><label>Tam.<input type="number" min="10" max="300" data-vz-f="'+esc(id)+"|"+i+'|tam" value="'+esc(it.tam||40)+'"></label><label>Máx. letras<input type="number" min="0" max="200" data-vz-f="'+esc(id)+"|"+i+'|max" value="'+esc(it.max||0)+'"></label><button type="button" data-vza="delf" data-id="'+esc(id)+'" data-i="'+i+'" aria-label="Remover o campo '+esc(it.rot||it.k)+'">✕</button></div>').join(""),h+='<div class="po-vz-add"><select data-vz-add="'+esc(id)+'" aria-label="Tipo de campo">'+CAMPOS_NOVOS.map(c=>'<option value="'+c[0]+'">'+esc(c[1])+"</option>").join("")+'</select><button type="button" data-vza="addf" data-id="'+esc(id)+'">+ Adicionar campo</button></div>',h+='<p class="po-ajuda" style="margin:6px 0">Use {nome} {avista} {cheio} {codigo} {tam} {cores} {cat} {gen} no texto: trocam pelos dados do produto. “Máx. letras” 0 = sem limite.</p>',h+='<details class="po-vz-cod"><summary>🧩 Código do visual (avançado)</summary><textarea data-vz-json="'+esc(id)+'" spellcheck="false" rows="12" style="width:100%;font-family:monospace;font-size:.78rem">'+esc(JSON.stringify(tr.spec,null,1))+'</textarea><button type="button" data-vza="aplicar" data-id="'+esc(id)+'">Aplicar código na prévia</button></details>',h+='<div class="po-vz-acoes"><button type="button" class="po-vz-ok" data-vza="salvar" data-id="'+esc(id)+'">💾 Salvar visual</button><button type="button" data-vza="descartar" data-id="'+esc(id)+'">Descartar alterações</button><button type="button" data-vza="converter" data-id="'+esc(id)+'">🎨 Converter para o editor visual (arrastar)</button><button type="button" data-vza="dup" data-id="'+esc(id)+'">Duplicar</button><button type="button" data-vza="excluir" data-id="'+esc(id)+'" style="color:#b00020">Excluir</button></div>'):h+='<div class="po-vz-acoes">'+(id==="original"?"":'<button type="button" data-vza="dup" data-id="'+esc(id)+'">📄 Duplicar para editar campos e código</button>')+'<button type="button" data-vza="esconder" data-id="'+esc(id)+'">Esconder de todos os tipos</button></div>',h+"</div></details>"}function htmlConfigVisuais_(){const c=lerCfgVis_(),todos=todosVisuais_(),tipos=[["feed","Feed"],["carrossel","Carrossel"],["story","Story"]];let h="<style>.po-vz{border:1px solid #ddd;border-radius:12px;margin:0 0 8px;background:#fff}.po-vz>summary{padding:12px;font-weight:800;cursor:pointer;min-height:44px}.po-vz-corpo{padding:0 12px 12px}.po-vz-l{display:block;font-weight:700;font-size:.85rem;margin:8px 0}.po-vz-l input{display:block;width:100%;margin-top:4px}.po-vz-f{display:grid;grid-template-columns:1fr;gap:4px;border-top:1px solid #eee;padding:8px 0}.po-vz-f label{font-size:.75rem;display:inline-flex;gap:4px;align-items:center}.po-vz-f input[type=number]{width:70px}.po-vz-add,.po-vz-acoes{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.po-vz button{width:auto;min-height:40px;padding:6px 12px}.po-vz-ok{background:var(--laranja,#E67E22);color:#0d0d0d;font-weight:800}.ed-cv{display:block;width:86%;margin:8px auto;border-radius:12px;border:1px solid #ccc;background:#eee;touch-action:none;cursor:crosshair}.ed-cv:focus-visible{outline:3px solid var(--laranja-txt,#A85200)}.ed-fmt,.ed-add{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.ed-fmt button[aria-pressed=true]{background:var(--laranja,#E67E22);color:#0d0d0d;font-weight:800}.ed-camadas{margin:8px 0}.ed-cam{display:block;border:1px solid #ddd;border-radius:10px;padding:6px;margin:6px 0;background:#fff}.ed-cam.sel{border-color:var(--laranja,#E67E22);background:#FFF8F0}.ed-cam-b{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.ed-cam-b button{width:auto!important;flex:1 1 auto;min-width:0;min-height:36px;padding:4px 2px;font-size:.7rem;white-space:nowrap}.ed-cam.sel .ed-cam-n{border-color:var(--laranja,#E67E22);background:#FFF3E6;font-weight:800}.ed-cam-n{display:block;text-align:left;border:1px solid #ccc;border-radius:8px;background:#fff;min-height:40px;width:100%;white-space:normal;word-break:break-word}.ed-props{border:1px solid var(--laranja,#E67E22);border-radius:12px;padding:8px 10px;margin:8px 0;background:#fffaf5}.ed-props h5{margin:0 0 6px}.ed-lin{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin:4px 0}.ed-c{display:flex;flex-direction:column;font-size:.75rem;font-weight:700;gap:2px;flex:1 1 90px}.ed-c input,.ed-c select{width:100%;min-height:40px}.ed-chk{display:flex;gap:6px;align-items:center;min-height:40px;font-size:.8rem;font-weight:700}.ed-props input[type=color]{padding:2px;height:40px}.ed-wrap{margin:6px 0}.ed-barra{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}.ed-barra button{min-height:44px;min-width:44px;padding:6px 10px;font-weight:700}.ed-barra button[disabled]{opacity:.4}.ed-barra button[aria-pressed=true]:not(.ed-fmt button){background:#FFF3E6;border-color:var(--laranja,#E67E22)}.ed-pergunta{position:sticky;top:0;z-index:5;background:#FFF3E0;border:2px solid var(--laranja,#E67E22);border-radius:12px;padding:8px 10px;margin:0 0 8px}.ed-pergunta button{min-height:44px}.ed-cw{display:inline-flex;flex-direction:column;gap:4px}.ed-sw{display:flex;gap:4px;flex-wrap:wrap}.ed-swb{width:28px!important;min-width:28px!important;height:28px;min-height:28px!important;padding:0!important;border:2px solid #fff!important;border-radius:50%!important;box-shadow:0 0 0 1px #999}.ed-estilos{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0}.ed-estilos span{font-weight:700;font-size:.8rem}.ed-lib{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0}.ed-lib-i{position:relative;display:inline-block}.ed-lib-i>button:first-child{width:56px!important;height:56px;min-height:56px!important;padding:2px!important;background:#eee url() center;border:1px solid #ccc}.ed-lib-i img{max-width:100%;max-height:100%;object-fit:contain}.ed-lib-x{position:absolute;top:-6px;right:-6px;width:22px!important;min-width:22px!important;height:22px;min-height:22px!important;padding:0!important;border-radius:50%!important;line-height:1}.ed-sv{margin-left:auto;display:none!important;background:#fff}.ed-wrap.full .ed-sv{display:inline-flex!important;align-items:center}.ed-wrap.full .ed-sv+.ed-tela{margin-left:0}.ed-wrap.full .ed-fmt .x{display:none}.ed-tela{margin-left:auto;background:var(--laranja,#E67E22);color:#0d0d0d;font-weight:800}.ed-area{display:block}.ed-dock{display:none}.ed-rapido{display:flex;gap:4px;flex-wrap:wrap;margin:6px 0}.ed-wrap .ed-q{flex:1 1 46px;min-width:46px;min-height:50px;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:2px 4px!important;line-height:1.1}.ed-wrap .ed-q b{font-size:1.15rem}.ed-wrap .ed-q span{font-size:.62rem;font-weight:700}.ed-mais{margin:6px 0}.ed-mais-s{font-weight:800;cursor:pointer;min-height:44px;display:flex;align-items:center}.ed-addbox{border:1px solid #ddd;border-radius:10px;padding:0 8px;margin:8px 0;background:#fff}.ed-addbox>summary{font-weight:800;cursor:pointer;min-height:44px;display:flex;align-items:center}.ed-wrap .ed-arq{display:inline-flex;align-items:center;min-height:44px;padding:6px 12px;border:1px solid #ccc;border-radius:8px;background:#fff;font-weight:700;cursor:pointer}.ed-alinhar{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin:6px 0}.ed-alinhar span{font-size:.75rem;font-weight:700;margin-right:4px}.ed-alinhar button{min-width:44px;min-height:44px;padding:2px 6px;font-size:1.1rem}.ed-wrap .ed-pill{display:inline-flex!important;align-items:center;gap:4px;flex:0 0 auto;width:auto!important;min-height:44px;padding:4px 12px!important;border-radius:22px;white-space:nowrap;font-size:.8rem}.ed-wrap .ed-pill i{width:12px;height:12px;border-radius:50%;border:1px solid #888;display:inline-block}.ed-wrap .ed-pill.sel{background:#FFF3E6;border-color:var(--laranja,#E67E22);font-weight:800}.ed-wrap .ed-pill.off{opacity:.5}.ed-wrap.full .ed-barra button{min-width:40px;padding:4px 9px;font-size:.8rem}.ed-wrap.full .ed-barra{gap:4px}.ed-wrap.full .ed-fmt button{padding:4px 8px}html.ed-travado,html.ed-travado body{overflow:hidden!important;overscroll-behavior:none}.ed-wrap.full{position:fixed;inset:0;z-index: var(--z-folha, 100);margin:0;background:#1e1e1e;display:flex;flex-direction:column;overflow:hidden}.ed-wrap.full .ed-barra{flex:0 0 auto;margin:0;padding:6px 8px;background:#fff;border-bottom:1px solid #ddd}.ed-wrap.full .ed-area{flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;padding:8px;overflow:hidden}.ed-wrap.full .ed-cv{margin:0;border-radius:2px;border:0;max-width:none}.ed-wrap.full .ed-baixo{flex:0 1 auto;max-height:44dvh;overflow:auto;background:#fff;padding:6px 8px calc(8px + env(safe-area-inset-bottom));border-top:3px solid var(--laranja,#E67E22)}.ed-wrap.full .ed-dock{display:flex;gap:6px;overflow-x:auto;padding:2px 0 6px;-webkit-overflow-scrolling:touch}.ed-wrap.full .ed-camadas,.ed-wrap.full .ed-h-cam{display:none}.ed-wrap.full .ed-dica{font-size:.78rem;margin:2px 0}@media (min-width:900px){.ed-wrap:not(.full) .ed-dock{display:flex;gap:6px;flex-wrap:wrap}}</style>";return h+='<div class="po-passo"><h4>Visuais de cada tipo</h4><p class="po-ajuda" style="margin-top:0">Toque num tipo para marcar quais visuais aparecem nele. Reels não usa visual. Vale para todos os aparelhos da equipe; sempre sobra pelo menos um.</p>',h+=tipos.map(t=>{const ativos=Array.isArray(c[t[0]])?c[t[0]]:todos.map(x=>x[0]);return'<details class="po-vz" data-vz-det="t:'+t[0]+'"'+(vzAbertos["t:"+t[0]]?" open":"")+"><summary>"+t[1]+" <small>("+todos.filter(v=>ativos.indexOf(v[0])!==-1).length+" de "+todos.length+')</small></summary><div class="po-vz-corpo">'+todos.map(v=>'<label style="display:flex;gap:8px;align-items:center;min-height:40px"><input type="checkbox" data-cv-tipo="'+t[0]+'" data-cv-id="'+esc(v[0])+'"'+(ativos.indexOf(v[0])!==-1?" checked":"")+"> "+esc(v[1])+"</label>").join("")+"</div></details>"}).join("")+"</div>",h+='<div class="po-passo"><h4>Meus visuais e edição</h4><p class="po-ajuda" style="margin-top:0">Cada visual tem nome, texto do botão sem link e prévia ao vivo. Os visuais prontos podem ser duplicados para você editar campos e código; os seus podem ser alterados e excluídos.</p><div class="po-vz-acoes" style="margin-top:0"><button type="button" class="po-vz-ok" data-vza="novo">+ Novo visual</button></div>'+todos.map(htmlCardVisual_).join("")+"</div>",h}function redesenharConfig_(){desenhar(),setTimeout(pintarAbertas_,0)}function addCfgTodosTipos_(id,remover){const c=lerCfgVis_(),todos=todosVisuais_().map(x=>x[0]);["feed","carrossel","story"].forEach(t=>{if(!Array.isArray(c[t])){if(!remover)return;c[t]=todos.slice()}c[t]=c[t].filter(x=>x!==id),remover||c[t].push(id),c[t].length||(c[t]=todos.filter(x=>x!==id).slice(0,1))}),salvarCfgVis_(c)}function ligarConfigVisuais_(){const corpo=$("po-corpo");corpo.addEventListener("toggle",e=>{const d=e.target;if(d&&d.dataset&&d.dataset.edDet){const w=d.closest("[data-ed-wrap]");if(w){const st=edE_(w.dataset.edWrap);st[d.dataset.edDet]=d.open}return}d&&d.dataset&&d.dataset.vzDet&&(vzAbertos[d.dataset.vzDet]=d.open,d.open&&d.dataset.vzDet.indexOf("v:")===0&&pintarAmostra_(d.dataset.vzDet.slice(2)))},!0),corpo.addEventListener("input",e=>{const t=e.target;if(!(!t||!t.dataset)){if(t.dataset.edP!==void 0)return edProp_(t);if(t.dataset.vzNome!==void 0){const id=t.dataset.vzNome,v=t.value.trim().slice(0,40);if(id.indexOf("c_")===0){const tr=trabDe_(id);tr&&(tr.nome=v||"Meu visual",rascunhoSalvar_(id))}else{const n=lerJ_(NOMES_KEY,{});v?n[id]=v:delete n[id],gravarJ_(NOMES_KEY,n)}const sm=t.closest("details").querySelector("summary");sm&&(sm.firstChild.textContent=v||"Meu visual");return}if(t.dataset.vzCta!==void 0){const id=t.dataset.vzCta,c=lerJ_(CTA_KEY,{}),v=t.value.split(/\n/).map(x=>x.trim().slice(0,40)).filter(Boolean).slice(0,8);v.length?c[id]=v:delete c[id],gravarJ_(CTA_KEY,c),pintarAmostra_(id);return}if(t.dataset.vzF!==void 0){const[id,i,campo]=t.dataset.vzF.split("|"),tr=trabDe_(id);if(!tr||!tr.spec.itens[Number(i)])return;const it=tr.spec.itens[Number(i)];campo==="t"?it.t=t.value:it[campo]=Number(t.value)||0;const ta=document.querySelector('[data-vz-json="'+id+'"]');ta&&document.activeElement!==ta&&(ta.value=JSON.stringify(tr.spec,null,1)),tr.erro="",pintarAmostra_(id);return}if(t.dataset.vzJson!==void 0){const id=t.dataset.vzJson,tr=trabDe_(id);if(!tr)return;clearTimeout(t._tm),t._tm=setTimeout(()=>{try{const sp=JSON.parse(t.value);delete sp._guia;const err=validarSpec_(sp);if(err){tr.erro=err;const el=document.querySelector('[data-vz-erro="'+id+'"]');el&&(el.textContent=err);return}if(tr.spec=sp,tr.erro="",sp.camadas){histGuardar_(id),edBarra_(id);const st=edE_(id);sp.camadas.some(q=>q.k===st.sel)||(st.sel=""),edPainel_(id)}pintarAmostra_(id)}catch(er){tr.erro="Código com erro de escrita: "+er.message;const el=document.querySelector('[data-vz-erro="'+id+'"]');el&&(el.textContent=tr.erro)}},350)}}}),corpo.addEventListener("pointerdown",edDown_),corpo.addEventListener("pointermove",edMove_),corpo.addEventListener("pointerup",edUp_),corpo.addEventListener("pointercancel",edUp_),corpo.addEventListener("keydown",edTecla_),corpo.addEventListener("change",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.edAmostra!==void 0){edE_(t.dataset.edAmostra).amostra=t.value,edSyncCampos_(t.dataset.edAmostra),pintarEditor_(t.dataset.edAmostra);return}if(t&&t.dataset&&t.dataset.edImg!==void 0){const f=t.files&&t.files[0];t.value="",f&&edImagem_(t.dataset.edImg,f,t.dataset.edTroca==="1")}}),corpo.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-ed-a]");b&&edAcao_(b)}),corpo.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-ed-sw]");if(!b)return;const inp=b.closest(".ed-cw").querySelector("input[type=color]");inp&&(inp.value=b.dataset.edSw,inp.dispatchEvent(new Event("input",{bubbles:!0})))}),corpo.addEventListener("change",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.edFundo!==void 0){const tr=vzTrab[t.dataset.edFundo];tr&&(tr.spec.fundo=t.value,edMudou_(t.dataset.edFundo,!1))}}),corpo.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-vza]");if(!b)return;const a=b.dataset.vza,id=b.dataset.id;if(a==="novo"){const nid=novoIdVisual_(),sp=novoSpecCamadas_(),l=lerCustom_();return l.push({id:nid,nome:"Meu visual "+(l.length+1),spec:sp}),gravarJ_(CUSTOM_KEY,l),addCfgTodosTipos_(nid),vzAbertos["v:"+nid]=!0,redesenharConfig_()}if(a==="dup"){let sp,nome;const cu=customPorId_(id);if(vzTrab[id])sp=JSON.parse(JSON.stringify(vzTrab[id].spec)),nome=vzTrab[id].nome;else if(cu)sp=JSON.parse(JSON.stringify(cu.spec)),nome=cu.nome;else{const r=especTemplateBase(id,INFO_MOLDE,1080,1350);sp=JSON.parse(JSON.stringify({fundo:r.fundo,grupos:r.grupos,itens:r.itens})),r.fundo==="arte"&&(sp.base=id);try{sp=converterParaCamadas_(sp)}catch(er){}nome=(todosVisuais_().find(x=>x[0]===id)||[0,id])[1]}const nid=novoIdVisual_(),l=lerCustom_();return l.push({id:nid,nome:"Cópia de "+nome,spec:sp}),gravarJ_(CUSTOM_KEY,l),addCfgTodosTipos_(nid),vzAbertos["v:"+nid]=!0,redesenharConfig_()}if(a==="esconder")return addCfgTodosTipos_(id,!0),redesenharConfig_();const tr=trabDe_(id);if(!(!tr&&a!=="excluir")){if(a==="addf"){const sel=document.querySelector('[data-vz-add="'+id+'"]'),k0=sel?sel.value:"extra",def=CAMPOS_NOVOS.find(x=>x[0]===k0)||CAMPOS_NOVOS[0];let k=k0,n=1;for(;tr.spec.itens.some(it=>it.k===k);)k=k0+ ++n;return tr.spec.itens.push({k,rot:def[1],t:def[2],grp:tr.spec.grupos[0].id,tam:40,cor:"#F5F1E8",sombra:!0,max:0}),redesenharConfig_()}if(a==="delf")return tr.spec.itens.length<=1?(tr.erro="O visual precisa de pelo menos 1 campo.",pintarAmostra_(id)):(tr.spec.itens.splice(Number(b.dataset.i),1),redesenharConfig_());if(a==="converter")try{return tr.spec=converterParaCamadas_(tr.spec),tr.erro="",edE_(id).sel="",redesenharConfig_()}catch(er){return tr.erro="Não consegui converter: "+er.message,pintarAmostra_(id)}if(a==="aplicar"){const ta=document.querySelector('[data-vz-json="'+id+'"]');try{const sp=JSON.parse(ta.value),err=validarSpec_(sp);return err?(tr.erro=err,pintarAmostra_(id)):(tr.spec=sp,tr.erro="",redesenharConfig_())}catch(er){return tr.erro="Código com erro de escrita: "+er.message,pintarAmostra_(id)}}if(a==="salvar"){edAutoResolver_(id);const err=validarSpec_(tr.spec);if(err)return tr.erro=err,pintarAmostra_(id);const l=lerCustom_(),c=l.find(x=>x.id===id);return c&&(c.nome=tr.nome,c.spec=JSON.parse(JSON.stringify(tr.spec)),c.em=Date.now(),gravarJ_(CUSTOM_KEY,l)),tr.nota="",rascunhoSalvar_(id),aviso="Visual salvo.",avisoErro=!1,redesenharConfig_()}if(a==="descartar"){if(!confirm("Voltar ao visual salvo? As alterações não salvas serão perdidas."))return;delete vzTrab[id];{const r=rascunhos_();delete r[id],rascGravar_(r)}return guardaSujoAtualizar_(),redesenharConfig_()}if(a==="excluir"){if(!confirm("Excluir este visual? Não dá para desfazer."))return;gravarJ_(CUSTOM_KEY,lerCustom_().filter(x=>x.id!==id)),delete vzTrab[id];{const r=rascunhos_();delete r[id],rascGravar_(r)}return guardaSujoAtualizar_(),addCfgTodosTipos_(id,!0),redesenharConfig_()}}})}function htmlLivre(){const n=nova;let h=n.modoCli?'<div class="po-passo"><h4>1. Fotos de clientes escolhidas</h4><p class="po-ajuda" style="margin-top:0">Só Story, com o template “Ela usa TM”. Escolha mais fotos na aba <b>Fotos de clientes</b>.</p>':'<div class="po-passo"><h4>1. Suas mídias (sem produto)</h4><p class="po-ajuda" style="margin-top:0">Fotos e vídeos do aparelho, na ordem em que vão sair. Serve para Story do dia, aviso, bastidores, qualquer coisa.</p><label for="po-livre-arq" class="po-ajuda" style="font-weight:700;margin:0 0 4px;display:block">Escolher fotos e vídeos ('+rotuloVideoPostagem_(n)+')</label>'+'<input type="file" id="po-livre-arq" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" multiple><p class="po-ajuda">Fotos e vídeos compatíveis entram aqui. Os que precisam de preparo ficam na aba Vídeos.</p>'+htmlRecuperarVideos_()+(avisoErro&&aviso&&!fcPendente?'<div class="po-aviso erro" role="alert" aria-live="assertive" style="margin-top:10px;font-weight:700">⚠️ '+esc(aviso)+'</div>':'')+(fcPendente?'<div class="po-passo" style="margin-top:8px"><b>⚠️ Vídeo incompatível: '+esc(fcPendente.name)+'</b><p class="po-ajuda">'+esc(fcMensagem||'Escolha outro arquivo ou converta em segundo plano enquanto configura a postagem.')+'</p><button type="button" data-a="fc-substituir" '+(fcProcessando?'disabled':'')+'>Escolher outro vídeo</button> <button type="button" data-a="fc-converter" '+(fcProcessando?'disabled':'')+'>'+(fcProcessando?'Convertendo…':'Converter com FreeConvert')+'</button></div>':'');return h+=htmlResumoPreparos_(),n.modoCli&&(h+=htmlEscolherFotos()),h+=n.livre.length?'<div style="margin-top:8px">'+n.livre.map((m,i)=>m.preparacao?htmlPreparo_(m,i,true):'<div class="po-escolhida" style="margin-bottom:6px;align-items:flex-start">'+(m.tipo==="video"?'<span class="po-v" style="background:#222;color:#fff;border-radius:6px;padding:20px 12px;font-size:1.2rem" aria-hidden="true">🎬</span>':'<img ' + atribSrc(m.url) + ' alt="" width="40" height="50" style="border-radius:6px;object-fit:cover">')+'<div style="flex:1;min-width:0"><b>'+(i+1)+"º · "+(m.serie?"Vídeo · Parte "+m.serie.ordem+"/"+m.serie.total:m.tipo==="video"?"Vídeo":"Foto")+'</b><small style="display:block;color:#555;overflow-wrap:anywhere">'+esc(m.nome||"")+"</small>"+htmlConferirVideo_(m)+(n.quando==="agendar"?htmlHoraMidia_(n,m,i):"")+'</div><div style="display:flex;flex-direction:column;gap:4px;flex:none"><button type="button" data-lm="up" data-i="'+i+'" aria-label="Subir"'+(i===0?" disabled":"")+'>↑</button><button type="button" data-lm="down" data-i="'+i+'" aria-label="Descer"'+(i===n.livre.length-1?" disabled":"")+'>↓</button><button type="button" data-lm="x" data-i="'+i+'" aria-label="Tirar">✕</button></div></div>').join("")+"</div>":n.modoCli?'<p class="po-ajuda">Nenhuma foto escolhida ainda. Vá em <b>Fotos de clientes</b>, marque as fotos e toque em “Colocar na fila de Story”.</p>':'<p class="po-ajuda">Nenhuma mídia ainda.</p>',h+"</div>"}function htmlEscolherFotos(){const l=fotosNovas;if(l===null)return'<p class="po-ajuda">Carregando as fotos de clientes…</p>';const jaNa=x=>nova.livre.some(m=>m.fotoId===x.id);return l.length?'<div class="po-barra-sel" style="position:static;padding:0 0 6px"><button type="button" class="po-oc" data-a="fotos-todas">'+(l.every(jaNa)?"☐ Desmarcar todas":"☑ Marcar todas ("+l.length+")")+'</button></div><div class="po-grade" role="group" aria-label="Fotos de clientes que ainda não foram usadas">'+l.map(x=>'<button type="button" class="po-card" data-fcli="'+x.id+'" aria-pressed="'+jaNa(x)+'"><span class="po-ck" aria-hidden="true">'+(jaNa(x)?"✓":"")+'</span><img ' + atribSrc(fotoMini(x.url,240)) + ' alt="" loading="lazy"><b>'+esc(x.nome||(x.instagram?"@"+x.instagram:whatsBonito(x.whats))||"Cliente")+"</b>"+(x.obs?"<small>"+esc(String(x.obs).slice(0,50))+"</small>":"")+"</button>").join("")+"</div>":'<p class="po-ajuda"><b>Não há fotos novas</b> de clientes. Quando chegarem (pela conta do cliente ou adicionadas por você), aparecem aqui.</p>'}async function carregarFotosNovas(){const r=await ig("/fotos?status=nova&limite=80");r&&r.ok?fotosNovas=r.fotos||[]:fotosNovas===null&&(fotosNovas=[]),abaAtual==="nova"&&nova&&nova.modoCli&&desenhar()}function opcoesDe(campo){const m={};return pecasAtivas().forEach(p=>String(p[campo]||"").split(",").map(x=>x.trim()).filter(Boolean).forEach(x=>{m[x]=!0})),Object.keys(m).sort((a,b)=>a.localeCompare(b,"pt-BR"))}function pecasFiltradas(){const n=nova,b=semAc(n.busca),ord=l=>window.TKFotosNovas?TKFotosNovas.ordenar(l):l;return ord(pecasAtivas()).filter(x=>(!b||semAc(x.Nome).includes(b)||semAc(x.Codigo).includes(b))&&(!n.fg||String(x.Genero||"").split(",").map(s=>s.trim()).indexOf(n.fg)!==-1)&&(!n.fc||String(x.Categoria||"").split(",").map(s=>s.trim()).indexOf(n.fc)!==-1))}function htmlEscolherPecas(){const n=nova,l=pecasFiltradas(),sel=n.selPecas||[],gs=opcoesDe("Genero"),cs=opcoesDe("Categoria"),op=(lista,atual,vazio)=>'<option value="">'+vazio+"</option>"+lista.map(x=>'<option value="'+esc(x)+'"'+(x===atual?" selected":"")+">"+esc(x)+"</option>").join(""),todas=l.length>0&&l.every(x=>sel.indexOf(String(x.ID))!==-1);return(window.TKPostagensControles?window.TKPostagensControles.buscaPecas(n.busca):'<label for="po-busca" class="po-ajuda" style="margin:0 0 4px">Procure pelo nome ou código</label><input type="search" id="po-busca" class="tk-busca" value="'+esc(n.busca)+'" autocomplete="off">')+'<div class="po-filtros"><select id="po-fg" aria-label="Filtrar por público">'+op(gs,n.fg,"Todos os gêneros")+'</select><select id="po-fc" aria-label="Filtrar por categoria">'+op(cs,n.fc,"Todas as categorias")+'</select></div><p class="po-ajuda" style="margin:2px 0">'+l.length+" produto(s)"+(sel.length?" · <b>"+sel.length+" marcada(s)</b>":"")+'. Toque para marcar uma ou várias.</p><div class="po-grade" role="group" aria-label="Produtos">'+(l.length?l.map(x=>{const on=sel.indexOf(String(x.ID))!==-1;return'<button type="button" class="po-card" data-psel="'+esc(x.ID)+'" aria-pressed="'+on+'"><span class="po-ck" aria-hidden="true">'+(on?"✓":"")+'</span><img ' + atribSrc(fotoMini(x.Foto_URL,240)) + ' alt="" loading="lazy"><b>'+esc(x.Nome)+"</b><small>"+esc(x.Codigo||"")+" · "+esc(Number(x.Preco)>0?formatarReal(x.Preco):"Consulte valor")+"</small>"+sinalPeca_(x)+"</button>"}).join(""):'<p class="po-ajuda" style="padding:10px;grid-column:1/-1">Nenhum produto com esses filtros. Limpe a busca ou os filtros para ver todos.</p>')+'</div><div class="po-barra-sel"><button type="button" class="po-oc" data-a="pecas-todas">'+(todas?"☐ Desmarcar as "+l.length:"☑ Marcar as "+l.length+" da lista")+'</button><button type="button" class="po-enviar" data-a="usarpecas"'+(sel.length?"":" disabled")+">"+(sel.length>1?"➡ Usar os "+sel.length+" produtos (um por vez)":sel.length?"➡ Usar este produto":"Marque pelo menos um produto")+"</button>"+(sel.length>1?'<button type="button" class="po-enviar" data-a="usarjuntas">🧩 Usar os '+sel.length+" produtos juntos</button>":"")+"</div>"}function destinosPostagem_(n){
  if(n.canal==="nenhum")return [];
  const ds=[];
  if(n.canal==="grupo"){ds.push("grupo");if(n.status2===true)ds.push("whatsapp2");return ds}
  if(n.canal==="whatsapp2"){ds.push("whatsapp2");if(n.grupoClientes===true)ds.push("grupo");return ds}
  const c=normalizarCanalPostagem(n.canal);
  if(c!=="whatsapp")ds.push("instagram");
  if(c==="whatsapp"||c==="ambos")ds.push("whatsapp");
  if(n.status2===true)ds.push("whatsapp2");
  if(n.grupoClientes===true)ds.push("grupo");
  return ds;
}
/* Destinos pedidos pelo Pablo (25/10/2026): Instagram, WhatsApp Status 1 (Wafly), WhatsApp Status 2 (Wame), WhatsApp Grupo 1 (Wafly) e "Os 4".
   A tela só marca de início o que o servidor diz estar disponível; o resto continua tocável e o servidor responde em português se faltar configuração. */
const DESTINOS_POSTAGEM_=[["instagram","Instagram"],["whatsapp","WhatsApp Status 1"],["whatsapp2","WhatsApp Status 2"],["grupo","WhatsApp Grupo 1"]];
let disp_={instagram:null,whatsapp2:null,grupo:null},motivo2_="";
function aplicarDestinos_(n,ds){
  const ig=ds.includes("instagram"),zap=ds.includes("whatsapp");
  n.status2=ds.includes("whatsapp2");n.grupoClientes=ds.includes("grupo");
  n.canal=ig?(zap?"ambos":"instagram"):zap?"whatsapp":n.grupoClientes?"grupo":n.status2?"whatsapp2":"nenhum";
}
function destinosPadrao_(){
  return DESTINOS_POSTAGEM_.map(d=>d[0]).filter(d=>disp_[d]!==false);
}
async function trocarDestino_(destino){
  let ds=destinosPostagem_(nova);
  if(destino==="todos")ds=ds.length===4?[]:DESTINOS_POSTAGEM_.map(d=>d[0]);
  else ds=ds.includes(destino)?ds.filter(x=>x!==destino):ds.concat(destino);
  nova.destTocado=!0;
  aplicarDestinos_(nova,ds);
  if(nova.canal==="instagram"||nova.canal==="whatsapp"||nova.canal==="ambos")salvarCanalPostagem(nova.canal);
  guardarRascunhoAgora_();desenhar();
  const n=nova, assinatura=destinosPostagem_(n).join(',');
  try { await validarVideosStatus_(n,n.modoLivre||n.modoCli?n.livre:n.midias.filter(m=>m.sel)); }
  catch(e) { if(nova===n&&destinosPostagem_(n).join(',')===assinatura) msg(e.message,!0); }
}
/* O aviso de rascunho e o "Recomeçar do zero" só existem quando há algo para descartar (peça, mídia, legenda, fila de peças, mídia avulsa ou link). Marcar peças na grade, trocar destino ou formato não conta, para a tela não pular sob o dedo. */
function temRascunho_(n){return!!(n&&(n.p||(n.midias&&n.midias.length)||String(n.legenda||"").trim()||(n.livre&&n.livre.length)||(n.ext&&n.ext.length)||(n.lote&&n.lote.length)||String(n.link||"").trim()))}
function htmlDestinosPostagem_(n){
  const ds=destinosPostagem_(n),opcoes=DESTINOS_POSTAGEM_,faltam=opcoes.filter(o=>o[0]!=="whatsapp"&&disp_[o[0]]===!1);
  return ('<div class="po-canal" id="po-canal" role="group" aria-label="Destinos da postagem">'+opcoes.map(([id,nome])=>'<button type="button" data-destino="'+id+'" aria-pressed="'+ds.includes(id)+'">'+nome+'</button>').join("")+'<button type="button" data-destino="todos" aria-pressed="'+(ds.length===4)+'">Os 4</button></div>')+'<p class="po-ajuda">'+(ds.length?"Escolha quantos destinos quiser. Só os iluminados recebem a postagem."+(ds.includes("grupo")||ds.includes("whatsapp2")?" No WhatsApp, fotos e vídeos vão com legenda.":""):"Escolha pelo menos um destino para publicar.")+((ds.includes("whatsapp")||ds.includes("whatsapp2"))?" Status: vídeos MP4 de até 30 segundos e 10 MB; imagens JPEG/PNG de até 5 MB.":"")+'</p>'+(faltam.length?'<p class="po-ajuda" role="status" style="color:#8a4b00">'+faltam.map(o=>o[0]==="whatsapp2"&&motivo2_?esc(o[1])+": "+esc(motivo2_)+". Não vem marcado; se marcar, a tentativa pode ser recusada.":"Ainda não configurado no servidor: "+esc(o[1])+". Se marcar, o servidor vai avisar e nada será enviado a ele.").join("<br>")+"</p>":"");
}
function htmlNova(){const n=nova,p=n.p,cli=n.modoCli,livre=n.modoLivre||cli;let h=(temRascunho_(n)?'<div class="po-passo" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><small class="po-ajuda">Rascunho salvo automaticamente neste aparelho.</small><button type="button" data-a="recomecar" style="min-height:44px">↻ Recomeçar do zero</button></div>':'')+htmlLote()+(window.TKPostagensControles?window.TKPostagensControles.modos(cli?'cliente':n.modoLivre?'livre':'peca'):'<div class="po-chips" role="group" aria-label="Tipo de conteúdo" style="margin-bottom:10px"><button type="button" data-modo="peca" aria-pressed="'+!livre+'">🛍️ Com produto</button><button type="button" data-modo="livre" aria-pressed="'+n.modoLivre+'">✍️ Livre</button><button type="button" data-modo="cliente" aria-pressed="'+cli+'">🧡 Ela usa TM</button></div>');if(h+='<div class="po-passo"><h4>📣 Onde publicar?</h4>'+htmlDestinosPostagem_(n)+"</div>",livre)h+=htmlLivre();else if(h+='<div class="po-passo"><h4>1. Qual produto?</h4>',p?h+=n.multi?htmlMulti_():'<div class="po-escolhida"><img ' + atribSrc(fotoMini(p.Foto_URL,120)) + ' alt="" width="40" height="50" style="border-radius:6px;object-fit:cover"><div><b>'+esc(p.Nome)+'</b><small style="display:block;color:#555">'+esc(p.Codigo||"")+" · "+esc(ehSemPreco_(p)?"Consulte valor":formatarReal(precoAvista(p))+" à vista")+'</small></div><button type="button" data-a="trocar">Trocar</button></div>':h+=htmlEscolherPecas(),h+="</div>",!p)return h;h+='<div class="po-passo"><h4>2. O que postar?</h4>'+(window.TKPostagensControles?window.TKPostagensControles.formatos(n.tipo,cli):'<div class="po-chips" role="group" aria-label="Tipo de postagem">'+TIPOS.filter(t=>!cli||t[0]==="story").map(t=>'<button type="button" data-tipo="'+t[0]+'" aria-pressed="'+(n.tipo===t[0])+'">'+esc(t[1])+"</button>").join("")+"</div>"),h+='<p class="po-ajuda">'+{feed:"Uma foto no feed (formato 4:5).",carrossel:"De 2 a 10 mídias deslizando no mesmo post.",reels:"Um vídeo vertical."+(livre?"":" Use o vídeo do produto ou suba um do aparelho."),story:"Cada foto/vídeo vira UM Story separado, na ordem."}[n.tipo]+"</p>",livre||(h+=htmlAvisoPostadas_(n)+'<div class="po-midias '+(n.tipo==="feed"||n.tipo==="carrossel"?"asp-4":"asp-9")+(n.ordenando?" ordenando":"")+'" role="group" aria-label="Mídias do produto">'+n.midias.map((m,i)=>{const ord=m.sel?n.midias.filter((x,j)=>x.sel&&j<=i).length:0,pe=postadaEm_(m),pt=pe?TKFotosNovas.textoPostada(pe):"";const bt='<button type="button" class="po-m'+(pt?" tem-postada":"")+'" data-m="'+i+'" aria-pressed="'+m.sel+'" aria-label="'+(m.tipo==="video"?"Vídeo":"Foto "+(i+1))+(pt?", "+pt.toLowerCase():"")+(m.sel?", escolhida em "+ord+"º":", não escolhida")+'"'+(pt?' title="'+esc(pt)+'"':"")+'><img ' + atribSrc(m.tipo==="video"?typeof posterDoVideo=="function"?posterDoVideo(m.url):"":fotoMini(m.url,160)) + ' alt="" loading="lazy">'+(m.sel?'<span class="po-n">'+ord+"</span>":"")+(n.multi&&m.peca?'<span class="po-c">'+esc(m.peca.Codigo||"")+"</span>":"")+(m.tipo==="video"?'<span class="po-v">vídeo</span>':"")+(pt?'<span class="po-postada" aria-hidden="true">'+esc(pt.replace(/^Postada /,"Postada\n"))+"</span>":"")+"</button>";return n.ordenando?'<div class="po-mo">'+bt+'<div class="po-mo-b"><button type="button" data-mv="'+i+',-1" aria-label="Mover a foto '+(i+1)+' para antes"'+(i===0?" disabled":"")+">◀</button><button type=\"button\" data-mv=\""+i+",1\" aria-label=\"Mover a foto "+(i+1)+" para depois\""+(i===n.midias.length-1?" disabled":"")+">▶</button></div></div>":bt}).join("")+"</div>"+(n.midias.length>1?'<p class="po-ajuda"><button type="button" class="po-col-b" data-a="ordenar" aria-pressed="'+!!n.ordenando+'">'+(n.ordenando?"✓ Pronto":"↔ Mudar a ordem")+"</button> "+(n.ordenando?"Arraste uma foto para outro lugar ou use ◀ ▶. Os números mostram a ordem em que sai a postagem.":"")+"</p>":"")+htmlAvulsas_()+htmlColagem_(n),(n.tipo==="reels"||n.tipo==="story"||n.tipo==="carrossel")&&(h+='<p class="po-ajuda"><label for="po-vid" style="font-weight:700">Vídeo do aparelho (até 40 MB):</label> <input type="file" id="po-vid" accept="video/mp4,video/webm"></p>'));const zonaOk=n.tipo!=="reels"&&n.template&&n.template!=="original"&&n.template!=="elausa"&&(()=>{try{return itensTemplate(n.template,infoPeca(pecaDe_(fotoAtiva_())),...tamanhoAlvo()).some(it=>it.k==="zona"||it.papel==="zona")}catch(e){return!1}})();if(zonaOk){const ops=ctaOpcoes_(n.template),cur=n.manual?"link":String(Math.min(Number(n.ctaI)||0,ops.length-1));h+='<fieldset class="po-cta" style="border:1px solid #ddd;border-radius:10px;margin:10px 0;padding:8px 10px"><legend style="font-weight:800">Texto do botão / link</legend>'+ops.map((o,i)=>'<label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="radio" name="po-cta" value="'+i+'"'+(cur===String(i)?" checked":"")+"> <span>"+esc(o)+"</span></label>").join("")+(n.tipo==="story"?'<label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="radio" name="po-cta" value="link"'+(cur==="link"?" checked":"")+"> <span><b>🔗 Usar o link no Instagram</b> — o Instagram não deixa colocar link por aqui: eu preparo tudo e você só cola o link no app (aba “Postar à mão”)</span></label>":"")+"</fieldset>",n.tipo==="story"&&n.manual&&livre&&(h+='<label for="po-link" class="po-ajuda" style="display:block;margin:6px 0 2px">Link que vai no Story (https://…)</label><input type="url" id="po-link" value="'+esc(n.link)+'" placeholder="https://tenkitermodas.com.br/">')}if(n.tipo==="story"&&!zonaOk&&(h+='<p class="po-ajuda" style="margin-top:10px"><label><input type="checkbox" id="po-manual"'+(n.manual?" checked":"")+"> <b>Story com link</b> — o Instagram não deixa colocar link por aqui. Eu preparo tudo e você só cola o link no app (aba “Postar à mão”).</label></p>",n.manual&&livre&&(h+='<label for="po-link" class="po-ajuda" style="display:block;margin:6px 0 2px">Link que vai no Story (https://…)</label><input type="url" id="po-link" value="'+esc(n.link)+'" placeholder="https://tenkitermodas.com.br/">')),h+="</div>",n.tipo!=="reels"){const baseV=visuaisDoTipo_(n.tipo);n.template!=="elausa"&&!baseV.some(t=>t[0]===n.template)&&(n.template=baseV[0][0]);const lista=cli?[["elausa","Ela usa TM"]]:livre?baseV.concat([["elausa","Ela usa TM"]]):baseV,itens=n.template!=="original"?itensTemplate(n.template,infoPeca(pecaDe_(fotoAtiva_())),...tamanhoAlvo()):[],chipsV=lista.length>1?'<div class="po-chips po-chips-h" role="group" aria-label="Visual">'+lista.map(t=>'<button type="button" data-tpl="'+t[0]+'" aria-pressed="'+(n.template===t[0])+'">'+esc(t[1])+"</button>").join("")+"</div>":"";const pa=pecaDe_(n.multi?fotoAtiva_():null)||n.p;h+=(pa?'<label class="po-sp" style="display:flex;gap:8px;align-items:center;min-height:44px;font-weight:700"><input type="checkbox" data-sp="'+esc(String(pa.ID))+'"'+(ehSemPreco_(pa)?" checked":"")+(naturalSemPreco_(pa)?" disabled":"")+(naturalSemPreco_(pa)?"> Consulte valor — produto cadastrado sem preço</label>":"> Sem preço — mostrar “Consulte valor”</label>"):"")+'<div class="po-passo"><h4>3. Visual</h4><div class="po-sticky">'+chipsV+'<div class="po-chips" id="po-previa-paginas" role="group" aria-label="Navegar pelas prévias" hidden></div><div class="po-previa" id="po-previa" tabindex="0" role="group" aria-label="Prévia da arte"></div></div>',h+='<div class="po-foto-aj" id="po-foto-aj"><div class="po-chips" role="group" aria-label="Como a foto ocupa a tela" style="margin-bottom:6px"><button type="button" data-aj="preencher" aria-pressed="'+(n.ajuste==="preencher")+'">✂️ Cortar</button><button type="button" data-aj="inteira" aria-pressed="'+(n.ajuste==="inteira")+'">🖼️ Encaixar</button><button type="button" data-aj="margem" aria-pressed="'+(n.ajuste==="margem")+'">⬜ Margens</button></div>'+(n.ajuste==="margem"?'<div class="po-chips" role="group" aria-label="Cor da margem" style="margin-bottom:6px">'+[["#ffffff","Branca"],["#111111","Preta"],["#F5F1E8","Creme"],["#E67E22","Laranja"]].map(q=>'<button type="button" data-mg="'+q[0]+'" aria-pressed="'+((n.margemCor||"#ffffff")===q[0])+'">'+q[1]+"</button>").join("")+"</div>":"")+'<div style="display:flex;flex-wrap:wrap;column-gap:18px"><label class="po-mover" style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" data-a="travar"'+(n.moverFoto?"":" checked")+'> 🔒 Travar a foto</label><label class="po-mover" title="Desligado: o que você muda no texto vale só para a foto selecionada (a que tem a borda laranja). Ligado: vale para todas." style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" data-a="todos"'+(n.todos?" checked":"")+'> 👥 Fazer em todos</label></div>'+(n.multi&&n.todos?'<div class="po-chips" role="group" aria-label="Fazer em todos: quais fotos" style="margin:4px 0 6px"><button type="button" data-escopo="peca" aria-pressed="'+(n.escopo!=="todas")+'">Só as fotos deste produto</button><button type="button" data-escopo="todas" aria-pressed="'+(n.escopo==="todas")+'">Todos os produtos</button></div>':"")+"</div>",n.template==="elausa"&&(h+='<div class="po-chips" role="group" aria-label="Textos prontos" style="margin-bottom:6px">'+VARIANTES_ELA.map(v=>'<button type="button" data-var="'+esc(v)+'" aria-pressed="'+(((n.tx.elausa||{}).marca!==void 0?n.tx.elausa.marca:VARIANTES_ELA[0])===v)+'">'+esc(v)+"</button>").join("")+"</div>"),h+='<div id="po-elwrap">'+htmlElementos_(n,itens)+'</div>',h+="</div>"}const visual=n.tipo!=="reels",nLeg=visual?4:3;h+='<div id="po-fim-edicao" aria-hidden="true"></div><div class="po-passo"><h4>'+nLeg+". Legenda</h4>"+(n.tipo==="story"?'<p class="po-ajuda" style="margin-top:0">Story não leva legenda pela API'+(n.manual?"; aqui ela serve de texto para copiar no app.":" — esta legenda só vale para Feed/Carrossel/Reels.")+"</p>":"")+'<label for="po-leg" class="po-ajuda" style="margin:0 0 4px">Texto que acompanha a postagem</label><textarea id="po-leg" maxlength="2200">'+esc(n.legenda)+"</textarea>"+(livre?"":'<p><button type="button" data-a="legenda" style="width:auto;padding:9px 14px;min-height:44px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer">↺ Refazer legenda automática</button></p>')+"</div>";const nItens=livre?n.livre.length:n.midias.filter(m=>m.sel).length;return h+=htmlGerar_(n)+'<div class="po-passo"><h4>'+(nLeg+1)+'. Quando?</h4>'+htmlQuando_(n,nItens)+"</div>"+htmlCotaIg_(n,n.tipo==="story"?nItens:1),h+='<button type="button" class="po-enviar" data-a="enviar"'+(ocupado||temPreparo_(n)?" disabled":"")+">"+(temPreparo_(n)?"Aguardando os vídeos ficarem prontos…":ocupado?"Preparando…":n.manual?"✋ Preparar Story para postar à mão":n.quando==="agora"?"⚡ Postar agora (urgente)":n.quando==="sequencia"?"🔁 Colocar na fila":"🗓️ Agendar postagem")+"</button>",h}const COL_LAYOUTS=[["2h","2 lado a lado",[[0,0,.5,1],[.5,0,.5,1]]],["2v","2 empilhadas",[[0,0,1,.5],[0,.5,1,.5]]],["2a","2 desiguais",[[0,0,.62,1],[.62,0,.38,1]]],["3a","1 grande + 2",[[0,0,1,.6],[0,.6,.5,.4],[.5,.6,.5,.4]]],["3e","2 + 1 grande",[[0,0,.5,.4],[.5,0,.5,.4],[0,.4,1,.6]]],["3b","1 grande + 2 ao lado",[[0,0,.6,1],[.6,0,.4,.5],[.6,.5,.4,.5]]],["3f","2 ao lado + 1 grande",[[0,0,.4,.5],[0,.5,.4,.5],[.4,0,.6,1]]],["3c","3 colunas",[[0,0,1/3,1],[1/3,0,1/3,1],[2/3,0,1/3,1]]],["3v","3 em faixas",[[0,0,1,1/3],[0,1/3,1,1/3],[0,2/3,1,1/3]]],["4","4 em grade",[[0,0,.5,.5],[.5,0,.5,.5],[0,.5,.5,.5],[.5,.5,.5,.5]]],["4b","1 grande + 3",[[0,0,1,.64],[0,.64,1/3,.36],[1/3,.64,1/3,.36],[2/3,.64,1/3,.36]]],["4d","1 alta + 3",[[0,0,.5,1],[.5,0,.5,1/3],[.5,1/3,.5,1/3],[.5,2/3,.5,1/3]]],["4c","4 em faixas",[[0,0,1,.25],[0,.25,1,.25],[0,.5,1,.25],[0,.75,1,.25]]],["5a","1 grande + 4",[[0,0,1,.5],[0,.5,.5,.25],[.5,.5,.5,.25],[0,.75,.5,.25],[.5,.75,.5,.25]]],["5b","2 + 3",[[0,0,.5,.5],[.5,0,.5,.5],[0,.5,1/3,.5],[1/3,.5,1/3,.5],[2/3,.5,1/3,.5]]],["6","6 em grade (2x3)",[[0,0,.5,1/3],[.5,0,.5,1/3],[0,1/3,.5,1/3],[.5,1/3,.5,1/3],[0,2/3,.5,1/3],[.5,2/3,.5,1/3]]],["6b","6 em grade (3x2)",[[0,0,1/3,.5],[1/3,0,1/3,.5],[2/3,0,1/3,.5],[0,.5,1/3,.5],[1/3,.5,1/3,.5],[2/3,.5,1/3,.5]]],["9","9 em grade",[0,1,2,3,4,5,6,7,8].map(i=>[i%3/3,Math.floor(i/3)/3,1/3,1/3])]],COL_FUNDOS=[["#FFFFFF","Branco"],["#F5F1E8","Creme"],["#2C2C2C","Grafite"],["#000000","Preto"],["#E67E22","Laranja"],["#F8D7C4","Pêssego"]];let gerando=!1,_lsU="",_lsH=0,gerT_=0,_gerHtml="",colSeq_=0;
function baixarBlob_(blob,nome){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u,a.download=nome,document.body.appendChild(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(u),4e3)}
function lsHash_(){let t="";try{t=["tk_po_visuais_custom_v1","tk_po_cta_v1","tk_po_visuais_nomes_v1","tk_po_visuais_v1"].map(k=>localStorage.getItem(k)||"").join("|")}catch(e){}if(t===_lsU)return _lsH;_lsU=t;let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return _lsH=h}
function assinatura_(m){const n=nova,t=n.template,p=pecaDe_(m),[W,H]=tamanhoAlvo(),j=JSON.stringify([W,H,t,n.ajuste,n.margemCor,(n.tx||{})[t],(n.tam||{})[t],(n.larg||{})[t],(n.oculto||{})[t],(n.preset||{})[t],n.fg,n.fc,n.ctaI,n.manual,p?[p.ID,p.Nome,p.Preco,p.Tamanhos,p.Cores,p.Categoria,p.Genero,ehSemPreco_(p)]:0,m.url,m.zoom,m.fx,m.fy,m.giro,m.pos&&m.pos[t],m.pf&&[(m.pf.tx||{})[t],(m.pf.tam||{})[t],(m.pf.larg||{})[t],(m.pf.oculto||{})[t]],lsHash_(),n.ext,m.ext,(n.tx||{})._x,(n.tam||{})._x,(n.larg||{})._x,(n.oculto||{})._x,m.pos&&m.pos._x,m.pf&&[(m.pf.tx||{})._x,(m.pf.tam||{})._x,(m.pf.larg||{})._x,(m.pf.oculto||{})._x]]);let h=5381;for(let i=0;i<j.length;i++)h=(h*33^j.charCodeAt(i))>>>0;return j.length+":"+h}
const geradaOk_=m=>!!(m&&m.gerada&&m.gerada.sig===assinatura_(m)),fotosGerar_=()=>itensDaPostagem().filter(m=>m.tipo!=="video");
function gerarTxt_(fs){const f=fs.filter(geradaOk_).length;return f===0?"Opcional: gere as imagens prontas para conferir e baixar. Se não gerar, tudo bem: ao tocar em Postar elas são geradas sozinhas.":f===fs.length?"✔ "+f+(f>1?" imagens prontas":" imagem pronta")+" e já no servidor. Ao tocar em Postar elas são usadas como estão, sem gerar de novo. Se mexer em algo, elas ficam desatualizadas e são refeitas.":f+" de "+fs.length+" prontas. As outras mudaram depois de gerar: gere de novo (ou toque em Postar, que refaz sozinho)."}
function htmlGerar_(n){if(!n||n.tipo==="reels")return"";const fs=fotosGerar_();if(!fs.length)return"";const f=fs.filter(geradaOk_),tudo=f.length===fs.length;return'<div class="po-passo po-gerar '+(n.tipo==="feed"||n.tipo==="carrossel"?"asp-4":"asp-9")+'" id="po-gerar"><h4>🖼️ Gerar imagens</h4><p class="po-ajuda" role="status">'+esc(gerarTxt_(fs))+'</p><div class="po-acoes"><button type="button" data-a="gerar"'+(gerando||ocupado?" disabled":"")+">"+(gerando?"Gerando…":tudo?"🔄 Gerar de novo":"🖼️ Gerar imagens ("+fs.length+")")+"</button></div>"+(f.length?'<div class="po-ger-l">'+fs.map((m,i)=>geradaOk_(m)?'<div class="po-ger-i"><img ' + atribSrc(m.gerada.url) + ' alt="Imagem '+(i+1)+' pronta" width="48" height="60"><span>Imagem '+(i+1)+'</span><button type="button" data-a="ger-baixar" data-i="'+i+'">⬇ Baixar</button><a href="'+esc(m.gerada.url)+'" target="_blank" rel="noopener">Conferir</a></div>':"").join("")+"</div>":"")+"</div>"}
function agendarGerar_(){clearTimeout(gerT_),gerT_=setTimeout(()=>{const e=$("po-gerar");if(!e||!nova||gerando)return;const h=htmlGerar_(nova);h&&h!==_gerHtml&&(_gerHtml=h,e.outerHTML=h)},220)}
async function gerarTodas_(){if(gerando||ocupado)return;const fs=fotosGerar_();if(!fs.length)return;fs.every(geradaOk_)&&fs.forEach(m=>{m.gerada=null}),gerando=!0,desenhar();let ok=0,falha="";for(const m of fs){try{geradaOk_(m)||await prepararMidia(m),ok++}catch(e){falha=e&&e.message||"Não consegui gerar uma das imagens.";break}}gerando=!1,falha?msg(falha,!0):msg(ok+(ok>1?" imagens prontas":" imagem pronta")+". Confira abaixo e baixe se quiser.",!1)}
async function gerBaixar_(i){const m=fotosGerar_()[i];if(!m||!geradaOk_(m))return;try{const r=await fetch(m.gerada.url),b=await r.blob();baixarBlob_(b,"tenkiter-"+((pecaDe_(m)||{}).Codigo||"post")+"-"+(i+1)+".jpg")}catch(e){window.open(m.gerada.url,"_blank","noopener")}}
/* ===== Colagem v2 (18/10/2026): editor em TELA CHEIA, 17 modelos, zoom/mover/girar por foto, ordem arrastável ===== */
const COL_TF0 = { z: 1, x: 0, y: 0, r: 0 };
const colLim_ = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(+v) ? +v : a));
function colEst_() {
  const formato = nova.tipo === "story" ? "story" : "feed";
  if (!nova.col || nova.col.formato !== formato) {
    let sv = {};
    try {
      const chave = nova.tipo === "story" ? "story" : "feed";
      const porFormato = JSON.parse(localStorage.getItem("tk_po_col_v2") || "{}") || {};
      sv = porFormato[chave] || JSON.parse(localStorage.getItem("tk_po_col_v1") || "{}") || {};
    } catch (e) { sv = {}; }
    nova.col = {
      formato: formato, aberto: false,
      l: COL_LAYOUTS.some(x => x[0] === sv.l) ? sv.l : "4",
      fundo: /^#[0-9a-fA-F]{6}$/.test(sv.fundo || "") ? sv.fundo : "#FFFFFF",
      gap: colLim_(sv.gap === undefined ? 8 : sv.gap, 0, 60),
      rd: colLim_(sv.rd === undefined ? 0 : sv.rd, 0, 60),
      aj: sv.aj === "caber" ? "caber" : "cobrir",
      fotos: [], tf: {}, cur: 0, trava: true, aba: "modelo", _im: {}
    };
  }
  return nova.col;
}
function colSalvarModelo_() {
  const c = nova && nova.col;
  if (!c) return;
  try {
    let formatos = {};
    try { formatos = JSON.parse(localStorage.getItem("tk_po_col_v2") || "{}") || {}; } catch (e) {}
    if (typeof formatos !== 'object' || Array.isArray(formatos)) formatos = {};
    formatos[nova.tipo === "story" ? "story" : "feed"] = { l: c.l, fundo: c.fundo, gap: c.gap, rd: c.rd, aj: c.aj };
    localStorage.setItem("tk_po_col_v2", JSON.stringify(formatos));
  } catch (e) { /* sem armazenamento: tudo bem */ }
}
const colCel_ = () => (COL_LAYOUTS.find(x => x[0] === colEst_().l) || COL_LAYOUTS[0])[2];
const colElegiveis_ = () => nova.midias.map((m, i) => (m.tipo !== "video" ? i : -1)).filter(i => i >= 0);
function colTf_(mi) { const c = colEst_(); return c.tf[mi] || (c.tf[mi] = { z: 1, x: 0, y: 0, r: 0 }); }
function colAutoPreencher_() {
  const c = colEst_(), n = colCel_().length, el = colElegiveis_();
  c.fotos = c.fotos.filter(i => el.includes(i)).slice(0, n);
  for (const i of el) { if (c.fotos.length >= n) break; if (!c.fotos.includes(i)) c.fotos.push(i); }
  c.cur = Math.min(Math.max(0, c.cur), Math.max(0, n - 1));
}
function colAsp_() { const [W, H] = tamanhoAlvo(); return W / H; }
function colIcone_(cel, asp) {
  const h = 44, w = Math.round(h * asp * 10) / 10, g = 1.4;
  return '<svg viewBox="0 0 ' + w + " " + h + '" width="' + w + '" height="' + h + '" aria-hidden="true" focusable="false">' +
    cel.map(c => '<rect x="' + (g + c[0] * (w - 2 * g) + g / 2).toFixed(1) + '" y="' + (g + c[1] * (h - 2 * g) + g / 2).toFixed(1) +
      '" width="' + Math.max(1, c[2] * (w - 2 * g) - g).toFixed(1) + '" height="' + Math.max(1, c[3] * (h - 2 * g) - g).toFixed(1) +
      '" rx="1.5" fill="currentColor"/>').join("") + "</svg>";
}
function htmlColagem_(n) {
  if (!n.p || n.modoLivre || n.modoCli || n.tipo === "reels") return "";
  const desf = n.colUndo ? '<p class="po-ajuda"><button type="button" data-a="col-desfazer">↩ Desfazer a colagem</button></p>' : "";
  if (n.midias.filter(m => m.tipo !== "video").length < 2) return desf;
  return '<p class="po-ajuda"><button type="button" class="po-col-b" data-a="col-abrir">🧩 Colagem</button> Junta várias fotos do produto numa só imagem: escolha o modelo, mova, aumente e gire cada foto.</p>' + desf;
}
/* --- geometria (coordenadas lógicas: largura 1080) --- */
function colRect_(q, W, H, g) {
  const m = g / 2;
  return [m + q[0] * (W - 2 * m) + g / 2, m + q[1] * (H - 2 * m) + g / 2, q[2] * (W - 2 * m) - g, q[3] * (H - 2 * m) - g];
}
function colAjusteFoto_(iw, ih, bw, bh, t, aj) {
  const th = (t.r || 0) * Math.PI / 180, co = Math.abs(Math.cos(th)), si = Math.abs(Math.sin(th));
  if (aj === "caber") return { s: Math.min(bw / iw, bh / ih) * t.z, folga: Math.max(bw, bh) * 0.5, th };
  const wp = bw * co + bh * si, hp = bw * si + bh * co, s = Math.max(wp / iw, hp / ih) * t.z;
  return { s, folga: Math.max(0, Math.min(iw * s - wp, ih * s - hp) / 2), th };
}
function colCaminho_(x, bx, by, bw, bh, r) {
  r = Math.max(0, Math.min(r, bw / 2, bh / 2));
  x.beginPath();
  if (!r) { x.rect(bx, by, bw, bh); return; }
  x.moveTo(bx + r, by); x.lineTo(bx + bw - r, by); x.arcTo(bx + bw, by, bx + bw, by + r, r);
  x.lineTo(bx + bw, by + bh - r); x.arcTo(bx + bw, by + bh, bx + bw - r, by + bh, r);
  x.lineTo(bx + r, by + bh); x.arcTo(bx, by + bh, bx, by + bh - r, r);
  x.lineTo(bx, by + r); x.arcTo(bx, by, bx + r, by, r); x.closePath();
}
function colDesenhaNo_(x, W, H, c, imgs) {
  x.fillStyle = c.fundo; x.fillRect(0, 0, W, H);
  colCel_().forEach((q, k) => {
    const [bx, by, bw, bh] = colRect_(q, W, H, c.gap), im = imgs[k];
    if (!im) { x.fillStyle = "rgba(128,128,128,.28)"; colCaminho_(x, bx, by, bw, bh, c.rd); x.fill(); return; }
    const t = c.tf[c.fotos[k]] || COL_TF0, a = colAjusteFoto_(im.width, im.height, bw, bh, t, c.aj);
    let dx = t.x * bw, dy = t.y * bh; const d = Math.hypot(dx, dy);
    if (d > a.folga) { dx *= a.folga / d; dy *= a.folga / d; }
    x.save(); colCaminho_(x, bx, by, bw, bh, c.rd); x.clip();
    x.translate(bx + bw / 2 + dx, by + bh / 2 + dy); x.rotate(a.th); x.scale(a.s, a.s);
    x.drawImage(im, -im.width / 2, -im.height / 2); x.restore();
  });
}
function colLimitar_(k) {
  const c = colEst_(), mi = c.fotos[k], im = c._im && c._im[mi], t = c.tf[mi];
  if (!t) return;
  t.z = colLim_(t.z, 1, 4); t.r = colLim_(t.r, -180, 180);
  if (!im) return;
  const [W, H] = tamanhoAlvo(), [, , bw, bh] = colRect_(colCel_()[k], W, H, c.gap), a = colAjusteFoto_(im.width, im.height, bw, bh, t, c.aj);
  const d = Math.hypot(t.x * bw, t.y * bh);
  if (d > a.folga) { const f = a.folga / d; t.x *= f; t.y *= f; }
}
/* --- imagens e pintura da tela --- */
async function colCarregar_() {
  const c = colEst_(); c._im = c._im || {};
  const falta = c.fotos.filter(i => !c._im[i] && nova.midias[i]);
  await Promise.all(falta.map(async i => { try { c._im[i] = await imagemCache(fotoMini(nova.midias[i].url, 720)); } catch (e) { /* mostra cinza */ } }));
  if (falta.length) colAgendar_();
}
let colRaf_ = 0;
function colAgendar_() { if (colRaf_) return; colRaf_ = requestAnimationFrame(() => { colRaf_ = 0; colPintar_(); }); }
function colPintar_() {
  const cv = $("po-ct-cv");
  if (!cv || !nova || !nova.col || !nova.col.aberto) return;
  const c = nova.col, [W, H] = tamanhoAlvo(), x = cv.getContext("2d"), k = cv.width / W;
  x.setTransform(k, 0, 0, k, 0, 0);
  const cel = colCel_(), imgs = cel.map((q, i) => { const mi = c.fotos[i]; return mi !== undefined && c._im ? c._im[mi] || null : null; });
  colDesenhaNo_(x, W, H, c, imgs);
  cel.forEach((q, i) => {
    const [bx, by, bw, bh] = colRect_(q, W, H, c.gap), sel = c.cur === i;
    if (sel) { x.save(); x.strokeStyle = "#E67E22"; x.lineWidth = 10; colCaminho_(x, bx + 5, by + 5, bw - 10, bh - 10, c.rd); x.stroke(); x.restore(); }
    const cx = bx + 44, cy = by + 44;
    x.save(); x.fillStyle = "#E67E22"; x.beginPath(); x.arc(cx, cy, 32, 0, 7); x.fill();
    x.fillStyle = "#0d0d0d"; x.font = "800 38px Poppins, Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(c.fotos[i] === undefined ? "+" : String(i + 1), cx, cy + 2); x.restore();
  });
}
function colAjustar_() {
  const palco = $("po-ct-palco"), cv = $("po-ct-cv");
  if (!palco || !cv || !palco.clientWidth) return;
  const asp = colAsp_(), aw = palco.clientWidth - 16, ah = palco.clientHeight - 16;
  if (aw <= 10 || ah <= 10) return;
  let cw = aw, ch = cw / asp; if (ch > ah) { ch = ah; cw = ch * asp; }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.style.width = Math.floor(cw) + "px"; cv.style.height = Math.floor(ch) + "px";
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  colPintar_();
}
/* --- painel de baixo --- */
const COL_ABAS = [["modelo", "🧩 Modelo"], ["fotos", "🖼️ Fotos"], ["ajustar", "✋ Ajustar"], ["estilo", "🎨 Estilo"]];
function colLinhaSl_(chave, rot, valor, min, max, txt) {
  return '<div class="po-ct-sl"><label for="po-ctr-' + chave + '">' + rot + '</label><output id="po-ctr-' + chave + '-v" for="po-ctr-' + chave + '">' + txt + '</output><input type="range" id="po-ctr-' + chave + '" data-ctr="' + chave + '" min="' + min + '" max="' + max + '" step="1" value="' + Math.round(valor) + '"></div>';
}
function colPainel_() {
  const el = $("po-ct-baixo"); if (!el || !nova || !nova.col) return;
  const c = colEst_(), st = el.scrollTop, [W, H] = tamanhoAlvo(), asp = W / H, cel = colCel_(), eleg = colElegiveis_();
  let foco = "";
  { const f = document.activeElement; if (f && el.contains(f) && f.dataset) { const k = Object.keys(f.dataset).find(x => /^ct/.test(x) && x !== "ctr"); if (k) foco = "[data-" + k.replace(/[A-Z]/g, m => "-" + m.toLowerCase()) + '="' + f.dataset[k] + '"]'; } }
  let h = '<div class="po-ct-abas" role="group" aria-label="Seções da colagem">' + COL_ABAS.map(a => '<button type="button" data-ctaba="' + a[0] + '" aria-pressed="' + (c.aba === a[0]) + '">' + a[1] + "</button>").join("") + "</div>";
  if (c.aba === "modelo") {
    h += '<p class="po-ajuda" style="margin-top:0">Toque num modelo e veja a prévia mudar na hora. Formato: ' + (nova.tipo === "story" ? "Story 9:16" : "Feed 4:5") + ".</p>";
    h += '<div class="po-ct-modelos" role="group" aria-label="Modelo da colagem">' + COL_LAYOUTS.map(l => {
      const n = l[2].length, ok = n <= eleg.length;
      return '<button type="button" data-ctl="' + l[0] + '" aria-pressed="' + (c.l === l[0]) + '"' + (ok ? "" : " disabled") + ' aria-label="' + esc(l[1]) + ", " + n + " fotos" + (ok ? "" : " (o produto tem poucas fotos)") + '">' + colIcone_(l[2], asp) + "<b>" + n + " fotos</b><small>" + esc(l[1]) + "</small></button>";
    }).join("") + "</div>";
  } else if (c.aba === "fotos") {
    h += '<p class="po-ajuda" style="margin-top:0">Os números mostram a ordem. <b>Arraste</b> uma foto para outro lugar, ou use ◀ ▶. Toque numa foto de baixo para colocar ou tirar.</p>';
    h += '<div class="po-ct-slots" role="group" aria-label="Ordem das fotos na colagem">' + cel.map((q, k) => {
      const mi = c.fotos[k], m = mi !== undefined ? nova.midias[mi] : null;
      return '<button type="button" draggable="true" class="po-ct-slot" data-cts="' + k + '" aria-pressed="' + (c.cur === k) + '" aria-label="Posição ' + (k + 1) + (m ? ", foto " + (mi + 1) : ", vazia") + '">' +
        (m ? '<img ' + atribSrc(fotoMini(m.url, 160)) + ' alt="" draggable="false">' : '<span class="vazio">+</span>') + '<span class="po-n">' + (k + 1) + "</span></button>";
    }).join("") + "</div>";
    const tem = c.fotos[c.cur] !== undefined;
    h += '<div class="po-ct-acoes"><button type="button" data-ctmv="-1"' + (tem && c.cur > 0 ? "" : " disabled") + '>◀ Antes</button><button type="button" data-ctmv="1"' + (tem && c.cur < c.fotos.length - 1 ? "" : " disabled") + '>Depois ▶</button><button type="button" data-ctmv="x"' + (tem ? "" : " disabled") + ">✕ Tirar</button></div>";
    h += '<h4 class="po-ct-h">Fotos do produto</h4><div class="po-ct-fotos" role="group" aria-label="Fotos do produto">' + eleg.map(i => {
      const o = c.fotos.indexOf(i);
      return '<button type="button" class="po-ct-foto" data-ctf="' + i + '" aria-pressed="' + (o !== -1) + '" aria-label="Foto ' + (i + 1) + (o !== -1 ? ", na posição " + (o + 1) + ". Toque para tirar" : ". Toque para colocar") + '"><img ' + atribSrc(fotoMini(nova.midias[i].url, 160)) + ' alt="" draggable="false">' + (o !== -1 ? '<span class="po-n">' + (o + 1) + "</span>" : "") + "</button>";
    }).join("") + "</div>";
  } else if (c.aba === "ajustar") {
    const mi = c.fotos[c.cur];
    if (mi === undefined) h += '<p class="po-ajuda">Esta posição está vazia. Vá em <b>Fotos</b> e escolha uma foto.</p>';
    else {
      const t = colTf_(mi);
      h += '<p class="po-ajuda" style="margin-top:0">Foto <b>' + (c.cur + 1) + "</b> selecionada (toque na prévia para escolher outra). Com <b>🔓 destravado</b> dá para arrastar e usar dois dedos (aumenta e gira).</p>";
      h += colLinhaSl_("z", "🔍 Zoom", t.z * 100, 100, 400, Math.round(t.z * 100) + "%") +
        colLinhaSl_("r", "🔄 Girar", t.r, -180, 180, Math.round(t.r) + "°") +
        colLinhaSl_("x", "↔ Mover para os lados", t.x * 100, -100, 100, Math.round(t.x * 100)) +
        colLinhaSl_("y", "↕ Mover para cima ou baixo", t.y * 100, -100, 100, Math.round(t.y * 100));
      h += '<div class="po-ct-acoes"><button type="button" data-ctq="g90">↺ Girar 90°</button><button type="button" data-ctq="centro">◎ Centralizar</button><button type="button" data-ctq="zero">⟲ Zerar esta foto</button></div>';
    }
    h += '<div class="po-chips" role="group" aria-label="Como a foto ocupa o quadro" style="margin-top:8px"><button type="button" data-ctaj="cobrir" aria-pressed="' + (c.aj === "cobrir") + '">✂️ Cortar (preenche)</button><button type="button" data-ctaj="caber" aria-pressed="' + (c.aj === "caber") + '">🖼️ Foto inteira</button></div>';
  } else {
    h += '<div class="po-chips" role="group" aria-label="Cor do fundo">' + COL_FUNDOS.map(q => '<button type="button" class="po-ct-cor" data-ctfundo="' + q[0] + '" aria-pressed="' + (c.fundo.toLowerCase() === q[0].toLowerCase()) + '" aria-label="Fundo ' + q[1] + '"><i style="background:' + q[0] + '"></i>' + q[1] + "</button>").join("") + "</div>";
    h += '<div class="po-ct-sl"><label for="po-ct-cor-in">🎨 Outra cor</label><output></output><input type="color" id="po-ct-cor-in" data-ctcor="1" value="' + esc(c.fundo) + '"></div>';
    h += colLinhaSl_("gap", "↔ Espaço entre as fotos", c.gap, 0, 60, c.gap) + colLinhaSl_("rd", "◜ Cantos arredondados", c.rd, 0, 60, c.rd);
  }
  el.innerHTML = h; el.scrollTop = st;
  if (foco) { const nf = el.querySelector(foco); if (nf) try { nf.focus({ preventScroll: true }); } catch (e) { /* ok */ } }
  const mo = el.querySelector(".po-ct-modelos"); if (mo && c._mScroll) mo.scrollLeft = c._mScroll;
  const ps = el.querySelector(".po-ct-modelos [aria-pressed=true]"); if (ps && !c._mScroll && mo) mo.scrollLeft = Math.max(0, ps.offsetLeft - 12);
}
function colTopo_() {
  const c = colEst_(), ok = c.fotos.length === colCel_().length, a = $("po-ct-criar"), b = $("po-ct-baixar"), tr = $("po-ct-trava");
  if (a) { a.disabled = !ok || colOcup_; a.title = ok ? "Adicionar a colagem pronta à postagem" : "Complete todas as fotos para criar a colagem"; } if (b) { b.disabled = !ok || colOcup_; b.title = ok ? "Salvar a imagem no aparelho" : "Complete todas as fotos para baixar"; }
  if (tr) { tr.setAttribute("aria-pressed", String(c.trava)); tr.textContent = c.trava ? "🔒 Fotos travadas" : "🔓 Fotos destravadas"; }
  const dica = $("po-ct-dica"); if (dica) dica.textContent = c.trava ? "Fotos protegidas contra movimentos acidentais. Para ajustar, toque em Fotos travadas e depois arraste a imagem ou use dois dedos." : "Fotos liberadas: arraste para mover, use dois dedos para ampliar ou girar. Quando terminar, toque em Fotos destravadas para proteger o resultado.";
  const palco = $("po-ct-palco"); if (palco) palco.setAttribute("aria-busy", String(colOcup_));
  colStatus_(colOcup_ ? "⏳ Preparando a imagem… aguarde, sem tocar novamente." : ok ? "✔ " + c.fotos.length + " fotos prontas. Toque em Usar colagem para adicionar à postagem, ou Baixar para salvar no celular." : "Faltam " + (colCel_().length - c.fotos.length) + " foto(s): abra Fotos para completar antes de finalizar.");
}
let colStT_ = 0;
function colStatus_(t, erro, curto) {
  if (curto || erro) {
    const e = $("po-ct-toast"); if (!e) return;
    e.textContent = t || ""; e.classList.toggle("on", !!t); e.classList.toggle("erro", !!erro); e.setAttribute("role", erro ? "alert" : "status");
    clearTimeout(colStT_); colStT_ = setTimeout(() => e.classList.remove("on"), erro ? 6500 : 3200); return;
  }
  const e = $("po-ct-st"); if (e) e.textContent = t || "";
}
/* --- ações --- */
function colTrocaModelo_(id) {
  const c = colEst_(); c.l = id; c._mScroll = 0; colAutoPreencher_(); colSalvarModelo_();
  c.fotos.forEach((mi, k) => colLimitar_(k)); colPainel_(); colTopo_(); colCarregar_(); colAgendar_();
}
function colMover_(de, para) {
  const c = colEst_(); if(nova.midias[de]?.serie||nova.midias[para]?.serie)return; if (de === para || de < 0 || de >= c.fotos.length) return;
  para = Math.max(0, Math.min(para, c.fotos.length - 1));
  const [m] = c.fotos.splice(de, 1); c.fotos.splice(para, 0, m); c.cur = para;
  c.fotos.forEach((mi, k) => colLimitar_(k));
}
function colAlternaFoto_(i) {
  const c = colEst_(), o = c.fotos.indexOf(i), n = colCel_().length;
  if (o !== -1) { c.fotos.splice(o, 1); c.cur = Math.min(c.cur, Math.max(0, c.fotos.length)); }
  else if (c.fotos.length < n) { c.fotos.push(i); c.cur = c.fotos.length - 1; }
  else if (c.cur < c.fotos.length) { c.fotos[c.cur] = i; }
  c.fotos.forEach((mi, k) => colLimitar_(k)); colCarregar_();
}
function colAplicar_(chave, v) {
  const c = colEst_(), mi = c.fotos[c.cur];
  if (chave === "gap") { c.gap = colLim_(v, 0, 60); c.fotos.forEach((q, k) => colLimitar_(k)); colSalvarModelo_(); return c.gap; }
  if (chave === "rd") { c.rd = colLim_(v, 0, 60); colSalvarModelo_(); return c.rd; }
  if (mi === undefined) return 0;
  const t = colTf_(mi);
  if (chave === "z") t.z = colLim_(v / 100, 1, 4);
  else if (chave === "r") t.r = colLim_(v, -180, 180);
  else if (chave === "x") t.x = colLim_(v / 100, -1, 1);
  else if (chave === "y") t.y = colLim_(v / 100, -1, 1);
  colLimitar_(c.cur);
  return chave === "z" ? Math.round(t.z * 100) : chave === "r" ? Math.round(t.r) : Math.round((chave === "x" ? t.x : t.y) * 100);
}
async function colRender_(W, H) {
  const c = colEst_(), cel = colCel_();
  const imgs = await Promise.all(cel.map((q, k) => { const m = nova.midias[c.fotos[k]]; return m ? imagemCache(m.url) : null; }));
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  colDesenhaNo_(cv.getContext("2d"), W, H, c, imgs);
  return cv;
}
let colOcup_ = false;
async function colCriar_(baixar) {
  const c = colEst_(), cel = colCel_();
  if (colOcup_) return;
  if (c.fotos.length !== cel.length) return colStatus_("Escolha " + cel.length + " fotos para esse modelo.", true);
  colOcup_ = true; colTopo_();
  const [W, H] = tamanhoAlvo();
  try {
    const cv = await colRender_(W, H), blob = await new Promise(r => cv.toBlob(r, "image/jpeg", 0.92));
    if (!blob) throw new Error("Não consegui montar a colagem.");
    if (baixar) { baixarBlob_(blob, "colagem-" + (nova.p && nova.p.Codigo || "tenkiter") + ".jpg"); colStatus_("Colagem baixada. Ela continua aqui para você criar também.", false, true); return; }
    const usados = c.fotos.slice().sort((a, b) => a - b), antes = nova.midias.slice(), novo = { url: URL.createObjectURL(blob), blob, tipo: "imagem", sel: true, colagem: true, origens: usados.flatMap(i => origensDe_(antes[i])) };   // v7.49.0: as fotos da colagem contam como postadas
    const resto = nova.midias.filter((m, i) => usados.indexOf(i) === -1);
    resto.splice(Math.min(usados[0], resto.length), 0, novo);
    nova.colUndo = antes; nova.midias = resto;
    if (nova.tipo === "feed") nova.midias.forEach(m => { m.sel = m === novo; });
    c.fotos = []; c.tf = {}; c._im = {}; c.cur = 0; nova.previa = false; colSalvarModelo_();
    window.TKCamadas && TKCamadas.aberta("po-ct") ? TKCamadas.desempilhar("po-ct") : colSair_();
    msg("Colagem criada. As " + usados.length + " fotos usadas saíram da lista (↩ Desfazer a colagem, se quiser voltar).", false);
  } catch (e) { colStatus_(e && e.message || "Não consegui montar a colagem.", true); }
  finally { colOcup_ = false; if (nova && nova.col && nova.col.aberto) colTopo_(); }
}
function colSair_() {
  const c = nova && nova.col, o = $("po-ct");
  if (c) c.aberto = false;
  if (o) o.classList.remove("aberto");
  document.documentElement.classList.remove("po-ct-trava");
  if (nova) desenhar();
}
function colAbrir_() {
  const c = colEst_(); colMontar_();
  c.aberto = true; c.aba = "modelo"; c.cur = 0; colAutoPreencher_();
  $("po-ct").classList.add("aberto"); document.documentElement.classList.add("po-ct-trava");
  window.TKCamadas && TKCamadas.empilhar("po-ct", colSair_);
  colPainel_(); colTopo_(); colAjustar_(); colCarregar_();
  setTimeout(colAjustar_, 60);
}
function colFechar_() { window.TKCamadas && TKCamadas.aberta("po-ct") ? TKCamadas.desempilhar("po-ct") : colSair_(); }
/* --- montagem, gestos e eventos --- */
let colSupr_ = null;
function colMontar_() {
  if ($("po-ct")) return;
  const o = document.createElement("div"); o.className = "overlay-sheet po-ct"; o.id = "po-ct";
  o.innerHTML = '<div class="po-ct-in" role="dialog" aria-modal="true" aria-label="Colagem de fotos">' +
    '<div class="po-ct-top"><button type="button" class="tk-fechar" id="po-ct-fechar" aria-label="Fechar" title="Fechar">✕</button><h3>🧩 Colagem</h3><button type="button" id="po-ct-baixar" data-ct="baixar">⬇ Baixar</button><button type="button" class="ok" id="po-ct-criar" data-ct="criar">✔ Usar colagem</button></div>' +
    '<div class="po-ct-palco" id="po-ct-palco"><canvas id="po-ct-cv" class="po-ct-cv" role="img" aria-label="Prévia da colagem" width="10" height="10"></canvas><div class="po-ct-toast" id="po-ct-toast" role="status"></div></div>' +
    '<p class="po-ct-dica" id="po-ct-dica">Para ajustar uma foto, toque em “Fotos destravadas”. Arraste para mover; use dois dedos para ampliar ou girar. Se preferir, use os controles abaixo.</p>' +
    '<div class="po-ct-linha"><button type="button" id="po-ct-trava" data-ct="trava" aria-pressed="true">🔒 Fotos travadas</button><span id="po-ct-st" role="status" aria-live="polite"></span></div>' +
    '<div class="po-ct-baixo" id="po-ct-baixo"></div></div>';
  document.body.appendChild(o);
  $("po-ct-fechar").addEventListener("click", colFechar_);
  if (window.ResizeObserver) new ResizeObserver(() => { if (nova && nova.col && nova.col.aberto) colAjustar_(); }).observe($("po-ct-palco"));
  window.addEventListener("resize", () => { if (nova && nova.col && nova.col.aberto) colAjustar_(); });
  o.addEventListener("click", ev => {
    const b = ev.target.closest && ev.target.closest("button"); if (!b || !nova || !nova.col) return;
    if (colSupr_ && b === colSupr_) { colSupr_ = null; return; }
    const d = b.dataset, c = colEst_();
    if (d.ct === "criar") return colCriar_(false);
    if (d.ct === "baixar") return colCriar_(true);
    if (d.ct === "trava") { c.trava = !c.trava; return colTopo_(); }
    if (d.ctaba) { c._mScroll = 0; c.aba = d.ctaba; return colPainel_(); }
    if (d.ctl) return colTrocaModelo_(d.ctl);
    if (d.cts !== undefined) { c.cur = Number(d.cts); colPainel_(); return colAgendar_(); }
    if (d.ctf !== undefined) { colAlternaFoto_(Number(d.ctf)); colPainel_(); colTopo_(); return colAgendar_(); }
    if (d.ctmv) {
      if (d.ctmv === "x") { if (c.cur < c.fotos.length) { c.fotos.splice(c.cur, 1); c.cur = Math.max(0, Math.min(c.cur, c.fotos.length - 1)); } }
      else colMover_(c.cur, c.cur + Number(d.ctmv));
      colPainel_(); colTopo_(); return colAgendar_();
    }
    if (d.ctq) {
      const mi = c.fotos[c.cur]; if (mi === undefined) return;
      const t = colTf_(mi);
      if (d.ctq === "g90") { t.r = t.r + 90 > 180 ? t.r - 270 : t.r + 90; }
      else if (d.ctq === "centro") { t.x = 0; t.y = 0; }
      else { t.z = 1; t.x = 0; t.y = 0; t.r = 0; }
      colLimitar_(c.cur); colPainel_(); return colAgendar_();
    }
    if (d.ctaj) { c.aj = d.ctaj === "caber" ? "caber" : "cobrir"; c.fotos.forEach((q, k) => colLimitar_(k)); colSalvarModelo_(); colPainel_(); return colAgendar_(); }
    if (d.ctfundo) { c.fundo = d.ctfundo; colSalvarModelo_(); colPainel_(); return colAgendar_(); }
  });
  o.addEventListener("input", ev => {
    const e = ev.target; if (!nova || !nova.col) return;
    if (e.dataset && e.dataset.ctcor) { const c = colEst_(); if (/^#[0-9a-fA-F]{6}$/.test(e.value)) { c.fundo = e.value; colSalvarModelo_(); colAgendar_(); } return; }
    const ch = e.dataset && e.dataset.ctr; if (!ch) return;
    const real = colAplicar_(ch, Number(e.value)), out = $("po-ctr-" + ch + "-v");
    if (out) out.textContent = ch === "z" ? real + "%" : ch === "r" ? real + "°" : real;
    if (Number(e.value) !== real && (ch === "x" || ch === "y")) e.value = real;
    colAgendar_();
  });
  /* arrastar as fotinhas da aba Fotos para mudar a ordem */
  let ds = null;
  o.addEventListener("pointerdown", ev => {
    if (ev.pointerType === "touch" && !ev.isPrimary) return;
    const t = ev.target.closest && ev.target.closest("[data-cts]"); if (!t || ev.target.closest("button,input,select,textarea,a")) return;
    ds = { k: Number(t.dataset.cts), x0: ev.clientX, y0: ev.clientY, ativo: false, alvo: -1, id: ev.pointerId, el: t };
    try { t.setPointerCapture(ev.pointerId); } catch (e) { /* ok */ }
  });
  o.addEventListener("pointermove", ev => {
    if (!ds || ev.pointerId !== ds.id) return;
    if (!ds.ativo && Math.hypot(ev.clientX - ds.x0, ev.clientY - ds.y0) > 10) { ds.ativo = true; ds.el.classList.add("arrastando"); }
    if (!ds.ativo) return;
    ev.preventDefault();
    const al = Array.from(o.querySelectorAll("[data-cts]")).find(el => {
      const r = el.getBoundingClientRect();
      return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
    }) || null;
    o.querySelectorAll(".po-ct-slot.alvo").forEach(x => x.classList.remove("alvo"));
    ds.alvo = al ? Number(al.dataset.cts) : -1; if (al && al !== ds.el) al.classList.add("alvo");
  });
  const fimDrag = ev => {
    if (!ds || (ev.pointerId !== undefined && ev.pointerId !== ds.id)) return;
    const d = ds; ds = null;
    o.querySelectorAll(".po-ct-slot.alvo,.po-ct-slot.arrastando").forEach(x => x.classList.remove("alvo", "arrastando"));
    if (d.ativo) {
      colSupr_ = d.el; setTimeout(() => { colSupr_ = null; }, 120);
      let alvo = d.alvo;
      if (ev.type === "pointerup" && alvo < 0) {
        let menor = Infinity;
        Array.from(o.querySelectorAll("[data-cts]")).forEach(el => {
          const r = el.getBoundingClientRect(), dist = Math.hypot(ev.clientX - (r.left + r.width / 2), ev.clientY - (r.top + r.height / 2));
          if (dist < menor) { menor = dist; alvo = Number(el.dataset.cts); }
        });
      }
      if (ev.type === "pointerup" && alvo >= 0 && alvo !== d.k) { colMover_(d.k, alvo); colPainel_(); colTopo_(); colAgendar_(); }
    }
  };
  o.addEventListener("pointerup", fimDrag); o.addEventListener("pointercancel", fimDrag);
  /* Mouse/desktop: o arraste nativo complementa o gesto por Pointer Events. */
  let dragNativo = -1;
  o.addEventListener("dragstart", ev => {
    const t = ev.target.closest && ev.target.closest("[data-cts]"); if (!t) return;
    dragNativo = Number(t.dataset.cts); t.classList.add("arrastando");
    if (ev.dataTransfer) { ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", String(dragNativo)); }
  });
  o.addEventListener("dragover", ev => { if (dragNativo >= 0 && ev.target.closest && ev.target.closest("[data-cts]")) ev.preventDefault(); });
  o.addEventListener("drop", ev => {
    const t = ev.target.closest && ev.target.closest("[data-cts]"), de = dragNativo; dragNativo = -1;
    if (!t || de < 0) return; ev.preventDefault(); const para = Number(t.dataset.cts);
    if (para !== de) { colMover_(de, para); colPainel_(); colTopo_(); colAgendar_(); }
  });
  o.addEventListener("dragend", () => { dragNativo = -1; o.querySelectorAll(".po-ct-slot.arrastando,.po-ct-slot.alvo").forEach(x => x.classList.remove("arrastando", "alvo")); });
  /* gestos na prévia: toque escolhe a foto; destravado, 1 dedo move e 2 dedos aumentam e giram */
  const cv = $("po-ct-cv"), ptrs = new Map(); let g = null;
  const ponto = ev => { const r = cv.getBoundingClientRect(), [W] = tamanhoAlvo(), f = r.width > 0 ? W / r.width : 1; return { x: (ev.clientX - r.left) * f, y: (ev.clientY - r.top) * f }; };
  const celulaEm = p => { const c = colEst_(), [W, H] = tamanhoAlvo(); const cel = colCel_(); for (let k = 0; k < cel.length; k++) { const [bx, by, bw, bh] = colRect_(cel[k], W, H, c.gap); if (p.x >= bx && p.x <= bx + bw && p.y >= by && p.y <= by + bh) return k; } return -1; };
  const iniciaMover = p => { const c = colEst_(), mi = c.fotos[c.cur]; g = { tipo: "mover", p0: p, tf0: mi !== undefined ? Object.assign({}, colTf_(mi)) : null, mexeu: false, mi }; };
  cv.addEventListener("pointerdown", ev => {
    if (!nova || !nova.col || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* ok */ }
    const c = colEst_(), p = ponto(ev); ptrs.set(ev.pointerId, p);
    if (ptrs.size === 1) {
      const k = celulaEm(p); let mudou = false;
      if (k >= 0 && c.cur !== k) { c.cur = k; mudou = true; colAgendar_(); }
      iniciaMover(p); g.trocou = mudou;
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], mi = c.fotos[c.cur];
      g = { tipo: "pinca", d0: Math.hypot(b.x - a.x, b.y - a.y) || 1, a0: Math.atan2(b.y - a.y, b.x - a.x), tf0: mi !== undefined ? Object.assign({}, colTf_(mi)) : null, mexeu: false, mi, trocou: g && g.trocou };
    }
  });
  cv.addEventListener("pointermove", ev => {
    if (!ptrs.has(ev.pointerId) || !g || !nova || !nova.col) return;
    const c = colEst_(), p = ponto(ev); ptrs.set(ev.pointerId, p);
    if (g.mi === undefined || !g.tf0) return;
    const mexido = g.tipo === "mover" ? Math.hypot(p.x - g.p0.x, p.y - g.p0.y) > 14 : true;
    if (c.trava) { if (mexido && !g.avisou) { g.avisou = true; colStatus_("Fotos travadas. Toque em 🔒 para destravar e mexer com o dedo.", false, true); } return; }
    const [W, H] = tamanhoAlvo(), t = colTf_(g.mi);
    if (g.tipo === "mover" && ptrs.size === 1) {
      const [, , bw, bh] = colRect_(colCel_()[c.cur], W, H, c.gap);
      t.x = g.tf0.x + (p.x - g.p0.x) / bw; t.y = g.tf0.y + (p.y - g.p0.y) / bh; g.mexeu = true;
    } else if (g.tipo === "pinca" && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(b.x - a.x, b.y - a.y) || 1, an = Math.atan2(b.y - a.y, b.x - a.x);
      t.z = colLim_(g.tf0.z * d / g.d0, 1, 4);
      let r = g.tf0.r + (an - g.a0) * 180 / Math.PI; r = ((r + 540) % 360) - 180; t.r = r; g.mexeu = true;
    } else return;
    colLimitar_(c.cur); colAgendar_();
  });
  const fim = ev => {
    if (!ptrs.has(ev.pointerId)) return;
    ptrs.delete(ev.pointerId);
    const c = nova && nova.col; if (!c) { g = null; return; }
    if (ptrs.size === 1) { const [p] = [...ptrs.values()]; iniciaMover(p); return; }
    if (ptrs.size === 0) { const refaz = g && (g.mexeu || g.trocou); g = null; if (refaz) colPainel_(); }
  };
  cv.addEventListener("pointerup", fim); cv.addEventListener("pointercancel", fim);
  cv.addEventListener("wheel", ev => {
    if (!nova || !nova.col || nova.col.trava) return;
    const c = colEst_(), mi = c.fotos[c.cur]; if (mi === undefined) return;
    ev.preventDefault(); const t = colTf_(mi);
    t.z = colLim_(t.z * Math.exp(-ev.deltaY * 0.0015), 1, 4); colLimitar_(c.cur); colAgendar_();
    clearTimeout(cv._wt); cv._wt = setTimeout(() => { if (c.aba === "ajustar") colPainel_(); }, 250);
  }, { passive: false });
}
let terminouChecar_ = () => {};
function ligarTerminou_() {
  const corpo = $("po-corpo"), barra = document.createElement("div"); let raf = 0, sigAtual = "";
  barra.id = "po-terminou"; barra.className = "po-terminou"; barra.hidden = true;
  barra.setAttribute("role", "region"); barra.setAttribute("aria-label", "Terminou de editar?");
  barra.innerHTML = '<p><b>Terminou de editar as fotos?</b> Gere as fotos finais para conferir e postar.</p><div class="po-terminou-b"><button type="button" class="ok" data-tm="sim">🖼️ Gerar as fotos finais</button><button type="button" data-tm="nao">Ainda estou editando</button></div>';
  corpo.parentNode.appendChild(barra);
  const mostrar = (v, sig) => { barra.hidden = !v; if (v) sigAtual = sig || ""; };
  const checar = () => {
    raf = 0;
    const s = $("po-fim-edicao");
    if (abaAtual !== "nova" || !nova || nova.tipo === "reels" || !s || gerando || ocupado || nova.p === void 0 || document.querySelector(".ed-wrap.full") || document.documentElement.classList.contains("po-ct-trava")) return mostrar(false);
    const fs = fotosGerar_();
    if (!fs.length || fs.every(geradaOk_)) return mostrar(false);
    if (!(s.getBoundingClientRect().top < corpo.getBoundingClientRect().top + 40)) return mostrar(false);
    const sig = fs.map(assinatura_).join("|");
    mostrar(sig !== nova.terminouSig, sig);
  };
  terminouChecar_ = () => { if (!raf) raf = requestAnimationFrame(checar); };
  corpo.addEventListener("scroll", terminouChecar_, { passive: true });
  barra.addEventListener("click", async ev => {
    const b = ev.target.closest && ev.target.closest("button"); if (!b || !nova) return;
    nova.terminouSig = sigAtual; mostrar(false);
    if (b.dataset.tm === "sim") { await gerarTodas_(); const g = $("po-gerar"); g && g.scrollIntoView({ block: "start", behavior: "smooth" }); }
  });
}
function moverMidia_(de, para) {
  const l = nova.midias; if(nova.midias[de]?.serie||nova.midias[para]?.serie)return; if (de === para || de < 0 || de >= l.length || para < 0 || para >= l.length) return;
  const [m] = l.splice(de, 1); l.splice(para, 0, m); nova.previa = false;
}
function ligarOrdem_() {
  const corpo = $("po-corpo"); let ds = null, supr = null;
  corpo.addEventListener("pointerdown", ev => {
    if (!nova || !nova.ordenando) return;
    const t = ev.target.closest && ev.target.closest(".po-mo .po-m"); if (!t) return;
    ds = { from: Number(t.dataset.m), x0: ev.clientX, y0: ev.clientY, ativo: false, alvo: -1, id: ev.pointerId, el: t };
    try { t.setPointerCapture(ev.pointerId); } catch (e) { /* ok */ }
  });
  corpo.addEventListener("pointermove", ev => {
    if (!ds || ev.pointerId !== ds.id) return;
    if (!ds.ativo && Math.hypot(ev.clientX - ds.x0, ev.clientY - ds.y0) > 10) { ds.ativo = true; ds.el.classList.add("arrastando"); }
    if (!ds.ativo) return;
    const sob = document.elementFromPoint(ev.clientX, ev.clientY), al = sob && sob.closest ? sob.closest(".po-mo .po-m") : null;
    corpo.querySelectorAll(".po-m.alvo").forEach(x => x.classList.remove("alvo"));
    ds.alvo = al ? Number(al.dataset.m) : -1; if (al && al !== ds.el) al.classList.add("alvo");
  });
  const fim = ev => {
    if (!ds || ev.pointerId !== ds.id) return;
    const d = ds; ds = null;
    corpo.querySelectorAll(".po-m.alvo,.po-m.arrastando").forEach(x => x.classList.remove("alvo", "arrastando"));
    if (d.ativo) {
      supr = d.el; setTimeout(() => { supr = null; }, 120);
      if (ev.type === "pointerup" && d.alvo >= 0 && d.alvo !== d.from) { moverMidia_(d.from, d.alvo); desenhar(); }
    }
  };
  corpo.addEventListener("pointerup", fim); corpo.addEventListener("pointercancel", fim);
  corpo.addEventListener("click", ev => { if (supr && ev.target.closest && ev.target.closest(".po-m") === supr) { ev.stopImmediatePropagation(); ev.preventDefault(); supr = null; } }, true);
}
function colClique_(d) {
  if (d.a === "col-abrir") return colAbrir_();
  if (d.a === "col-desfazer" && nova.colUndo) { nova.midias = nova.colUndo; nova.colUndo = null; if (nova.col) { nova.col.fotos = []; nova.col.tf = {}; nova.col._im = {}; } nova.previa = false; }
  desenhar();
}

let regrasCfg=null,regrasOk=!1,podeRegras=!1,edHora=null,rgForm=null,rgMsg="",rgReorg=null,usoCanais=null,cotaIgInfo=null;const DIAS_SEM=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"],TIPO_GAP={story:"gapStory",feed:"gapFeed",carrossel:"gapCarrossel",reels:"gapReels"},zz_=n=>String(n).padStart(2,"0");function fmtLocal_(d){return d.getFullYear()+"-"+zz_(d.getMonth()+1)+"-"+zz_(d.getDate())+"T"+zz_(d.getHours())+":"+zz_(d.getMinutes())}function duracao_(s){s=Math.round(Number(s)||0);if(s<60)return s+" s";const m=Math.floor(s/60),r=s%60;return m+" min"+(r?" "+r+" s":"")}function canalCfg_(b){return regrasCfg&&regrasCfg.canais&&regrasCfg.canais[b]||null}function grupoFila_(x){return x&&x.canal==="grupo"?"grupo":x&&x.canal==="whatsapp2"?"status2":x&&x.canal==="whatsapp"?"status":x&&x.tipo}function nomeGrupo_(k){return k==="grupo"?"WhatsApp Grupo 1":k==="status2"?"WhatsApp Status 2":k==="status"?"WhatsApp Status 1":NOME_TIPO[k]||k}function faixaTxt_(c){return c?c.gapMax>c.gapMin?duracao_(c.gapMin)+" a "+duracao_(c.gapMax):duracao_(c.gapMin):""}function gapTxt_(tipo,canal){return faixaTxt_(canalCfg_(canal==="grupo"?"grupo":canal==="whatsapp2"?"status2":canal==="whatsapp"?"status":tipo))}function clonarCfg_(c){return JSON.parse(JSON.stringify(c||{}))}function pausaTxt_(){return regrasCfg&&regrasCfg.pausaAtiva?regrasCfg.pausaDe+" às "+regrasCfg.pausaAte:""}function minDe_(hm){const m=/^(\d{1,2}):(\d{2})$/.exec(hm||"");return m?+m[1]*60+ +m[2]:0}function fimPausa_(d){if(!regrasCfg||!regrasCfg.pausaAtiva)return null;const de=minDe_(regrasCfg.pausaDe),ate=minDe_(regrasCfg.pausaAte);if(de===ate)return null;const m=d.getHours()*60+d.getMinutes();return(de<ate?m>=de&&m<ate:m>=de||m<ate)?regrasCfg.pausaAte:null}
function bucketsCli_(tipo,canal){if(canal==="grupo")return ["grupo"];if(canal==="whatsapp2")return ["status2"];if(canal==="nenhum")return [];const b=[];canal!=="whatsapp"&&b.push(tipo),(canal==="whatsapp"||canal==="ambos")&&b.push("status");return b}
function ocupadosCli_(b,excluirId){const gMax=((canalCfg_(b)||{}).gapMax||0)*1e3,lim=Date.now()-gMax-6e4,o=[];(fila||[]).forEach(x=>{if(String(x.id)===String(excluirId))return;const doCanal=b==="grupo"?x.canal==="grupo":b==="status2"?x.canal==="whatsapp2":b==="status"?x.canal==="whatsapp"||x.canal==="ambos":x.tipo===b&&x.canal!=="whatsapp"&&x.canal!=="grupo"&&x.canal!=="whatsapp2";if(!doCanal)return;const feita=x.status==="publicado"||x.status==="manual_feito",ok=feita||x.status==="agendado"||x.status==="processando"||x.status==="manual_pendente";if(!ok)return;const t=Date.parse(feita?x.publicadoEm:x.agendadoEm);isFinite(t)&&(!feita||t>lim)&&o.push(t)});return o}
function foraPausaCli_(ms){if(!regrasCfg||!regrasCfg.pausaAtiva)return ms;const de=minDe_(regrasCfg.pausaDe),ate=minDe_(regrasCfg.pausaAte);if(de===ate)return ms;const d=new Date(ms-108e5),loc=d.getUTCHours()*60+d.getUTCMinutes();if(!(de<ate?loc>=de&&loc<ate:loc>=de||loc<ate))return ms;const meia=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())+108e5;let fim=meia+ate*6e4;fim<=ms&&(fim+=864e5);return fim}
function ajustaCli_(t,bs,excluirId){const oc={};bs.forEach(b=>oc[b]=ocupadosCli_(b,excluirId));for(let i=0;i<80;i++){let mud=!1;for(const b of bs){const p=foraPausaCli_(t);if(p!==t){t=p,mud=!0;continue}const gap=((canalCfg_(b)||{}).gapMin||0)*1e3,c=gap?oc[b].find(o=>Math.abs(o-t)<gap):void 0;c!==void 0&&(t=c+gap,mud=!0)}if(!mud)break}return t}
/** Próximo horário livre da fila (o mesmo que o servidor daria em "Na sequência", sem sorteio), arredondado para cima de 5 em 5 minutos. */
function proximoLivreCli_(tipo,canal,excluirId){const bs=bucketsCli_(tipo,canal||"instagram");let t=Date.now()+12e4;if(regrasOk&&regrasCfg&&bs.length)for(let k=0;k<6;k++){t=ajustaCli_(t,bs,excluirId);const r=Math.ceil(t/3e5)*3e5;if(r===t)break;t=r}else t=Math.ceil(t/3e5)*3e5;const d=new Date(t);d.setSeconds(0,0);return fmtLocal_(d)}
function gapMinimoMs_(tipo,canal){let mn=0;bucketsCli_(tipo,canal||"instagram").forEach(b=>{const c=canalCfg_(b);c&&(mn=Math.max(mn,c.gapMin*1e3))});return mn}
/** Intervalo entre as fotos de uma série: padrão = sorteio das regras do gestor; "eu escolho" = X minutos, nunca abaixo do mínimo do canal. */
function gapEntre_(n,ant){if(n.gapModo==="custom"&&Number(n.gapMin)>0)return Math.max(Math.round(Number(n.gapMin)*6e4),gapMinimoMs_(n.tipo,n.canal));return gapHumanoMs(ant,"story",n.canal)}
function resumoMidiasOriginais_(n){
  const lista=n.modoLivre||n.modoCli?n.livre:n.midias.filter(m=>m.sel),vistos=new Set();let videos=0,fotos=0;
  for(const [i,m] of lista.entries()){const chave=m.serie?.preparo||m.preparoOrigem||'item:'+i;if(vistos.has(chave))continue;vistos.add(chave);m.tipo==='video'?videos++:fotos++;}
  const total=videos+fotos,rotulo=videos&&!fotos?total+(total===1?' vídeo original':' vídeos originais'):fotos&&!videos?total+(total===1?' foto':' fotos'):total+' mídias originais';
  return {total,videos,fotos,partes:lista.filter(m=>m.serie).length,rotulo};
}
function htmlIntervalo_(n,nItens){nItens=resumoMidiasOriginais_(n).total;if(!(n.tipo==="story"&&nItens>1&&(n.quando==="sequencia"||n.quando==="agendar"&&n.seqAgenda)))return"";const mn=Math.ceil(gapMinimoMs_(n.tipo,n.canal)/6e4*10)/10,faixa=gapTxt_(n.tipo,n.canal),cust=n.gapModo==="custom",val=n.gapMin==null||n.gapMin===""?Math.max(10,mn):n.gapMin;return'<div class="po-int" role="group" aria-label="Intervalo entre mídias originais"><p class="po-ajuda" style="margin:8px 0 4px"><b>Intervalo entre '+esc(resumoMidiasOriginais_(n).rotulo)+'</b></p><div class="po-chips"><button type="button" data-gm="padrao" aria-pressed="'+!cust+'">Padrão'+(faixa?" ("+esc(faixa)+")":"")+'</button><button type="button" data-gm="custom" aria-pressed="'+cust+'">Eu escolho</button></div>'+(cust?'<p class="po-ajuda"><label>De <input type="number" id="po-gapmin" inputmode="numeric" min="'+(mn||1)+'" max="1440" step="1" value="'+esc(String(val))+'" style="width:72px;min-height:44px"> em <b>minutos</b></label>'+(mn?" · o mínimo do canal é "+mn+" min: o sistema nunca usa menos que isso e respeita o que já está na fila.":" · o sistema respeita o que já está na fila.")+"</p>":'<p class="po-ajuda">Intervalo entre fotos ou vídeos originais, sorteado na faixa do gestor. Partes do mesmo vídeo seguem após a confirmação da anterior.</p>')+"</div>"}
function pkAplica_(valor,k){let base=valor?new Date(valor):new Date();isNaN(base)&&(base=new Date);const[t,a,b,c]=k.split(":");if(t==="r"){const d=new Date(Date.now()+Number(a)*6e4);return d.setSeconds(0,0),fmtLocal_(d)}if(t==="a"||t==="d"){const d=new Date;d.setHours(0,0,0,0),d.setDate(d.getDate()+Number(a)),t==="a"?d.setHours(Number(b),Number(c),0,0):d.setHours(base.getHours(),base.getMinutes(),0,0);return fmtLocal_(d)}if(t==="h")return base.setHours(Number(a)),fmtLocal_(base);if(t==="m")return base.setMinutes(Number(a)),fmtLocal_(base);return valor}
function htmlPicker_(valor,ctx){const sel=valor?new Date(valor):null,ok=!!sel&&!isNaN(sel),agora=new Date,mesmo=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate(),att=k=>' data-pk="'+k+'" data-pkc="'+ctx+'"',dias=[];for(let i=0;i<10;i++){const d=new Date;d.setHours(0,0,0,0),d.setDate(d.getDate()+i),dias.push(d)}const hojeSel=ok&&mesmo(sel,agora);let h='<div class="po-pk">';h+='<div class="po-pk-dias" role="group" aria-label="Dia">'+dias.map((d,i)=>"<button type=\"button\""+att("d:"+i)+' aria-pressed="'+(ok&&mesmo(d,sel))+'">'+(i===0?"Hoje":i===1?"Amanhã":DIAS_SEM[d.getDay()]+" "+d.getDate())+"</button>").join("")+"</div>",h+='<div class="po-pk-hs" role="group" aria-label="Hora">'+Array.from({length:24},(_,i)=>"<button type=\"button\""+att("h:"+i)+' aria-pressed="'+(ok&&sel.getHours()===i)+'"'+(hojeSel&&i<agora.getHours()?" disabled":"")+">"+zz_(i)+"h</button>").join("")+"</div>",h+='<div class="po-pk-ms" role="group" aria-label="Minuto">'+Array.from({length:12},(_,i)=>i*5).map(m=>"<button type=\"button\""+att("m:"+m)+' aria-pressed="'+(ok&&sel.getMinutes()===m)+'">:'+zz_(m)+"</button>").join("")+"</div>";if(ok){const fp=fimPausa_(sel);h+='<p class="po-pk-res" role="status">📅 <b>'+(mesmo(sel,agora)?"Hoje":DIAS_SEM[sel.getDay()]+" "+zz_(sel.getDate())+"/"+zz_(sel.getMonth()+1))+" às "+zz_(sel.getHours())+":"+zz_(sel.getMinutes())+"</b>"+(sel.getTime()<Date.now()+6e4?'<br><span class="po-pk-av">⚠ Esse horário já passou ou é agora. Escolha daqui a pelo menos 1 minuto.</span>':fp?'<br><span class="po-pk-av">🌙 Cai na pausa da madrugada: o servidor leva para as '+fp+".</span>":"")+"</p>"}else h+='<p class="po-pk-res">Escolha o dia e a hora.</p>';return h+"</div>"}
function pkClique_(d){const ctx=d.pkc,tira=document.querySelector('[data-pkc="'+ctx+'"]'),cx=tira&&tira.closest(".po-pk");const rolou=(cx&&cx.querySelector(".po-pk-dias")||{}).scrollLeft||0;if(ctx==="fila")edHora&&(edHora.data=pkAplica_(edHora.data,d.pk));else if(ctx==="filalote")filLote_&&(filLote_.data=pkAplica_(filLote_.data,d.pk));else if(ctx==="filamidia")edHoraMidia_&&(edHoraMidia_.data=pkAplica_(edHoraMidia_.data,d.pk));else if(/^m\d+$/.test(ctx)){const mm=nova.livre&&nova.livre[Number(ctx.slice(1))];mm&&(mm.hora=pkAplica_(mm.hora||nova.data||proximoLivreCli_(nova.tipo,nova.canal),d.pk))}else nova.data=pkAplica_(nova.data||proximoLivreCli_(nova.tipo,nova.canal),d.pk);desenhar();const cx2=document.querySelector('[data-pkc="'+ctx+'"]'),nv=cx2&&cx2.closest(".po-pk"),dd=nv&&nv.querySelector(".po-pk-dias");dd&&(dd.scrollLeft=rolou)}
function txtHora_(v){const d=v?new Date(v):null;if(!d||isNaN(d))return"";const hj=new Date,mesmo=d.getFullYear()===hj.getFullYear()&&d.getMonth()===hj.getMonth()&&d.getDate()===hj.getDate();return(mesmo?"Hoje":DIAS_SEM[d.getDay()]+" "+zz_(d.getDate())+"/"+zz_(d.getMonth()+1))+" às "+zz_(d.getHours())+":"+zz_(d.getMinutes())}
function htmlHoraMidia_(n,m,i){if(m.serie?.ordem>1)return'<small>Após a confirmação da parte anterior</small>';const ab=n.horaAb===i,t=txtHora_(m.hora);return'<div class="po-hm"><button type="button" class="po-hm-b" data-a="hora-abrir" data-i="'+i+'" aria-expanded="'+ab+'">🕐 Horário só deste (opcional): <b>'+(t?esc(t):"usar o geral")+"</b></button>"+(ab?htmlPicker_(m.hora||n.data||"","m"+i)+'<div class="po-hm-a"><button type="button" data-a="hora-limpar" data-i="'+i+'">Usar o horário geral</button><button type="button" class="po-ok" data-a="hora-fechar">Pronto</button></div>':"")+"</div>"}
function htmlQuando_(n,nItens){const originais=resumoMidiasOriginais_(n);nItens=originais.total;const t=n.tipo,tn=NOME_TIPO[t]||t,gap=gapTxt_(t,n.canal),pausa=pausaTxt_(),regra=regrasOk&&gap?" Entre mídias originais: "+gap+" (sorteado por original)"+(pausa?"; pausa das "+pausa:"")+".":"",ajuda={agora:"Urgência: sai em instantes, sem esperar a fila.",sequencia:"Entra no próximo horário livre da fila de "+tn+" (cada tipo tem a sua fila)."+regra,agendar:"Escolha o dia e a hora. Se já houver "+tn+" muito perto, o servidor leva para o primeiro horário livre e avisa."+(regrasOk?"":" Várias no mesmo horário saem em ordem.")}[n.quando]||"";let h='<div class="po-chips" role="group" aria-label="Quando"><button type="button" data-q="sequencia" aria-pressed="'+(n.quando==="sequencia")+'">🔁 Na sequência</button><button type="button" data-q="agendar" aria-pressed="'+(n.quando==="agendar")+'">🗓️ Dia e hora</button></div><p class="po-ajuda">'+esc(ajuda)+"</p>";return n.quando==="agendar"&&(h+=htmlPicker_(n.data,"nova"),n.tipo==="story"&&nItens>1&&(h+='<p class="po-ajuda"><label><input type="checkbox" id="po-seqag"'+(n.seqAgenda?" checked":"")+"> Soltar as "+nItens+" mídias originais em sequência a partir desse horário"+(gap?" (de "+gap+" entre eles, sorteado)":"")+". Desmarcado = tentam o mesmo horário e o servidor separa.</label></p>")),h+=(originais.partes?'<p class="po-ajuda po-partes-regra" role="status"><b>'+esc(originais.rotulo)+' · '+originais.partes+' partes.</b> A primeira parte respeita o horário escolhido. Cada próxima parte começa após a confirmação da anterior, sem o intervalo entre originais.</p>':''),h+=htmlIntervalo_(n,nItens),n.quando==="agora"?h+='<div class="po-urg-on" role="status">⚡ <b>Urgente:</b> vai sair já, sem esperar a fila. <button type="button" data-q="sequencia">Desfazer</button></div>':n.confAgora?h+='<div class="po-conf" role="alertdialog" aria-label="Confirmar postagem urgente"><b>“Agora mesmo” é só para urgência</b><p>Serve para um comunicado urgente (por exemplo, aviso de rede congestionada). Se não for urgente, use <b>Na sequência</b>: a postagem entra no próximo horário livre da fila do seu tipo. Story, Feed, Carrossel e Reels têm filas separadas, com um intervalo mínimo entre as postagens para não sobrecarregar o Instagram.</p><div class="po-conf-b"><button type="button" class="po-ok" data-a="agora-nao">🔁 Usar Na sequência</button><button type="button" data-a="agora-sim">É urgente: postar já</button></div></div>':h+='<p class="po-urg-p"><button type="button" class="po-urg" data-q="agora">⚡ Agora mesmo (só urgência)</button></p>',h}
function hmSel_(valor,k,dis){const[hh,mm]=String(valor||"00:00").split(":").map(Number),ms=[];for(let i=0;i<60;i+=5)ms.push(i);ms.indexOf(mm)===-1&&(ms.push(mm),ms.sort((a,b)=>a-b));return'<select data-rg="'+k+'H" aria-label="Hora"'+dis+">"+Array.from({length:24},(_,i)=>"<option"+(i===hh?" selected":"")+">"+zz_(i)+"</option>").join("")+'</select>:<select data-rg="'+k+'M" aria-label="Minuto"'+dis+">"+ms.map(m=>"<option"+(m===mm?" selected":"")+">"+zz_(m)+"</option>").join("")+"</select>"}
const CANAIS_REGRAS=[["story","📱 Story do Instagram"],["status","🟢 WhatsApp Status 1"],["status2","🟢 WhatsApp Status 2"],["grupo","👥 WhatsApp Grupo 1"],["feed","🖼️ Feed"],["carrossel","🗂️ Carrossel"],["reels","🎬 Reels"]];function rgLbl_(cc){return cc.gapMax>cc.gapMin?"= "+duracao_(cc.gapMin)+" a "+duracao_(cc.gapMax)+", sorteado a cada postagem":"= sempre "+duracao_(cc.gapMin)}
function htmlRegras_(){if(fila===null)return'<p class="po-ajuda">Carregando…</p>';if(!regrasOk)return'<p class="po-ajuda">O servidor ainda não tem as regras da fila (falta publicar a versão nova do Worker). Por enquanto a fila funciona como antes.</p>';const c=rgForm||(rgForm=clonarCfg_(regrasCfg)),ed=podeRegras,dis=ed?"":" disabled",cn=c.canais||{},num=(k,nome,mn,mx,pa)=>'<label class="po-rg-l" for="rg-'+k+'">'+nome+'</label><div class="po-rg-n"><input type="number" inputmode="numeric" id="rg-'+k+'" data-rg="'+k+'" min="'+mn+'" max="'+mx+'" step="'+pa+'" value="'+c[k]+'"'+dis+"></div>",cartao=([b,nome])=>{const cc=cn[b]||{gapMin:120,gapMax:300,max24h:20},salvo=regrasCfg.canais&&regrasCfg.canais[b]||cc,u=usoCanais&&usoCanais[b]!=null?usoCanais[b]:null,campo=(k,rot,mn,mx,pa)=>'<label for="rg-'+b+"-"+k+'">'+rot+'</label><input type="number" inputmode="numeric" id="rg-'+b+"-"+k+'" data-rgc="'+b+'" data-rgk="'+k+'" min="'+mn+'" max="'+mx+'" step="'+pa+'" value="'+cc[k]+'"'+dis+">";return'<fieldset class="po-rg-c" data-canal="'+b+'"><legend>'+nome+"</legend>"+'<div class="po-rg-par">'+campo("gapMin","Intervalo: de",10,7200,10)+campo("gapMax","até",10,7200,10)+"<span>segundos</span></div>"+'<p class="po-rg-lbl" id="rg-lbl-'+b+'">'+rgLbl_(cc)+"</p>"+'<div class="po-rg-par">'+campo("max24h","Máximo em 24 h",1,["story","feed","carrossel","reels"].includes(b)?50:100,1)+(u!==null?'<span class="po-rg-uso" id="rg-uso-'+b+'">Já usou '+u+" de "+salvo.max24h+" nas últimas 24 h</span>":"")+"</div></fieldset>"};return'<div class="po-rg">'+(ed?'<p class="po-ajuda" style="margin-top:0">Regras de segurança da fila. Só o gestor (Admin total) mexe aqui. Valem para todo mundo que posta e o servidor confere cada postagem.</p>':'<p class="po-ajuda" style="margin-top:0">Estas são as regras da fila, definidas pelo gestor. Você não precisa mexer: ao agendar, o servidor já respeita tudo.</p>')+'<label class="po-rg-sw"><input type="checkbox" data-rg="partesRapidas"'+(c.partesRapidas!==false?' checked':'')+dis+'> Partes do mesmo vídeo: enviar em sequência, sem intervalo</label><p class="po-ajuda">A primeira parte respeita o agendamento. As seguintes só começam depois da confirmação da anterior; limites dos canais continuam valendo.</p>'+'<label class="po-rg-sw"><input type="checkbox" data-rg="pausaAtiva"'+(c.pausaAtiva?" checked":"")+dis+'> 🌙 Pausa da madrugada (nada sai nesse período)</label><div class="po-rg-pausa"'+(c.pausaAtiva?"":' style="opacity:.5"')+"><span>De</span>"+hmSel_(c.pausaDe,"pausaDe",dis)+"<span>até</span>"+hmSel_(c.pausaAte,"pausaAte",dis)+"<small>(horário de Fortaleza)</small></div><h4>Cada canal tem o seu intervalo e o seu limite</h4><p class=\"po-ajuda\" style=\"margin-top:0\">O <b>intervalo</b> entre uma postagem e a próxima do mesmo canal é sorteado entre o menor e o maior valor (para não parecer robô); ao escolher um horário exato vale sempre o menor. O <b>máximo em 24 h</b> é contado separado em cada canal; uma postagem para “Instagram e WhatsApp” conta nos dois. Canais diferentes podem sair no mesmo horário.</p>"+CANAIS_REGRAS.map(cartao).join("")+"<h4>Teto geral</h4>"+num("max24h","Máximo de postagens no Instagram por 24 h, somando tudo (o próprio Instagram aceita no máximo 50 por API)",1,50,1)+(c.igGapMin!==void 0?num("igGapMin","Espaço mínimo entre publicações do Instagram, em minutos (vale até para “Agora mesmo”; reduz o bloqueio por excesso de ações). 0 desliga.",0,30,1):"")+'<label class="po-rg-sw"><input type="checkbox" data-rg="agoraIgnora"'+(c.agoraIgnora?" checked":"")+dis+'> ⚡ “Agora mesmo” ignora a pausa e o intervalo (urgência)</label>'+(ed?'<div class="po-acoes"><button type="button" class="po-ok" data-rga="salvar">💾 Salvar regras</button><button type="button" data-rga="padrao">↺ Voltar ao padrão</button></div>':"")+(rgReorg>0&&ed?'<div class="po-aviso">Há '+rgReorg+' postagem(ns) já agendada(s) que não seguem as regras novas.<div class="po-acoes"><button type="button" class="po-ok" data-rga="reorg">Ajustar a fila agora</button></div></div>':"")+(rgMsg?'<div class="po-aviso" role="status">'+esc(rgMsg)+"</div>":"")+"</div>"}
function rgSet_(t){if(rgForm||(rgForm=clonarCfg_(regrasCfg)),t.dataset.rgc!==void 0){const b=t.dataset.rgc,k=t.dataset.rgk;rgForm.canais=rgForm.canais||{},rgForm.canais[b]=rgForm.canais[b]||{};const v=Number(t.value);rgForm.canais[b][k]=v;const cc=rgForm.canais[b];if(k!=="max24h"){const l=$("rg-lbl-"+b);l&&(l.textContent=rgLbl_(cc.gapMax<cc.gapMin?{gapMin:cc.gapMin,gapMax:cc.gapMin}:cc)+(cc.gapMax<cc.gapMin?" (o maior valor não pode ser menor que o menor)":""))}return}const k=t.dataset.rg;if(t.type==="checkbox")return rgForm[k]=t.checked,desenhar();const ult=k.slice(-1);if(ult==="H"||ult==="M"){const base=k.slice(0,-1),[h,m]=String(rgForm[base]||"00:00").split(":");rgForm[base]=ult==="H"?zz_(t.value)+":"+(m||"00"):(h||"00")+":"+zz_(t.value);return}rgForm[k]=Number(t.value)}
async function rgClique_(d){if(d.rga==="salvar"){const r=await ig("/post/config","POST",{config:rgForm});if(!r||!r.ok)return rgMsg=erroTxt(r),desenhar();regrasCfg=r.config,rgForm=clonarCfg_(r.config),rgMsg="Regras salvas. Valem para tudo que for agendado daqui para frente.";const s=await ig("/post/reorganizar","POST",{simular:!0});return rgReorg=s&&s.ok?s.mudaram:0,desenhar()}if(d.rga==="padrao"){const r=await ig("/post/config");return r&&r.ok&&r.padrao&&(rgForm=clonarCfg_(r.padrao),rgMsg="Voltou ao padrão. Toque em Salvar regras para valer."),desenhar()}if(d.rga==="reorg"){if(!confirm("Ajustar "+rgReorg+" postagem(ns) já agendada(s) às regras novas?"))return;const r=await ig("/post/reorganizar","POST",{});return rgMsg=r&&r.ok?r.mudaram+" postagem(ns) reagendada(s) pelas regras novas.":erroTxt(r),rgReorg=0,await carregarFila(!0),desenhar()}}
/* ===== v7.48.3: cada canal é uma "perna" da postagem. "ambos" (Instagram + WhatsApp Status 1) aparece nos dois grupos,
   cada um com o seu estado; o WhatsApp tem estado próprio (x.zap) e não segura o Instagram. ===== */
function zapEst_(x){if(x&&x.zap&&x.zap.estado!=null)return String(x.zap.estado);if(x&&x.aguardaZap)return x.status==="erro"?"antigo":"aguardando";return""}
function gruposDe_(x){return x&&x.canal==="ambos"?[x.tipo,"status"]:[grupoFila_(x)]}
function pernaDe_(x,g){return x&&x.canal==="ambos"?(g==="status"?"zap":"ig"):""}
// Estado de UMA perna: {status, aguarda (consulta à Wafly em curso ou envio antigo), semConf ("Publicado sem confirmação")}
function stPerna_(x,g){
  const p=pernaDe_(x,g),e=zapEst_(x);
  if(p==="zap"){
    if(e==="aguardando")return{status:"processando",aguarda:!0};
    if(e==="antigo")return{status:"erro",aguarda:!0,antigo:!0};
    if(e==="erro")return{status:"erro"};
    if(e==="sem_confirmacao")return{status:"publicado",semConf:!0};
    if(e==="confirmado")return{status:"publicado"};
    if(e==="repostado")return{status:"cancelado",repostado:!0};
    if(e==="dispensado")return{status:"cancelado"};
    return{status:x.status};
  }
  if(p==="ig")return{status:x.status,antigo:e==="antigo",pausaIg:!!x.esperaIg&&x.status!=="erro"};
  return{status:x.status,aguarda:!!x.aguardaZap&&(x.status==="processando"||x.status==="erro"),antigo:e==="antigo",semConf:x.status==="publicado"&&e==="sem_confirmacao",pausaIg:!!x.esperaIg&&x.status!=="erro"};
}
const ATIVOS_FILA_=["agendado","processando","erro","manual_pendente","convertendo","transcodificando"];
function pernaAtiva_(x,g){return ATIVOS_FILA_.includes(stPerna_(x,g).status)}
function pernaFeita_(x,g){const s=stPerna_(x,g).status;return s==="publicado"||s==="manual_feito"}
// "ambos" com o Instagram publicado e o WhatsApp ainda pendente/com erro continua na Fila (só a perna do WhatsApp)
function zapPendentePub_(x){return x&&x.canal==="ambos"&&x.status==="publicado"&&["aguardando","erro"].includes(zapEst_(x))}
function nomeTipo_(x){return NOME_TIPO[x.tipo]||x.tipo}
function seloSemConf_(){return'<span class="po-semconf">'+icoFila_("man",14)+'<span>Publicado sem confirmação</span></span>'}
function jaRepostado_(x){return(fila||[]).some(q=>q.repostadoDe===x.id)}
/** Repostar no próximo horário livre do mesmo canal. No "ambos", só a perna que não saiu (texto do botão diz o que acontece). */
function acaoRepostar_(x,g){
  if(!x||x.grupoMidiaIncompativel||jaRepostado_(x))return null;
  const p=pernaDe_(x,g),e=zapEst_(x),zapRuim=["erro","sem_confirmacao","antigo",""].includes(e),igRuim=x.status==="erro",t=nomeTipo_(x);
  // v7.56: na série do "ambos", se o WhatsApp saiu e só o Instagram falhou, dá para repostar só o Story (cópia avulsa)
  if(x.serie)return p==="ig"&&igRuim&&["confirmado","sem_confirmacao"].includes(e)?{perna:"instagram",rotulo:"Repostar só o "+t}:null;
  if(p==="zap"){if(!["erro","sem_confirmacao","antigo"].includes(e)&&!(igRuim&&!e))return null;return igRuim?{perna:"ambos",rotulo:"Repostar "+t+" e WhatsApp"}:{perna:"whatsapp",rotulo:e==="sem_confirmacao"?"Não saiu? Repostar só o WhatsApp":"Repostar só o WhatsApp"}}
  if(p==="ig"){if(!igRuim)return null;return zapRuim?{perna:"ambos",rotulo:"Repostar "+t+" e WhatsApp"}:{perna:"instagram",rotulo:"Repostar só o "+t}}
  if(igRuim)return{perna:"",rotulo:"Repostar com novo ID"};
  if(x.status==="publicado"&&(e==="sem_confirmacao"))return{perna:"",rotulo:"Não saiu? Repostar"};
  return null;
}
function nomePerna_(x,g){return pernaDe_(x,g)==="zap"?"WhatsApp Status 1":pernaDe_(x,g)==="ig"?nomeTipo_(x)+" (Instagram)":nomeGrupo_(g||grupoFila_(x))}
function txtPerna_(x,g){
  const st=stPerna_(x,g);
  if(st.semConf)return"Publicado sem confirmação";
  if(st.pausaIg)return"Aguardando pausa do Instagram";
  if(pernaDe_(x,g)==="ig"&&st.status==="erro"&&["confirmado","sem_confirmacao"].includes(zapEst_(x)))return"Instagram não saiu";
  if(st.aguarda&&st.status==="processando")return"Aguardando confirmação da Wafly";
  if(st.antigo&&pernaDe_(x,g)==="ig")return"Não saiu (esperava o WhatsApp)";
  if(st.antigo)return"Sem confirmação (envio antigo)";
  if(st.repostado)return"Repostado";
  if(pernaDe_(x,g)==="zap"&&st.status==="erro")return"WhatsApp não saiu";
  return String(ST_TXT[st.status]||st.status).replace(/^[^\p{L}\d]+/u,"");
}
function erroPerna_(x,g){
  const p=pernaDe_(x,g),st=stPerna_(x,g),e=zapEst_(x);
  if(p==="zap")return st.status==="erro"?(x.zap&&x.zap.erro)||(st.antigo?x.erro:"")||"":"";
  if(p==="ig"&&st.antigo)return"O "+nomeTipo_(x)+" do Instagram não saiu porque esperava a confirmação do WhatsApp (regra antiga). Nada é publicado fora da vez: use “Repostar” para o próximo horário livre.";
  if(x.atencao&&p!=="zap")return x.atencao;
  if(st.pausaIg)return"";
  if(p==="ig"&&st.status==="erro"&&["confirmado","sem_confirmacao"].includes(e))return"Instagram não saiu (o WhatsApp saiu normalmente)"+(/too many|blocked|rate.?limit|limit|try again|limite|esperar/i.test(x.erro||"")?": o Instagram bloqueou por excesso de ações":"")+". Toque em “Repostar só o "+nomeTipo_(x)+"”; nada mais ficou esperando por ele.";
  return x.erro&&st.status!=="publicado"?x.erro:"";
}
function progressoFila_(x,g){
  if(x.esperaIg&&pernaDe_(x,g)!=="zap"&&x.status!=="erro"){const e=x.esperaIg;return'<p class="po-meta po-progresso"><span class="po-espera-ig">'+esc(e.previsto?"Sai por volta de "+hmPo_(e.previsto):"Sai quando o Instagram voltar")+"</span> "+esc("Motivo: "+e.motivo+". Não é erro; o WhatsApp não é repetido.")+"</p>";}
  if(x.espera?.motivo==='limite24h'){const nomes={story:"Story",status:"Status 1",status2:"Status 2",grupo:"Grupo clientes",feed:"Feed",reels:"Reels",carrossel:"Carrossel",instagram:"Instagram total"};return '<p class="po-meta po-progresso">'+esc("Aguardando limite de 24 h: "+x.espera.limites.map(l=>(nomes[l.canal]||l.canal)+" "+l.usadas+"/"+l.limite).join(" · ")+(x.espera.retomaEm?". Próxima vaga: "+new Date(x.espera.retomaEm).toLocaleString("pt-BR"):""))+"</p>";}
  const st=stPerna_(x,g||grupoFila_(x)),hm=v=>TKPadrao.dataHora(v,"hora");
  if(pernaDe_(x,g)==="zap"){
    if(!(st.aguarda&&st.status==="processando"))return"";
    const lim=x.zap&&x.zap.limiteEm,ult=x.zap&&x.zap.consultadoEm;
    return'<p class="po-meta po-progresso">'+esc("Aguardando a Wafly confirmar o Status (o Instagram não espera)"+(ult?" · última consulta "+hm(ult):"")+(lim?" · até "+hm(lim)+"; depois fica “Publicado sem confirmação”":""))+"</p>";
  }
  if(!x.progresso||!x.progresso.fase)return st.aguarda&&st.status==="processando"?'<p class="po-meta po-progresso">⏳ Aguardando confirmação do WhatsApp. O sistema consulta sozinho, sem reenviar.</p>':"";
  const p=x.progresso,partes=[],desde=Date.parse(p.desde||"");
  const nomes={fila:"Na fila",processando:"Processando no destino",confirmacao:"Aguardando confirmação do WhatsApp (consulta a cada minuto, sem reenviar)",confirmado:"Publicação confirmada",falha:"Falha na publicação — confira o motivo abaixo",manual:"Aguardando postagem manual"};
  if(p.fase==="falha"&&st.antigo)return"";
  partes.push(nomes[p.fase]||"");
  if(Number.isFinite(desde)&&["processando","confirmacao"].includes(p.fase))partes.push("há "+duracao_(Math.max(0,(Date.now()-desde)/1000)));
  if(p.proximaConsultaEm)partes.push("Próxima consulta prevista: "+hm(p.proximaConsultaEm));
  if(p.limiteEm)partes.push("Limite da confirmação automática: "+hm(p.limiteEm)+" (10 min). Depois, fica “Publicado sem confirmação” e a fila segue na ordem.");
  return'<p class="po-meta po-progresso">'+esc(partes.filter(Boolean).join(" · "))+"</p>";
}
// Ações de uma perna. `normais` = ações de agenda (só na Fila/Por canal); as de erro aparecem só quando aquele destino precisa.
function acoesPerna_(x,g,novo,ids,normais){
  const p=pernaDe_(x,g),st=stPerna_(x,g),s=st.status,amb=x.canal==="ambos",bloqueada=!!x.grupoMidiaIncompativel,agend=s==="agendado",
    suf=amb?" ("+nomeTipo_(x)+" + Status 1)":"",i=ids.indexOf(x.id),zapProprio=!amb&&["erro","antigo"].includes(zapEst_(x));
  let h="";
  if(normais&&novo&&agend&&!x.serie&&!amb)h+='<button type="button" data-a="subir" data-id="'+x.id+'" aria-label="Subir na fila"'+(i<=0?" disabled":"")+'>▲</button><button type="button" data-a="descer" data-id="'+x.id+'" aria-label="Descer na fila"'+(i<0||i>=ids.length-1?" disabled":"")+">▼</button>";
  if(normais&&novo&&!x.serie&&p!=="zap"&&(agend||(s==="erro"&&!zapProprio&&!st.antigo))&&!x.grupoEnvioIncerto&&!bloqueada)h+='<button type="button" data-a="hora" data-id="'+x.id+'">🕐 Horário'+suf+'</button><button type="button" data-a="proximo" data-id="'+x.id+'">⏭ Próximo livre'+suf+"</button>";
  if(st.aguarda&&(s==="processando"||s==="erro")&&(p!=="ig"))h+='<button type="button" class="po-ok" data-a="consultar" data-id="'+x.id+'">Consultar resultado</button>';
  const rp=acaoRepostar_(x,g);
  if(rp)h+='<button type="button" class="po-ok" data-a="repostar" data-id="'+x.id+'" data-perna="'+rp.perna+'">'+esc(rp.rotulo)+"</button>";
  if(p!=="zap"&&!st.aguarda&&!st.antigo&&!zapProprio&&!x.grupoEnvioIncerto&&!bloqueada&&!(x.serie&&rp)&&((normais&&agend&&!x.serie)||s==="erro"))h+='<button type="button"'+(s==="erro"?"":' class="po-ok"')+' data-a="agora" data-id="'+x.id+'">'+(s==="erro"?"Postar agora mesmo assim":novo?"⚡ Postar agora (urgente)":"Postar agora")+suf+"</button>";
  if(normais&&agend||s==="erro"){
    if(p==="zap"&&s==="erro"){if(x.status==="publicado")h+='<button type="button" class="po-ruim" data-a="cancelar" data-id="'+x.id+'">Descartar aviso do WhatsApp</button>'}
    else if(p!=="zap"||normais)h+='<button type="button" class="po-ruim" data-a="cancelar" data-id="'+x.id+'">'+(x.serie?"Cancelar partes pendentes":s==="erro"?"Descartar"+(amb&&pernaAtiva_(x,"status")?" ("+nomeTipo_(x)+" e WhatsApp)":""):"Cancelar"+suf)+"</button>";
  }
  if(x.permalink&&p!=="zap")h+='<a href="'+esc(x.permalink)+'" target="_blank" rel="noopener">Ver no Instagram</a>';
  return h;
}
function itemFila_(x,novo,ids,g){
  g=g||grupoFila_(x);
  const p=pernaDe_(x,g),st=stPerna_(x,g),s=st.status,agend=s==="agendado",amb=x.canal==="ambos",outra=amb?(p==="zap"?x.tipo:"status"):"",
    cls=s==="erro"?"erro":s==="publicado"||s==="manual_feito"?"ok":"",err=erroPerna_(x,g),feita=s==="publicado"||s==="manual_feito";
  const meta=nomePerna_(x,g)+((x.midias||[]).length>1?" · "+x.midias.length+" mídias":"")+" · "+(x.serie?.ordem>1&&!feita?"Após a confirmação da parte anterior":feita&&x.publicadoEm?quando_({agendadoEm:x.publicadoEm}):quando_(x))+(x.serie?" · Parte "+x.serie.ordem+"/"+x.serie.total:"")+(x.criadoPor?" · por "+x.criadoPor:"")+(amb?" · também em "+nomePerna_(x,outra)+": "+(t=>t.charAt(0).toLowerCase()+t.slice(1))(txtPerna_(x,outra)):"");
  return'<div class="po-item'+(novo&&filSel_.has(x.id)&&p!=="zap"?" po-sel-on":"")+'" data-id="'+x.id+'"'+(p?' data-perna="'+p+'"':"")+">"+(novo&&p!=="zap"&&(agend||s==="erro")?selBox_(x):"")+thumbs(x)
    +'<div class="po-st '+cls+'">'+(st.semConf?seloSemConf_():esc((st.aguarda&&s==="processando"?"⏳ ":s==="erro"?"⚠ ":feita?"✅ ":"")+txtPerna_(x,g)))+"</div>"
    +'<p class="po-meta">'+esc(meta)+"</p>"+progressoFila_(x,g)+(x.legenda?'<p class="po-leg">'+esc(x.legenda)+"</p>":"")+(err?'<div class="po-erro">'+esc(err)+"</div>":"")
    +'<div class="po-acoes">'+acoesPerna_(x,g,novo,ids,!0)+"</div>"
    +(edHora&&edHora.id===x.id&&p!=="zap"?'<div class="po-pk-edit"><b>Novo horário</b>'+htmlPicker_(edHora.data,"fila")+'<div class="po-acoes"><button type="button" class="po-ok" data-a="hora-ok" data-id="'+x.id+'">✔ Salvar horário</button><button type="button" data-a="hora-x" data-id="'+x.id+'">Voltar</button></div></div>':"")+"</div>";
}

/* ===== Fila v2 (25/10/2026): cada destino é um menu dobrável (nome, quantidade e próximo horário), filtros por dia/horário
   e seleção para editar vários de uma vez (data, próximo livre, postar agora, cancelar). ===== */
const FILA_ORDEM_=["story","grupo","status","status2","feed","carrossel","reels"];
let filAb_=null,filSel_=new Set(),filF_={p:"todos",de:"",ate:"",h1:"",h2:"",mais:!1},filLote_=null,filOcup_=!1;
function filAbertos_(){if(filAb_)return filAb_;filAb_=new Set;try{JSON.parse(localStorage.getItem("tk_po_fila_abertos")||"[]").forEach(k=>filAb_.add(String(k)))}catch(e){}return filAb_}
function filSalvarAb_(){try{localStorage.setItem("tk_po_fila_abertos",JSON.stringify(Array.from(filAbertos_())))}catch(e){}}
function filDia_(d,n){const r=new Date(d);r.setHours(0,0,0,0);r.setDate(r.getDate()+(n||0));return r}
function filAtivo_(){const f=filF_;return f.p!=="todos"||!!(f.de||f.ate||f.h1||f.h2)}
function filPassa_(x){
  if(!filAtivo_())return!0;
  const f=filF_,d=x.agendadoEm?new Date(x.agendadoEm):null;
  if(!d||isNaN(d))return!1;
  const dia=filDia_(d,0),hj=filDia_(new Date,0);let de=null,ate=null;
  if(f.p==="hoje")de=ate=hj;else if(f.p==="amanha")de=ate=filDia_(hj,1);else if(f.p==="7d"){de=hj;ate=filDia_(hj,6)}
  if(f.de){const t=new Date(f.de+"T00:00:00");if(!isNaN(t))de=t}
  if(f.ate){const t=new Date(f.ate+"T00:00:00");if(!isNaN(t))ate=t}
  if(de&&dia<de)return!1;if(ate&&dia>ate)return!1;
  if(f.h1||f.h2){const m=d.getHours()*60+d.getMinutes(),a=f.h1?minDe_(f.h1):0,b=f.h2?minDe_(f.h2):1439;if(a<=b?(m<a||m>b):(m<a&&m>b))return!1}
  return!0;
}
function filHoraCurta_(v){
  const d=v?new Date(v):null;if(!d||isNaN(d))return"";
  const hm=zz_(d.getHours())+":"+zz_(d.getMinutes()),hj=filDia_(new Date,0),dia=filDia_(d,0),dif=Math.round((dia-hj)/864e5);
  return dif<=0?hm:dif===1?"amanhã "+hm:zz_(d.getDate())+"/"+zz_(d.getMonth()+1)+" "+hm;
}
function filSelecionavel_(x){return x&&['agendado','erro'].includes(x.status)&&(!x.serie||x.serie.ordem===1&&(fila||[]).filter(p=>p.serie?.id===x.serie.id).every(p=>['agendado','erro'].includes(p.status)&&!p.aguardaZap&&!p.grupoEnvioIncerto));}
function selBox_(x){if(!filSelecionavel_(x))return '';return'<label class="po-sel"><input type="checkbox" data-filsel="'+x.id+'"'+(filSel_.has(x.id)?" checked":"")+' aria-label="Selecionar esta postagem"><span>Selecionar</span></label>'}
function filChaveMidia_(x){const m=(x.midias||[])[0];return m&&m.url?String(m.url):""}
function htmlFiltrosFila_(total,vistas){
  const f=filF_,chip=(k,t)=>'<button type="button" data-filp="'+k+'" aria-pressed="'+(f.p===k&&!f.de&&!f.ate)+'">'+t+"</button>";
  let h='<div class="po-fil" role="group" aria-label="Filtrar a fila"><div class="po-chips">'+chip("todos","Todos")+chip("hoje","Hoje")+chip("amanha","Amanhã")+chip("7d","7 dias")+'<button type="button" data-filp="mais" aria-expanded="'+!!f.mais+'" aria-controls="po-fil-mais">⏱ Dia e hora'+(f.de||f.ate||f.h1||f.h2?" •":"")+"</button></div>";
  if(f.mais)h+='<div class="po-fil-mais" id="po-fil-mais"><label>De<input type="date" data-filf="de" value="'+esc(f.de)+'"></label><label>Até<input type="date" data-filf="ate" value="'+esc(f.ate)+'"></label><label>Das<input type="time" data-filf="h1" value="'+esc(f.h1)+'"></label><label>Às<input type="time" data-filf="h2" value="'+esc(f.h2)+'"></label></div>';
  h+="</div>";
  if(filAtivo_())h+='<p class="po-ajuda po-fil-res" role="status">Mostrando '+vistas+" de "+total+' <button type="button" class="po-oc" data-filp="limpar">Limpar filtros</button></p>';
  return h;
}
function htmlLoteFila_(todas){
  const ids=Array.from(filSel_).filter(id=>todas.some(x=>x.id===id));
  if(!ids.length)return"";
  const porMidia=filaModo_()==='midia',n=porMidia?new Set(ids.map(id=>chaveMidiaFila_((fila||[]).find(x=>x.id===id)))).size:ids.length,dis=filOcup_?" disabled":"";
  let h='<div class="po-lote'+(filLote_?.modo==="hora"?" po-lote-edit":"")+'" role="region" aria-label="Ações para as postagens selecionadas"><div class="po-lote-t"><b>'+n+(n>1?" selecionadas":" selecionada")+'</b><button type="button" class="po-oc" data-filb="limpar"'+dis+">Limpar seleção</button></div>";
  if(filLote_&&filLote_.modo==="hora")h+='<div class="po-pk-edit"><b>Início para as '+n+"</b>"+htmlPicker_(filLote_.data,"filalote")+'<div class="po-acoes"><button type="button" class="po-ok" data-filb="hora-ok"'+dis+">✔ Aplicar às "+n+'</button><button type="button" data-filb="hora-x"'+dis+">Voltar</button></div></div>";
  else if(porMidia)h+='<div class="po-acoes"><button type="button" class="po-ok" data-filb="hora"'+dis+'>Horário da seleção</button><button type="button" data-filb="agora"'+dis+'>Postar seleção agora</button><button type="button" class="po-ruim" data-filb="cancelar"'+dis+'>Cancelar seleção</button></div><p class="po-ajuda">Horário mantém os intervalos. Agora segue por confirmação, afastando a fila. Cancelar tira as mídias marcadas de todos os destinos.</p>';
  else h+='<div class="po-acoes"><button type="button" class="po-ok" data-filb="hora"'+dis+'>🕐 Data/hora</button><button type="button" data-filb="proximo" title="Próximo horário livre" aria-label="Próximo horário livre"'+dis+'>⏭ Próximo</button><button type="button" data-filb="agora" title="Postar agora (urgente)" aria-label="Postar agora (urgente)"'+dis+'>⚡ Agora</button><button type="button" data-filb="igual"'+dis+'>🖼️ Mesma mídia</button><button type="button" class="po-ruim" data-filb="cancelar"'+dis+">Cancelar</button></div>";
  return h+"</div>";
}
function htmlFilaGrupos_(l,hist){
  // v7.48.3: um grupo por canal. "ambos" entra no grupo do Instagram (Story…) e no WhatsApp Status 1, cada um com o estado da sua perna.
  const abertos=filAbertos_(),passa=hist?histPassa_:filPassa_,pre=hist?"h:":"";
  if(!hist){const todas=l.filter(filSelecionavel_);Array.from(filSel_).forEach(id=>{if(!todas.some(x=>x.id===id))filSel_.delete(id)});}
  const vis=l.filter(passa),mapa={};
  vis.forEach(x=>gruposDe_(x).forEach(g=>{if(hist?pernaFeita_(x,g):pernaAtiva_(x,g))(mapa[g]=mapa[g]||[]).push(x)}));
  const chaves=Object.keys(mapa).sort((a,b)=>FILA_ORDEM_.indexOf(a)-FILA_ORDEM_.indexOf(b));
  let h=hist?htmlFiltrosHist_(l.length,vis.length):htmlFiltrosFila_(l.length,vis.length);
  if(!chaves.length)return h+'<p class="po-ajuda">'+(hist?"Nada publicado com esses filtros.":"Nada na fila com esses filtros.")+"</p>"+(hist?"":htmlLoteFila_(l));
  chaves.forEach(g=>{
    const it=mapa[g].slice().sort((a,b)=>hist?String(b.publicadoEm||"").localeCompare(String(a.publicadoEm||"")):String(a.agendadoEm).localeCompare(String(b.agendadoEm))),k=pre+g,aberto=abertos.has(k),
      agend=it.filter(x=>stPerna_(x,g).status==="agendado"&&x.agendadoEm),prox=!hist&&agend.length?filHoraCurta_(agend[0].agendadoEm):"",
      erros=hist?0:it.filter(x=>stPerna_(x,g).status==="erro").length,semc=it.filter(x=>stPerna_(x,g).semConf).length,
      sels=hist?0:it.filter(x=>pernaDe_(x,g)!=="zap"&&filSel_.has(x.id)).length,
      nome=nomeGrupo_(g),rot=nome+", "+it.length+(it.length>1?" postagens":" postagem")+(prox?", próxima "+prox:"")+(erros?", "+erros+" com problema":"")+(semc?", "+semc+" sem confirmação":"");
    h+='<section class="po-fg" data-fg-sec="'+g+'"><h4 class="po-grupo po-fg-tit"><button type="button" class="po-fg-h" data-fg="'+k+'" aria-expanded="'+aberto+'" aria-controls="po-fg-'+pre.replace(":","-")+g+'" aria-label="'+esc(rot)+'"><span class="po-fg-n">'+esc(nome)+'</span><span class="po-fg-c" aria-hidden="true">'+it.length+"</span>"+(erros?'<span class="po-fg-e" aria-hidden="true">⚠ '+erros+"</span>":"")+(semc?'<span class="po-fg-sc" aria-hidden="true">'+icoFila_("man",12)+" "+semc+"</span>":"")+(sels?'<span class="po-fg-s2" aria-hidden="true">✓ '+sels+"</span>":"")+(prox?'<span class="po-fg-p" aria-hidden="true">próx. '+esc(prox)+"</span>":"")+'<span class="po-fg-seta" aria-hidden="true">▾</span></button></h4>';
    if(aberto){
      const ids=it.filter(x=>x.status==="agendado"&&x.canal!=="ambos").map(x=>x.id),pode=hist?[]:it.filter(x=>pernaDe_(x,g)!=="zap"&&filSelecionavel_(x)),todos=pode.length&&pode.every(x=>filSel_.has(x.id));
      h+='<div class="po-fg-b" id="po-fg-'+pre.replace(":","-")+g+'">'+(!hist&&gapTxt_(g)?'<p class="po-ajuda">Intervalo: '+esc(gapTxt_(g))+" entre uma e outra.</p>":"")+(pode.length?'<button type="button" class="po-oc" data-fgsel="'+g+'">'+(todos?"☐ Desmarcar":"☑ Marcar")+" "+(pode.length>1?"as "+pode.length:"a postagem")+"</button>":"")+it.map(x=>itemFila_(x,!hist,ids,g)).join("")+"</div>";
    }
    h+="</section>";
  });
  return h+(hist?"":htmlLoteFila_(l));
}
function filRedesenhar_(foco){
  desenhar();
  if(foco){const e=document.querySelector(foco);if(e){e.focus();try{if(e.setSelectionRange&&e.type!=="date"&&e.type!=="time"){const n=e.value.length;e.setSelectionRange(n,n)}}catch(x){}}}
}
function filAlvos_(){return Array.from(filSel_).map(id=>(fila||[]).find(x=>x.id===id)).filter(filSelecionavel_)}
function filResumo_(ok,ajust,pulou,falhas,primeiroErro,verbo){
  const p=[];
  if(ok)p.push(verbo+" "+ok+(ok>1?" postagens":" postagem")+(ajust?" ("+ajust+" ajustada"+(ajust>1?"s":"")+" pelas regras da fila)":"")+".");
  if(pulou)p.push(pulou+(pulou>1?" ficaram de fora":" ficou de fora")+" por já estarem em verificação ou com mídia incompatível.");
  if(falhas)p.push(falhas+(falhas>1?" não deram certo":" não deu certo")+(primeiroErro?": "+primeiroErro:"."));
  return p.join(" ")||"Nada foi alterado.";
}
async function filLoteExecutar_(modo){
  if(filOcup_)return;
  const alvos=filAlvos_();
  if(!alvos.length){filSel_.clear();return filRedesenhar_()}
  const bloqueado=x=>!!(x.grupoMidiaIncompativel||x.grupoEnvioIncerto);
  if(modo==="cancelar"){const nm=filaModo_()==="midia"?new Set(alvos.map(filChaveMidia_).filter(Boolean)).size:0;if(!confirm("Cancelar "+(nm?nm+(nm>1?" mídias":" mídia")+" em todos os destinos ("+alvos.length+")":alvos.length+(alvos.length>1?" postagens":" postagem"))+" e tirar da fila? Isso não apaga algo que já possa ter sido publicado."))return;return cancelarIds_(alvos.map(x=>x.id))}
  let quando=null;
  if(modo==="hora"){
    const t=new Date(filLote_&&filLote_.data);
    if(isNaN(t)||t.getTime()<Date.now()+6e4)return msg("Escolha um horário daqui a pelo menos 1 minuto.",!0);
    quando=t.toISOString();
  }
  if(modo==='hora'||modo==='agora'&&filaModo_()==='midia'){
    if(modo==='agora'&&!confirm('Postar estas mídias agora, uma após a confirmação da anterior? A fila seguinte será afastada.'))return;
    if(alvos.some(bloqueado))return msg('Há destino em verificação na seleção. Nenhum horário foi alterado.',true);
    filOcup_=true;filRedesenhar_();let r;try{r=await ig('/post/reagendar-lote','POST',{ids:alvos.map(x=>x.id),quando,agora:modo==='agora'});}catch(e){r={ok:false};}finally{filOcup_=false;}
    if(r?.ok){filSel_.clear();filLote_=null;aviso=modo==='agora'?'Seleção priorizada. A próxima mídia aguarda a confirmação da anterior; a fila seguinte será afastada.':r.midias+' mídia'+(r.midias>1?'s':'')+' reagendada'+(r.midias>1?'s':'')+' a partir de '+txtHora_(r.quando)+'. Intervalos mantidos; '+r.deslocadas+' mídia'+(r.deslocadas===1?'':'s')+' da fila afastada'+(r.deslocadas===1?'':'s')+'.';avisoErro=false;}else{aviso=erroTxt(r);avisoErro=true;}
    await carregarFila();return;
  }
  if(modo==="agora"&&regrasOk&&!confirm("Postar agora é só para urgência. Se não for urgente, use “Próximo livre”. Postar agora "+alvos.length+(alvos.length>1?" postagens":" postagem")+"?"))return;
  if(modo==="cancelar"&&!confirm("Encerrar "+alvos.length+(alvos.length>1?" postagens":" postagem")+" e tirá-"+(alvos.length>1?"las":"la")+" da fila? Isso não apaga algo que já possa ter sido publicado."))return;
  filOcup_=!0;filRedesenhar_();
  let ok=0,ajust=0,pulou=0,falhas=0,primeiroErro="";const feitos=[];
  for(const x of alvos){
    if(modo!=="cancelar"&&bloqueado(x)){pulou++;continue}
    let r;
    try{
      r=modo==="hora"?await ig("/post/reagendar","POST",{id:x.id,quando}):modo==="proximo"?await ig("/post/proximo","POST",{id:x.id}):modo==="agora"?(x.canal==="grupo"&&x.status==="erro"&&String(x.erro||"").includes("H.265/HEVC")?await ig("/post/converter-grupo","POST",{id:x.id}):await ig("/post/reagendar","POST",{id:x.id,quando:"agora"})):await ig("/post/cancelar","POST",{id:x.id});
    }catch(e){r={ok:!1}}
    if(r&&r.ok){ok++;feitos.push(x.id);if(r.ajustado)ajust++}else{falhas++;if(!primeiroErro)primeiroErro=erroTxt(r)}
  }
  filOcup_=!1;
  feitos.forEach(id=>filSel_.delete(id));filLote_=null;
  const verbo=modo==="hora"?"Horário atualizado em":modo==="proximo"?"Passaram para o próximo horário livre:":modo==="agora"?"Mandei publicar":"Cancelei";
  aviso=filResumo_(ok,ajust,pulou,falhas,primeiroErro,verbo);avisoErro=!ok&&(falhas>0||pulou>0);
  await carregarFila();
}
async function filCliqueBarra_(a){
  if(filOcup_)return;
  if(a==="limpar"){filSel_.clear();filLote_=null;return filRedesenhar_()}
  if(a==="hora"){const alvos=filAlvos_(),fut=alvos.map(x=>x.agendadoEm?new Date(x.agendadoEm):null).filter(d=>d&&!isNaN(d)&&d.getTime()>Date.now()+6e4).sort((p,q)=>p-q);filLote_={modo:"hora",data:fut.length?fmtLocal_(fut[0]):dataLocalPadrao()};return filRedesenhar_()}
  if(a==="hora-x"){filLote_=null;return filRedesenhar_()}
  if(a==="igual"){
    const chaves=new Set(filAlvos_().map(filChaveMidia_).filter(Boolean));let mais=0;
    (fila||[]).forEach(x=>{if(filSelecionavel_(x)&&!filSel_.has(x.id)&&chaves.has(filChaveMidia_(x))){filSel_.add(x.id);mais++}});
    aviso=mais?"Marquei mais "+mais+(mais>1?" postagens":" postagem")+" com a mesma mídia.":"Não há outras postagens com a mesma mídia.";avisoErro=!1;return filRedesenhar_();
  }
  return filLoteExecutar_(a==="hora-ok"?"hora":a);
}
function filCliqueFiltro_(k){
  const f=filF_;
  if(k==="mais"){f.mais=!f.mais;return filRedesenhar_('[data-filp="mais"]')}
  if(k==="limpar"){filF_={p:"todos",de:"",ate:"",h1:"",h2:"",mais:f.mais};return filRedesenhar_()}
  f.p=k;f.de="";f.ate="";return filRedesenhar_('[data-filp="'+k+'"]');
}
function filEntrada_(t){
  if(t.dataset.filmidia!==undefined){const ids=filaMidiaSelecao_.get(t.dataset.filmidia)||[];ids.forEach(id=>t.checked?filSel_.add(id):filSel_.delete(id));if(!filSel_.size)filLote_=null;return filRedesenhar_('[data-filmidia="'+t.dataset.filmidia+'"]');}
  if(t.dataset.filsel!==void 0){const id=Number(t.dataset.filsel);t.checked?filSel_.add(id):filSel_.delete(id);if(!filSel_.size)filLote_=null;return filRedesenhar_('[data-filsel="'+id+'"]')}
  const k=t.dataset.filf;
  if(k){filF_[k]=t.value;if(k==="de"||k==="ate")filF_.p="custom";return filRedesenhar_('[data-filf="'+k+'"]')}
}
const filaDetalhesAbertos_=new Set();
function filaModoKey_(){return 'tk_po_fila_visual_v1:'+(sessao()?.whatsapp||'local');}
function filaModo_(){try{return localStorage.getItem(filaModoKey_())==='canal'?'canal':'midia';}catch(_){return 'midia';}}
function htmlModoFila_(){const modo=filaModo_();return '<div class="po-chips po-fila-modos" role="group" aria-label="Visualização da fila"><button type="button" data-fila-modo="midia" aria-pressed="'+(modo==='midia')+'">Por mídia</button><button type="button" data-fila-modo="canal" aria-pressed="'+(modo==='canal')+'">Por canal</button></div>';}
function chaveMidiaFila_(x){
  if(x.origemMidia)return 'origem:'+x.origemMidia;
  let url=(x.midias||[]).map(m=>m.url).join('|');
  if(x.serie){const partes=(fila||[]).filter(p=>p.serie?.id===x.serie.id).sort((a,b)=>a.serie.ordem-b.serie.ordem);url=(partes[0]?.midias||x.midias||[]).map(m=>m.url).join('|');}
  return 'legado:'+x.tipo+':'+(x.grupo||'')+':'+String(x.criadoEm||'').slice(0,16)+':'+(url||'item:'+x.id);
}
// Fila → Por mídia (v7.48.2): cada original vira um card recolhido. O card já mostra o essencial
// (miniatura, tipo/partes, ordem, próximo horário, destinos com estado em texto, autoria) e abre sob toque/teclado.
// Aberto/fechado fica em memória pela chave do original: a atualização da fila (polling) e a troca
// Por mídia ↔ Por canal redesenham sem fechar nada sozinho.
const filaMidiaAbertas_=new Set(),posterFalhou_=new Set();
function idMidiaFila_(chave){let h=5381;for(let i=0;i<chave.length;i++)h=((h<<5)+h+chave.charCodeAt(i))>>>0;return 'mg'+h.toString(36);}
const CANAL_CURTO_={story:"Story",feed:"Feed",reels:"Reels",carrossel:"Carrossel",status:"Status 1",status2:"Status 2",grupo:"Grupo 1"};
const ICO_FILA_={ag:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',env:'<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/>',ok:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',erro:'<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2h.01"/>',man:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5M12 15.8h.01"/>',proc:'<path d="M20 12a8 8 0 1 1-8-8"/><path d="M12 8v4h3"/>',canc:'<path d="M7 7l10 10M17 7 7 17"/>',foto:'<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m5 18 5-5 3 3 2-2 4 4"/>',video:'<rect x="3.5" y="6" width="12" height="12" rx="2"/><path d="m15.5 10.5 5-3v9l-5-3"/>',play:'<path d="M9 7v10l8-5z" fill="currentColor" stroke="none"/>'};
function icoFila_(k,t){t=t||14;return '<svg class="po-ico" viewBox="0 0 24 24" width="'+t+'" height="'+t+'" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+ICO_FILA_[k]+'</svg>';}
function processandoFila_(x){return x&&(x.status==="convertendo"||x.status==="transcodificando");}
function posterFila_(m){const u=String(m&&m.url||"");return m&&(m.poster||m.capa)||(/\.(mp4|webm)$/i.test(u)?posterDoVideo(u):"");}
// Miniatura do card. Foto: fotoMini (Cloudinary/Drive reduzidos; Worker de mídia como está). Vídeo: pôster .jpg
// (mesmo nome do vídeo no Worker/Cloudinary); se ele não existir, hidratarMinisFila_ troca pelo quadro do vídeo.
function miniFila_(itens,primeiro){
  const m=(primeiro.midias||[])[0],video=m&&m.tipo==="video";
  if(video&&itens.some(processandoFila_))return '<span class="po-mini po-mini-vazia" role="img" aria-label="Vídeo em processamento">'+icoFila_("proc",18)+'<span aria-hidden="true">Em processo</span></span>';
  const src=!m?"":video?posterFila_(m):fotoMini(m.url,160);
  if(!src)return '<span class="po-mini po-mini-vazia" role="img" aria-label="Sem prévia da mídia">'+icoFila_(video?"video":"foto",18)+'<span aria-hidden="true">Sem prévia</span></span>';
  return '<span class="po-mini"><img '+atribSrc(src)+(video?' data-po-video="'+esc(m.url)+'"':'')+' alt="" width="56" height="70" decoding="async">'+(video?'<span class="po-mini-play">'+icoFila_("play",12)+'</span>':'')+'</span>';
}
function miniVazia_(alvo,texto,k){const s=document.createElement("span");s.className=(alvo.closest(".po-th")?"po-th-vazia ":"")+"po-mini-vazia";s.setAttribute("role","img");s.setAttribute("aria-label",texto);s.innerHTML=icoFila_(k||"video",16)+'<span aria-hidden="true">'+esc(texto==="Vídeo sem prévia"?"Sem prévia":texto)+'</span>';alvo.replaceWith(s);}
function miniVideo_(img){
  const v=document.createElement("video"),url=img.dataset.poVideo;
  v.muted=true;v.playsInline=true;v.preload="metadata";v.setAttribute("aria-hidden","true");v.tabIndex=-1;v.className=img.className;
  v.addEventListener("error",()=>miniVazia_(v,"Vídeo sem prévia"),{once:true});
  v.src=url+"#t=0.1";img.replaceWith(v);
}
// Liga o plano B das miniaturas depois de cada desenho: pôster que não existe vira o quadro do vídeo;
// imagem que falha vira placeholder com texto. Nada fica como quadrado branco vazio.
function hidratarMinisFila_(raiz){
  raiz.querySelectorAll(".po-mini img, .po-th img").forEach(img=>{
    const falhou=()=>{const src=img.getAttribute("src")||"";if(img.dataset.poVideo){posterFalhou_.add(src);miniVideo_(img);}else miniVazia_(img,"Sem prévia","foto");};
    if(img.dataset.poVideo&&posterFalhou_.has(img.getAttribute("src")||""))return miniVideo_(img);
    if(!img.getAttribute("src"))return img.dataset.poVideo?miniVideo_(img):miniVazia_(img,"Sem prévia","foto");
    if(img.complete&&!img.naturalWidth)return falhou();
    img.addEventListener("error",falhou,{once:true});
  });
}
// Chip/estado de um destino no card da mídia (por perna). hist = aba "Já postadas".
function estadoCanalFila_(ps,partes,g){
  g=g||grupoFila_(ps[0]);
  const atual=ps.find(x=>!['publicado','manual_feito','cancelado'].includes(stPerna_(x,g).status))||ps.at(-1),st=stPerna_(atual,g),s=st.status,parte=partes>1&&atual.serie?" "+atual.serie.ordem+"/"+partes:"";
  if(processandoFila_(atual))return{k:"proc",t:s==="convertendo"?"Fila de conversão":"Convertendo"};
  if(s==="processando")return{k:"env",t:(st.aguarda?"Confirmando":"Enviando")+parte};
  if(s==="erro")return{k:"erro",t:(st.antigo&&pernaDe_(atual,g)!=="ig"?"Sem confirmação":"Erro")+parte};
  if(s==="manual_pendente")return{k:"man",t:"Falta postar"};
  if(st.semConf)return{k:"sc",t:"Sem confirmação",sr:"publicado "};
  if(s==="publicado")return{k:"ok",t:"Publicado"};
  if(s==="manual_feito")return{k:"ok",t:"Postado à mão"};
  if(s==="cancelado")return{k:"canc",t:st.repostado?"Repostado":"Cancelado"};
  if(atual.esperaIg&&pernaDe_(atual,g)!=="zap"&&s!=="erro")return{k:"ag",t:"Pausa do Instagram",sr:"aguardando "};
  if(atual.espera?.motivo==="limite24h"){const l=atual.espera.limites[0];return{k:"ag",t:"Limite "+l.usadas+"/"+l.limite,sr:"aguardando limite24h, "};}
  if(atual.serie&&atual.serie.ordem>1)return{k:"ag",t:"parte"+parte+" a seguir",sr:"agendado, "};
  const hc=filHoraCurta_(atual.agendadoEm);
  return{k:"ag",t:hc||"Agendado",sr:hc?"agendado para ":""};
}
function proximaFila_(itens){
  const t=itens.filter(x=>gruposDe_(x).some(g=>['agendado','processando','manual_pendente','convertendo','transcodificando'].includes(stPerna_(x,g).status))).map(x=>Math.max(Date.parse(x.agendadoEm),Date.parse(x.espera?.retomaEm)||0)).filter(n=>!isNaN(n)).sort((a,b)=>a-b)[0];
  if(t==null)return "";
  const hc=filHoraCurta_(new Date(t).toISOString());return /^\d\d:\d\d$/.test(hc)?"hoje "+hc:hc;
}
// Postagens que as ações do card movem juntas: as agendadas de cada destino (vídeo em partes = a 1ª parte, que leva a série inteira).
function alvosMidia_(itens){
  const out=[],series=new Set();
  for(const x of itens){
    if(x.serie){
      if(series.has(x.serie.id))continue;series.add(x.serie.id);
      const ps=itens.filter(p=>p.serie&&p.serie.id===x.serie.id),ini=ps.find(p=>p.serie.ordem===1);
      if(ini&&ps.length===x.serie.total&&ps.every(p=>['agendado','erro'].includes(p.status)&&!p.aguardaZap&&!p.grupoEnvioIncerto&&!p.grupoMidiaIncompativel)&&ps.some(p=>p.status==='agendado'))out.push(ini);
      continue;
    }
    if(x.status==='agendado'&&!x.grupoMidiaIncompativel&&!x.grupoEnvioIncerto)out.push(x);
  }
  return out;
}
const filaMidiaAlvos_=new Map(),filaMidiaSelecao_=new Map();let filaMidiaOrdem_=[],edHoraMidia_=null;
function nomeAlvo_(x){return x.canal==="ambos"?nomeTipo_(x)+" + WhatsApp Status 1":nomeGrupo_(grupoFila_(x))}
// Linha de um destino dentro do card aberto: só informação; ações apenas quando aquele destino precisa (erro, confirmação, sem confirmação).
function linhaDestino_(x,g,hist){
  if(x.status==="manual_pendente"&&!hist)return itemManualFila_(x);
  const st=stPerna_(x,g),s=st.status,feita=s==="publicado"||s==="manual_feito",err=erroPerna_(x,g),e=estadoCanalFila_([x],1,g);
  const quando=x.serie&&x.serie.ordem>1&&!feita?"Após a confirmação da parte anterior":feita&&x.publicadoEm?quando_({agendadoEm:x.publicadoEm}):quando_(x)||"Horário ainda não informado";
  const ac=acoesPerna_(x,g,!hist,[],!1);
  return'<div class="po-dest" data-id="'+x.id+'"'+(pernaDe_(x,g)?' data-perna="'+pernaDe_(x,g)+'"':"")+'><p class="po-meta po-dest-l">'+(x.serie?"<b>Parte "+x.serie.ordem+"/"+x.serie.total+"</b> · ":"")+esc(quando)+'</p><p class="po-meta po-mc-st po-mc-st-'+e.k+'">'+(st.semConf?seloSemConf_():icoFila_(e.k,14)+esc(txtPerna_(x,g)))+"</p>"
    +progressoFila_(x,g)+(err?'<div class="po-erro">'+esc(err)+"</div>":"")+(ac?'<div class="po-acoes">'+ac+"</div>":"")+"</div>";
}
function htmlBarraMidia_(id,alvos,i,n){
  const dis=ocupado?" disabled":"",nd=new Set(alvos.map(nomeAlvo_)).size;
  let h='<div class="po-mc-bar" role="group" aria-label="Ações desta mídia em todos os destinos"><div class="po-acoes">'
    +'<button type="button" data-a="mh-subir" data-mc="'+id+'" aria-label="Subir esta mídia na fila"'+(i<=0?" disabled":dis)+'>▲</button>'
    +'<button type="button" data-a="mh-descer" data-mc="'+id+'" aria-label="Descer esta mídia na fila"'+(i<0||i>=n-1?" disabled":dis)+'>▼</button>'
    +'<button type="button" data-a="mh-hora" data-mc="'+id+'"'+dis+'>🕐 Horário</button><button type="button" data-a="mh-proximo" data-mc="'+id+'"'+dis+'>⏭ Próximo livre</button>'
    +'<button type="button" data-a="mh-agora" data-mc="'+id+'"'+dis+'>⚡ Postar agora (urgente)</button><button type="button" class="po-ruim" data-a="mh-cancelar" data-mc="'+id+'"'+dis+'>Cancelar</button></div>'
    +'<p class="po-ajuda po-mc-bar-nota">Vale para '+(nd>1?"os "+nd+" destinos":"o destino")+" desta mídia, no mesmo horário.</p>";
  if(edHoraMidia_&&edHoraMidia_.mc===id)h+='<div class="po-pk-edit"><b>Novo horário para todos os destinos</b>'+htmlPicker_(edHoraMidia_.data,"filamidia")+'<div class="po-acoes"><button type="button" class="po-ok" data-a="mh-hora-ok" data-mc="'+id+'"'+dis+'>✔ Salvar horário</button><button type="button" data-a="mh-hora-x" data-mc="'+id+'">Voltar</button></div></div>';
  return h+"</div>";
}
function htmlFilaMidias_(l,hist){
  const passa=hist?histPassa_:filPassa_,chaves=new Set(l.filter(passa).map(chaveMidiaFila_)),mapa=new Map();
  // Fila: inclui os outros recibos da mesma mídia, mesmo se um canal já terminou ou é manual. Já postadas: só o que saiu.
  for(const x of hist?l:(fila||[])){const chave=chaveMidiaFila_(x);if(!chaves.has(chave))continue;if(!mapa.has(chave))mapa.set(chave,[]);mapa.get(chave).push(x);}
  if(!hist){const pendentes=l.filter(filSelecionavel_);for(const id of [...filSel_])if(!pendentes.some(x=>x.id===id))filSel_.delete(id);}
  let h=hist?htmlFiltrosHist_(l.length,l.filter(passa).length):htmlFiltrosFila_(l.length,l.filter(passa).length);
  if(!mapa.size)return h+'<p class="po-ajuda">Nenhuma mídia com esses filtros.</p>'+(hist?"":htmlLoteFila_(l));
  const tempo=x=>Date.parse(hist?(x.publicadoEm||x.agendadoEm):x.agendadoEm)||0;
  const grupos=[...mapa.entries()].sort((a,b)=>hist?Math.max(...b[1].map(tempo))-Math.max(...a[1].map(tempo)):Math.min(...a[1].map(tempo))-Math.min(...b[1].map(tempo)));
  if(!hist){filaMidiaAlvos_.clear();filaMidiaSelecao_.clear();filaMidiaOrdem_=[];for(const [chave,itens] of grupos){const a=alvosMidia_(itens);filaMidiaSelecao_.set(idMidiaFila_(chave),itens.filter(x=>x.status==='agendado'&&(!x.serie||x.serie.ordem===1)).map(x=>x.id));if(a.length){const id=idMidiaFila_(chave);filaMidiaAlvos_.set(id,a.map(x=>x.id));filaMidiaOrdem_.push(id)}}}
  h+='<p class="po-ajuda po-midia-intro">'+grupos.length+(grupos.length>1?(hist?' mídias publicadas, da mais recente':' mídias na ordem da fila'):(hist?' mídia publicada':' mídia na fila'))+'. Toque numa mídia para ver '+(hist?'os destinos.':'destinos e ações.')+'</p><div class="po-midia-lista">';
  for(const [i,[chave,itens]] of grupos.entries()){
    const canais=new Map();for(const x of itens)for(const g of gruposDe_(x)){if(hist&&!pernaFeita_(x,g))continue;if(!canais.has(g))canais.set(g,[]);canais.get(g).push(x);}
    const ordem=[...canais.keys()].sort((a,b)=>FILA_ORDEM_.indexOf(a)-FILA_ORDEM_.indexOf(b));
    const primeiro=itens.find(x=>!x.serie||x.serie.ordem===1)||itens[0],video=primeiro.midias?.[0]?.tipo==='video',partes=Math.max(1,...itens.map(x=>x.serie?.total||1)),nFotos=(primeiro.midias||[]).length,
      id=(hist?"h":"")+idMidiaFila_(chave),aberto=filaMidiaAbertas_.has(id),prox=hist?"":proximaFila_(itens),proc=!hist&&video&&itens.some(processandoFila_),
      tipo=partes>1?'Vídeo · '+partes+' partes':video?'Vídeo':primeiro.tipo==='carrossel'||nFotos>1?'Carrossel · '+nFotos+' fotos':'Foto';
    for(const ps of canais.values())ps.sort((a,b)=>(a.serie?.ordem||0)-(b.serie?.ordem||0)||a.id-b.id);
    const chips=ordem.map(g=>{const e=estadoCanalFila_(canais.get(g),partes,g);return '<span class="po-mc-chip po-mc-'+e.k+'">'+icoFila_(e.k==="sc"?"man":e.k,13)+'<b>'+esc(CANAL_CURTO_[g]||nomeGrupo_(g))+'</b><span class="po-vh"> '+esc(e.sr||'')+'</span>'+esc(e.t)+'</span>';}).join('');
    const ult=hist?Math.max(...itens.map(tempo)):0,quandoPub=ult?filHoraCurta_(new Date(ult).toISOString()):"";
    const meta=(hist?(quandoPub?'Publicado '+(/^\d\d:\d\d$/.test(quandoPub)?'hoje '+quandoPub:quandoPub):'Publicado'):proc?(itens.some(x=>x.status==='transcodificando')?'Vídeo em conversão no servidor':'Vídeo na fila de conversão do servidor'):prox?'Próx. '+prox:itens.some(x=>gruposDe_(x).some(g=>stPerna_(x,g).status==='erro'))?'Precisa de atenção num destino':'Destinos concluídos')+(primeiro.criadoPor?' · por '+primeiro.criadoPor:'');
    const selecionaveis=filaMidiaSelecao_.get(id)||[],marcada=selecionaveis.length&&selecionaveis.every(k=>filSel_.has(k)),podeSelecionar=!hist&&filaMidiaAlvos_.has(id)&&!itens.some(x=>['processando','manual_pendente','erro'].includes(x.status)||x.grupoEnvioIncerto||x.aguardaZap);
    h+='<article class="po-midia-grupo'+(aberto?' aberto':'')+(marcada?' po-sel-on':'')+'" data-midia-grupo="'+i+'"><div class="po-midia-cabecalho">'+(!hist&&selecionaveis.length?'<label class="po-sel po-midia-selecao"><input type="checkbox" data-filmidia="'+id+'" aria-label="Selecionar mídia '+(i+1)+'"'+(marcada?' checked':'')+(!podeSelecionar&&!marcada?' disabled':'')+'><span class="po-vh">Selecionar mídia</span></label>':'')+'<button type="button" class="po-midia-topo" data-midia-abrir="'+id+'" aria-expanded="'+aberto+'" aria-controls="po-mc-'+id+'">'+miniFila_(itens,primeiro)+'<span class="po-mc-txt"><span class="po-mc-tit"><span class="po-mc-ord">'+(i+1)+'º</span> '+esc(tipo)+'</span><span class="po-mc-meta">'+esc(meta)+'</span></span><span class="po-mc-seta" aria-hidden="true">▾</span><span class="po-mc-chips">'+chips+'</span></button></div>';
    if(aberto){
      h+='<div class="po-midia-corpo" id="po-mc-'+id+'">';
      if(!hist&&filaMidiaAlvos_.has(id))h+=htmlBarraMidia_(id,filaMidiaAlvos_.get(id).map(k=>(fila||[]).find(x=>x.id===k)).filter(Boolean),filaMidiaOrdem_.indexOf(id),filaMidiaOrdem_.length);
      for(const g of ordem){
        const ps=canais.get(g),inicio=ps.find(x=>!x.serie||x.serie.ordem===1)||ps[0],confirmadas=ps.filter(x=>pernaFeita_(x,g)).length;
        h+='<section class="po-midia-canal" data-midia-canal="'+g+'"><h5>'+esc(nomeGrupo_(g))+(pernaDe_(inicio,g)?' <span class="po-mc-via">'+(pernaDe_(inicio,g)==="zap"?"junto com o "+esc(nomeTipo_(inicio)):"junto com o WhatsApp Status 1")+'</span>':'')+'</h5>'+(partes>1?'<p class="po-meta">'+confirmadas+'/'+partes+' partes confirmadas</p>':'');
        h+=ps.map(x=>linhaDestino_(x,g,hist)).join('')+'</section>';
      }
      h+='</div>';
    }
    h+='</article>';
  }
  return h+'</div>'+(hist?"":htmlLoteFila_(l));
}
/* ===== Já postadas (v7.48.3): mesmos modos da Fila (Por mídia / Por canal) e filtro por data e horário da publicação. ===== */
let histF_={p:"todos",dia:"",h1:"",h2:"",mais:!1};
function histModoKey_(){return 'tk_po_hist_visual_v1:'+(sessao()?.whatsapp||'local');}
function histModo_(){try{return localStorage.getItem(histModoKey_())==='canal'?'canal':'midia';}catch(_){return 'midia';}}
function htmlModoHist_(){const modo=histModo_();return '<div class="po-chips po-fila-modos" role="group" aria-label="Visualização das já postadas"><button type="button" data-hist-modo="midia" aria-pressed="'+(modo==='midia')+'">Por mídia</button><button type="button" data-hist-modo="canal" aria-pressed="'+(modo==='canal')+'">Por canal</button></div>';}
function histAtivo_(){const f=histF_;return f.p!=="todos"||!!(f.dia||f.h1||f.h2)}
function histPassa_(x){
  if(!histAtivo_())return!0;
  const f=histF_,d=new Date(x.publicadoEm||x.agendadoEm||"");if(isNaN(d))return!1;
  const dia=filDia_(d,0),hj=filDia_(new Date,0);
  if(f.dia){const t=new Date(f.dia+"T00:00:00");if(!isNaN(t)&&+dia!==+t)return!1}
  else if(f.p==="hoje"&&+dia!==+hj)return!1;
  else if(f.p==="ontem"&&+dia!==+filDia_(hj,-1))return!1;
  else if(f.p==="7d"&&(dia<filDia_(hj,-6)||dia>hj))return!1;
  if(f.h1||f.h2){const m=d.getHours()*60+d.getMinutes(),a=f.h1?minDe_(f.h1):0,b=f.h2?minDe_(f.h2):1439;if(a<=b?(m<a||m>b):(m<a&&m>b))return!1}
  return!0;
}
function htmlFiltrosHist_(total,vistas){
  const f=histF_,chip=(k,t)=>'<button type="button" data-hisp="'+k+'" aria-pressed="'+(f.p===k&&!f.dia)+'">'+t+"</button>";
  let h='<div class="po-fil" role="group" aria-label="Filtrar as já postadas"><div class="po-chips">'+chip("todos","Todos")+chip("hoje","Hoje")+chip("ontem","Ontem")+chip("7d","7 dias")+'<button type="button" data-hisp="mais" aria-expanded="'+!!f.mais+'" aria-controls="po-his-mais">⏱ Dia e hora'+(f.dia||f.h1||f.h2?" •":"")+"</button></div>";
  if(f.mais)h+='<div class="po-fil-mais" id="po-his-mais"><label>Dia<input type="date" data-hisf="dia" value="'+esc(f.dia)+'"></label><label>Das<input type="time" data-hisf="h1" value="'+esc(f.h1)+'"></label><label>Às<input type="time" data-hisf="h2" value="'+esc(f.h2)+'"></label></div>';
  h+="</div>";
  if(histAtivo_())h+='<p class="po-ajuda po-fil-res" role="status">Mostrando '+vistas+" de "+total+' <button type="button" class="po-oc" data-hisp="limpar">Limpar filtros</button></p>';
  return h;
}
function histCliqueFiltro_(k){
  const f=histF_;
  if(k==="mais"){f.mais=!f.mais;return filRedesenhar_('[data-hisp="mais"]')}
  if(k==="limpar"){histF_={p:"todos",dia:"",h1:"",h2:"",mais:f.mais};return filRedesenhar_()}
  f.p=k;f.dia="";return filRedesenhar_('[data-hisp="'+k+'"]');
}
function htmlHist_(vazio){
  if(fila===null)return'<p class="po-ajuda">Carregando…</p>';
  const l=(fila||[]).filter(x=>gruposDe_(x).some(g=>pernaFeita_(x,g)));
  if(!l.length)return'<p class="po-ajuda">'+esc(vazio)+"</p>";
  return htmlModoHist_()+(histModo_()==="canal"?htmlFilaGrupos_(l,!0):htmlFilaMidias_(l,!0));
}
/* ===== Ações do card da mídia: um toque vale para todos os destinos (mesmo horário). ===== */
function resumoMidia_(feitos,falhas,verbo){
  const hs=[...new Set(feitos.filter(f=>f.quando).map(f=>filHoraCurta_(f.quando)))];
  let t=feitos.length?verbo+" "+(feitos.length>1?"nos "+feitos.length+" destinos":"no destino")+(hs.length===1?": "+hs[0]+".":hs.length>1?": "+feitos.map(f=>f.nome+" "+filHoraCurta_(f.quando)).join(", ")+" (ajustado pelo intervalo de cada canal).":"."):"";
  if(falhas.length)t+=(t?" ":"")+"Não deu certo em "+falhas.map(f=>f.nome+" ("+f.erro+")").join("; ")+".";
  return t||"Nada foi alterado.";
}
/* 29/11/2026 (pedido do Pablo): cancelar é instantâneo. A mídia sai da fila na hora e um único pedido cancela todos os destinos;
 * se o servidor recusar algum (já saiu ou está saindo), a fila volta a mostrar e o aviso diz qual. */
async function cancelarIds_(ids){
  ids=[...new Set(ids)];if(!ids.length)return;
  const antes=fila,somem=new Set((fila||[]).filter(x=>ids.includes(x.id)&&['agendado','erro','manual_pendente'].includes(x.status)).map(x=>x.id));
  fila=(fila||[]).filter(x=>!somem.has(x.id));ids.forEach(id=>filSel_.delete(id));filLote_=null;edHoraMidia_=null;
  aviso="Cancelando…";avisoErro=!1;desenhar();
  let r;try{r=await ig("/post/cancelar-lote","POST",{ids})}catch(e){r={ok:!1}}
  if(!r||!r.ok){fila=antes;aviso=erroTxt(r);avisoErro=!0;desenhar();carregarFila(!0).catch(()=>{});return r}
  const n=(r.cancelados||[]).length,d=(r.dispensados||[]).length,f=r.falhas||[];
  aviso=(n?"Cancelada"+(n>1?"s "+n+" postagens":"")+".":"")+(d?" Aviso do WhatsApp descartado.":"")+(f.length?" "+f.length+(f.length>1?" não puderam":" não pôde")+" ser cancelada"+(f.length>1?"s":"")+": "+f[0].erro:"");
  avisoErro=!!f.length&&!n;desenhar();carregarFila(!0).catch(()=>{});return r;
}
async function midiaAcao_(a,mc){
  if(ocupado)return;
  const alvos=(filaMidiaAlvos_.get(mc)||[]).map(id=>(fila||[]).find(x=>x.id===id)).filter(Boolean);
  if(!alvos.length)return msg("Esta mídia não tem destino agendado para alterar.",!0);
  if(a==="mh-hora"){const fut=alvos.map(x=>new Date(x.agendadoEm)).filter(d=>!isNaN(d)&&d.getTime()>Date.now()+6e4).sort((p,q)=>p-q);edHoraMidia_={mc,data:fut.length?fmtLocal_(fut[0]):proximoLivreCli_(alvos[0].tipo,alvos[0].canal,alvos[0].id)};return desenhar()}
  if(a==="mh-hora-x"){edHoraMidia_=null;return desenhar()}
  if(a==="mh-subir"||a==="mh-descer")return moverMidiaFila_(mc,a==="mh-subir"?-1:1);
  let quando=null,verbo="Horário atualizado";
  if(a==="mh-hora-ok"){const t=new Date(edHoraMidia_&&edHoraMidia_.data);if(isNaN(t)||t.getTime()<Date.now()+6e4)return msg("Escolha um horário daqui a pelo menos 1 minuto.",!0);quando=t.toISOString()}
  else if(a==="mh-proximo"){let mx=0;alvos.forEach(x=>{const t=new Date(proximoLivreCli_(x.tipo,x.canal,x.id)).getTime();if(t>mx)mx=t});quando=new Date(mx).toISOString();verbo="Próximo horário livre"}
  else if(a==="mh-agora"){if(regrasOk&&!confirm("Postar agora é só para urgência. Vale para "+alvos.length+(alvos.length>1?" destinos":" destino")+" desta mídia. Se não for urgente, use “Próximo livre”. Postar agora mesmo?"))return;quando="agora";verbo="Mandei publicar agora"}
  else if(a==="mh-cancelar"){if(!confirm("Cancelar esta mídia em "+(alvos.length>1?"todos os "+alvos.length+" destinos":"seu destino")+" e tirá-la da fila? Isso não apaga algo que já possa ter sido publicado."))return;verbo="Cancelada"}
  else return;
  if(a==='mh-hora-ok'){
    ocupado=true;desenhar();let r;try{r=await ig('/post/reagendar-lote','POST',{ids:alvos.map(x=>x.id),quando});}catch(e){r={ok:false};}finally{ocupado=false;}
    if(r?.ok){edHoraMidia_=null;aviso='Mídia reagendada para '+txtHora_(r.quando)+'. Canais juntos; '+r.deslocadas+' mídia'+(r.deslocadas===1?'':'s')+' da fila afastada'+(r.deslocadas===1?'':'s')+'.';avisoErro=false;}else{aviso=erroTxt(r);avisoErro=true;}
    await carregarFila();return;
  }
  if(a==="mh-cancelar")return cancelarIds_(alvos.map(x=>x.id));
  ocupado=!0;desenhar();const feitos=[],falhas=[];
  try{
    for(const x of alvos){
      let r;try{r=a==="mh-cancelar"?await ig("/post/cancelar","POST",{id:x.id}):await ig("/post/reagendar","POST",{id:x.id,quando})}catch(e){r={ok:!1}}
      r&&r.ok?feitos.push({nome:nomeAlvo_(x),quando:r.quando||""}):falhas.push({nome:nomeAlvo_(x),erro:erroTxt(r)});
    }
  }finally{ocupado=!1}
  edHoraMidia_=null;aviso=resumoMidia_(feitos,falhas,verbo);avisoErro=!feitos.length;await carregarFila();
}
// ▲▼ da mídia inteira: troca o horário com a mídia vizinha da fila em todos os destinos (as duas mantêm os canais alinhados).
async function moverMidiaFila_(mc,dir){
  const i=filaMidiaOrdem_.indexOf(mc),j=i+dir;if(i<0||j<0||j>=filaMidiaOrdem_.length)return msg("Já está na ponta da fila.",!0);
  const pega=k=>(filaMidiaAlvos_.get(k)||[]).map(id=>(fila||[]).find(x=>x.id===id)).filter(Boolean),A=pega(mc),B=pega(filaMidiaOrdem_[j]),ini=l=>Math.min(...l.map(x=>Date.parse(x.agendadoEm)).filter(n=>!isNaN(n)));
  const tA=ini(A),tB=ini(B);if(!isFinite(tA)||!isFinite(tB))return msg("Não consegui ler os horários dessas mídias. Atualize a fila.",!0);
  ocupado=!0;desenhar();const falhas=[];let ok=0;
  try{
    for(const [lista,t] of [[A,tB],[B,tA]])for(const x of lista){let r;try{r=await ig("/post/reagendar","POST",{id:x.id,quando:new Date(Math.max(t,Date.now()+6e4)).toISOString()})}catch(e){r={ok:!1}}r&&r.ok?ok++:falhas.push(nomeAlvo_(x)+" ("+erroTxt(r)+")")}
  }finally{ocupado=!1}
  aviso=(ok?"Ordem atualizada: a mídia "+(dir<0?"subiu":"desceu")+" em todos os destinos; pausa e intervalos foram respeitados.":"")+(falhas.length?" Não deu certo em "+falhas.join("; ")+".":"");avisoErro=!ok;await carregarFila();
}
let retomaAberta_=false,retoma90_=false,retomaOcupada_=false,retomaPedido_=null;
/* ===== v7.56: faixa discreta "Saúde das postagens" (por canal) + "Retomar Instagram agora" para o gestor. ===== */
let saudePo_=null,igRetomando_=false,saudeAberta_=false;
function hmPo_(v){return TKPadrao.dataHora(v,"hora")}
function htmlSaude_(){
  const s=saudePo_;if(!s||!s.canais)return"";
  const nomeC=k=>k==="instagram"?"Instagram":(typeof nomeGrupo_==="function"&&nomeGrupo_(k))||s.canais[k].nome;
  const c=s.canais,cls=s.instagram&&s.instagram.estado!=="normal"&&s.instagram.estado!=="atencao"?" pausa":s.normal?"":" atencao";
  const ordem=["instagram","status","grupo","status2"].filter(k=>c[k]);
  let h='<section class="po-saude'+cls+'" role="status" aria-label="Saúde das postagens"><p class="po-saude-tit">Saúde das postagens: <span>'+esc(s.geral||"Normal")+"</span></p>";
  if(!s.normal||saudeAberta_){
    h+="<ul>"+ordem.map(k=>'<li data-saude="'+k+'"><b>'+esc(nomeC(k))+"</b><span>"+esc(c[k].texto)+"</span></li>").join("")+"</ul>";
    const motivos=ordem.flatMap(k=>(c[k].motivos||[]).map(m=>nomeC(k)+": "+m));
    if(motivos.length)h+='<details><summary>'+(motivos.length>1?"Ver os motivos":"Ver o motivo")+"</summary><ul>"+motivos.map(m=>"<li>"+esc(m)+"</li>").join("")+"</ul></details>";
    if(s.avisoGestor)h+='<p class="po-meta" style="margin:6px 0 0">'+esc(s.avisoGestor)+"</p>";
  }
  if(s.podeRetomarIg)h+='<div class="po-acoes"><button type="button" class="po-ok" data-a="ig-retomar"'+(igRetomando_?" disabled":"")+">"+(igRetomando_?"Retomando…":"Retomar Instagram agora")+"</button></div>";
  return h+"</section>";
}
async function retomarIgAgora_(){
  if(igRetomando_)return;if(!confirm("Retomar o Instagram antes do fim da pausa? Se o Instagram ainda estiver bloqueando, a pausa volta mais longa."))return;
  igRetomando_=true;desenhar();let r;try{r=await ig("/post/ig-retomar","POST",{})}catch(_){r={ok:false}}igRetomando_=false;
  if(!r||!r.ok){aviso=erroTxt(r);avisoErro=true;return desenhar()}
  aviso=r.mensagem||"Instagram retomado.";avisoErro=false;await carregarFila();
}
function pendentesRetomaveis_(){return(fila||[]).filter(x=>x.status==='agendado'&&x.modo==='auto'&&Date.parse(x.agendadoEm)<=Date.now()&&!x.aguardaZap&&!x.grupoEnvioIncerto&&!x.zap?.estado).slice(0,200);}
function htmlRetomarFila_(){
  const ps=pendentesRetomaveis_();if(!ps.length)return'';
  const esperas=ps.filter(p=>p.espera?.motivo==='limite24h');
  let h='<div class="po-ajuda"><button type="button" data-a="retoma-abrir" aria-expanded="'+retomaAberta_+'" aria-controls="po-retoma-corpo">Retomar pendentes ('+ps.length+')</button></div><div id="po-retoma-corpo"'+(retomaAberta_?'':' hidden')+' class="po-pk-edit">';
  if(retomaAberta_){h+='<p class="po-ajuda">Somente destinos agendados com horário vencido. Publicados, envios em confirmação e horários futuros ficam preservados.</p>';
    if(esperas.length)h+='<p class="po-ajuda">'+esperas.length+' destinos aguardam limite nas últimas 24 horas. A fila retoma quando houver vaga.</p>';
    if(podeRegras)h+='<label class="po-ajuda" style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" data-retoma90="1"'+(retoma90_?' checked':'')+(retomaOcupada_?' disabled':'')+'>Ajustar para 90 por destino nas últimas 24 horas (no Instagram fica em 50, o máximo dele)</label><p class="po-ajuda">Ajuste interno da loja, somente nos destinos pendentes. Mantém o teto total do Instagram, os intervalos e a pausa.</p>';
    h+='<div class="po-acoes"><button type="button" class="po-ok" data-a="retoma-executar"'+(retomaOcupada_?' disabled':'')+'>'+(retomaOcupada_?'Retomando…':'Retomar fila')+'</button><button type="button" data-a="retoma-abrir"'+(retomaOcupada_?' disabled':'')+'>Fechar</button></div>';
  }return h+'</div>';
}
async function retomarFila_(){
  if(retomaOcupada_)return;const ids=pendentesRetomaveis_().map(p=>p.id);if(!ids.length)return;
  const conta=typeof getSessao==='function'?getSessao()?.whatsapp:'',limite=podeRegras&&retoma90_?90:0,assinatura=JSON.stringify([conta,ids.slice().sort((a,b)=>a-b),limite]);if(retomaPedido_?.assinatura!==assinatura)retomaPedido_={assinatura,idLocal:crypto.randomUUID()};const idLocal=retomaPedido_.idLocal;retomaOcupada_=true;desenhar();let r;
  try{r=await ig('/post/retomar-pendentes','POST',{ids,idLocal,...(limite?{limitePorCanal:90}:{})});}catch(_){r={ok:false,erro:'Sem confirmação da retomada. Atualize a fila antes de tentar de novo.'};}
  retomaOcupada_=false;if(conta!==(typeof getSessao==='function'?getSessao()?.whatsapp:'')){retoma90_=false;retomaAberta_=false;return;}
  if(!r?.ok){msg(erroTxt(r),true);return desenhar();}
  retomaAberta_=false;retoma90_=false;retomaPedido_=null;await carregarFila(false);msg(r.retomadas+' destinos retomados. '+(r.aguardandoLimite?r.aguardandoLimite+' ainda aguardam vaga no limite. ':'')+'A confirmação da publicação aparece em cada destino; os comprovantes anteriores foram preservados.',false);desenhar();
}
function htmlFila(status,vazio){if(status.includes("agendado"))return htmlSaude_()+htmlModoFila_()+htmlRetomarFila_()+htmlFilaConteudo_(status,vazio);return htmlFilaConteudo_(status,vazio);}function htmlFilaConteudo_(status,vazio){if(fila===null)return'<p class="po-ajuda">Carregando…</p>';if(!status.includes("agendado"))return htmlHist_(vazio);let l=fila.filter(x=>(status.indexOf(x.status)!==-1||((x.status==="convertendo"||x.status==="transcodificando")&&status.indexOf("agendado")!==-1)));l=l.concat(fila.filter(zapPendentePub_));if(status.includes("agendado")&&filaModo_()==="midia"){l=l.concat(fila.filter(x=>x.status==="manual_pendente"));return l.length?htmlFilaMidias_(l):'<p class="po-ajuda">'+esc(vazio)+"</p>";}if(!l.length)return'<p class="po-ajuda">'+esc(vazio)+"</p>";const agrupa=regrasOk&&status.indexOf("agendado")!==-1,ag={};if(agrupa)return htmlFilaGrupos_(l);if(agrupa){const ordem=["story","grupo","status","status2","feed","carrossel","reels"];l=l.slice().sort((a,b)=>ordem.indexOf(grupoFila_(a))-ordem.indexOf(grupoFila_(b))||String(a.agendadoEm).localeCompare(String(b.agendadoEm))),l.forEach(x=>{x.status==="agendado"&&x.canal!=="ambos"&&(ag[grupoFila_(x)]=ag[grupoFila_(x)]||[]).push(x.id)})}let ult="",h="";return l.forEach(x=>{const g=grupoFila_(x);if(agrupa&&g!==ult){ult=g;const n=l.filter(q=>grupoFila_(q)===g).length;h+='<h4 class="po-grupo">'+esc(nomeGrupo_(g))+" · "+n+(gapTxt_(g)?" · "+gapTxt_(g)+" entre uma e outra":"")+"</h4>"}h+=itemFila_(x,agrupa,ag[g]||[])}),h}
function quando_(x){return x.agendadoEm?TKPadrao.dataHora(x.agendadoEm,"completa"):""}function thumbs(x){return'<div class="po-th">'+(x.midias||[]).slice(0,5).map(m=>'<img ' + atribSrc(m.tipo==="video"?posterFila_(m):fotoMini(m.url,120)) + ''+(m.tipo==="video"?' data-po-video="'+esc(m.url)+'"':"")+' alt="" loading="lazy">').join("")+"</div>"}const NOME_TIPO={feed:"Feed",carrossel:"Carrossel",reels:"Reels",story:"Story"};function itemManualFila_(x){return '<div class="po-item" data-id="'+x.id+'">'+thumbs(x)+'<div class="po-st">✋ Falta você postar</div><p class="po-meta">Story · '+esc(quando_(x))+'</p><div class="po-passos-man"><b>Passo a passo (1 minuto):</b><ol><li>Toque em “Baixar mídia”.</li><li>Toque em “Copiar link” e abra o Instagram.</li><li>Crie o Story com a mídia e use a figurinha <b>Link</b> colando o endereço.</li><li>Volte aqui e toque em “Já postei”.</li></ol></div><p class="po-meta">Link: '+esc(x.link||"")+'</p><div class="po-acoes">'+(x.midias||[]).map((m,i)=>'<a href="'+esc(m.url)+'" download target="_blank" rel="noopener">⬇ Baixar mídia'+((x.midias||[]).length>1?" "+(i+1):"")+"</a>").join("")+'<button type="button" data-a="copiar-link" data-id="'+x.id+'">🔗 Copiar link</button>'+(x.legenda?'<button type="button" data-a="copiar-leg" data-id="'+x.id+'">📋 Copiar texto</button>':"")+'<a href="https://www.instagram.com/" target="_blank" rel="noopener">Abrir o Instagram</a><button type="button" class="po-ok" data-a="feito" data-id="'+x.id+'">✔ Já postei</button><button type="button" class="po-ruim" data-a="cancelar" data-id="'+x.id+'">Cancelar</button></div></div>'}
function htmlManual(){if(fila===null)return'<p class="po-ajuda">Carregando…</p>';const l=(fila||[]).filter(x=>x.status==="manual_pendente");return l.length?l.map(itemManualFila_).join(""):'<p class="po-ajuda">Nenhum Story esperando você. Para criar um, escolha “Story com link do produto” em Nova postagem.</p>'}function entrada(ev){const t=ev.target;if(t.dataset?.retoma90){retoma90_=t.checked;return;}if(t.dataset&&t.dataset.hisf!==void 0){histF_[t.dataset.hisf]=t.value;if(t.dataset.hisf==="dia")histF_.p="custom";return filRedesenhar_('[data-hisf="'+t.dataset.hisf+'"]')}if(t.dataset&&(t.dataset.filsel!==void 0||t.dataset.filmidia!==void 0||t.dataset.filf!==void 0))return filEntrada_(t);if(t.id==="po-duracao-partes"){nova.duracaoPartes=Math.min(30,Math.max(3,Number(t.value)||30));}else if(t.id==="po-busca"){nova.busca=t.value;const pos=t.selectionStart;desenhar();const n=$("po-busca");if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}}else if(t.id==="po-leg")nova.legenda=t.value,nova.legendaMexida=!0;else if(t.id==="po-data")nova.data=t.value;else if(t.dataset&&t.dataset.tx!==void 0)gravarCampo_("tx",tplK_(t.dataset.tx),t.dataset.tx,t.value),repintar();else if(t.dataset&&t.dataset.zoom!==void 0){const m=fotoAtiva_();m&&(m.zoom=Number(t.value)||1,limitesFoto_(m),repintar())}else if(t.dataset&&t.dataset.a==="travar")nova.moverFoto=!t.checked,repintar();else if(t.dataset&&t.dataset.a==="todos")nova.todos=t.checked,nova.multi&&desenhar();else if(t.dataset&&(t.dataset.rg!==void 0||t.dataset.rgc!==void 0))rgSet_(t);else if(t.dataset&&t.dataset.lw!==void 0){const v=Math.min(2.4,Math.max(.6,Number(t.value)||1));gravarCampo_("larg",tplK_(t.dataset.lw),t.dataset.lw,v),repintar()}else if(t.dataset&&t.dataset.gr!==void 0){const k=t.dataset.gr,tpl=tplK_(k),v=Number(t.value)||0;alvosEscopo_(fotoAtiva_()).forEach(m=>{m.pos=m.pos||{};const P=m.pos[tpl]=m.pos[tpl]||{};P[k]=Object.assign({},P[k],{gr:v})}),repintar()}else if(t.dataset&&t.dataset.tm!==void 0)gravarCampo_("tam",tplK_(t.dataset.tm),t.dataset.tm,Number(t.value)||1),repintar();else if(t.id==="po-f-whats")formFoto.whats=t.value;else if(t.id==="po-f-ig")formFoto.ig=t.value;else if(t.id==="po-f-obs")formFoto.obs=t.value;else if(t.dataset&&t.dataset.fsel!==void 0){const id=Number(t.dataset.fsel);t.checked?selFotos.add(id):selFotos.delete(id),desenhar()}else if(t.id==="po-fg")nova.fg=t.value,desenhar();else if(t.id==="po-fc")nova.fc=t.value,desenhar();else if(t.id==="po-link")nova.link=t.value;else if(t.id==="po-seqag")nova.seqAgenda=t.checked,desenhar();else if(t.id==="po-gapmin"){let v=Math.round(Number(t.value)||0);const mn=Math.ceil(gapMinimoMs_(nova.tipo,nova.canal)/6e4);v=Math.min(1440,Math.max(v,mn||1)),nova.gapMin=v,desenhar()}else if(t.dataset&&t.dataset.hora!==void 0){const m=nova.livre[Number(t.dataset.hora)];m&&(m.hora=t.value)}else t.id==="po-avulsa-arq"&&t.files&&t.files.length?(adicionarAvulsas(Array.from(t.files)),t.value=""):t.id==="po-livre-arq"&&t.files&&t.files.length?(adicionarLivres(Array.from(t.files)),t.value=""):t.id==="po-manual"?(nova.manual=t.checked,desenhar()):t.name==="po-cta"?(t.value==="link"?nova.manual=!0:(nova.manual=!1,nova.ctaI=Number(t.value)||0),desenhar()):t.id==="po-vid"&&t.files&&t.files[0]&&videoDoAparelho(t.files[0])}function msg(t,erro){aviso=t||"",avisoErro=!!erro,desenhar();const c=$("po-corpo");c&&t&&(c.scrollTop=0)}async function clique(ev){const b=ev.target.closest("button, a");if(!b||b.tagName==="A")return;const d=b.dataset;if(d.vlibExcluir)return excluirVideoBiblioteca_(d.vlibExcluir);if(d.vlibRepetir){const v=videosBiblioteca_.find(v=>v.id===d.vlibRepetir);if(v){if(v.remotoId){const r=await ig("/post/video-preparar?partes=1&repetir=1&id="+encodeURIComponent(v.remotoId),"POST",{});if(!r.ok)return msg(erroTxt(r),true);v.preparacao.id=v.remotoId;}v.preparacao.fase="aguardando";iniciarVideoBiblioteca_(v);desenhar();}return;}if(d.a==="videos-recuperar"){recuperarVideosAberto_=!recuperarVideosAberto_;return desenhar();}if(d.a==="videos-fechar"){recuperarVideosAberto_=false;return desenhar();}if(d.a==="videos-incluir")return incluirVideosBiblioteca_();if(d.a==="videos-nova"){abaAtual="nova";return desenhar();}if(d.a==="retoma-abrir"){if(retomaOcupada_)return;retomaAberta_=!retomaAberta_;return filRedesenhar_('[data-a="retoma-abrir"]');}if(d.a==="retoma-executar")return retomarFila_();if(d.a==="ig-retomar")return retomarIgAgora_();if(d.midiaAbrir){const k=d.midiaAbrir;filaMidiaAbertas_.has(k)?filaMidiaAbertas_.delete(k):filaMidiaAbertas_.add(k);return filRedesenhar_('[data-midia-abrir="'+k+'"]');}if(d.filaModo){try{localStorage.setItem(filaModoKey_(),d.filaModo);}catch(_){}return filRedesenhar_('[data-fila-modo="'+d.filaModo+'"]');}if(d.histModo){try{localStorage.setItem(histModoKey_(),d.histModo);}catch(_){}return filRedesenhar_('[data-hist-modo="'+d.histModo+'"]');}if(d.hisp!==void 0)return histCliqueFiltro_(d.hisp);if(d.mc&&d.a&&d.a.indexOf("mh-")===0)return midiaAcao_(d.a,d.mc);if(d.preparoRepetir){const m=[...(nova.livre||[]),...(nova.midias||[])].find(x=>x.preparacao?.local===d.preparoRepetir);if(m&&!preparacoesAtivas_.has(m)){m.preparacao.fase='aguardando';m.preparacao.texto='Tentando de novo…';atualizarPreparo_(nova,m);iniciarPreparo_(nova,m,nova.livre.includes(m));}return;}if(d.a==="fc-substituir"){fcPendente=null;fcMensagem='';aviso='';avisoErro=false;desenhar();const inp=$("po-livre-arq");if(inp)inp.click();return}if(d.a==="fc-converter")return converterPendenteFreeConvert_();if(d.a==="recomecar"){if(!confirm("Recomeçar a postagem do zero? Todo o rascunho atual, incluindo mídias escolhidas e a lista para postar, será descartado neste aparelho."))return;await limparRascunho_();novaVazia([]);abaAtual="nova";aviso="";avisoErro=false;desenhar();return}if(d.pk!==void 0)return pkClique_(d);if(d.a&&d.a.slice(0,4)==="col-"||d.coll||d.colm!==void 0||d.colf||d.colg!==void 0||d.colj)return colClique_(d);if(d.a==="gerar")return gerarTodas_();if(d.a==="ger-baixar")return gerBaixar_(Number(d.i));if(d.rga)return rgClique_(d);if(d.a==="hora-abrir")return nova.horaAb=nova.horaAb===Number(d.i)?null:Number(d.i),desenhar();if(d.a==="hora-fechar")return nova.horaAb=null,desenhar();if(d.a==="hora-limpar"){const mm=nova.livre&&nova.livre[Number(d.i)];return mm&&(mm.hora=""),nova.horaAb=null,desenhar()}if(d.a==="agora-sim")return nova.quando="agora",nova.confAgora=!1,desenhar();if(d.a==="agora-nao")return nova.quando="sequencia",nova.confAgora=!1,desenhar();if(d.fg!==void 0){const k=d.fg,ab=filAbertos_();ab.has(k)?ab.delete(k):ab.add(k);filSalvarAb_();return filRedesenhar_('[data-fg="'+k+'"]')}if(d.fgsel!==void 0){const ids=(fila||[]).filter(x=>gruposDe_(x).includes(d.fgsel)&&pernaDe_(x,d.fgsel)!=="zap"&&pernaAtiva_(x,d.fgsel)&&filSelecionavel_(x)&&filPassa_(x)).map(x=>x.id),todos=ids.every(id=>filSel_.has(id));ids.forEach(id=>todos?filSel_.delete(id):filSel_.add(id));if(!filSel_.size)filLote_=null;return filRedesenhar_('[data-fgsel="'+d.fgsel+'"]')}if(d.filp!==void 0)return filCliqueFiltro_(d.filp);if(d.filb!==void 0)return filCliqueBarra_(d.filb);if(d.destino)return trocarDestino_(d.destino);if(d.canal)return nova.canal=normalizarCanalPostagem(d.canal),salvarCanalPostagem(nova.canal),desenhar();if(d.ff)return fotosFiltro=d.ff,selFotos.clear(),fotos=null,desenhar(),carregarFotos();if(d.fa){const r=await ig("/fotos/acao","POST",{ids:[Number(d.id)],acao:d.fa});return r.ok?(selFotos.delete(Number(d.id)),carregarFotos()):msg(erroTxt(r),!0)}if(d.a==="fotoform")return formFoto.aberto=!formFoto.aberto,formFoto.msg="",desenhar();if(d.a==="fotosalvar")return salvarFotosEquipe();if(d.a==="fotousar")return usarFotos();if(d.aj)return nova.ajuste=d.aj,itensDaPostagem().forEach(m=>{m.zoom=1,m.fx=0,m.fy=0,m.giro=0}),desenhar();if(d.mg)return nova.margemCor=d.mg,desenhar();if(d.a==="zoomMais"||d.a==="zoomMenos"){const m=fotoAtiva_();if(m){m.zoom=(m.zoom||1)*(d.a==="zoomMais"?1.1:1/1.1),limitesFoto_(m);const z=$("po-zoom");z&&(z.value=m.zoom),repintar()}return}if(d.a==="centrar"){const m=fotoAtiva_();if(m){m.zoom=1,m.fx=0,m.fy=0,m.giro=0;const z=$("po-zoom");z&&(z.value=1),repintar()}return}if(d.var)return(nova.tx.elausa=nova.tx.elausa||{}).marca=d.var,desenhar();if(d.a==="resetTx")return ["tx","tam","larg","oculto"].forEach(c=>{nova[c]&&(delete nova[c][nova.template],delete nova[c]._x)}),nova.liberados={},itensDaPostagem().forEach(m=>{m.pos&&(delete m.pos[nova.template],delete m.pos._x),m.pf&&["tx","tam","larg","oculto"].forEach(c=>{m.pf[c]&&(delete m.pf[c][nova.template],delete m.pf[c]._x)})}),desenhar();if(d.modo){const antes=nova.modoCli?"cliente":nova.modoLivre?"livre":"peca";return antes!==d.modo&&antes!=="peca"&&(nova.livre.forEach(m=>{try{m.fotoId||URL.revokeObjectURL(m.url)}catch(e){}}),nova.livre=[]),nova.modoLivre=d.modo==="livre",nova.modoCli=d.modo==="cliente",nova.modoCli&&carregarFotosNovas(),d.modo==="peca"?((nova.template==="original"||nova.template==="elausa")&&(nova.template="classico"),nova.selPecas=[]):(nova.p=null,nova.multi=!1,nova.midias=[],d.modo==="cliente"?(nova.tipo="story",nova.template="elausa",nova.manual=!1):nova.template!=="elausa"&&!todosVisuais_().some(t=>t[0]===nova.template)&&(nova.template="original")),nova.previa=!1,desenhar()}if(d.lm){ordenarPartes_(nova.livre,Number(d.i),d.lm);return desenhar()}if(d.pm){const L=nova.midias,i=Number(d.i);if(!L[i])return;if(L[i].serie){ordenarPartes_(L,i,d.pm);nova.previa=false;return desenhar();}if(d.pm==="x"){const m=L[i];preparacoesAtivas_.get(m)?.abort();m.avulsa?(L.splice(i,1),setTimeout(()=>{try{URL.revokeObjectURL(m.url)}catch(e){}},3e4)):m.sel=!1}else{const dir=d.pm==="up"?-1:1;let k=i+dir;for(;L[k]&&!L[k].sel;)k+=dir;if(L[k]){const t=L[i];L[i]=L[k],L[k]=t}}return nova.previa=!1,desenhar()}if(d.psel){const id2=String(d.psel),i=nova.selPecas.indexOf(id2);i===-1?nova.selPecas.push(id2):nova.selPecas.splice(i,1);const g=document.querySelector(".po-grade"),y=g?g.scrollTop:0;desenhar();const g2=document.querySelector(".po-grade");g2&&(g2.scrollTop=y);return}if(d.fcli){const x=(fotosNovas||[]).find(q=>String(q.id)===String(d.fcli));if(!x)return;const i=nova.livre.findIndex(m=>m.fotoId===x.id);i===-1?nova.livre.push(fotoParaLivre(x)):nova.livre.splice(i,1),nova.previa=!1;const g=document.querySelector(".po-grade"),y=g?g.scrollTop:0;desenhar();const g2=document.querySelector(".po-grade");g2&&(g2.scrollTop=y);return}if(d.seltx!==void 0)return selecionarTx_(nova.itemSel===d.seltx?null:d.seltx);if(d.nud!==void 0)return nudge_(d.k,d.nud);if(d.a==="addabrir")return addAbrir_();if(d.a==="remx")return removerExtra_(d.k);if(d.a==="libx")return alternarLiberado_(d.k,!0);if(d.a==="travx")return alternarLiberado_(d.k,!1);if(d.oc!==void 0){const t=tplK_(d.oc);return gravarCampo_("oculto",t,d.oc,!efCampo_(fotoAtiva_(),"oculto",t,d.oc)),desenhar()}if(d.peca)return escolherPeca(d.peca);if(d.lote)return escolherPeca(d.lote);if(d.loteX)return nova.lote=nova.lote.filter(i=>i!==d.loteX),nova.p&&String(nova.p.ID)===d.loteX&&(nova.p=null,nova.multi=!1,nova.midias=[]),desenhar();if(d.tipo)return nova.tipo=d.tipo,d.tipo!=="story"&&(nova.manual=!1),nova.template=d.tipo==="reels"?"original":nova.template||"classico",ajustarSelecao(),nova.previa=!1,desenhar();if(d.tpl)return nova.template=d.tpl,nova.itemSel=null,nova.previa=!1,desenhar();if(d.q){if(d.q==="agora"&&nova.quando!=="agora")return nova.confAgora=!0,desenhar();return nova.confAgora=!1,nova.quando=d.q,d.q==="agendar"&&!nova.data&&(nova.data=proximoLivreCli_(nova.tipo,nova.canal)),desenhar()}if(d.gm){nova.gapModo=d.gm==="custom"?"custom":"padrao",d.gm==="custom"&&(nova.gapMin==null||nova.gapMin==="")&&(nova.gapMin=Math.max(10,Math.ceil(gapMinimoMs_(nova.tipo,nova.canal)/6e4))),desenhar();return}if(d.mx){const id=String(d.mx);return nova.pecasMulti=(nova.pecasMulti||[]).filter(p=>String(p.ID)!==id),nova.midias=nova.midias.filter(m=>!m.peca||String(m.peca.ID)!==id),nova.col=null,nova.colUndo=null,nova.fotoAtiva=null,nova.previa=!1,nova.pecasMulti.length<2?(nova.multi=!1,nova.p=nova.pecasMulti[0]||null,nova.p||(nova.midias=[])):nova.p&&String(nova.p.ID)===id&&(nova.p=nova.pecasMulti[0]),nova.legendaMexida||(nova.legenda=legendaPadrao()),ajustarSelecao(),desenhar()}if(d.escopo)return nova.escopo=d.escopo==="todas"?"todas":"peca",desenhar();if(d.mv){const[i,dir]=d.mv.split(",").map(Number);return moverMidia_(i,i+dir),desenhar()}if(d.m!==void 0){if(nova.ordenando)return;const m=nova.midias[Number(d.m)];return m?(nova.selMexida=!0,m.sel=!m.sel,nova.multi&&!nova.legendaMexida&&setTimeout(()=>{nova&&nova.multi&&!nova.legendaMexida&&(nova.legenda=legendaPadrao(),desenhar())},0),nova.tipo==="feed"&&m.sel&&nova.midias.forEach(x=>{x!==m&&(x.sel=!1)}),nova.tipo==="reels"&&nova.midias.forEach(x=>{x!==m&&(x.sel=!1)}),nova.previa=!1,desenhar()):void 0}const a=d.a;if(!a)return;if(a==="ordenar")return nova.ordenando=!nova.ordenando,desenhar();if(a==="pecas-todas"){const l=pecasFiltradas().map(x=>String(x.ID)),todas=l.every(i=>nova.selPecas.indexOf(i)!==-1);return nova.selPecas=todas?nova.selPecas.filter(i=>l.indexOf(i)===-1):nova.selPecas.concat(l.filter(i=>nova.selPecas.indexOf(i)===-1)),desenhar()}if(a==="usarjuntas"){const porId=new Map(pecasAtivas().map(p=>[String(p.ID),p])),ps=(nova.selPecas||[]).map(id=>porId.get(String(id))).filter(Boolean);return ps.length<2?void 0:(nova.lote=[],nova.selPecas=[],nova.multi=!0,nova.escopo=nova.escopo||"peca",nova.pecasMulti=ps,nova.p=ps[0],nova.midias=juntarMidias_(ps),nova.col=null,nova.colUndo=null,nova.legendaMexida=!1,nova.previa=!1,nova.fotoAtiva=null,ajustarSelecao(),nova.legenda=legendaPadrao(),aviso=ps.length+" produtos juntos. Cada foto leva os dados do seu produto.",avisoErro=!1,desenhar())}if(a==="usarpecas"){const ids=nova.selPecas.slice();return ids.length?(nova.lote=ids,nova.selPecas=[],aviso=ids.length>1?ids.length+" produtos na lista. Vamos uma por uma, com as mesmas escolhas.":"",avisoErro=!1,escolherPeca(ids[0])):void 0}if(a==="fotos-todas"){const l=fotosNovas||[];return l.every(x=>nova.livre.some(m=>m.fotoId===x.id))?nova.livre=nova.livre.filter(m=>!l.some(x=>x.id===m.fotoId)):l.forEach(x=>{nova.livre.some(m=>m.fotoId===x.id)||nova.livre.push(fotoParaLivre(x))}),nova.previa=!1,desenhar()}if(a==="trocar")return nova.p=null,nova.multi=!1,nova.midias=[],nova.previa=!1,desenhar();if(a==="legenda")return nova.legenda=legendaPadrao(),nova.legendaMexida=!1,desenhar();if(a==="previa-anterior"||a==="previa-proxima")return mudarPaginaPrevia_(a==="previa-anterior"?-1:1);if(a==="previa")return nova.previa=!0,desenhar();if(a==="ig-sol")return solucaoIg_(d.sol);if(a==="enviar")return enviar();const id=Number(d.id);if(a==="repostar"){if(ocupado)return;const perna=d.perna||"",xr=(fila||[]).find(q=>q.id===id),oq=perna==="whatsapp"?"só o WhatsApp Status 1":perna==="instagram"?"só o Instagram":perna==="ambos"?"o Instagram e o WhatsApp Status 1":xr?nomeGrupo_(grupoFila_(xr)):"mesmo canal";if(!confirm("O envio antigo pode já ter sido publicado sem confirmação. Repostar pode duplicar a publicação. Criar uma nova postagem ("+oq+") no próximo horário permitido do canal, depois das que já estão agendadas?"))return;ocupado=!0;try{const r=await ig("/post/repostar","POST",{id,confirmarRisco:!0,perna,por:typeof funcionarioNome!=="undefined"?funcionarioNome:""});return r.ok?(aviso=(r.existente?"Esta postagem já tinha sido repostada: #"+r.id+" para ":"Nova postagem #"+r.id+" ("+oq+") no próximo horário livre: ")+quando_({agendadoEm:r.quando})+". A ordem das que já estavam agendadas foi mantida; pausa e intervalos respeitados.",avisoErro=!1,carregarFila()):msg(erroTxt(r),!0)}finally{ocupado=!1}}if(a==="cancelar"){const xc=(fila||[]).find(q=>q.id===id);if(xc&&xc.status==="publicado"&&zapEst_(xc)==="erro"){const r=await ig("/post/cancelar","POST",{id});return r.ok?(aviso="Aviso do WhatsApp descartado. O "+nomeTipo_(xc)+" do Instagram continua publicado.",avisoErro=!1,carregarFila()):msg(erroTxt(r),!0)}if(!confirm("Encerrar esta postagem e tirá-la da fila? Isso não apaga algo que já possa ter sido publicado."))return;return cancelarIds_([id])}if(a==="subir"||a==="descer"||a==="primeiro"||a==="ultimo"){const r=await ig("/post/mover","POST",{id,dir:a});return r.ok?(aviso="Ordem da fila atualizada.",avisoErro=!1,carregarFila()):msg(erroTxt(r),!0)}if(a==="proximo"){const r=await ig("/post/proximo","POST",{id});return r.ok?(aviso="Passou para o próximo horário livre: "+quando_({agendadoEm:r.quando})+".",avisoErro=!1,carregarFila()):msg(erroTxt(r),!0)}if(a==="hora"){const x=(fila||[]).find(q=>q.id===id),dt=x&&x.agendadoEm?new Date(x.agendadoEm):null,vale=dt&&!isNaN(dt)&&dt.getTime()>Date.now()+6e4;return edHora={id,data:vale?fmtLocal_(dt):proximoLivreCli_(x?x.tipo:nova.tipo,x?x.canal:nova.canal,id)},desenhar()}if(a==="hora-x")return edHora=null,desenhar();if(a==="hora-ok"){if(!edHora||edHora.id!==id)return;const t=new Date(edHora.data);if(isNaN(t)||t.getTime()<Date.now()+6e4)return msg("Escolha um horário daqui a pelo menos 1 minuto.",!0);const r=await ig("/post/reagendar","POST",{id,quando:t.toISOString()});return r.ok?(edHora=null,aviso=r.ajustado?"Horário ajustado para "+quando_({agendadoEm:r.quando})+" pelas regras da fila ("+(r.motivo==="pausa"?"pausa da madrugada":"intervalo mínimo entre postagens do mesmo tipo")+").":"Horário atualizado.",avisoErro=!1,carregarFila()):msg(erroTxt(r),!0)}if(a==="consultar"){if(ocupado)return;ocupado=!0;const bt=ev&&ev.target&&ev.target.closest?ev.target.closest("button"):null;bt&&(bt.disabled=!0,bt.setAttribute("aria-busy","true"),bt.textContent="Consultando a Wafly…");let r;try{r=await ig("/post/consultar","POST",{id})}catch(e){r={ok:!1}}finally{ocupado=!1}return r&&r.ok?(aviso=r.mensagem||(r.resultado==="aceito"?"Confirmado: publicado.":r.resultado==="encerrado"?"Essa postagem já foi encerrada. A fila foi atualizada.":"A Wafly ainda não confirmou. O sistema continua consultando sozinho (nada é reenviado)."),avisoErro=r.resultado==="falhou",carregarFila()):(msg(erroTxt(r),!0),carregarFila())}if(a==="agora"){const original=(fila||[]).find(x=>x.id===id);if(original&&original.canal==="grupo"&&original.status==="erro"&&String(original.erro||"").includes("H.265/HEVC")){return recuperarVideoFila_(original)}if(regrasOk&&!confirm("Postar agora é só para urgência. Se não for urgente, use “Próximo livre”, que coloca no primeiro horário livre da fila. Postar agora mesmo?"))return;const r=await ig("/post/reagendar","POST",{id,quando:"agora"});return r.ok?(aviso="Mandei para publicar. Em poucos instantes aparece em “Já postadas”.",avisoErro=!1,carregarFila()):msg(erroTxt(r),!0)}if(a==="feito"){const r=await ig("/post/feito","POST",{id});return r.ok?(aviso="Anotado como postado. 👏",avisoErro=!1,carregarFila()):msg(erroTxt(r),!0)}if(a==="copiar-link"||a==="copiar-leg"){const x=(fila||[]).find(q=>q.id===id);x&&copiar(a==="copiar-link"?x.link:x.legenda)}}async function copiar(t){try{await navigator.clipboard.writeText(String(t||"")),aviso="Copiado! Agora cole no Instagram.",avisoErro=!1,desenhar()}catch(e){window.prompt("Copie o texto abaixo:",String(t||""))}}function dataLocalPadrao(){const d=new Date(Date.now()+36e5);d.setMinutes(0,0,0);const z=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())+"T"+z(d.getHours())+":"+z(d.getMinutes())}function carregarImagem(url){return new Promise((res,rej)=>{const i=new Image;i.crossOrigin="anonymous",i.onload=()=>res(i),i.onerror=()=>rej(new Error("Não consegui abrir uma das fotos.")),i.src=url})}function cobrir(ctx,img,x,y,w,h){const r=Math.max(w/img.width,h/img.height),iw=img.width*r,ih=img.height*r;ctx.save(),ctx.beginPath(),ctx.rect(x,y,w,h),ctx.clip(),ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih),ctx.restore()}function caber(ctx,img,x,y,w,h){const r=Math.min(w/img.width,h/img.height),iw=img.width*r,ih=img.height*r;ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih)}function quebrar(ctx,texto,largura,max){const pal=String(texto).split(/\s+/),l=[];let cur="";return pal.forEach(p=>{const t=cur?cur+" "+p:p;ctx.measureText(t).width>largura&&cur?(l.push(cur),cur=p):cur=t}),cur&&l.push(cur),l.length>max&&(l.length=max,l[max-1]=l[max-1].replace(/.?.?$/,"…")),l}function infoPeca(p){if(!p)return{semPreco:!1,nome:"",avista:"",cheio:"",codigo:"",tam:"",cores:"",cat:"",gen:"",comLink:!1};const tp=v=>String(typeof textoPlano=="function"?textoPlano(v):v||"").trim(),pri=v=>String(v||"").split(",")[0].trim(),semP=ehSemPreco_(p);return{semPreco:semP,nome:String(p.Nome||"").trim(),avista:semP?"":formatarReal(precoAvista(p)),cheio:Number(p.Preco)>0?formatarReal(p.Preco):"",codigo:String(p.Codigo||""),tam:tp(p.Tamanhos),cores:tp(p.Cores),cat:pri(p.Categoria),gen:pri(p.Genero),comLink:!!(nova&&nova.tipo==="story"&&nova.manual)}}const FONTE='"Helvetica Neue", Arial, sans-serif',LARANJA="#E67E22",VARIANTES_ELA=["ElausaTM🧡","EleusaTM🧡","ElasusamTM🧡","ElesusamTM🧡"],FONTE_MANUAL='"Segoe Script","Brush Script MT","Lucida Handwriting","Snell Roundhand",cursive',FONTE_T='"Poppins","Inter","Helvetica Neue",Arial,sans-serif',FONTE_I='"Inter","Helvetica Neue",Arial,sans-serif',BEGE="#F5F1E8",CINZA="#2C2C2C",OURO="#F39C12",PRETO="#1a1a1a",PLACEHOLDERS_=["nome","avista","cheio","codigo","tam","cores","cat","gen"];function especCustom_(c,info){const sp=JSON.parse(JSON.stringify(c.spec));if(Array.isArray(sp.camadas)){const sub2=t=>String(t==null?"":t).replace(/\{(nome|avista|cheio|codigo|tam|cores|cat|gen)\}/g,(m,k)=>info[k]==null?"":info[k]);return sp.camadas.forEach(q=>{if(q.tipo!=="texto")return;let t=sub2(q.t);const mx=Number(q.max)||0;mx>0&&t.length>mx&&(t=t.slice(0,Math.max(1,mx-1)).trim()+"…"),q.t=t}),sp.itens=sp.camadas.filter(q=>q.tipo==="texto"),sp.grupos=[],sp.fundo||(sp.fundo="foto"),sp}sp.grupos=Array.isArray(sp.grupos)?sp.grupos:[],sp.itens=Array.isArray(sp.itens)?sp.itens:[];const sub=t=>String(t==null?"":t).replace(/\{(nome|avista|cheio|codigo|tam|cores|cat|gen)\}/g,(m,k)=>info[k]==null?"":info[k]);return sp.itens.forEach(it=>{let t=sub(it.t);const mx=Number(it.max)||0;mx>0&&t.length>mx&&(t=t.slice(0,Math.max(1,mx-1)).trim()+"…"),it.t=t}),sp.fundo||(sp.fundo="foto"),sp}function posEspec_(r,info,tpl){return r&&r.itens&&info&&(info.semPreco&&r.itens.forEach(it=>{(it.k==="preco"||it.papel==="preco")&&(it.t="Consulte valor",delete it.big,it.tam=Math.round((it.tam||80)*.5),it.linhas=1)}),info.comLink||r.itens.forEach(it=>{(it.k==="zona"||it.papel==="zona")&&(it.t=ctaDoVisual_(tpl))})),r}function especTemplate(tpl,info,W,H){const cu=customPorId_(tpl),r=cu?especCustom_(cu,info||{}):especTemplateBase(tpl,info,W,H);return r&&cu&&cu.spec&&cu.spec.base&&(r.base=cu.spec.base),posEspec_(r,info,tpl)}function especTemplateBase(tpl,info,W,H){if(ARTES[tpl])return especArte(tpl,info,W,H);const story=H>W*1.5,preco=info.avista?info.avista+" à vista":"",selo=(t,grp)=>({k:"selo",rot:"Selo",t:t||"NOVIDADE",grp,tam:38,cor:PRETO,bg:LARANJA,padX:.7,padY:.38,radius:.18}),nome=(grp,o)=>Object.assign({k:"nome",rot:"Nome do produto",t:info.nome,grp,tam:66,cor:BEGE,linhas:2,sombra:!0},o||{}),precoIt=(grp,o)=>Object.assign({k:"preco",rot:"Preço",t:preco,grp,tam:88,cor:OURO,sombra:!0},o||{}),codigo=(grp,o)=>Object.assign({k:"codigo",rot:"Código",t:info.codigo?"Código "+info.codigo+" · TENKiTER Modas":"",grp,tam:34,cor:BEGE,peso:"normal",sombra:!0},o||{}),zona=(grp,t,o)=>Object.assign({k:"zona",rot:"Zona do link (texto padrão)",t,grp,tam:40,cor:BEGE,wz:.6,padY:.5,sombra:!1},o||{}),dy=story?.04:0;return tpl==="classico"?{fundo:"baixo",grupos:[{id:"a",anc:"t",y:.05,x:.05,al:"left"},{id:"b",anc:"b",y:.14+dy,x:.05,al:"left",w:.9,gap:8},{id:"c",anc:"b",y:.04+dy,x:.5,al:"center"}],itens:[selo("NOVIDADE","a"),nome("b"),precoIt("b"),codigo("b"),zona("c","www.tenkiter.com.br",{sub:{cor:LARANJA,w:3},wz:.6})]}:tpl==="promo"?{fundo:"ambos",grupos:[{id:"a",anc:"t",y:.05,x:.05,al:"left"},{id:"p",anc:"t",y:.115,x:.05,al:"left",w:.9},{id:"b",anc:"b",y:.2+dy,x:.05,al:"left",w:.9},{id:"c",anc:"b",y:.05+dy,x:.5,al:"center"}],itens:[selo("PROMOÇÃO","a"),precoIt("p",{tam:170}),nome("b",{tam:64}),zona("c","Compre Online",{cor:OURO,bg:"rgba(44,44,44,.62)",radius:.22,padY:.55})]}:tpl==="minimal"?{fundo:"baixo",grupos:[{id:"a",anc:"t",y:.05,x:.5,al:"center"},{id:"b",anc:"b",y:.15+dy,x:.5,al:"center",w:.88,gap:10},{id:"c",anc:"b",y:.05+dy,x:.5,al:"center"}],itens:[selo("NOVIDADE","a"),nome("b",{al:"center"}),precoIt("b"),zona("c",info.codigo?"Código "+info.codigo:"TENKiTER Modas",{wz:.7,setas:LARANJA,tam:38})]}:tpl==="rodape"?{fundo:"rodape",grupos:[{id:"b",anc:"m",y:.875,x:.05,al:"left",w:.44,gap:8},{id:"c",anc:"m",y:.875,x:.95,al:"right"}],itens:[nome("b",{tam:50}),precoIt("b",{tam:70}),zona("c","Toque e Compre",{wz:.42,bg:LARANJA,cor:CINZA,radius:.12,padY:.7,tam:40})]}:tpl==="lateral"?{fundo:"baixo-dir",grupos:[{id:"a",anc:"t",y:.05,x:.95,al:"right"},{id:"b",anc:"b",y:.2+dy,x:.95,al:"right",w:.7,gap:8},{id:"c",anc:"b",y:.08+dy,x:.95,al:"right"}],itens:[selo("NOVIDADE","a"),nome("b"),precoIt("b"),zona("c","@tenkitermodas",{wz:.5,borda:{cor:BEGE,w:2,dash:!0},padY:.55,tam:38})]}:tpl==="cabecalho"?{fundo:"topo",grupos:[{id:"b",anc:"t",y:.1,x:.05,al:"left",w:.88,gap:8},{id:"c",anc:"b",y:.03+dy,x:.5,al:"center"}],itens:[precoIt("b",{tam:110}),nome("b",{tam:60}),zona("c","www.tenkiter.com.br",{wz:1,fade:!0,padY:.7})]}:tpl==="energia"?{fundo:"energia",grupos:[{id:"b",anc:"m",y:.9,x:.05,al:"left",w:.44,gap:6},{id:"c",anc:"m",y:.9,x:.95,al:"right"}],itens:[nome("b",{tam:48,cor:PRETO,sombra:!1}),precoIt("b",{tam:68,cor:PRETO,sombra:!1}),zona("c","Clique Aqui",{wz:.4,bg:BEGE,cor:CINZA,radius:.16,padY:.65})]}:tpl==="blocos"?{fundo:"ambos",grupos:[{id:"a",anc:"t",y:.08,x:.05,al:"left",w:.88,gap:12},{id:"b",anc:"b",y:.15+dy,x:.05,al:"left",w:.9},{id:"c",anc:"b",y:.05+dy,x:.95,al:"right"}],itens:[selo("NOVIDADE","a"),nome("a"),precoIt("b",{tam:96}),zona("c","Ver no Site",{wz:.5,bg:BEGE,cor:CINZA,radius:.2,padY:.6,sombraCx:!0})]}:tpl==="editorial"?{fundo:"direita",grupos:[{id:"a",anc:"t",y:.2,x:.95,al:"right",w:.36,gap:6},{id:"c",anc:"b",y:.05+dy,x:.95,al:"right"}],itens:[precoIt("a",{tam:80,linhas:2}),nome("a",{tam:48,linhas:3}),codigo("a",{t:info.codigo||"",tam:28}),zona("c","WhatsApp →",{wz:.5,bl:{cor:LARANJA,w:5},txtAl:"left",padX:.5,padY:.45})]}:tpl==="cartao"?{fundo:"baixo-leve",grupos:[{id:"a",anc:"b",y:.05+dy,x:.5,al:"center",fw:.9,gap:10,caixa:{cor:BEGE,r:26,pad:28,sombra:!0}}],itens:[nome("a",{cor:CINZA,sombra:!1,tam:54,al:"center"}),precoIt("a",{cor:"#A85200",sombra:!1,tam:72}),zona("a","Chame no WhatsApp",{wz:"cheio",bg:CINZA,radius:.16,padY:.6,tam:42})]}:tpl==="elausa"?{fundo:"foto",grupos:[{id:"a",anc:"m",y:.72,x:.5,al:"center",w:.9}],itens:[{k:"marca",rot:"Texto",t:VARIANTES_ELA[0],grp:"a",tam:120,cor:"#fff",estilo:"italic",fonte:FONTE_MANUAL,sombra:!0,al:"center"}]}:{fundo:"foto",grupos:[],itens:[]}}function itensTemplate(tpl,info,W,H){return especTemplate(tpl,info,W,H).itens}const _mc=document.createElement("canvas").getContext("2d"),FAMS={poppins:'"Poppins","Inter",Arial,sans-serif',inter:'"Inter","Helvetica Neue",Arial,sans-serif',playfair:'"Playfair Display",Georgia,serif',dancing:'"Dancing Script","Brush Script MT",cursive',oswald:'"Oswald","Arial Narrow",Arial,sans-serif'},FAMS_ROT=[["","Padrão da marca"],["poppins","Poppins (títulos)"],["inter","Inter (texto corrido)"],["playfair","Playfair (elegante)"],["dancing","Dancing (manuscrita)"],["oswald","Oswald (chamada)"]],PESOS_ROT=[["normal","Normal"],["500","Médio"],["600","Semi-negrito"],["bold","Negrito"],["800","Extra-negrito"]],temEsp_=typeof CanvasRenderingContext2D!="undefined"&&"letterSpacing"in CanvasRenderingContext2D.prototype,espacoPx_=(c,tam)=>(Number(c.espac)||0)/100*tam;function fonteDe(it,tam){return(it.estilo?it.estilo+" ":"")+(it.peso||"bold")+" "+tam+"px "+(FAMS[it.fam]||it.fonte||(it.peso==="normal"?FONTE_I:FONTE_T))}const CREME="#F5F1E8",CREME2="#FBF8F2",LARANJA_TXT="#A85200",TXT_SUAVE="#555",ARTES={classico:1,promo:1,minimal:1,rodape:1,lateral:1,cabecalho:1,energia:1,blocos:1,editorial:1,cartao:1};function caminhoJanela(ctx,x0,y0,x1,y1,forma){const w=x1-x0;if(ctx.beginPath(),forma==="arco"){const r=w/2;ctx.moveTo(x0,y1),ctx.lineTo(x0,y0+r),ctx.arc(x0+r,y0+r,r,Math.PI,0),ctx.lineTo(x1,y1),ctx.closePath()}else if(forma==="cantos"){const r=Math.min(150,w*.3),s=26;ctx.moveTo(x0+r,y0),ctx.lineTo(x1-s,y0),ctx.arcTo(x1,y0,x1,y0+s,s),ctx.lineTo(x1,y1-r),ctx.arcTo(x1,y1,x1-r,y1,r),ctx.lineTo(x0+s,y1),ctx.arcTo(x0,y1,x0,y1-s,s),ctx.lineTo(x0,y0+r),ctx.arcTo(x0,y0,x0+r,y0,r),ctx.closePath()}else caixaArredondada(ctx,x0,y0,x1,y1,44)}function fotoNaRegiao(ctx,img,x,y,w,h,aj){if(aj==="inteira"){ctx.fillStyle="#222",ctx.fillRect(x,y,w,h);try{ctx.save(),ctx.filter="blur(30px)",cobrir(ctx,img,x-40,y-40,w+80,h+80),ctx.restore(),ctx.fillStyle="rgba(0,0,0,.25)",ctx.fillRect(x,y,w,h)}catch(e){}caber(ctx,img,x,y,w,h)}else cobrir(ctx,img,x,y,w,h)}function janelaFoto(ctx,img,x0,y0,x1,y1,forma,aj,borda){ctx.save(),ctx.shadowColor="rgba(0,0,0,.28)",ctx.shadowBlur=36,ctx.shadowOffsetY=12,ctx.fillStyle="#fff",caminhoJanela(ctx,x0,y0,x1,y1,forma),ctx.fill(),ctx.restore(),ctx.save(),caminhoJanela(ctx,x0,y0,x1,y1,forma),ctx.clip(),fotoNaRegiao(ctx,img,x0,y0,x1-x0,y1-y0,aj),ctx.restore(),borda&&(ctx.save(),ctx.strokeStyle=borda,ctx.lineWidth=6,caminhoJanela(ctx,x0,y0,x1,y1,forma),ctx.stroke(),ctx.restore())}function baseCreme(ctx,W,H,forte){const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,forte?CREME:CREME2),g.addColorStop(1,forte?"#EBE3D2":CREME),ctx.fillStyle=g,ctx.fillRect(0,0,W,H)}function curvaLado(ctx,W,H,lado,cor,prof){ctx.save(),ctx.fillStyle=cor,ctx.beginPath();const X=f=>lado==="dir"?W*(1-f):W*f;ctx.moveTo(lado==="dir"?W:0,0),ctx.lineTo(X(prof),0),ctx.bezierCurveTo(X(prof*.3),H*.26,X(prof*1.25),H*.56,X(prof*.5),H),ctx.lineTo(lado==="dir"?W:0,H),ctx.closePath(),ctx.fill(),ctx.restore()}function arcoLinha(ctx,cx,cy,r,cor,w,a0,a1){ctx.save(),ctx.strokeStyle=cor,ctx.lineWidth=w||3,ctx.beginPath(),ctx.arc(cx,cy,r,a0==null?0:a0,a1==null?Math.PI*2:a1),ctx.stroke(),ctx.restore()}function discoSuave(ctx,cx,cy,rx,ry,cor){ctx.save(),ctx.fillStyle=cor,ctx.beginPath(),ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2),ctx.fill(),ctx.restore()}function desenharArte(ctx,img,W,H,tpl,aj){const story=H>W*1.5,ty=story?H*.075:H*.035,by=story?H*.92:H*.965;tpl==="classico"?(baseCreme(ctx,W,H),curvaLado(ctx,W,H,"dir",LARANJA,.4),discoSuave(ctx,W*.64,H*.5,W*.4,H*.47,"rgba(255,255,255,.7)"),arcoLinha(ctx,0,H,W*.5,"rgba(230,126,34,.55)",3,-Math.PI/2,0),arcoLinha(ctx,0,H,W*.56,"rgba(230,126,34,.3)",2,-Math.PI/2,0),janelaFoto(ctx,img,W*.3,ty,W*.97,by,"arco",aj)):tpl==="promo"?(baseCreme(ctx,W,H,!0),curvaLado(ctx,W,H,"dir",LARANJA,.3),discoSuave(ctx,W*.68,H*.52,W*.36,H*.44,"rgba(255,255,255,.75)"),arcoLinha(ctx,W*.1,0,W*.34,"rgba(230,126,34,.5)",3,0,Math.PI/2),janelaFoto(ctx,img,W*.38,ty,W*.97,by,"arco",aj)):tpl==="minimal"?(cobrir(ctx,img,0,0,W,H),aj==="inteira"&&fundoFoto(ctx,img,W,H,"inteira"),ctx.save(),ctx.fillStyle=LARANJA,ctx.beginPath(),ctx.moveTo(0,0),ctx.lineTo(W*.4,0),ctx.bezierCurveTo(W*.3,H*.05,W*.08,H*.1,0,H*.2),ctx.closePath(),ctx.fill(),ctx.restore(),arcoLinha(ctx,0,0,W*.5,"rgba(255,255,255,.85)",3,0,Math.PI/2),arcoLinha(ctx,W,H,W*.42,"rgba(230,126,34,.9)",5,Math.PI,Math.PI*1.5)):tpl==="rodape"?(baseCreme(ctx,W,H),curvaLado(ctx,W,H,"dir",LARANJA,.27),arcoLinha(ctx,W*.08,0,W*.3,"rgba(230,126,34,.5)",3,0,Math.PI/2),arcoLinha(ctx,0,H,W*.36,"rgba(230,126,34,.4)",3,-Math.PI/2,0),janelaFoto(ctx,img,W*.42,ty,W*.98,by,"ret",aj)):tpl==="lateral"?(baseCreme(ctx,W,H,!0),discoSuave(ctx,W*.9,H*.18,W*.3,W*.3,"rgba(230,126,34,.18)"),arcoLinha(ctx,W,H,W*.42,"rgba(230,126,34,.5)",3,Math.PI,Math.PI*1.5),ctx.save(),ctx.fillStyle=LARANJA,caixaArredondada(ctx,W*.045,ty+24,W*.665,by+20,44),ctx.fill(),ctx.restore(),janelaFoto(ctx,img,W*.02,ty,W*.64,by,"cantos",aj)):tpl==="cabecalho"?(baseCreme(ctx,W,H),curvaLado(ctx,W,H,"esq","rgba(230,126,34,.9)",.09),discoSuave(ctx,W*.7,H*.5,W*.32,H*.45,"rgba(255,255,255,.7)"),arcoLinha(ctx,0,H,W*.46,"rgba(230,126,34,.5)",3,-Math.PI/2,0),janelaFoto(ctx,img,W*.42,ty,W*.98,by,"arco",aj)):tpl==="energia"?(baseCreme(ctx,W,H,!0),ctx.save(),ctx.fillStyle=LARANJA,ctx.beginPath(),ctx.arc(0,0,W*.4,0,Math.PI/2),ctx.lineTo(0,0),ctx.closePath(),ctx.fill(),ctx.restore(),arcoLinha(ctx,0,0,W*.47,"rgba(230,126,34,.45)",3,0,Math.PI/2),arcoLinha(ctx,W,H,W*.4,"rgba(230,126,34,.5)",3,Math.PI,Math.PI*1.5),janelaFoto(ctx,img,W*.4,ty,W*.98,by,"ret",aj)):tpl==="blocos"?(baseCreme(ctx,W,H),curvaLado(ctx,W,H,"dir",LARANJA,.42),discoSuave(ctx,W*.32,H*.5,W*.34,H*.46,"rgba(255,255,255,.7)"),arcoLinha(ctx,W,0,W*.3,"rgba(26,26,26,.25)",3,Math.PI/2,Math.PI),janelaFoto(ctx,img,W*.03,ty,W*.6,by,"arco",aj)):tpl==="editorial"?(baseCreme(ctx,W,H,!0),ctx.fillStyle=LARANJA,ctx.fillRect(0,0,W*.085,H),discoSuave(ctx,W*.5,H*.5,W*.34,H*.47,"rgba(255,255,255,.7)"),arcoLinha(ctx,W,H,W*.36,"rgba(230,126,34,.5)",3,Math.PI,Math.PI*1.5),janelaFoto(ctx,img,W*.13,ty,W*.66,by,"ret",aj)):tpl==="cartao"&&(baseCreme(ctx,W,H),discoSuave(ctx,W*.68,H*.5,W*.4,H*.48,"rgba(255,255,255,.75)"),arcoLinha(ctx,W,0,W*.32,"rgba(230,126,34,.5)",3,Math.PI/2,Math.PI),ctx.save(),ctx.fillStyle="rgba(26,26,26,.9)",caixaArredondada(ctx,W*.395,ty+22,W*.985,by+18,44),ctx.fill(),ctx.restore(),janelaFoto(ctx,img,W*.37,ty,W*.96,by,"cantos",aj))}function iconeCirculo(ctx,ic,cx,cy,r,cor){ctx.save(),ctx.strokeStyle=cor,ctx.fillStyle=cor,ctx.lineWidth=Math.max(2,r*.1),ctx.lineCap="round",ctx.lineJoin="round";const u=r*.5;if(ic==="tam"){ctx.strokeRect(cx-u*1.1,cy-u*.45,u*2.2,u*.9);for(let i=0;i<5;i++){const x=cx-u*.88+i*u*.44;ctx.beginPath(),ctx.moveTo(x,cy-u*.45),ctx.lineTo(x,cy+(i%2?-.05:.12)*u),ctx.stroke()}}else ic==="cor"?[[-.5,.15],[.5,.15],[0,-.5]].forEach(p=>{ctx.beginPath(),ctx.arc(cx+p[0]*u,cy+p[1]*u,u*.62,0,Math.PI*2),ctx.stroke()}):ic==="cat"?(ctx.beginPath(),ctx.moveTo(cx-u*.2,cy-u),ctx.lineTo(cx+u*.85,cy-u),ctx.lineTo(cx+u*.85,cy+u*.1),ctx.lineTo(cx-u*.15,cy+u*1.1),ctx.lineTo(cx-u*1.1,cy+u*.1),ctx.lineTo(cx-u*1.1,cy-u*.15),ctx.closePath(),ctx.stroke(),ctx.beginPath(),ctx.arc(cx+u*.45,cy-u*.5,u*.14,0,Math.PI*2),ctx.fill()):ic==="gen"?(ctx.beginPath(),ctx.moveTo(cx,cy+u*.95),ctx.bezierCurveTo(cx-u*1.8,cy-u*.2,cx-u*.8,cy-u*1.3,cx,cy-u*.4),ctx.bezierCurveTo(cx+u*.8,cy-u*1.3,cx+u*1.8,cy-u*.2,cx,cy+u*.95),ctx.stroke()):ic==="cod"?(ctx.beginPath(),[[-.35,-1],[-.35,1],[.35,-1],[.35,1]].forEach((p,i)=>{i%2===0?ctx.moveTo(cx+p[0]*u,cy+p[1]*u):ctx.lineTo(cx+p[0]*u,cy+p[1]*u)}),ctx.moveTo(cx-u,cy-u*.35),ctx.lineTo(cx+u,cy-u*.35),ctx.moveTo(cx-u,cy+u*.35),ctx.lineTo(cx+u,cy+u*.35),ctx.stroke()):ic==="globo"?(ctx.beginPath(),ctx.arc(cx,cy,u*1.05,0,Math.PI*2),ctx.stroke(),ctx.beginPath(),ctx.ellipse(cx,cy,u*.45,u*1.05,0,0,Math.PI*2),ctx.stroke(),ctx.beginPath(),ctx.moveTo(cx-u*1.05,cy),ctx.lineTo(cx+u*1.05,cy),ctx.stroke()):ic==="zap"&&(ctx.beginPath(),ctx.arc(cx,cy,u*1.1,.3*Math.PI,2.3*Math.PI),ctx.lineTo(cx-u*1.18,cy+u*1.3),ctx.lineTo(cx-u*.45,cy+u*.98),ctx.closePath(),ctx.stroke(),ctx.lineWidth=Math.max(3,r*.2),ctx.beginPath(),ctx.moveTo(cx-u*.45,cy-u*.5),ctx.quadraticCurveTo(cx-u*.45,cy+u*.5,cx+u*.5,cy+u*.45),ctx.stroke());ctx.restore()}function larguraT(ctx,txt,tam,track){return ctx.measureText(txt).width+(track?track*tam*Math.max(0,txt.length-1):0)}function desenharTrack(ctx,txt,x,y,tam,track,al){const w=larguraT(ctx,txt,tam,track);let cx=al==="center"?x-w/2:al==="right"?x-w:x;ctx.textAlign="left";for(const ch of txt)ctx.fillText(ch,cx,y),cx+=ctx.measureText(ch).width+track*tam}function dividirNome(txt,maxL){const pal=String(txt).trim().split(/\s+/).filter(Boolean);if(pal.length<=1)return[pal.join(" ")];const n=Math.min(maxL,pal.length),total=pal.join(" ").length,alvo=total/n,linhas=[];let cur=[];return pal.forEach((p,i)=>{const resto=pal.length-i,faltam=n-linhas.length-1;cur.push(p);const len=cur.join(" ").length;linhas.length<n-1&&len>=alvo*.85&&resto-1>=faltam&&(linhas.push(cur.join(" ")),cur=[])}),cur.length&&linhas.push(cur.join(" ")),linhas}function estiloLinha(it,i,n){if(it.stack==="pilha"){const ponta=(i===0||i===n-1)&&n>2;return{peso:ponta?"500":"bold",cor:ponta?it.cor:it.cor2}}return{peso:"bold",cor:i===0?it.cor:it.cor2}}function fonteLinha(it,tam,peso){return peso+" "+tam+"px "+FONTE_T}function medirEspecial(it,larg){const txt=String(it.t==null?"":it.t).trim();if(!txt)return null;const base=Math.max(12,Math.round(it.tam*(it.mult||1)));if(it.track||it.vert){const maxL=it.linhas||1;let tam=base,linhas;for(;;){_mc.font=fonteDe(it,tam);const cab=t=>larguraT(_mc,t,tam,it.track||0),pal=txt.split(/\s+/);linhas=[];let cur="";pal.forEach(p=>{const t=cur?cur+" "+p:p;cab(t)>(it.vert?1e9:larg)&&cur?(linhas.push(cur),cur=p):cur=t}),cur&&linhas.push(cur);const lw2=Math.max.apply(null,linhas.map(cab));if(linhas.length<=maxL&&(it.vert?lw2<=(it.vmax||600):lw2<=larg+.5)||tam<=base*.5)break;tam=Math.floor(tam*.94)}_mc.font=fonteDe(it,tam);const lh=tam*1.35,lw=Math.max.apply(null,linhas.map(l=>larguraT(_mc,l,tam,it.track||0)));return it.vert?{tam,linhas,lh,padX:0,padY:0,lw,w:lh*linhas.length,h:lw}:{tam,linhas,lh,padX:0,padY:0,lw,w:lw,h:lh*linhas.length}}if(it.stack){const maxL=it.stack==="pilha"?4:2;let tam=base,linhas=dividirNome(txt,maxL);for(;;){const lw=Math.max.apply(null,linhas.map((l,i)=>(_mc.font=fonteLinha(it,tam,estiloLinha(it,i,linhas.length).peso),_mc.measureText(l).width)));if(lw<=larg+.5||tam<=base*.4){var w=lw;break}tam=Math.floor(tam*.94)}const lh=tam*1.12;return{tam,linhas,lh,padX:0,padY:0,lw:w,w,h:lh*linhas.length}}if(it.big){const mt=/^(R\$)\s*(\d[\d.]*)(?:,(\d{2}))?\s*(.*)$/.exec(txt);if(!mt)return null;const padX=(it.padX||0)*base,padY=(it.padY||0)*base,livre=Math.max(40,larg-padX*2);let tam=base,partes;for(;;){_mc.font="bold "+Math.round(tam*.42)+"px "+FONTE_T;const wr=_mc.measureText("R$").width;_mc.font="bold "+tam+"px "+FONTE_T;const wi=_mc.measureText(mt[2]).width;_mc.font="bold "+Math.round(tam*.5)+"px "+FONTE_T;const wc=mt[3]?_mc.measureText(","+mt[3]).width:0;_mc.font="500 "+Math.round(tam*.4)+"px "+FONTE_T;const wv=mt[4]?_mc.measureText(mt[4]).width:0,lw=wr+tam*.06+wi+wc;if(partes={wr,wi,wc,wv,lw,mt},Math.max(lw,wv)<=livre+.5||tam<=base*.4)break;tam=Math.floor(tam*.94)}const hv=mt[4]?tam*.5:0,hh=tam*.98+hv;return{tam,linhas:[txt],lh:tam,padX,padY,lw:Math.max(partes.lw,partes.wv),w:Math.max(partes.lw,partes.wv)+padX*2,h:hh+padY*2,big:partes}}if(it.pill){const total=(it.wz==="cheio",larg),h=base*2.4,d=h*.62,ocupado2=h*.35+d+h*.3+(it.seta?h*.5:h*.25),livre=Math.max(60,total-ocupado2);let tam=base,linhas;const maxL=it.linhas||1;for(;;){_mc.font="bold "+tam+"px "+FONTE_T,linhas=quebrar(_mc,txt,livre,maxL);const lw=Math.max.apply(null,linhas.map(l=>_mc.measureText(l).width)),cortou=linhas.join(" ")!==txt.replace(/\s+/g," ");if(lw<=livre+.5&&!cortou||tam<=base*.5)break;tam=Math.floor(tam*.94)}const hh=Math.max(h*.8,(linhas.length>1?tam*2.3:tam*1.18)+base*1.05);return{tam,linhas,lh:tam*1.12,padX:0,padY:0,lw:0,w:0,h:Math.max(hh,h*.9),pill:{h:Math.max(hh,h*.9),d:Math.max(hh,h*.9)*.62}}}if(it.chip){const d=base*2.1,gap=base*.5,livre=Math.max(60,larg-d-gap);let tam=base,linhas;const maxL=it.linhas||2;for(;;){_mc.font=fonteDe(Object.assign({},it,{peso:"bold"}),tam),linhas=quebrar(_mc,txt,livre,maxL);const lw2=Math.max.apply(null,linhas.map(l=>_mc.measureText(l).width)),cortou=linhas.join(" ")!==txt.replace(/\s+/g," ");if(lw2<=livre+.5&&!cortou||tam<=base*.55)break;tam=Math.floor(tam*.94)}_mc.font=fonteDe(Object.assign({},it,{peso:"bold"}),tam);const lw=Math.max.apply(null,linhas.map(l=>_mc.measureText(l).width)),lh=tam*1.2;return{tam,linhas,lh,padX:0,padY:0,lw,w:d+gap+lw,h:Math.max(d,linhas.length*lh),chip:{d,gap}}}return null}function pilulaCaminho(ctx,x0,y0,x1,y1){caixaArredondada(ctx,x0,y0,x1,y1,(y1-y0)/2)}function desenharEspecial(ctx,it,W,H){const m=it.m,r=it.r,cx=(r.x0+r.x1)/2,cy=(r.y0+r.y1)/2;if(ctx.save(),ctx.textBaseline="alphabetic",it.track&&!it.vert){ctx.font=fonteDe(it,m.tam),ctx.fillStyle=it.cor||CINZA;const al=it.ial==="center"?"center":it.ial==="right"?"right":"left",xx=al==="center"?cx:al==="right"?r.x1:r.x0;m.linhas.forEach((l,n)=>desenharTrack(ctx,l,xx,r.y0+n*m.lh+m.tam*1,m.tam,it.track,al))}else if(it.vert)ctx.font=fonteDe(it,m.tam),ctx.fillStyle=it.cor||CINZA,ctx.translate(cx,cy),ctx.rotate(-Math.PI/2),m.linhas.forEach((l,n)=>desenharTrack(ctx,l,0,(n-(m.linhas.length-1)/2)*m.lh+m.tam*.35,m.tam,it.track||0,"center"));else if(it.stack){const al=it.ial==="center"?"center":it.ial==="right"?"right":"left",xx=al==="center"?cx:al==="right"?r.x1:r.x0;m.linhas.forEach((l,i)=>{const s=estiloLinha(it,i,m.linhas.length);ctx.font=fonteLinha(it,m.tam,s.peso),ctx.fillStyle=s.cor,ctx.textAlign=al,ctx.fillText(l,xx,r.y0+i*m.lh+m.tam*.92)})}else if(it.big){const b=m.big,mt=b.mt;if(it.bg){ctx.save(),it.sombraCx&&(ctx.shadowColor="rgba(0,0,0,.3)",ctx.shadowBlur=14,ctx.shadowOffsetY=6),ctx.fillStyle=it.bg;const x0=it.sangra==="esq"?0:r.x0,x1=it.sangra==="dir"?W:r.x1;caixaArredondada(ctx,x0,r.y0,x1,r.y1,it.rpx||26),ctx.fill(),ctx.restore()}it.borda2&&(ctx.save(),ctx.strokeStyle=it.borda2,ctx.lineWidth=3,caixaArredondada(ctx,r.x0+12,r.y0+12,r.x1+12,r.y1+12,it.rpx||26),ctx.stroke(),ctx.restore());const xi=r.x0+m.padX+(r.x1-r.x0-m.padX*2-b.lw)/(it.alP==="left"?1e9:2),top=r.y0+m.padY,bi=top+m.tam*.8;ctx.fillStyle=it.cor,ctx.textAlign="left",ctx.font="bold "+Math.round(m.tam*.42)+"px "+FONTE_T,ctx.fillText("R$",xi,bi-m.tam*.38),ctx.font="bold "+m.tam+"px "+FONTE_T,ctx.fillText(mt[2],xi+b.wr+m.tam*.06,bi),mt[3]&&(ctx.font="bold "+Math.round(m.tam*.5)+"px "+FONTE_T,ctx.fillText(","+mt[3],xi+b.wr+m.tam*.06+b.wi,bi-m.tam*.3)),mt[4]&&(ctx.font="500 "+Math.round(m.tam*.4)+"px "+FONTE_T,ctx.textAlign=it.vistaAl==="left"?"left":"right",ctx.fillText(mt[4],it.vistaAl==="left"?xi:xi+b.lw,bi+m.tam*.42))}else if(it.pill){const h=r.y1-r.y0,d=m.pill.d,estilo=it.estilo||"cheio";ctx.save(),estilo==="cheio"?(ctx.shadowColor="rgba(0,0,0,.25)",ctx.shadowBlur=12,ctx.shadowOffsetY=5,ctx.fillStyle=it.bg||LARANJA,pilulaCaminho(ctx,r.x0,r.y0,r.x1,r.y1),ctx.fill()):(ctx.fillStyle=it.bg||"rgba(255,255,255,.9)",pilulaCaminho(ctx,r.x0,r.y0,r.x1,r.y1),ctx.fill(),ctx.strokeStyle=it.corBorda||LARANJA,ctx.lineWidth=4,pilulaCaminho(ctx,r.x0+2,r.y0+2,r.x1-2,r.y1-2),ctx.stroke()),ctx.restore();const ic=/whats|zap/i.test(it.t)?"zap":"globo",corI=it.cor,ix=r.x0+h*.35+d/2;iconeCirculo(ctx,ic,ix,cy,d/2,corI),ctx.strokeStyle=corI,ctx.globalAlpha=.45,ctx.lineWidth=2,ctx.beginPath(),ctx.moveTo(ix+d/2+h*.15,r.y0+h*.25),ctx.lineTo(ix+d/2+h*.15,r.y1-h*.25),ctx.stroke(),ctx.globalAlpha=1;const tx0=ix+d/2+h*.3,tx1=r.x1-(it.seta?h*.5:h*.25);if(ctx.font="bold "+m.tam+"px "+FONTE_T,ctx.fillStyle=corI,ctx.textAlign="left",m.linhas.forEach((l,n)=>ctx.fillText(l,tx0,cy-(m.linhas.length-1)*m.lh/2+n*m.lh+m.tam*.36)),it.seta){ctx.strokeStyle=corI,ctx.lineWidth=Math.max(3,h*.06),ctx.lineCap="round",ctx.lineJoin="round";const ax=r.x1-h*.5,as=h*.13;ctx.beginPath(),ctx.moveTo(ax,cy-as),ctx.lineTo(ax+as,cy),ctx.lineTo(ax,cy+as),ctx.stroke()}}else if(it.chip){const c=m.chip,rr=c.d/2,ix=r.x0+rr,cyy=cy;ctx.fillStyle="rgba(230,126,34,.16)",ctx.beginPath(),ctx.arc(ix,cyy,rr,0,Math.PI*2),ctx.fill(),ctx.strokeStyle=LARANJA,ctx.lineWidth=3,ctx.beginPath(),ctx.arc(ix,cyy,rr-1.5,0,Math.PI*2),ctx.stroke(),iconeCirculo(ctx,it.chip.ic,ix,cyy,rr*.82,LARANJA_TXT),ctx.font=fonteDe(Object.assign({},it,{peso:"bold"}),m.tam),ctx.fillStyle=it.cor||CINZA,ctx.textAlign="left",m.linhas.forEach((l,n)=>ctx.fillText(l,r.x0+c.d+c.gap,cyy-(m.linhas.length-1)*m.lh/2+n*m.lh+m.tam*.36))}return ctx.restore(),{k:it.k,x0:r.x0,y0:r.y0,x1:r.x1,y1:r.y1}}const ESPECIAL=it=>it.track||it.vert||it.stack||it.big||it.pill||it.chip;function especArte(tpl,info,W,H){const story=H>W*1.5,sy=story?.06:0,by=story?.055:0,preco=info.avista?info.avista+" à vista":"",cta=info.comLink?"Toque no link":null,nome=(grp,o)=>Object.assign({k:"nome",rot:"Nome do produto",t:info.nome,grp,tam:62,cor:CINZA,cor2:LARANJA_TXT,stack:"duo"},o||{}),precoG=(grp,o)=>Object.assign({k:"preco",rot:"Preço",t:preco,grp,tam:120,cor:CINZA,big:!0},o||{}),botao=(grp,texto,o)=>Object.assign({k:"zona",rot:"Zona do link (botão)",t:cta||texto,grp,tam:34,pill:!0,wz:.5,bg:LARANJA,cor:PRETO,estilo:"cheio",seta:!0},o||{}),lema=(grp,t,o)=>Object.assign({k:"lema",rot:"Frase pequena",t,grp,tam:24,track:.28,peso:"normal",cor:TXT_SUAVE,linhas:4},o||{}),chip=(grp,n,ic,t,o)=>Object.assign({k:"chip"+n,rot:"Detalhe "+n,t,grp,tam:27,chip:{ic},cor:CINZA,linhas:2},o||{}),selo=(grp,t,o)=>Object.assign({k:"selo",rot:"Selo",t,grp,tam:30,cor:PRETO,bg:LARANJA,padX:.8,padY:.4,radius:.5,peso:"bold"},o||{}),c3=g2=>[info.tam?chip(g2,1,"tam","Tamanhos "+info.tam):null,info.cores?chip(g2,2,"cor","Cores "+info.cores):null,info.cat||info.gen?chip(g2,3,info.cat?"cat":"gen",[info.cat,info.gen].filter(Boolean).join(" · ")):null].filter(Boolean),lemaTxt=[info.gen,info.cat].filter(Boolean).join(" ").toUpperCase()||"TENKiTER MODAS",codigoTxt=info.codigo?"CÓDIGO "+info.codigo:"";let g=[],it=[];return tpl==="classico"?(g=[{id:"a",anc:"t",y:.07+sy,x:.045,al:"left",w:.22,gap:10},{id:"c",anc:"m",y:.46,x:.04,al:"left",w:.27,gap:18},{id:"k",anc:"b",y:.04+by,x:.04,al:"left",fw:.55,gap:10,caixa:{cor:"#FFFFFF",r:26,pad:22,sombra:!0}}],it=[selo("a","NOVIDADE"),lema("a",lemaTxt)].concat(c3("c").slice(0,3),[nome("k",{tam:50}),precoG("k",{tam:108,alP:"left",vistaAl:"left"}),codigo_(info,"k"),botao("k","Chame no WhatsApp",{wz:"cheio"})].filter(Boolean))):tpl==="promo"?(g=[{id:"a",anc:"t",y:.07+sy,x:.05,al:"left",w:.3,gap:14},{id:"p",anc:"m",y:.38,x:.05,al:"left",w:.3,gap:10},{id:"k",anc:"b",y:.05+by,x:.05,al:"left",w:.34,gap:12}],it=[selo("a","NOVIDADE"),nome("a",{tam:54,linhas:3}),lema("a",lemaTxt,{linhas:2,tam:22}),precoG("p",{tam:104,vistaAl:"left",alP:"left"}),codigo_(info,"p"),botao("k","Chame no WhatsApp",{wz:"cheio",linhas:2,tam:30})].filter(Boolean)):tpl==="minimal"?(g=[{id:"a",anc:"t",y:.05+sy,x:.05,al:"left",w:.3},{id:"k",anc:"b",y:.04+by,x:.5,al:"center",fw:.9,gap:10,caixa:{cor:"#FFFFFF",r:30,pad:26,sombra:!0}}],it=[selo("a","NOVIDADE",{cor:PRETO}),precoG("k",{tam:104,linhas:1,alP:"center",vistaAl:"right"}),nome("k",{tam:52,al:"center",stack:"duo"}),botao("k","Chame no WhatsApp",{wz:"cheio",bg:LARANJA,seta:!1})]):tpl==="rodape"?(g=[{id:"a",anc:"t",y:.06+sy,x:.05,al:"left",w:.34,gap:12},{id:"c",anc:"m",y:.43,x:.05,al:"left",w:.34,gap:16},{id:"p",anc:"b",y:.18+by,x:.05,al:"left",w:.34,gap:10},{id:"k",anc:"b",y:.05+by,x:.05,al:"left",w:.34}],it=[nome("a",{tam:50,linhas:3}),lema("a",lemaTxt,{linhas:2,tam:20})].concat(c3("c"),[precoG("p",{tam:92,bg:LARANJA,padX:.28,padY:.2,rpx:24,sombraCx:!0}),botao("k","Chame no WhatsApp",{wz:"cheio",estilo:"contorno",bg:"#FFFFFF",cor:CINZA,linhas:2,tam:28})])):tpl==="lateral"?(g=[{id:"p",anc:"t",y:.06+sy,x:.97,al:"right",w:.31,gap:10},{id:"a",anc:"m",y:.5,x:.97,al:"right",w:.31,gap:12},{id:"k",anc:"b",y:.05+by,x:.97,al:"right",w:.31,gap:10}],it=[precoG("p",{tam:88,bg:LARANJA,padX:.28,padY:.2,rpx:22,sangra:"dir",sombraCx:!0,vistaAl:"right"}),nome("a",{tam:50,linhas:3,al:"right",stack:"duo"}),lema("a",lemaTxt,{linhas:2,tam:20,al:"right"}),selo("k","NOVIDADE"),botao("k","Chame no WhatsApp",{wz:"cheio",linhas:2,tam:26,seta:!1})]):tpl==="cabecalho"?(g=[{id:"a",anc:"t",y:.06+sy,x:.05,al:"left",w:.35,gap:10},{id:"p",anc:"m",y:.45,x:0,al:"left",w:.4,gap:8},{id:"c",anc:"b",y:.2+by,x:.05,al:"left",w:.35,gap:14},{id:"k",anc:"b",y:.05+by,x:.05,al:"left",w:.35}],it=[lema("a",lemaTxt,{linhas:2,tam:20}),nome("a",{tam:70,linhas:3,stack:"pilha"}),precoG("p",{tam:88,bg:LARANJA,padX:.4,padY:.2,rpx:26,sangra:"esq",vistaAl:"left",alP:"left"})].concat(c3("c"),[botao("k","Chame no WhatsApp",{wz:"cheio",linhas:2,tam:27,seta:!1})])):tpl==="energia"?(g=[{id:"a",anc:"t",y:.06+sy,x:.05,al:"left",w:.33,gap:12},{id:"p",anc:"m",y:.42,x:.05,al:"left",w:.33,gap:10},{id:"c",anc:"b",y:.2+by,x:.05,al:"left",w:.33,gap:14},{id:"k",anc:"b",y:.05+by,x:.05,al:"left",w:.33}],it=[nome("a",{tam:52,linhas:3,cor:PRETO,cor2:PRETO}),precoG("p",{tam:100,cor:PRETO,bg:"rgba(255,255,255,.0)",alP:"left",vistaAl:"left",padX:0,padY:0})].concat(c3("c"),[botao("k","Chame no WhatsApp",{wz:"cheio",linhas:2,tam:27})]),it[0]=Object.assign(it[0],{cor:PRETO,cor2:PRETO})):tpl==="blocos"?(g=[{id:"a",anc:"t",y:.12+sy,x:.97,al:"right",w:.34,gap:10},{id:"p",anc:"m",y:.62,x:.97,al:"right",w:.34,gap:10},{id:"k",anc:"b",y:.05+by,x:.97,al:"right",w:.34}],it=[lema("a",lemaTxt,{linhas:2,tam:20,al:"right",cor:PRETO}),nome("a",{tam:66,linhas:4,stack:"pilha",al:"right",cor:PRETO,cor2:PRETO}),precoG("p",{tam:92,bg:"#FFFFFF",cor:PRETO,padX:.3,padY:.2,rpx:22,borda2:PRETO,vistaAl:"right"}),botao("k","Chame no WhatsApp",{wz:"cheio",estilo:"contorno",bg:"#FFFFFF",cor:PRETO,corBorda:PRETO,linhas:2,tam:26,seta:!1})]):tpl==="editorial"?(g=[{id:"v",anc:"m",y:.5,x:.0425,al:"center",w:.07},{id:"a",anc:"t",y:.06+sy,x:.96,al:"right",w:.29,gap:10},{id:"p",anc:"m",y:.5,x:.96,al:"right",w:.29,gap:10},{id:"c",anc:"b",y:.14+by,x:.96,al:"right",w:.29,gap:12},{id:"k",anc:"b",y:.045+by,x:.96,al:"right",w:.29}],it=[lema("v",lemaTxt,{vert:!0,k:"lema",tam:22,cor:PRETO,vmax:H*.7}),nome("a",{tam:48,linhas:3,al:"right"}),precoG("p",{tam:78,bg:LARANJA,padX:.3,padY:.2,rpx:22,sombraCx:!0,vistaAl:"right"})].concat(c3("c").slice(0,2),[botao("k","Chame no WhatsApp",{wz:"cheio",linhas:2,tam:24,seta:!1})])):tpl==="cartao"&&(g=[{id:"a",anc:"t",y:.06+sy,x:.04,al:"left",w:.3,gap:10},{id:"n",anc:"m",y:.42,x:.04,al:"left",w:.3,gap:12},{id:"c",anc:"b",y:.2+by,x:.04,al:"left",w:.3,gap:12},{id:"k",anc:"b",y:.05+by,x:.04,al:"left",w:.3,gap:10}],it=[lema("a",[info.gen,info.cat,info.tam?"TAM "+info.tam:"",info.cores].filter(Boolean).join(" · ").toUpperCase()||lemaTxt,{linhas:4,tam:20}),nome("n",{tam:48,linhas:3,stack:"pilha"}),precoG("c",{tam:82,vistaAl:"left",alP:"left",cor:LARANJA_TXT}),botao("k","Chame no WhatsApp",{wz:"cheio",estilo:"contorno",bg:"#FFFFFF",cor:CINZA,linhas:2,tam:25})]),{fundo:"arte",grupos:g,itens:it}}function codigo_(info,grp){return info.codigo?{k:"codigo",rot:"Código",t:"CÓDIGO "+info.codigo,grp,tam:22,track:.2,peso:"normal",cor:TXT_SUAVE}:null}const MAX_PADRAO={nome:40,preco:30,codigo:20,tam:30,cores:30,cat:32,zona:26,selo:16,extra:60},PAPEIS=[["extra","Texto livre","Seu texto"],["nome","Nome do produto","{nome}"],["preco","Preço","{avista} à vista"],["codigo","Código","Código {codigo}"],["tam","Tamanhos","Tamanhos: {tam}"],["cores","Cores","Cores: {cores}"],["cat","Categoria e gênero","{cat} · {gen}"],["zona","Botão / zona do link","Compre online"],["selo","Selo","NOVIDADE"]],GUIA_CODIGO=['GUIA PARA QUEM EDITAR ESTE CÓDIGO (pessoa ou IA). A chave "_guia" é só explicação: pode ficar ou sair, o sistema ignora.','FORMATO: JSON válido (sem comentários, sem vírgula sobrando). Responda SEMPRE com o JSON inteiro, mantendo "camadas" e todos os "k".','TELA: imagem de 1080 px de largura. Feed = 1080x1350, Story = 1080x1920. A FOTO DO PRODUTO fica sempre por baixo (se existir a camada "foto", ela define o espaço da foto); as "camadas" são desenhadas por cima, na ordem da lista (a última fica na frente).',"COORDENADAS (frações): x = CENTRO na horizontal (0 esquerda, 0.5 meio, 1 direita); y = CENTRO na vertical (0 topo, 1 base); w = largura como fração da LARGURA da imagem; h = altura como fração da LARGURA (não da altura: assim a caixa mantém a proporção no Feed e no Story); giro = graus de -180 a 180, em volta do centro.",'camada tipo "texto": t = texto (aceita {nome} {avista} {cheio} {codigo} {tam} {cores} {cat} {gen}, que viram os dados do produto); tam = tamanho da letra em px (a letra encolhe sozinha, até 45%, se o texto não couber na caixa w x h); linhas = máximo de linhas; max = máximo de letras (passou disso vira "…"; 0 = sem limite); cor; peso "bold" ou "normal"; al "left", "center" ou "right"; bg = cor da caixa atrás do texto (opcional) e raio = canto arredondado em px; sombra true/false; opac de 0 a 1.','esp (só em texto, opcional): estilo especial copiado dos visuais prontos, ex. {"big":true} = preço grande (R$ pequeno + número grande + ,centavos + "à vista"; o texto precisa começar com "R$ 99,90"), {"pill":true,"seta":true} = botão arredondado com ícone, {"chip":{"ic":"tam"}} = linha com ícone em círculo (ic: tam | cor | cat), {"track":0.2} = letras espaçadas, {"vert":true} = texto na vertical, {"stack":true} = nome em duas cores (usa cor e cor2); "up":true = tudo em MAIÚSCULAS. Nesses, a altura da caixa é calculada sozinha; mexa em w, tam e cor. Para texto comum, apague "esp".','papel (só em texto, opcional): "preco" = quando o produto está marcado "Sem preço" o texto vira "Consulte valor"; "zona" = botão/zona do link do Story: sem link aparece o CTA configurado do visual (padrão www.tenkitermodas.com.br). Outros papéis (nome, codigo, tam, cores, cat, selo, extra) só definem o limite de letras padrão.','camada tipo "forma": forma = "ret" (retângulo, com raio de canto em px), "elipse" (círculo/oval), "linha" (traço fino, use h pequeno, ex. 0.005), "coracao", "estrela", "losango", "triangulo", "seta", "faisca" (brilho de 4 pontas), "pin" (local), "caminhao" (entrega), "sacola", "cabide" ou "balao"; cor e, se quiser degradê de cima para baixo, cor2; borda = {"cor":"#fff","w":4}; opac; sombra true/false.','camada tipo "imagem" (logo, figurinha, selo — fica em posição fixa em toda postagem): src = endereço https:// da imagem (NUNCA invente um endereço: copie um que já esteja no código; novas imagens só pelo botão “Imagem / logo” do editor); fit = "contain" (inteira, padrão) ou "cover" (preenche e corta); flip true espelha; raio = canto arredondado em px; sombra; opac; giro. w e h seguem a mesma regra das outras camadas.','camada tipo "foto" (opcional, no máximo UMA, sempre a mais ao fundo — o sistema a mantém no começo da lista): é a foto do produto como elemento. x,y,w,h definem o espaço que ela ocupa; "cheia": true = ocupa a tela toda (Feed e Story); fit "cover" (corta para preencher) ou "contain"; forma "ret" | "elipse" | "arco"; raio, borda, sombra. O que fica ATRÁS da foto é a cor "fundoCor" do visual (ex. "#F5F1E8"). Nenhuma outra camada fica atrás da foto. Não combina com fundo "arte".','texto, tipografia e estilo: fam = "poppins" (títulos) | "inter" (texto corrido) | "playfair" (elegante) | "dancing" (manuscrita) | "oswald" (chamada); peso = "normal" | "500" | "600" | "bold" | "800"; estilo = "italic"; caixa = "alta" (MAIÚSCULAS); espac = espaço entre letras em centésimos de letra (0 a 30); contorno = {"cor":"#0d0d0d","w":4}.',"bloq: true (em qualquer camada) = travada: não se move ao arrastar no editor (boa para logo e figuras fixas). Não muda o desenho final.",'fundo = efeito escuro/colorido sobre a foto: foto (nenhum) | baixo | baixo-leve | ambos | topo | baixo-dir | direita | rodape | energia. Para os visuais prontos desenhados, fundo "arte" exige "base" com o id do visual (ex. "classico").','LIMITES PADRÃO DE LETRAS por papel: nome 40, preco 16, codigo 20, tam 30, cores 30, cat 32, zona 26, selo 16, extra 60. Pode mudar em cada camada ("max").','CADA camada precisa de "k" ÚNICO (minúsculas e números, sem espaço) e de "tipo". "rot" é só o nome que aparece na lista. Cores: #RRGGBB ou rgba(...).',"MARCA: laranja #E67E22, bege #F5F1E8, cinza #2C2C2C, ouro #F39C12. Fundo laranja SEMPRE com letra preta (#0d0d0d), nunca branca. Texto sobre foto precisa de contraste (use sombra true ou uma forma escura atrás).","DICA: no Story, o rodapé (cerca de 12% de baixo) fica sob a barra de resposta do Instagram: evite texto importante com y acima de 0.92."];function caixaDaCamada_(c,W,H){return c&&c.tipo==="foto"&&c.cheia?{cx:W/2,cy:H/2,w:W,h:H,a:0}:{cx:(Number(c.x)||0)*W,cy:(Number(c.y)||0)*H,w:Math.max(4,(Number(c.w)||.2)*W),h:Math.max(4,(Number(c.h)||.1)*W),a:(Number(c.giro)||0)*Math.PI/180}}function medirTextoCamada_(c,bw,bh){let txt=String(c.t==null?"":c.t).trim();if(!txt)return null;c.caixa==="alta"&&(txt=txt.toUpperCase());const base=Math.max(10,Math.round((Number(c.tam)||40)*(c.mult||1))),pad=c.bg?Math.round(base*.35):0,livre=Math.max(20,bw-pad*2),maxL=Math.max(1,Math.min(8,Number(c.linhas)||1));let tam=base,linhas;for(;;){_mc.font=fonteDe(c,tam),temEsp_&&(_mc.letterSpacing=espacoPx_(c,tam)+"px"),linhas=quebrar(_mc,txt,livre,maxL);const lw=Math.max.apply(null,linhas.map(l=>_mc.measureText(l).width)),cortou=linhas.join(" ").replace(/\s+/g," ")!==txt.replace(/\s+/g," ");if(lw<=livre+.5&&!cortou&&linhas.length*tam*1.18<=bh-pad*2+.5||tam<=Math.max(10,base*.45))break;tam=Math.max(10,Math.floor(tam*.94))}return temEsp_&&(_mc.letterSpacing="0px"),{tam,linhas,lh:tam*1.18,pad}}let LD_=null,PEND_=null;const GEO_=["x","y","w","h","tam","giro"],ativo_=c=>LD_&&LD_.c===c||PEND_&&PEND_.c===c,fmtDe_=(W,H)=>H/W>1.5?"story":"feed";function ovDe_(c,W,H){if(!c||!c.ov||c.tipo==="foto"||ativo_(c))return c;const o=c.ov[fmtDe_(W,H)];return o?Object.assign({},c,o):c}/* ====== v1.9 (18/10/2026, Pablo): quem posta mexe em TODO elemento da arte + menu ➕ Adicionar ======

   - Cada camada do visual (texto, forma, PNG/emoji) e cada elemento ADICIONADO na hora (nova.ext = todas as fotos; m.ext = só uma foto)
     pode ser movida, aumentada, girada e ocultada por quem posta, SÓ nesta postagem (o visual salvo nunca muda).
   - Chaves dos elementos adicionados começam com "x_"; as mudanças deles ficam no balde "_x" (independe do visual escolhido).
   - Camada 🔒 travada pelo gestor fica fixa; quem posta pode "Liberar nesta postagem" (nova.liberados).
   - Biblioteca de PNGs fixos (tk_po_elementos_v1): todos USAM, só o Admin total sobe/tira (o Worker também confere). */
const XP_ = "x_",
  FORMAS_TRACO_ = { setacurva: 1, setachevron: 1 },
  ehExtra_ = (k) => String(k == null ? "" : k).slice(0, 2) === XP_,
  tplK_ = (k) => (ehExtra_(k) ? "_x" : nova.template),
  extrasDe_ = (m) => ((nova && nova.ext) || []).concat((m && m.ext) || []);
function ehAdminTotal_() {
  try {
    return !!(typeof temPermissao == "function" && temPermissao(usuarioAdmin, "gerir_acessos"));
  } catch (e) {
    return !1;
  }
}
function outrosEl_() {
  const [W, H] = tamanhoAlvo(),
    m = fotoAtiva_(),
    spec = especTemplate(nova.template, infoPeca(pecaDe_(m)), W, H),
    l = [];
  return (
    (spec.camadas || []).forEach((c) => {
      c &&
        (c.tipo === "forma" || c.tipo === "imagem") &&
        l.push({ k: c.k, tipo: c.tipo, rot: c.rot || (c.tipo === "imagem" ? "Imagem" : "Forma"), glifo: glifoCamada_(c), travado: !!c.bloq, liberado: !!(c.bloq && nova.liberados && nova.liberados[c.k]), extra: !1 });
    }),
    extrasDe_(m).forEach((q) => {
      q.tipo !== "texto" && l.push({ k: q.k, tipo: q.tipo, rot: q.rot || "Elemento", glifo: glifoCamada_(q), travado: !1, liberado: !1, extra: !0 });
    }),
    l
  );
}
function textosExtra_() {
  return extrasDe_(fotoAtiva_())
    .filter((q) => q.tipo === "texto")
    .map((q) => ({ k: q.k, rot: q.rot || "Texto", t: q.t, extra: !0 }));
}
function htmlAcoesEl_(k, extra, travado, liberado, rot) {
  const nud = [
    ["◀", -1, 0, "a esquerda"],
    ["▲", 0, -1, "para cima"],
    ["▼", 0, 1, "para baixo"],
    ["▶", 1, 0, "a direita"],
  ];
  return (
    '<div class="po-it-row po-nud" role="group" aria-label="Mover ' +
    esc(rot) +
    '"><span class="po-nud-t">Mover:</span>' +
    nud.map((q) => '<button type="button" data-nud="' + q[1] + "," + q[2] + '" data-k="' + esc(k) + '" aria-label="Mover ' + esc(rot) + " " + q[3] + '">' + q[0] + "</button>").join("") +
    "</div>" +
    (travado
      ? '<div class="po-it-row"><span class="po-ajuda" style="margin:0">' +
        (liberado ? "🔓 Liberado só nesta postagem." : "🔒 Fixo pelo gestor: não se move ao arrastar.") +
        '</span><button type="button" class="po-oc" data-a="' +
        (liberado ? "travx" : "libx") +
        '" data-k="' +
        esc(k) +
        '">' +
        (liberado ? "🔒 Travar de novo" : "🔓 Liberar nesta postagem") +
        "</button></div>"
      : "") +
    (extra ? '<div class="po-it-row"><button type="button" class="po-reset" data-a="remx" data-k="' + esc(k) + '">🗑 Remover da arte</button></div>' : "")
  );
}
function htmlItemTexto_(it, n) {
  const am = fotoAtiva_(),
    t = tplK_(it.k),
    tx = efCampo_(am, "tx", t, it.k),
    tm = efCampo_(am, "tam", t, it.k) || 1,
    oc = !!efCampo_(am, "oculto", t, it.k),
    lw = efCampo_(am, "larg", t, it.k) || 1,
    gr = ((((am || {}).pos || {})[t] || {})[it.k] || {}).gr || 0;
  return (
    '<div class="po-it" data-it="' +
    it.k +
    '"' +
    (n.itemSel === it.k ? "" : " hidden") +
    '><div class="po-it-top"><label for="po-tm-' +
    it.k +
    '">Tamanho</label><input type="range" id="po-tm-' +
    it.k +
    '" data-tm="' +
    it.k +
    '" min="0.25" max="4" step="0.05" value="' +
    tm +
    '" aria-label="Tamanho: ' +
    esc(it.rot) +
    '"><output class="po-it-v" for="po-tm-' +
    it.k +
    '" data-leit="tm">' +
    leitura_("tm", tm) +
    '</output></div><div class="po-it-top"><label for="po-lw-' +
    it.k +
    '">Largura</label><input type="range" id="po-lw-' +
    it.k +
    '" data-lw="' +
    it.k +
    '" min="0.6" max="2.4" step="0.05" value="' +
    lw +
    '" aria-label="Largura da caixa: ' +
    esc(it.rot) +
    '"><output class="po-it-v" for="po-lw-' +
    it.k +
    '" data-leit="lw">' +
    leitura_("lw", lw) +
    '</output></div><div class="po-it-top"><label for="po-gr-' +
    it.k +
    '">Girar</label><input type="range" id="po-gr-' +
    it.k +
    '" data-gr="' +
    it.k +
    '" min="-180" max="180" step="1" value="' +
    gr +
    '" aria-label="Girar: ' +
    esc(it.rot) +
    '"><output class="po-it-v" for="po-gr-' +
    it.k +
    '" data-leit="gr">' +
    leitura_("gr", gr) +
    '</output></div><div class="po-it-row"><input type="text" id="po-tx-' +
    it.k +
    '" data-tx="' +
    it.k +
    '" data-def="' +
    esc(it.t) +
    '" value="' +
    esc(tx !== void 0 ? tx : it.t) +
    '" maxlength="90" autocomplete="off" aria-label="Texto: ' +
    esc(it.rot) +
    '"><button type="button" class="po-oc" data-oc="' +
    it.k +
    '" aria-pressed="' +
    oc +
    '">' +
    (oc ? "🙈 mostrar" : "👁 Ocultar") +
    "</button></div>" +
    htmlAcoesEl_(it.k, !!it.extra, !1, !1, it.rot) +
    "</div>"
  );
}
function htmlItemOutro_(o, n) {
  const am = fotoAtiva_(),
    t = tplK_(o.k),
    tm = efCampo_(am, "tam", t, o.k) || 1,
    oc = !!efCampo_(am, "oculto", t, o.k),
    gr = ((((am || {}).pos || {})[t] || {})[o.k] || {}).gr || 0;
  return (
    '<div class="po-it" data-it="' +
    o.k +
    '"' +
    (n.itemSel === o.k ? "" : " hidden") +
    '><div class="po-it-top"><label for="po-tm-' +
    o.k +
    '">Tamanho</label><input type="range" id="po-tm-' +
    o.k +
    '" data-tm="' +
    o.k +
    '" min="0.25" max="4" step="0.05" value="' +
    tm +
    '" aria-label="Tamanho: ' +
    esc(o.rot) +
    '"><output class="po-it-v" for="po-tm-' +
    o.k +
    '" data-leit="tm">' +
    leitura_("tm", tm) +
    '</output></div><div class="po-it-top"><label for="po-gr-' +
    o.k +
    '">Girar</label><input type="range" id="po-gr-' +
    o.k +
    '" data-gr="' +
    o.k +
    '" min="-180" max="180" step="1" value="' +
    gr +
    '" aria-label="Girar: ' +
    esc(o.rot) +
    '"><output class="po-it-v" for="po-gr-' +
    o.k +
    '" data-leit="gr">' +
    leitura_("gr", gr) +
    '</output></div><div class="po-it-row"><span class="po-ajuda" style="margin:0">' +
    esc(o.glifo + " " + o.rot) +
    '</span><button type="button" class="po-oc" data-oc="' +
    o.k +
    '" aria-pressed="' +
    oc +
    '">' +
    (oc ? "🙈 mostrar" : "👁 Ocultar") +
    "</button></div>" +
    htmlAcoesEl_(o.k, o.extra, o.travado, o.liberado, o.rot) +
    "</div>"
  );
}
function htmlElementos_(n, itens) {
  itens = itens.concat(textosExtra_());
  const outros = outrosEl_(),
    todos = itens.concat(outros.map((o) => ({ k: o.k, rot: (o.glifo ? o.glifo + " " : "") + o.rot })));
  let h =
    '<div class="po-addlinha"><button type="button" class="po-add-b" data-a="addabrir">➕ Adicionar texto ou elemento</button><span class="po-ajuda">setas com chamada, emojis, formas, PNG…</span></div>';
  return todos.length
    ? ((h +=
        '<details class="po-det" id="po-det"' +
        (n.detTx ? " open" : "") +
        "><summary>✏️ Textos e elementos (" +
        todos.length +
        ')</summary><div id="po-textos"><div class="po-chips po-chips-h" id="po-chips-tx" role="group" aria-label="Escolha o texto ou elemento">' +
        todos.map((it) => '<button type="button" data-seltx="' + it.k + '" aria-pressed="' + (n.itemSel === it.k) + '">' + esc(it.rot) + "</button>").join("") +
        '</div><p class="po-ajuda" id="po-dica-tx"' +
        (n.itemSel ? " hidden" : "") +
        ">Toque num texto ou elemento da prévia (ou num nome acima). Arraste com 1 dedo; com 2 dedos aumenta e gira. Os botões ◀▲▼▶ movem de pouquinho em pouquinho.</p>" +
        itens.map((it) => htmlItemTexto_(it, n)).join("") +
        outros.map((o) => htmlItemOutro_(o, n)).join("") +
        '<p style="margin:8px 0 0"><button type="button" data-a="resetTx" class="po-reset">↺ Voltar textos e posições ao padrão</button></p></div></details>'),
      h)
    : h;
}
function nudge_(k, par) {
  const m = fotoAtiva_(),
    [dx, dy] = String(par).split(",").map(Number);
  if (!m || !k || !(dx || dy)) return;
  const it = itensEfetivos(nova.template, m).lista.find((q) => q.k === k);
  if (!it) return;
  const [W, H] = tamanhoAlvo(),
    t = tplK_(k);
  m.pos = m.pos || {};
  const P = (m.pos[t] = m.pos[t] || {});
  ((P[k] = Object.assign({}, P[k], { x: Math.min(1, Math.max(0, it.x + dx * 0.02)), y: Math.min(1.02, Math.max(0.02, it.y + (dy * 0.02 * W) / H)) })), espalhar_(m, k), repintar());
}
function removerExtra_(k) {
  if (!ehExtra_(k)) return;
  ((nova.ext = (nova.ext || []).filter((q) => q.k !== k)),
    itensDaPostagem().forEach((x) => {
      (x.ext && (x.ext = x.ext.filter((q) => q.k !== k)), x.pos && x.pos._x && delete x.pos._x[k]);
      x.pf &&
        ["tx", "tam", "larg", "oculto"].forEach((c) => {
          x.pf[c] && x.pf[c]._x && delete x.pf[c]._x[k];
        });
    }),
    ["tx", "tam", "larg", "oculto"].forEach((c) => {
      nova[c] && nova[c]._x && delete nova[c]._x[k];
    }),
    nova.itemSel === k && (nova.itemSel = null),
    desenhar());
}
function alternarLiberado_(k, sim) {
  ((nova.liberados = nova.liberados || {}), sim ? (nova.liberados[k] = !0) : delete nova.liberados[k], desenhar());
}
/* ---------- ➕ Adicionar: texto e elementos ---------- */
const ADD_CORES_ = [
    ["#ffffff", "Branco"],
    ["#0d0d0d", "Preto"],
    ["#E67E22", "Laranja"],
    ["#F39C12", "Ouro"],
    ["#F5F1E8", "Bege"],
    ["#2C2C2C", "Grafite"],
  ],
  ADD_EMOJIS_ = ["😍", "🔥", "😱", "✨", "💛", "🧡", "🛍️", "👗", "😉", "🤩", "👇", "👉", "💥", "⭐", "🎉", "🥰"],
  ADD_CHAMADAS_ = [
    "Arraste e veja as fotos reais",
    "Veja os detalhes",
    "Deslize para ver mais",
    "Chame no WhatsApp",
    "Chegou novidade!",
    "Últimos produtos",
    "Produto já a sua",
    "Tamanhos do P ao GG",
    "Moda que acolhe 🧡",
    "Compre fácil, receba rápido",
    "Preço que cabe no bolso",
    "Entrega rápida",
  ],
  ADD_ESTILOS_ = [
    ["normal", "Normal"],
    ["manuscrito", "Manuscrito"],
    ["destaque", "Destaque laranja"],
    ["elegante", "Elegante"],
  ];
const novoK_ = () => XP_ + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 5);
function lumHex_(h) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(h || ""));
  if (!m) return 0.5;
  const n = parseInt(m[1], 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}
const contrasteDe_ = (h) => (lumHex_(h) > 0.55 ? "#0d0d0d" : "#ffffff");
function txtCam_(t, o) {
  const q = Object.assign({ k: novoK_(), tipo: "texto", rot: "Texto", t, x: 0.5, y: 0.6, w: 0.8, h: 0.12, tam: 78, cor: "#ffffff", peso: "bold", fam: "poppins", al: "center", linhas: 2, sombra: !0, max: 90 }, o || {});
  return (!q.bg && q.contorno === void 0 && (q.contorno = { cor: contrasteDe_(q.cor), w: Math.max(3, Math.round((q.tam || 70) * 0.09)) }), q);
}
function estiloTxt_(est, cor) {
  return est === "manuscrito"
    ? { fam: "dancing", peso: "bold", tam: 96, cor }
    : est === "destaque"
      ? { fam: "poppins", peso: "800", cor: "#0d0d0d", bg: "#E67E22", raio: 30, sombra: !1, tam: 70, linhas: 1, w: 0.7, h: 0.1 }
      : est === "elegante"
        ? { fam: "playfair", estilo: "italic", peso: "bold", tam: 84, cor }
        : { fam: "poppins", peso: "bold", tam: 78, cor };
}
function formaCam_(forma, cor, o) {
  const f = FORMAS_.find((q) => q[0] === forma) || FORMAS_[0];
  const q = Object.assign({ k: novoK_(), tipo: "forma", forma, rot: f[1], x: 0.5, y: 0.55, w: 0.22, h: 0.22, cor, sombra: !0 }, o || {});
  return (!q.borda && (q.borda = { cor: contrasteDe_(cor), w: 5 }), q);
}
function combosAdd_(c) {
  const man = (t, o) => txtCam_(t, Object.assign(estiloTxt_("manuscrito", c), { rot: "Chamada", linhas: 2 }, o)),
    nor = (t, o) => txtCam_(t, Object.assign(estiloTxt_("normal", c), { rot: "Chamada", tam: 56, linhas: 1 }, o)),
    pil = (t, o) => txtCam_(t, Object.assign(estiloTxt_("destaque", c), { rot: "Botão" }, o));
  return [
    ["curva-fotos", "Seta curva + “Arraste e veja as fotos reais”", () => [formaCam_("setacurva", c, { rot: "Seta curva", x: 0.58, y: 0.78, w: 0.46, h: 0.18 }), man("Arraste e veja as fotos reais", { x: 0.66, y: 0.89, w: 0.62, h: 0.1, tam: 76 })]],
    ["curva-detalhes", "Seta curva + “Veja os detalhes”", () => [formaCam_("setacurva", c, { rot: "Seta curva", x: 0.58, y: 0.78, w: 0.46, h: 0.18 }), man("Veja os detalhes", { x: 0.66, y: 0.885, w: 0.5, h: 0.08, tam: 72, linhas: 1 })]],
    ["seta-deslize", "Seta ➜ + “Deslize para ver mais”", () => [nor("Deslize para ver mais", { x: 0.4, y: 0.86, w: 0.5, h: 0.07 }), formaCam_("seta", c, { rot: "Seta", x: 0.8, y: 0.86, w: 0.22, h: 0.075 })]],
    ["chevron-arraste", "»» + “Arraste”", () => [formaCam_("setachevron", c, { rot: "Seta »»", x: 0.58, y: 0.86, w: 0.17, h: 0.075 }), nor("Arraste", { x: 0.37, y: 0.86, w: 0.3, h: 0.07, tam: 62 })]],
    ["zap", "Seta curva + botão “Chame no WhatsApp”", () => [formaCam_("setacurva", c, { rot: "Seta curva", x: 0.58, y: 0.77, w: 0.44, h: 0.17 }), pil("Chame no WhatsApp", { x: 0.66, y: 0.89, w: 0.62, h: 0.085 })]],
    ["botao-fotos", "Botão “Mais fotos ➜”", () => [pil("Mais fotos ➜", { x: 0.72, y: 0.88, w: 0.46, h: 0.085 })]],
  ];
}
async function addPrevias_() {
  await carregarFontes_();
  document.querySelectorAll("#po-add canvas[data-addprev]").forEach((cv) => {
    const c = (nova && nova.addCor) || "#ffffff",
      cb = combosAdd_(c).find((q) => q[0] === cv.dataset.addprev);
    if (!cb) return;
    const Wp = 1080,
      Hp = 740,
      ctx = cv.getContext("2d"),
      e = cv.width / Wp;
    try {
      ctx.save();
      ctx.setTransform(e, 0, 0, e, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, Hp);
      (g.addColorStop(0, "#b8a083"), g.addColorStop(1, "#6b5844"), (ctx.fillStyle = g), ctx.fillRect(0, 0, Wp, Hp));
      layoutCamadas({ camadas: cb[2]() }, Wp, Hp, null).forEach((it) => desenharCamada(ctx, it, Wp, Hp));
      ctx.restore();
    } catch (er) {}
  });
}
function addMontar_() {
  if ($("po-add")) return;
  const o = document.createElement("div");
  ((o.className = "overlay-sheet po-add"), (o.id = "po-add"));
  o.innerHTML = '<div class="sheet po-sheet po-addsheet" role="dialog" aria-modal="true" aria-label="Adicionar texto ou elemento à arte"><div class="sheet-topo"><h3 style="margin:0">➕ Adicionar à arte</h3><button type="button" class="tk-fechar" id="po-add-fechar" aria-label="Fechar">✕</button></div><div id="po-add-corpo"></div></div>';
  document.body.appendChild(o);
  $("po-add-fechar").addEventListener("click", addFechar_);
  o.addEventListener("click", addClique_);
  o.addEventListener("input", (ev) => {
    ev.target.id === "po-add-txt" && nova && (nova.addTxt = ev.target.value);
  });
  o.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.dataset && t.dataset.addimg && t.files && t.files[0]) {
      const f = t.files[0],
        d = t.dataset.addimg;
      ((t.value = ""), addImagem_(f, d));
    }
  });
}
function addAbrir_() {
  if (!nova) return;
  (addMontar_(), (nova.addAba = nova.addAba || "elementos"), (nova.addMsg = ""), nova.addEm || (nova.addEm = nova.todos ? "todas" : "foto"), nova.addCor || (nova.addCor = "#ffffff"), nova.addEst || (nova.addEst = "normal"));
  $("po-add").classList.add("aberto");
  window.TKCamadas && TKCamadas.empilhar("po-add", addSair_);
  addPainel_();
}
function addSair_() {
  const o = $("po-add");
  o && o.classList.remove("aberto");
}
function addFechar_() {
  window.TKCamadas && TKCamadas.aberta("po-add") ? TKCamadas.desempilhar("po-add") : addSair_();
}
function addMsg_(t, erro) {
  nova && (nova.addMsg = t ? (erro ? "⚠ " : "") + t : "");
  const e = $("po-add-msg");
  e && ((e.textContent = nova ? nova.addMsg : ""), e.classList.toggle("erro", !!erro));
}
function addPainel_() {
  const c = $("po-add-corpo");
  if (!c || !nova) return;
  const n = nova,
    admin = ehAdminTotal_(),
    nFotos = itensDaPostagem().filter((m) => m.tipo === "imagem").length,
    sc = (c.parentElement && c.parentElement.scrollTop) || 0;
  let h = "";
  nFotos > 1 &&
    (h +=
      '<div class="po-chips" role="group" aria-label="Onde colocar" style="margin-bottom:6px"><button type="button" data-addem="foto" aria-pressed="' +
      (n.addEm === "foto") +
      '">Só nesta foto</button><button type="button" data-addem="todas" aria-pressed="' +
      (n.addEm === "todas") +
      '">Em todas as fotos</button></div>');
  h +=
    '<div class="po-add-cores" role="group" aria-label="Cor">' +
    ADD_CORES_.map((q) => '<button type="button" class="po-add-sw" data-addcor="' + q[0] + '" aria-pressed="' + (n.addCor === q[0]) + '" aria-label="' + q[1] + '" title="' + q[1] + '" style="background:' + q[0] + '"></button>').join("") +
    '</div><div class="po-chips" role="group" aria-label="O que adicionar" style="margin:6px 0"><button type="button" data-addaba="elementos" aria-pressed="' +
    (n.addAba === "elementos") +
    '">🧩 Elementos</button><button type="button" data-addaba="texto" aria-pressed="' +
    (n.addAba === "texto") +
    '">✏️ Texto</button></div><p id="po-add-msg" class="po-ajuda' +
    (/^⚠/.test(n.addMsg || "") ? " erro" : "") +
    '" role="status">' +
    esc(n.addMsg || "") +
    "</p>";
  if (n.addAba === "texto") {
    h +=
      '<label for="po-add-txt" class="po-ajuda" style="margin:0">Escreva o que quer na arte</label><input type="text" id="po-add-txt" maxlength="90" autocomplete="off" value="' +
      esc(n.addTxt || "") +
      '" placeholder="Ex.: Chegou novidade!"><div class="po-chips" role="group" aria-label="Estilo do texto" style="margin:6px 0">' +
      ADD_ESTILOS_.map((q) => '<button type="button" data-addest="' + q[0] + '" aria-pressed="' + (n.addEst === q[0]) + '">' + q[1] + "</button>").join("") +
      '</div><button type="button" class="po-add-b" data-a="addtexto">➕ Colocar este texto na arte</button><p class="po-ajuda" style="margin:10px 0 4px"><b>Chamadas prontas</b> (toque para colocar):</p><div class="po-add-cham">' +
      ADD_CHAMADAS_.map((t, i) => '<button type="button" data-addcham="' + i + '">' + esc(t) + "</button>").join("") +
      "</div>";
  } else {
    h +=
      '<p class="po-ajuda" style="margin:2px 0 4px"><b>Setas com chamada</b> (já prontas — depois dá para mover, aumentar, girar e trocar o texto):</p><div class="po-add-grade">' +
      combosAdd_(n.addCor)
        .map((q) => '<button type="button" class="po-add-card" data-addcombo="' + q[0] + '"><canvas width="324" height="222" data-addprev="' + q[0] + '" aria-hidden="true"></canvas><span>' + esc(q[1]) + "</span></button>")
        .join("") +
      '</div><p class="po-ajuda" style="margin:10px 0 4px"><b>Setas e formas sozinhas</b></p><div class="po-add-rapidos">' +
      FORMAS_.map((f) => '<button type="button" data-addforma="' + f[0] + '">' + f[2] + " " + esc(f[1]) + "</button>").join("") +
      '<button type="button" data-addforma="coracao" data-contorno="1">♡ Coração contorno</button></div><p class="po-ajuda" style="margin:10px 0 4px"><b>Carinhas e emojis</b></p><div class="po-add-rapidos po-add-emojis">' +
      ADD_EMOJIS_.map((e) => '<button type="button" data-addemoji="' + e + '" aria-label="Emoji ' + e + '">' + e + "</button>").join("") +
      "</div>";
    const lib = elementosLib_();
    h += '<p class="po-ajuda" style="margin:10px 0 4px"><b>Elementos da loja</b>' + (lib.length ? " (valem para todos que postam):" : ": ainda não há nenhum.") + "</p>";
    lib.length &&
      (h +=
        '<div class="ed-lib" role="group" aria-label="Elementos da loja">' +
        lib
          .map(
            (q, i) =>
              '<span class="ed-lib-i"><button type="button" data-addlib="' +
              i +
              '" aria-label="Colocar ' +
              esc(q.nome || "elemento") +
              '"><img ' + atribSrc(q.url) + ' alt="" loading="lazy"></button>' +
              (admin ? '<button type="button" class="ed-lib-x" data-addlibx="' + i + '" aria-label="Tirar da biblioteca da loja">×</button>' : "") +
              "</span>",
          )
          .join("") +
        "</div>");
    h +=
      '<div class="po-add-up"><label class="po-add-arq">📁 Subir foto ou PNG só para esta postagem<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-addimg="post"></label>' +
      (admin
        ? '<label class="po-add-arq">📁 Subir PNG para a biblioteca (fica para todos)<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-addimg="lib"></label>'
        : '<span class="po-ajuda" style="margin:0">Só o Admin total coloca elementos fixos na biblioteca da loja. Você pode subir uma imagem para usar nesta postagem (em 1 foto ou em todas).</span>') +
      "</div>";
  }
  ((c.innerHTML = h), n.addAba !== "texto" && addPrevias_());
  c.parentElement && (c.parentElement.scrollTop = sc);
}
function colocarExtras_(cams) {
  const m = fotoAtiva_(),
    nFotos = itensDaPostagem().filter((x) => x.tipo === "imagem").length,
    glob = nova.addEm === "todas" || nFotos < 2 || !m;
  (glob ? (nova.ext = nova.ext || []) : (m.ext = m.ext || [])).push.apply(glob ? nova.ext : m.ext, cams);
  ((nova.itemSel = cams[0].k), (nova.detTx = !0), (nova.previa = !1), addFechar_(), desenhar());
}
function addImagemBlob_(blob, nome, w, h, dest) {
  return (async () => {
    let src;
    if (dest === "lib") {
      try {
        src = await subirFixa_(blob);
        elementosAdd_(src, nome);
      } catch (e) {
        src = blobUrl_(blob);
        addMsg_("Não consegui guardar na biblioteca da loja; usei só nesta postagem.", !0);
      }
    } else src = blobUrl_(blob);
    imgCam_(src);
    try {
      await IMGCAM_[src].p;
    } catch (e) {}
    const r = w / h;
    colocarExtras_([{ k: novoK_(), tipo: "imagem", rot: nome || "Imagem", src, fit: "contain", x: 0.5, y: 0.5, w: arred_(r >= 1 ? 0.3 : 0.3 * r), h: arred_(r >= 1 ? 0.3 / r : 0.3), sombra: !1 }]);
  })();
}
async function addImagem_(file, dest) {
  if (!file || !nova) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return addMsg_("Use uma imagem PNG, JPG ou WEBP.", !0);
  if (dest === "lib" && !ehAdminTotal_()) return addMsg_("Só o Admin total coloca elementos fixos na biblioteca da loja.", !0);
  addMsg_("Preparando a imagem…");
  try {
    const u = URL.createObjectURL(file);
    let img;
    try {
      img = await carregarImagem(u);
    } finally {
      URL.revokeObjectURL(u);
    }
    const r = Math.min(1, 1e3 / Math.max(img.width, img.height)),
      cw = Math.max(1, Math.round(img.width * r)),
      ch = Math.max(1, Math.round(img.height * r)),
      cv = document.createElement("canvas");
    ((cv.width = cw), (cv.height = ch), cv.getContext("2d").drawImage(img, 0, 0, cw, ch));
    const jpg = file.type === "image/jpeg",
      tb = (t, q) => new Promise((res) => cv.toBlob(res, t, q));
    let blob = await tb(jpg ? "image/jpeg" : "image/png", 0.9);
    if ((blob && blob.size > 23e5 && (blob = await tb("image/webp", 0.85)), !blob)) throw new Error("não consegui preparar a imagem");
    await addImagemBlob_(
      blob,
      (file.name || "Imagem").replace(/\.[a-z0-9]+$/i, "").slice(0, 40),
      cw,
      ch,
      dest,
    );
  } catch (e) {
    addMsg_("Não consegui usar essa imagem (" + ((e && e.message) || "falha") + ").", !0);
  }
}
function addClique_(ev) {
  const b = ev.target.closest && ev.target.closest("button");
  if (!b || !nova) return;
  const d = b.dataset,
    c = nova.addCor || "#ffffff";
  if (d.addaba) return ((nova.addAba = d.addaba), addPainel_());
  if (d.addem) return ((nova.addEm = d.addem), addPainel_());
  if (d.addcor) return ((nova.addCor = d.addcor), addPainel_());
  if (d.addest) return ((nova.addEst = d.addest), addPainel_());
  if (d.a === "addtexto") {
    const t = String(nova.addTxt || ($("po-add-txt") && $("po-add-txt").value) || "").trim();
    return t ? ((nova.addTxt = ""), colocarExtras_([txtCam_(t, Object.assign(estiloTxt_(nova.addEst || "normal", c), { rot: "Texto: " + t.slice(0, 18) }))])) : addMsg_("Escreva o texto primeiro.", !0);
  }
  if (d.addcham !== void 0) {
    const t = ADD_CHAMADAS_[Number(d.addcham)];
    return t && colocarExtras_([txtCam_(t, Object.assign(estiloTxt_(nova.addEst || "normal", c), { rot: "Chamada: " + t.slice(0, 18) }))]);
  }
  if (d.addcombo) {
    const cb = combosAdd_(c).find((q) => q[0] === d.addcombo);
    return cb && colocarExtras_(cb[2]());
  }
  if (d.addforma) {
    const f = formaCam_(d.addforma, c, d.contorno ? { rot: "Coração contorno", borda: { cor: c, w: 10 }, cor: "rgba(0,0,0,0)" } : {});
    return (FORMAS_TRACO_[d.addforma] && ((f.w = 0.3), (f.h = 0.11)), d.addforma === "linha" && ((f.w = 0.4), (f.h = 0.012)), d.addforma === "ret" && ((f.w = 0.4), (f.h = 0.1), (f.raio = 12)), d.addforma === "seta" && ((f.w = 0.22), (f.h = 0.075)), colocarExtras_([f]));
  }
  if (d.addemoji) return colocarExtras_([txtCam_(d.addemoji, { rot: "Emoji " + d.addemoji, tam: 170, w: 0.2, h: 0.14, linhas: 1, sombra: !1, max: 8, contorno: null })]);
  if (d.addlib !== void 0) {
    const q = elementosLib_()[Number(d.addlib)];
    if (!q) return;
    imgCam_(q.url);
    return IMGCAM_[q.url].p.then((ok) => {
      if (!ok) return addMsg_("Não consegui abrir essa imagem. Ela pode ter sido apagada.", !0);
      const im = IMGCAM_[q.url].img,
        r = (im.width || 1) / (im.height || 1);
      colocarExtras_([{ k: novoK_(), tipo: "imagem", rot: q.nome || "Elemento", src: q.url, fit: "contain", x: 0.5, y: 0.5, w: arred_(r >= 1 ? 0.3 : 0.3 * r), h: arred_(r >= 1 ? 0.3 / r : 0.3), sombra: !1 }]);
    });
  }
  if (d.addlibx !== void 0) {
    if (!ehAdminTotal_()) return;
    const l = elementosLib_();
    return (l.splice(Number(d.addlibx), 1), gravarJ_(ELEM_KEY, l), addPainel_());
  }
}

function refazerEl_() {
  const w = $("po-elwrap");
  if (!w || !nova) return;
  const d = $("po-det");
  d && (nova.detTx = d.open);
  const itens = nova.template !== "original" ? itensTemplate(nova.template, infoPeca(pecaDe_(fotoAtiva_())), ...tamanhoAlvo()) : [];
  w.innerHTML = htmlElementos_(nova, itens);
}

function escCx_(b,c,W){const t=c&&c.tipo==="texto",o=c&&(c.tipo==="forma"||c.tipo==="imagem"),k=(t||o)&&Number(c.mult)>0&&Number(c.mult)!==1?Number(c.mult):1,l=t&&Number(c.lw)>0&&Number(c.lw)!==1?Number(c.lw):1;if(k===1&&l===1)return b;let w=b.w*k*l;return W&&w>W*.98&&(w=Math.max(b.w*k,W*.98)),Object.assign({},b,{w,h:b.h*k})}function layoutCamadas(spec,W,H,ov){const out=[];return(spec.camadas||[]).slice().sort((a,b)=>(b&&b.tipo==="foto"?1:0)-(a&&a.tipo==="foto"?1:0)).forEach(c0=>{if(!c0||c0.oculto)return;const c=ovDe_(c0,W,H),b=escCx_(caixaDaCamada_(c,W,H),c,W),o=ov&&ov[c.k],cx=o&&o.x!=null?o.x*W:b.cx,cy=o&&o.x!=null?o.y*H:b.cy;let m=null,espIt=null,bw=b.w,bh=b.h;if(c.tipo==="texto"){if(c.esp&&typeof c.esp=="object"){const itE=Object.assign({},c,c.esp,{ial:c.al||"left"});itE.t=String(c.t==null?"":c.t).trim(),itE.up&&(itE.t=itE.t.toUpperCase());const me=itE.t?medirEspecial(itE,b.w):null;me&&(m=me,espIt=itE,bw=me.w||b.w,bh=me.h)}if(!m&&(m=medirTextoCamada_(c,b.w,b.h),!m))return}out.push(Object.assign({},c,{camada:!0,espIt,cb:{cx,cy,w:bw,h:bh,a:b.a+(o&&o.gr?o.gr*Math.PI/180:0)},m,r:{x0:cx-bw/2,y0:cy-bh/2,x1:cx+bw/2,y1:cy+bh/2},x:cx/W,y:cy/H}))}),out}function desenharCamada(ctx,it,W,H){const b=it.cb,w=b.w,h=b.h,rad=Math.max(0,Number(it.raio)||0);if(ctx.save(),ctx.translate(b.cx,b.cy),ctx.rotate(b.a),ctx.globalAlpha=it.opac==null?1:Math.max(0,Math.min(1,Number(it.opac))),it.tipo==="forma"){const caminho=()=>caminhoForma_(ctx,it.forma,w,h,rad);let fill=it.cor||"#E67E22";if(it.cor2){const g=ctx.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,fill),g.addColorStop(1,it.cor2),fill=g}it.sombra&&(ctx.shadowColor="rgba(0,0,0,.35)",ctx.shadowBlur=24,ctx.shadowOffsetY=8),ctx.fillStyle=fill,caminho(),ctx.fill("evenodd"),ctx.shadowColor="transparent",it.borda&&Number(it.borda.w)>0&&(ctx.strokeStyle=it.borda.cor||"#fff",ctx.lineWidth=Number(it.borda.w),caminho(),ctx.stroke())}else if(it.tipo==="imagem"){const im=imgCam_(it.src);im?(rad>0?(caixaArredondada(ctx,-w/2,-h/2,w/2,h/2,rad),ctx.clip()):it.sombra&&(ctx.shadowColor="rgba(0,0,0,.35)",ctx.shadowBlur=24,ctx.shadowOffsetY=8),it.flip&&ctx.scale(-1,1),(it.fit==="cover"?cobrir:caber)(ctx,im,-w/2,-h/2,w,h)):EDITANDO_&&(ctx.fillStyle="rgba(255,255,255,.35)",ctx.fillRect(-w/2,-h/2,w,h),ctx.setLineDash([12,8]),ctx.lineWidth=3,ctx.strokeStyle="#fff",ctx.strokeRect(-w/2,-h/2,w,h),ctx.setLineDash([]),ctx.fillStyle="#fff",ctx.font=Math.round(Math.min(w,h)*.4)+"px sans-serif",ctx.textAlign="center",ctx.textBaseline="middle",ctx.fillText(IMGCAM_[it.src]&&IMGCAM_[it.src].falhou?"⚠":"🖼",0,0))}else if(it.espIt)desenharEspecial(ctx,Object.assign({},it.espIt,{m:it.m,r:{x0:-w/2,y0:-h/2,x1:w/2,y1:h/2}}),W,H);else{const m=it.m;it.bg&&(ctx.fillStyle=it.bg,caixaArredondada(ctx,-w/2,-h/2,w/2,h/2,rad),ctx.fill()),ctx.font=fonteDe(it,m.tam),ctx.textBaseline="middle",ctx.fillStyle=it.cor||"#fff",temEsp_&&(ctx.letterSpacing=espacoPx_(it,m.tam)+"px"),it.sombra&&(ctx.shadowColor="rgba(0,0,0,.65)",ctx.shadowBlur=Math.round(m.tam*.18),ctx.shadowOffsetY=Math.round(m.tam*.05));const ta=it.al==="left"||it.al==="right"?it.al:"center";ctx.textAlign=ta;const tx=ta==="left"?-w/2+m.pad:ta==="right"?w/2-m.pad:0,total=m.linhas.length*m.lh;m.linhas.forEach((l,i)=>{const yy=-total/2+m.lh*(i+.5);it.contorno&&Number(it.contorno.w)>0&&(ctx.save(),ctx.shadowColor="transparent",ctx.lineJoin="round",ctx.lineWidth=Number(it.contorno.w)*2,ctx.strokeStyle=it.contorno.cor||"#0d0d0d",ctx.strokeText(l,tx,yy),ctx.restore()),ctx.fillText(l,tx,yy)}),temEsp_&&(ctx.letterSpacing="0px")}if(ctx.restore(),it.tipo==="foto")return null;if(it.tipo==="forma"||it.tipo==="imagem"){if(EDITANDO_||typeof nova=="undefined"||!nova||it.bloq&&!(nova.liberados&&nova.liberados[it.k]))return null;const cs0=Math.abs(Math.cos(b.a)),sn0=Math.abs(Math.sin(b.a)),bw0=w*cs0+h*sn0,bh0=w*sn0+h*cs0;return bw0*bh0>W*H*.5?null:{k:it.k,el:1,x0:b.cx-bw0/2,y0:b.cy-bh0/2,x1:b.cx+bw0/2,y1:b.cy+bh0/2}}const cs=Math.abs(Math.cos(b.a)),sn=Math.abs(Math.sin(b.a)),bw=w*cs+h*sn,bh=w*sn+h*cs;return{k:it.k,x0:b.cx-bw/2,y0:b.cy-bh/2,x1:b.cx+bw/2,y1:b.cy+bh/2}}function medirItem(it,larg){if(ESPECIAL(it)){const esp=medirEspecial(it,larg);if(esp)return esp}const txt=String(it.t==null?"":it.t).trim();if(!txt)return null;const base=Math.max(12,Math.round(it.tam*(it.mult||1))),padX=(it.padX||0)*base,padY=(it.padY||0)*base,livre=Math.max(40,larg-padX*2),maxL=it.linhas||1;let tam=base,linhas;for(;;){_mc.font=fonteDe(it,tam),linhas=it.k==="preco"&&maxL>=2&&/\sà vista$/i.test(txt)?[txt.replace(/\s+à vista$/i,""),"à vista"]:quebrar(_mc,txt,livre,maxL);const lw2=Math.max.apply(null,linhas.map(l=>_mc.measureText(l).width)),cortou=linhas.join(" ").replace(/\s+/g," ")!==txt.replace(/\s+/g," ");if(lw2<=livre+.5&&!cortou||tam<=base*.45)break;tam=Math.floor(tam*.94)}_mc.font=fonteDe(it,tam);const lh=tam*1.18,lw=Math.max.apply(null,linhas.map(l=>_mc.measureText(l).width));return{tam,linhas,lh,padX,padY,lw,w:it.wz?0:lw+padX*2,h:linhas.length*lh+padY*2}}function layoutItens(spec,W,H,ov){if(spec.camadas)return layoutCamadas(spec,W,H,ov);const story=H>W*1.5,out=[];return spec.grupos.forEach(g=>{const its=spec.itens.filter(q=>q.grp===g.id&&String(q.t==null?"":q.t).trim());if(!its.length)return;const gap=g.gap==null?8:g.gap,cx=g.caixa,pad=cx?cx.pad:0,larguraGrupo=g.fw?g.fw*W:(g.w||.9)*W,larguraInterna=g.fw?larguraGrupo-pad*2:larguraGrupo,med=its.map(it=>{const larg0=it.wz==="cheio"?larguraInterna:it.wz?it.wz*W:larguraInterna,lwv=Number(it.lw)>0?Number(it.lw):1,larg=lwv===1?larg0:Math.min(W*.96,larg0*lwv),m=medirItem(it,larg);return m&&it.wz&&(m.w=larg),m}),itensM=its.map((it,i)=>({it,m:med[i]})).filter(q=>q.m);if(!itensM.length)return;const total=itensM.reduce((s,q)=>s+q.m.h,0)+gap*(itensM.length-1)+pad*2,gx=g.x*W,larguraCaixa=g.fw?Math.max(larguraGrupo,Math.max.apply(null,itensM.map(q=>q.m.w))+pad*2):Math.max.apply(null,itensM.map(q=>q.m.w))+pad*2,gx0=g.al==="center"?gx-larguraCaixa/2:g.al==="right"?gx-larguraCaixa:gx;let top=g.anc==="b"?H-g.y*H-total:g.anc==="t"?g.y*H:g.y*H-total/2;cx&&out.push({deco:"caixa",x0:gx0,y0:top,x1:gx0+larguraCaixa,y1:top+total,cx});let y=top+pad;itensM.forEach(q=>{const it=q.it,m=q.m,w=m.w,ial=it.al||g.al,x0=ial==="center"?gx0+larguraCaixa/2-w/2:ial==="right"?gx0+larguraCaixa-pad-w:gx0+pad,r={x0,y0:y,x1:x0+w,y1:y+m.h},o=ov&&ov[it.k];if(o&&o.x!=null){const dx=o.x*W-(r.x0+r.x1)/2,dyy=o.y*H-(r.y0+r.y1)/2;r.x0+=dx,r.x1+=dx,r.y0+=dyy,r.y1+=dyy}out.push(Object.assign({},it,{ial,m,r,x:(r.x0+r.x1)/2/W,y:(r.y0+r.y1)/2/H,gr:o&&o.gr||0})),y+=m.h+gap})}),out}function itensEfetivos(tpl,m){const[W,H]=tamanhoAlvo(),spec=especTemplate(tpl,infoPeca(pecaDe_(m)),W,H),tx=Object.assign({},nova.tx&&nova.tx[tpl]||{},pfObj_(m,"tx",tpl)),tm=Object.assign({},nova.tam&&nova.tam[tpl]||{},pfObj_(m,"tam",tpl)),lwm=Object.assign({},nova.larg&&nova.larg[tpl]||{},pfObj_(m,"larg",tpl)),ps=m&&m.pos&&m.pos[tpl]||{},oc=Object.assign({},nova.oculto&&nova.oculto[tpl]||{},pfObj_(m,"oculto",tpl)),novosIt=spec.itens.map(it=>{let t=oc[it.k]?"":tx[it.k]!==void 0?tx[it.k]:it.t;const lwv=Number(lwm[it.k])>0?Number(lwm[it.k]):1,mx=Math.round((Number(it.max)||0)*lwv);return spec.camadas&&mx>0&&String(t).length>mx&&(t=String(t).slice(0,Math.max(1,mx-1)).trim()+"…"),Object.assign({},it,{t,mult:tm[it.k]||1,lw:lwv})});if(spec.camadas){const mp={};novosIt.forEach(n=>{mp[n.k]=n}),spec.camadas=spec.camadas.map(c=>c.tipo==="texto"&&mp[c.k]?mp[c.k]:c.tipo==="forma"||c.tipo==="imagem"?Object.assign({},c,{mult:tm[c.k]||1,oculto:!!(c.oculto||oc[c.k])}):c)}spec.itens=novosIt;let lista=layoutItens(spec,W,H,ps);const ex=extrasDe_(m);if(ex.length){const eT=Object.assign({},nova.tx&&nova.tx._x||{},pfObj_(m,"tx","_x")),eM=Object.assign({},nova.tam&&nova.tam._x||{},pfObj_(m,"tam","_x")),eL=Object.assign({},nova.larg&&nova.larg._x||{},pfObj_(m,"larg","_x")),eO=Object.assign({},nova.oculto&&nova.oculto._x||{},pfObj_(m,"oculto","_x")),cams=ex.map(q=>{const o=!!(q.oculto||eO[q.k]);if(q.tipo!=="texto")return Object.assign({},q,{mult:eM[q.k]||1,oculto:o});let t=eT[q.k]!==void 0?eT[q.k]:q.t;const lwv=Number(eL[q.k])>0?Number(eL[q.k]):1;return Object.assign({},q,{t,mult:eM[q.k]||1,lw:lwv,oculto:o})});lista=lista.concat(layoutCamadas({camadas:cams},W,H,m&&m.pos&&m.pos._x||{}))}return{tpl,fundo:spec.fundo,arteBase:spec.base,bgCor:spec.fundoCor,lista}}
function caixaArredondada(ctx,x0,y0,x1,y1,r){r=Math.min(r,(x1-x0)/2,(y1-y0)/2),ctx.beginPath(),ctx.moveTo(x0+r,y0),ctx.arcTo(x1,y0,x1,y1,r),ctx.arcTo(x1,y1,x0,y1,r),ctx.arcTo(x0,y1,x0,y0,r),ctx.arcTo(x0,y0,x1,y0,r),ctx.closePath()}function desenharItem(ctx,it,W,H){if(it.camada)return desenharCamada(ctx,it,W,H);if(ESPECIAL(it)&&it.m&&(it.m.big||it.m.pill||it.m.chip||it.track||it.vert||it.stack))return desenharEspecial(ctx,it,W,H);const m=it.m,r=it.r,rad=(it.radius||0)*m.tam*2;if(it.fade){const g=ctx.createLinearGradient(0,r.y0-90,0,H);g.addColorStop(0,"rgba(44,44,44,0)"),g.addColorStop(.45,"rgba(44,44,44,.8)"),g.addColorStop(1,"rgba(44,44,44,.92)"),ctx.fillStyle=g,ctx.fillRect(0,r.y0-90,W,H-r.y0+90)}it.bg&&(ctx.save(),it.sombraCx&&(ctx.shadowColor="rgba(0,0,0,.35)",ctx.shadowBlur=10,ctx.shadowOffsetX=3,ctx.shadowOffsetY=3),ctx.fillStyle=it.bg,caixaArredondada(ctx,r.x0,r.y0,r.x1,r.y1,rad),ctx.fill(),ctx.restore()),it.borda&&(ctx.save(),ctx.strokeStyle=it.borda.cor,ctx.lineWidth=it.borda.w,it.borda.dash&&ctx.setLineDash([12,8]),caixaArredondada(ctx,r.x0,r.y0,r.x1,r.y1,6),ctx.stroke(),ctx.restore()),it.sub&&(ctx.fillStyle=it.sub.cor,ctx.fillRect(r.x0,r.y1-it.sub.w,r.x1-r.x0,it.sub.w)),it.bl&&(ctx.fillStyle=it.bl.cor,ctx.fillRect(r.x0,r.y0,it.bl.w,r.y1-r.y0)),ctx.save(),ctx.font=fonteDe(it,m.tam),ctx.textBaseline="alphabetic",it.sombra&&(ctx.shadowColor="rgba(0,0,0,.65)",ctx.shadowBlur=Math.round(m.tam*.18),ctx.shadowOffsetY=Math.round(m.tam*.05));const caixa=!!(it.wz||it.bg),centro=it.wz?it.txtAl!=="left":!1,gal=it.ial||it.al||"left",alinha=it.wz?it.txtAl||"center":it.alinhaTexto||null;return ctx.fillStyle=it.cor||"#fff",m.linhas.forEach((l,n)=>{const yb=r.y0+m.padY+n*m.lh+m.tam*.9+(m.lh-m.tam*1.18)/2;let tx,ta=alinha;ta||(ta=it.bg||gal==="center"?"center":gal==="right"?"right":"left"),ta==="center"?tx=(r.x0+r.x1)/2:ta==="right"?tx=r.x1-m.padX:tx=r.x0+m.padX,ctx.textAlign=ta,ctx.fillText(l,tx,yb)}),it.setas&&(ctx.fillStyle=it.setas,ctx.font=fonteDe(it,Math.round(m.tam*1.7)),ctx.textAlign="left",ctx.fillText("»",r.x0+10,r.y0+m.padY+m.tam*1.05),ctx.textAlign="right",ctx.fillText("«",r.x1-10,r.y0+m.padY+m.tam*1.05)),ctx.restore(),{k:it.k,x0:r.x0,y0:r.y0,x1:r.x1,y1:r.y1}}function fundoFoto(ctx,img,W,H,ajuste){if(ajuste==="inteira"){ctx.fillStyle="#111",ctx.fillRect(0,0,W,H);try{ctx.save(),ctx.filter="blur(40px)",cobrir(ctx,img,-60,-60,W+120,H+120),ctx.restore(),ctx.fillStyle="rgba(0,0,0,.35)",ctx.fillRect(0,0,W,H)}catch(e){}caber(ctx,img,0,0,W,H)}else cobrir(ctx,img,0,0,W,H)}const fundoBorrado=new WeakMap;function fundoDesfocado(img,W,H){const k=W+"x"+H,mapa=fundoBorrado.get(img)||{};if(mapa[k])return mapa[k];const c=document.createElement("canvas");c.width=W,c.height=H;const x=c.getContext("2d");x.fillStyle="#111",x.fillRect(0,0,W,H);try{x.filter="blur(40px)",cobrir(x,img,-60,-60,W+120,H+120),x.filter="none",x.fillStyle="rgba(0,0,0,.35)",x.fillRect(0,0,W,H)}catch(e){}return mapa[k]=c,fundoBorrado.set(img,mapa),c}function limitesFoto_(m){m.zoom=Math.min(4,Math.max(.3,Number(m.zoom)||1)),m.fx=Math.min(1,Math.max(-1,Number(m.fx)||0)),m.fy=Math.min(1,Math.max(-1,Number(m.fy)||0)),m.giro=((Number(m.giro)||0)%360+540)%360-180}let _base_=null;function composCache_(c,W,H,m){limitesFoto_(m);const k=[W,H,nova.ajuste,nova.margemCor,m.zoom,m.fx,m.fy,m.giro].join("|");if(_base_&&_base_.c===c&&_base_.k===k)return _base_.pv;const cv=compor(c._img,W,H,m,_base_&&_base_.cv),pw=Math.round(W*ESC_PREV),ph=Math.round(H*ESC_PREV),pv=_base_&&_base_.pv&&_base_.pv.width===pw&&_base_.pv.height===ph?_base_.pv:document.createElement("canvas");pv.width!==pw&&(pv.width=pw),pv.height!==ph&&(pv.height=ph);const px=pv.getContext("2d");return px.drawImage(cv,0,0,pw,ph),_base_={c,k,cv,pv},pv}function compor(img,W,H,m,dest){m=m||{},limitesFoto_(m);const modo=nova.ajuste==="inteira"||nova.ajuste==="margem"?nova.ajuste:"preencher",c=dest&&dest.width===W&&dest.height===H?dest:document.createElement("canvas");c.width!==W&&(c.width=W),c.height!==H&&(c.height=H);const x=c.getContext("2d");x.setTransform(1,0,0,1,0,0),x.globalAlpha=1;modo==="margem"?(x.fillStyle=nova.margemCor||"#ffffff",x.fillRect(0,0,W,H)):x.drawImage(fundoDesfocado(img,W,H),0,0);const r=(modo==="preencher"?Math.max(W/img.width,H/img.height):Math.min(W/img.width,H/img.height))*m.zoom,iw=img.width*r,ih=img.height*r;return x.save(),x.translate(W/2+m.fx*W,H/2+m.fy*H),x.rotate((m.giro||0)*Math.PI/180),x.drawImage(img,-iw/2,-ih/2,iw,ih),x.restore(),c}function degrade(ctx,W,y0,y1,a0,a1,cor){const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,"rgba("+(cor||"0,0,0")+","+a0+")"),g.addColorStop(1,"rgba("+(cor||"0,0,0")+","+a1+")"),ctx.fillStyle=g,ctx.fillRect(0,Math.min(y0,y1),W,Math.abs(y1-y0))}function desenharFotoCam_(ctx,it,img,opc,overlay){const b=it.cb,w=b.w,h=b.h,rad=Math.max(0,Number(it.raio)||0),m=opc&&opc.m||{},modo=opc&&opc.ajuste||"preencher",zoom=Number(m.zoom)||1,caminho=()=>{if(it.forma==="elipse")ctx.beginPath(),ctx.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);else if(it.forma==="arco"){const r2=Math.min(w/2,h);ctx.beginPath(),ctx.moveTo(-w/2,h/2),ctx.lineTo(-w/2,-h/2+r2),ctx.arc(0,-h/2+r2,w/2,Math.PI,0),ctx.lineTo(w/2,h/2),ctx.closePath()}else caixaArredondada(ctx,-w/2,-h/2,w/2,h/2,rad)};it.sombra&&(ctx.save(),ctx.translate(b.cx,b.cy),ctx.rotate(b.a),ctx.shadowColor="rgba(0,0,0,.4)",ctx.shadowBlur=30,ctx.shadowOffsetY=10,ctx.fillStyle="#fff",caminho(),ctx.fill(),ctx.restore()),ctx.save(),ctx.translate(b.cx,b.cy),ctx.rotate(b.a),caminho(),ctx.clip(),modo==="margem"?(ctx.fillStyle=opc&&opc.margemCor||"#ffffff",ctx.fillRect(-w/2,-h/2,w,h)):(modo==="inteira"||it.fit==="contain")&&ctx.drawImage(fundoDesfocado(img,Math.max(2,Math.round(w)),Math.max(2,Math.round(h))),-w/2,-h/2,w,h);const r=(modo==="inteira"||modo==="margem"||it.fit==="contain"?Math.min(w/img.width,h/img.height):Math.max(w/img.width,h/img.height))*zoom,iw=img.width*r,ih=img.height*r;ctx.save(),ctx.translate((Number(m.fx)||0)*w,(Number(m.fy)||0)*h),ctx.rotate((Number(m.giro)||0)*Math.PI/180),ctx.drawImage(img,-iw/2,-ih/2,iw,ih),ctx.restore(),ctx.rotate(-b.a),ctx.translate(-b.cx,-b.cy),overlay&&overlay(),ctx.restore(),it.borda&&Number(it.borda.w)>0&&(ctx.save(),ctx.translate(b.cx,b.cy),ctx.rotate(b.a),ctx.strokeStyle=it.borda.cor||"#fff",ctx.lineWidth=Number(it.borda.w),caminho(),ctx.stroke(),ctx.restore())}function desenharRodado_(ctx,it,W,H){const r=it.r,cx=(r.x0+r.x1)/2,cy=(r.y0+r.y1)/2,a=it.gr*Math.PI/180;ctx.save(),ctx.translate(cx,cy),ctx.rotate(a),ctx.translate(-cx,-cy);const bx=desenharItem(ctx,it,W,H);if(ctx.restore(),!bx)return bx;const w=r.x1-r.x0,h=r.y1-r.y0,cs=Math.abs(Math.cos(a)),sn=Math.abs(Math.sin(a)),bw=w*cs+h*sn,bh=w*sn+h*cs;return Object.assign({},bx,{x0:cx-bw/2,y0:cy-bh/2,x1:cx+bw/2,y1:cy+bh/2})}function desenharTemplate(ctx,img,W,H,tpl,ef,ajuste,fotoOpc){ctx.fillStyle="#111",ctx.fillRect(0,0,W,H);const fundo=ef&&ef.fundo?ef.fundo:"foto",temFotoCam=!!(ef&&ef.lista&&ef.lista.some(q=>q.tipo==="foto"&&q.camada)),overlay=()=>{if(fundo==="baixo")degrade(ctx,W,H*.5,H,0,.88);else if(fundo==="baixo-leve")degrade(ctx,W,H*.7,H,0,.45);else if(fundo==="ambos")degrade(ctx,W,H*.42,0,0,.7),degrade(ctx,W,H*.58,H,0,.82);else if(fundo==="topo")degrade(ctx,W,H*.5,0,0,.85);else if(fundo==="baixo-dir"){degrade(ctx,W,H*.5,H,0,.82);const g=ctx.createLinearGradient(W*.3,0,W,0);g.addColorStop(0,"rgba(0,0,0,0)"),g.addColorStop(1,"rgba(0,0,0,.4)"),ctx.fillStyle=g,ctx.fillRect(0,0,W,H)}else if(fundo==="direita"){const g=ctx.createLinearGradient(W*.35,0,W,0);g.addColorStop(0,"rgba(0,0,0,0)"),g.addColorStop(1,"rgba(0,0,0,.78)"),ctx.fillStyle=g,ctx.fillRect(0,0,W,H),degrade(ctx,W,H*.8,H,0,.5)}else fundo==="rodape"?(ctx.fillStyle=CINZA,ctx.fillRect(0,H*.75,W,H*.25)):fundo==="energia"&&(ctx.fillStyle=LARANJA,ctx.fillRect(0,H*.8,W,H*.2))};temFotoCam?(ctx.fillStyle=ef&&ef.bgCor||"#F5F1E8",ctx.fillRect(0,0,W,H)):(tpl==="original"||tpl==="elausa"?fundoFoto(ctx,img,W,H,ajuste):fundo==="arte"?desenharArte(ctx,img,W,H,ef&&ef.arteBase||tpl,ajuste):cobrir(ctx,img,0,0,W,H),overlay());const caixas=[];return(ef&&ef.lista||[]).forEach(it=>{it.deco==="caixa"&&(ctx.save(),it.cx.sombra&&(ctx.shadowColor="rgba(0,0,0,.5)",ctx.shadowBlur=22,ctx.shadowOffsetY=8),ctx.fillStyle=it.cx.cor,caixaArredondada(ctx,it.x0,it.y0,it.x1,it.y1,it.cx.r),ctx.fill(),ctx.restore())}),(ef&&ef.lista||[]).forEach(it=>{if(it.deco)return;if(it.tipo==="foto"&&it.camada){desenharFotoCam_(ctx,it,img,fotoOpc,overlay);return}const bx=it.gr&&!it.camada?desenharRodado_(ctx,it,W,H):desenharItem(ctx,it,W,H);bx&&caixas.push(bx)}),caixas}function tamanhoAlvo(){return nova.tipo==="story"?[1080,1920]:[1080,1350]}async function carregarFontes_(){try{await Promise.all(["700 40px Poppins","800 40px Poppins","400 30px Inter","700 30px Inter",'700 40px "Playfair Display"','italic 700 40px "Playfair Display"','700 40px "Dancing Script"',"700 40px Oswald"].map(f=>document.fonts.load(f)))}catch(e){}}const imgCache={};
// Cache de imagens limitado em memória; nunca limita a seleção ou o envio.
const ordemImgs_=[];
async function imagemCache(url){const i=ordemImgs_.indexOf(url);if(i>=0)ordemImgs_.splice(i,1);ordemImgs_.push(url);while(ordemImgs_.length>20)delete imgCache[ordemImgs_.shift()];return imgCache[url]||(imgCache[url]=carregarImagem(url).catch(e=>{throw delete imgCache[url],e})),imgCache[url]}function itensDaPostagem(){return nova.modoLivre||nova.modoCli?nova.livre:nova.midias.filter(m=>m.sel)}function deveMostrarPrevia(){return nova&&(true||nova.previa||nova.template&&nova.template!=="original")&&nova.tipo!=="reels"}let previaSeq=0;const ESC_PREV=.5;function pintarCanvas(c){const m=c._m,[W,H]=tamanhoAlvo(),pw=Math.round(W*ESC_PREV),ph=Math.round(H*ESC_PREV);(c.width!==pw||c.height!==ph)&&(c.width=pw,c.height=ph),c._W=W,c._H=H;const x=c.getContext("2d");x.save(),x.setTransform(ESC_PREV,0,0,ESC_PREV,0,0),x.globalAlpha=1,x.globalCompositeOperation="source-over",x.shadowColor="rgba(0,0,0,0)",x.shadowBlur=0,x.shadowOffsetX=0,x.shadowOffsetY=0,x.setLineDash([]);const ef=itensEfetivos(nova.template,m),fotoEl=ef.lista.some(q=>q.tipo==="foto"&&q.camada);if(fotoEl&&limitesFoto_(m),c._boxes=desenharTemplate(x,fotoEl?c._img:composCache_(c,W,H,m),W,H,nova.template,ef,"preencher",fotoEl?{m,ajuste:nova.ajuste,margemCor:nova.margemCor}:null),nova.tipo==="story"&&nova.manual&&(nova.template==="original"||nova.template==="elausa")){x.save(),x.setLineDash([14,10]),x.lineWidth=4,x.strokeStyle="rgba(255,255,255,.95)",x.fillStyle="rgba(0,0,0,.35)";const bw=W*.56,bh=H*.05,bx=(W-bw)/2,by=H*.655;x.fillRect(bx,by,bw,bh),x.strokeRect(bx,by,bw,bh),x.setLineDash([]),x.fillStyle="#fff",x.font="bold "+Math.round(W*.028)+"px "+FONTE,x.textAlign="center",x.textBaseline="middle",x.fillText("🔗 aqui entra o link (só na prévia)",W/2,by+bh/2),x.restore()}selDestaque_(c,x),x.restore()}function selDestaque_(c,x){const k=nova&&nova.itemSel;if(!k)return;const b=(c._boxes||[]).find(q=>q.k===k);if(!b)return;x.save(),x.lineWidth=9,x.strokeStyle="rgba(255,255,255,.95)",x.strokeRect(b.x0-10,b.y0-10,b.x1-b.x0+20,b.y1-b.y0+20),x.setLineDash([16,10]),x.lineWidth=5,x.strokeStyle="#E67E22",x.strokeRect(b.x0-10,b.y0-10,b.x1-b.x0+20,b.y1-b.y0+20),x.restore()}let repSeq_=0;function repintar(){agendarGerar_();const cs=[].slice.call(document.querySelectorAll("#po-previa canvas")).filter(c=>c._img),a=cs.findIndex(c=>c._m===nova.fotoAtiva);a>0&&cs.unshift(cs.splice(a,1)[0]);const meu=++repSeq_,passo=()=>{if(meu!==repSeq_)return;const c=cs.shift();c&&(c.isConnected&&pintarCanvas(c),cs.length&&requestAnimationFrame(passo))};passo()}let arr=null,arrRaf=0,arrGlobal=!1;function pontoDe(c,e){const t=e.touches&&e.touches[0]||e.changedTouches&&e.changedTouches[0]||e,r=c.getBoundingClientRect();return{x:(t.clientX-r.left)/r.width*(c._W||c.width),y:(t.clientY-r.top)/r.height*(c._H||c.height)}}function acharCaixa(c,pt){const b=c._boxes||[],sel=nova&&nova.itemSel,r=c.getBoundingClientRect(),fator=r.width?(c._W||c.width)/r.width:1,minW=(nova&&nova.moverFoto?28:44)*fator,dentro=(q,e)=>pt.x>=e.x0&&pt.x<=e.x1&&pt.y>=e.y0&&pt.y<=e.y1;let menor=null,area=1e18;for(let i=b.length-1;i>=0;i--)if(dentro(b[i],b[i])){if(sel&&b[i].k===sel)return b[i];const a=(b[i].x1-b[i].x0)*(b[i].y1-b[i].y0);a<area&&(area=a,menor=b[i])}if(menor)return menor;let perto=null,pd=1e18;for(let i=b.length-1;i>=0;i--){const q=b[i];if(!q.k)continue;const cx=(q.x0+q.x1)/2,cy=(q.y0+q.y1)/2,e={x0:Math.min(q.x0,cx-minW/2),x1:Math.max(q.x1,cx+minW/2),y0:Math.min(q.y0,cy-minW/2),y1:Math.max(q.y1,cy+minW/2)};if(dentro(q,e)){const d=Math.hypot(pt.x-cx,pt.y-cy)*(sel&&q.k===sel?.5:1);d<pd&&(pd=d,perto=q)}}if(perto)return perto;const tol=r.width?(nova&&nova.moverFoto?6:22)*fator:40;let best=null,bd=1e9;for(let i=b.length-1;i>=0;i--){const q=b[i];if(!q.k)continue;const d=Math.hypot(Math.max(q.x0-pt.x,0,pt.x-q.x1),Math.max(q.y0-pt.y,0,pt.y-q.y1)),dd=sel&&q.k===sel?d*.5:d;dd<=tol&&dd<bd&&(bd=dd,best=q)}return best}function espalhar_(m0,k){if(!nova.todos)return;const tpl=tplK_(k),ps=m0.pos&&m0.pos[tpl]&&m0.pos[tpl][k];if(!ps)return;alvosEscopo_(m0).forEach(m=>{if(m===m0||m.tipo!=="imagem")return;m.pos=m.pos||{};const P=m.pos[tpl]=m.pos[tpl]||{};P[k]=Object.assign({},ps)})}function moverArraste(e){if(!arr)return;const c=arr.c,pt=pontoDe(c,e),m=c._m;m.pos=m.pos||{},m.pos[tplK_(arr.k)]=m.pos[tplK_(arr.k)]||{},m.pos[tplK_(arr.k)][arr.k]=Object.assign({},m.pos[tplK_(arr.k)][arr.k],{x:Math.min(1,Math.max(0,arr.x+(pt.x-arr.ox)/(c._W||c.width))),y:Math.min(1.02,Math.max(.02,arr.y+(pt.y-arr.oy)/(c._H||c.height)))}),espalhar_(m,arr.k),arrRaf||(arrRaf=requestAnimationFrame(()=>{arrRaf=0,arr&&pintarCanvas(arr.c)})),e.cancelable&&e.preventDefault()}function fimArraste(){if(arr){const c=arr.c;arr=null,c.classList.remove("arrastando"),pintarCanvas(c),nova.todos&&repintar()}}function pfObj_(m,c,t){return m&&m.pf&&m.pf[c]&&m.pf[c][t]||{}}function efCampo_(m,c,t,k){const o=pfObj_(m,c,t);if(o[k]!==void 0)return o[k];const g=nova[c]&&nova[c][t];return g?g[k]:void 0}function gravarCampo_(c,t,k,v,m){m=m||fotoAtiva_();if(nova.todos&&m&&nova.multi&&nova.escopo!=="todas"){alvosEscopo_(m).forEach(x=>{x.pf=x.pf||{},x.pf[c]=x.pf[c]||{},x.pf[c][t]=x.pf[c][t]||{},x.pf[c][t][k]=v})}else if(nova.todos||!m){nova[c]=nova[c]||{},nova[c][t]=nova[c][t]||{},nova[c][t][k]=v,itensDaPostagem().forEach(x=>{x.pf&&x.pf[c]&&x.pf[c][t]&&delete x.pf[c][t][k]})}else{m.pf=m.pf||{},m.pf[c]=m.pf[c]||{},m.pf[c][t]=m.pf[c][t]||{},m.pf[c][t][k]=v}}function leitura_(t,v){v=Number(v)||0;return t==="gr"?Math.round(v)+"°":Math.round(v*100)+"%"}function leituras_(){document.querySelectorAll(".po-it-top input[type=range]").forEach(e=>{const o=e.parentElement&&e.parentElement.querySelector("output.po-it-v");o&&(o.textContent=leitura_(o.dataset.leit,e.value))})}function sincPainelTx_(){const m=fotoAtiva_(),t=nova.template,defs=nova.multi?defsAtivos_(m):null;document.querySelectorAll("[data-tx]").forEach(e=>{const k=e.dataset.tx,v=efCampo_(m,"tx",tplK_(k),k);defs&&defs[k]!==void 0&&(e.dataset.def=defs[k]);e.value=v!==void 0?v:e.dataset.def||""}),document.querySelectorAll("[data-tm]").forEach(e=>{e.value=efCampo_(m,"tam",tplK_(e.dataset.tm),e.dataset.tm)||1}),document.querySelectorAll("[data-lw]").forEach(e=>{e.value=efCampo_(m,"larg",tplK_(e.dataset.lw),e.dataset.lw)||1}),document.querySelectorAll("[data-gr]").forEach(e=>{e.value=((((m&&m.pos||{})[tplK_(e.dataset.gr)]||{})[e.dataset.gr])||{}).gr||0}),document.querySelectorAll("[data-oc]").forEach(b=>{const oc=!!efCampo_(m,"oculto",tplK_(b.dataset.oc),b.dataset.oc);b.setAttribute("aria-pressed",String(oc)),b.textContent=oc?"🙈 mostrar":"👁 Ocultar"}),leituras_()}function fotoAtiva_(){const l=itensDaPostagem().filter(m=>m.tipo==="imagem");return nova.fotoAtiva&&l.indexOf(nova.fotoAtiva)>=0?nova.fotoAtiva:nova.fotoAtiva=l[0]||null}let pan=null;let pendCentro_=null;function travarFoto_(sim){nova.moverFoto=!sim;const cb=document.querySelector('[data-a="travar"]');cb&&(cb.checked=!!sim)}function centralizar_(c){const box=$("po-previa");if(!box||!c||!c.isConnected||box.scrollWidth<=box.clientWidth+2)return;const a=box.getBoundingClientRect(),b=c.getBoundingClientRect(),d=b.left+b.width/2-(a.left+a.width/2);Math.abs(d)>2&&box.scrollTo({left:box.scrollLeft+d,behavior:"smooth"})}function fimToque_(e){if(!pendCentro_)return;const c=pendCentro_;pendCentro_=null,e&&e.type==="pointercancel"||setTimeout(()=>centralizar_(c),40)}function marcarAtiva_(c){const mudou=fotoAtiva_()!==c._m;nova.fotoAtiva=c._m,document.querySelectorAll("#po-previa canvas").forEach(q=>q.classList.toggle("ativa",q===c));const z=$("po-zoom");z&&(z.value=c._m.zoom||1),mudou&&(travarFoto_(!0),pendCentro_=c,refazerEl_(),sincPainelTx_())}function angDedos_(e){const a=e.touches[0],b=e.touches[1];return Math.atan2(b.clientY-a.clientY,b.clientX-a.clientX)*180/Math.PI}function difAng_(a,b){return(a-b+540)%360-180}function distDedos_(e){const a=e.touches[0],b=e.touches[1];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}function ligarFoto(c){const r=()=>c.getBoundingClientRect(),mexer=(ptX,ptY)=>{if(!pan)return;const m=c._m,k=r();m.fx=pan.fx+(ptX-pan.x)/k.width,m.fy=pan.fy+(ptY-pan.y)/k.height,limitesFoto_(m),pan.raf||(pan.raf=requestAnimationFrame(()=>{pan&&(pan.raf=0),pintarCanvas(c)}))};c.addEventListener("mousedown",e=>{marcarAtiva_(c),nova.moverFoto&&!(arr||acharCaixa(c,pontoDe(c,e)))&&(pan={x:e.clientX,y:e.clientY,fx:c._m.fx||0,fy:c._m.fy||0},c.style.cursor="move",e.preventDefault())}),window.addEventListener("mousemove",e=>{pan&&!pan.toque&&mexer(e.clientX,e.clientY)}),window.addEventListener("mouseup",()=>{pan&&!pan.toque&&(pan=null,c.style.cursor="",pintarCanvas(c))}),c.addEventListener("wheel",e=>{if(!nova.moverFoto)return;marcarAtiva_(c);const m=c._m;m.zoom=(m.zoom||1)*(e.deltaY<0?1.08:1/1.08),limitesFoto_(m);const z=$("po-zoom");z&&(z.value=m.zoom),pintarCanvas(c),e.preventDefault()},{passive:!1}),c.addEventListener("touchstart",e=>{if(marcarAtiva_(c),e.touches.length===2){if(!nova.moverFoto)return;pan={toque:2,d:distDedos_(e),z:c._m.zoom||1,a:angDedos_(e),g:c._m.giro||0},e.preventDefault();return}if(e.touches.length===1&&nova.moverFoto&&!arr&&!acharCaixa(c,pontoDe(c,e))){const t=e.touches[0];pan={toque:1,x:t.clientX,y:t.clientY,fx:c._m.fx||0,fy:c._m.fy||0},e.preventDefault()}},{passive:!1}),c.addEventListener("touchmove",e=>{if(!(!pan||!pan.toque)){if(pan.toque===2&&e.touches.length===2){c._m.zoom=pan.z*distDedos_(e)/(pan.d||1),c._m.giro=pan.g+difAng_(angDedos_(e),pan.a),limitesFoto_(c._m);const z=$("po-zoom");z&&(z.value=c._m.zoom),pan.raf||(pan.raf=requestAnimationFrame(()=>{pan&&(pan.raf=0),pintarCanvas(c)}))}else pan.toque===1&&e.touches.length===1&&mexer(e.touches[0].clientX,e.touches[0].clientY);e.cancelable&&e.preventDefault()}},{passive:!1});const fim=()=>{pan&&pan.toque&&(pan=null,pintarCanvas(c))};c.addEventListener("touchend",fim),c.addEventListener("touchcancel",fim)}function normAng_(a){return(a%360+540)%360-180}function selecionarTx_(k){nova&&nova.itemSel!==(k||null)&&(nova.itemSel=k||null,sincSelTx_(),repintar())}function sincSelTx_(){const k=nova.itemSel;document.querySelectorAll("#po-textos .po-it").forEach(e=>{e.hidden=e.dataset.it!==k}),document.querySelectorAll("[data-seltx]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.seltx===k)));const dica=$("po-dica-tx");dica&&(dica.hidden=!!k);const d=$("po-det");k&&d&&!d.open&&(d.open=!0,nova.detTx=!0)}function sincSliders_(k,m){const t=$("po-tm-"+k);t&&(t.value=efCampo_(m,"tam",tplK_(k),k)||1);const r=$("po-gr-"+k);r&&(r.value=((((m.pos||{})[tplK_(k)]||{})[k])||{}).gr||0)}function ligarGestoTexto_(c){let g=null,raf=0,tap=null;c.addEventListener("touchstart",e=>{if(e.touches.length!==2||nova.moverFoto||!nova.itemSel)return;const k=nova.itemSel,tpl=tplK_(k),ps=((c._m.pos||{})[tpl]||{})[k]||{};arr&&(arr=null,c.classList.remove("arrastando")),g={k,d:distDedos_(e),a:angDedos_(e),m0:Number(efCampo_(c._m,"tam",tpl,k))||1,r0:Number(ps.gr)||0},e.cancelable&&e.preventDefault()},{passive:!1}),c.addEventListener("touchmove",e=>{if(!g||e.touches.length!==2)return;const tpl=tplK_(g.k);const m=c._m;gravarCampo_("tam",tpl,g.k,Math.min(4,Math.max(.25,g.m0*distDedos_(e)/(g.d||1))),m);m.pos=m.pos||{};const P=m.pos[tpl]=m.pos[tpl]||{};P[g.k]=Object.assign({},P[g.k],{gr:normAng_(g.r0+difAng_(angDedos_(e),g.a))}),espalhar_(m,g.k),sincSliders_(g.k,m),raf||(raf=requestAnimationFrame(()=>{raf=0,repintar()})),e.cancelable&&e.preventDefault()},{passive:!1}),c.addEventListener("touchend",e=>{e.touches.length<2&&(g=null)}),c.addEventListener("touchcancel",()=>{g=null}),c.addEventListener("pointerdown",e=>{if(e.isPrimary===!1){tap=null;return}tap={x:e.clientX,y:e.clientY,t:Date.now(),hit:!!acharCaixa(c,pontoDe(c,e))}}),c.addEventListener("pointermove",e=>{tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>8&&(tap=null)}),c.addEventListener("pointerup",()=>{const t=tap;tap=null,t&&!t.hit&&Date.now()-t.t<600&&selecionarTx_(null)}),c.addEventListener("pointercancel",()=>{tap=null})}function ligarArraste(c){arrGlobal||(arrGlobal=!0,window.addEventListener("mousemove",moverArraste),window.addEventListener("mouseup",fimArraste),window.addEventListener("pointerup",fimToque_),window.addEventListener("pointercancel",fimToque_));const inicio=e=>{if(e.touches&&e.touches.length>1)return;const pt=pontoDe(c,e),b=acharCaixa(c,pt);if(!b)return;selecionarTx_(b.k);const it=itensEfetivos(nova.template,c._m).lista.find(q=>q.k===b.k);it&&(arr={c,k:b.k,x:it.x,y:it.y,ox:pt.x,oy:pt.y},c.classList.add("arrastando"),e.cancelable&&e.preventDefault())};c.addEventListener("mousedown",inicio),c.addEventListener("touchstart",inicio,{passive:!1}),c.addEventListener("touchmove",moverArraste,{passive:!1}),c.addEventListener("touchend",fimArraste),c.addEventListener("touchcancel",fimArraste),c.addEventListener("mousemove",e=>{arr||(c.style.cursor=acharCaixa(c,pontoDe(c,e))?"grab":"default")})}// A seleção não tem teto de produtos. Só os canvases visíveis são paginados para poupar memória.
const FOTOS_POR_PREVIA_=10;
function mudarPaginaPrevia_(delta){
  const fotos=itensDaPostagem().filter(m=>m.tipo==="imagem"),atual=Math.max(0,fotos.indexOf(fotoAtiva_())),pagina=Math.floor(atual/FOTOS_POR_PREVIA_);
  const inicio=Math.max(0,Math.min(Math.ceil(fotos.length/FOTOS_POR_PREVIA_)-1,pagina+delta))*FOTOS_POR_PREVIA_;
  if(!fotos[inicio])return;
  nova.fotoAtiva=fotos[inicio];travarFoto_(!0);refazerEl_();sincPainelTx_();pintarPrevia();
}
async function pintarPrevia(){const box=$("po-previa");if(!box)return;
const fotos=itensDaPostagem().filter(m=>m.tipo==="imagem"),inicio=Math.floor(Math.max(0,fotos.indexOf(fotoAtiva_()))/FOTOS_POR_PREVIA_)*FOTOS_POR_PREVIA_,fotos2=fotos.slice(inicio,inicio+FOTOS_POR_PREVIA_),meu=++previaSeq;
const nav=$("po-previa-paginas");if(nav){
  const foco=nav.contains(document.activeElement)?document.activeElement.dataset.a:null;
  nav.hidden=fotos.length<=FOTOS_POR_PREVIA_;
  nav.innerHTML=nav.hidden?"":'<button type="button" data-a="previa-anterior" style="min-width:48px;min-height:48px"'+(inicio===0?' disabled':'')+'>← Anteriores</button><span role="status" style="align-self:center">'+(inicio+1)+'–'+(inicio+fotos2.length)+' de '+fotos.length+' fotos</span><button type="button" data-a="previa-proxima" style="min-width:48px;min-height:48px"'+(inicio+fotos2.length>=fotos.length?' disabled':'')+'>Próximas →</button>';
  if(foco){const alvo=nav.querySelector('[data-a="'+foco+'"]');(alvo&&!alvo.disabled?alvo:nav.querySelector('button:not(:disabled)'))?.focus({preventScroll:true})}
}
if(!fotos2.length){box.innerHTML='<p class="po-ajuda">Escolha pelo menos uma foto.</p>';return}box.innerHTML='<p class="po-ajuda">Montando…</p>',await carregarFontes_(),await precarregarImgs_();const cs=[];try{for(const m of fotos2){const img=await imagemCache(m.url);if(meu!==previaSeq)return;const c=document.createElement("canvas");c._m=m,c._img=img,pintarCanvas(c),c.setAttribute("role","img"),c.setAttribute("aria-label","Prévia da postagem. Arraste os textos para mudar de lugar."),ligarArraste(c),ligarFoto(c),ligarGestoTexto_(c),cs.push(c)}box.innerHTML="",cs.forEach(c=>box.appendChild(c));const fa=fotoAtiva_();cs.forEach(c=>c.classList.toggle("ativa",c._m===fa))}catch(e){box.innerHTML='<p class="po-aviso erro">'+esc(e.message||"Não deu para montar a prévia.")+"</p>"}}function blobDe(c){return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error("Não consegui preparar a imagem.")),"image/jpeg",.9))}async function subirBlob(blob,nome){const s=sessao();if(!s)throw new Error("Entre com o seu login para postar.");try{const r=await fetch(MIDIA_URL+"/u?temp=1",{method:"POST",headers:{"X-TK-Whats":s.whatsapp,"X-TK-Sessao":s.sessao},body:blob}),j=await r.json();if(r.ok&&j&&j.ok&&j.url)return j.url;throw new Error(j&&j.erro&&!/^\s*[\[{<]/.test(String(j.erro))?j.erro:r.status===413?"A imagem é grande demais. Escolha uma menor.":"O servidor não aceitou a imagem. Tente outra, menor.")}catch(e){if(typeof subirMidia_=="function")try{return await subirMidia_(new File([blob],nome,{type:blob.type}),{},null,blob.type.indexOf("video")===0?"video":"image","postagem")}catch(e2){}throw new Error("Não consegui enviar a mídia ("+(e&&e.message||"falha")+").")}}async function videoDoAparelho(file){return adicionarMidias_([file],false);}function htmlAvulsas_(){const n=nova,sel=n.midias.map((m,i)=>({m,i})).filter(x=>x.m.sel||x.m.preparacao);let h='<p class="po-ajuda"><label for="po-avulsa-arq" style="font-weight:700">➕ Fotos e vídeos avulsos do aparelho ('+rotuloVideoPostagem_(n)+'):</label> <input type="file" id="po-avulsa-arq" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" multiple></p>'+htmlRecuperarVideos_();return(sel.length>1||n.midias.some(m=>m.avulsa))&&(h+='<div class="po-ordem" role="group" aria-label="Ordem em que a postagem vai sair"><b style="display:block;margin:8px 0 4px">Ordem em que vão sair</b>'+(sel.length?sel.map(({m,i},k)=>m.preparacao?htmlPreparo_(m,i,false):'<div class="po-escolhida" style="margin-bottom:6px;align-items:center">'+(m.tipo==="video"?'<span style="background:#222;color:#fff;border-radius:6px;padding:12px 10px;font-size:1.1rem" aria-hidden="true">🎬</span>':'<img ' + atribSrc(m.avulsa?m.url:fotoMini(m.url,120)) + ' alt="" width="40" height="50" style="border-radius:6px;object-fit:cover">')+'<div style="flex:1;min-width:0"><b>'+(k+1)+"º · "+(m.serie?"Vídeo · Parte "+m.serie.ordem+"/"+m.serie.total:m.tipo==="video"?"Vídeo":"Foto")+'</b><small style="display:block;color:#555;overflow-wrap:anywhere">'+(m.avulsa?"avulsa · "+esc(m.nome||""):"do produto")+'</small>'+htmlConferirVideo_(m)+'</div><div style="display:flex;gap:4px;flex:none">'+[["up","↑","Subir o "+(k+1)+"º",k===0],["down","↓","Descer o "+(k+1)+"º",k===sel.length-1],["x","✕","Tirar o "+(k+1)+"º",!1]].map(q=>'<button type="button" data-pm="'+q[0]+'" data-i="'+i+'" aria-label="'+q[2]+'" style="min-width:44px;min-height:44px"'+(q[3]?" disabled":"")+">"+q[1]+"</button>").join("")+"</div></div>").join(""):'<p class="po-ajuda">Nenhuma mídia escolhida.</p>')+"</div>"),h}let fcPendente=null,fcProcessando=false,fcMensagem='';
async function converterPendenteFreeConvert_(){
  if(!fcPendente||fcProcessando)return;
  const arquivo=fcPendente;
  fcProcessando=true;fcMensagem='Enviando vídeo para conversão…';desenhar();
  try{
    const url=await subirBlob(arquivo,arquivo.name||'video.mp4');
    fcMensagem='Convertendo em segundo plano. Continue configurando a postagem.';desenhar();
    const formato=(arquivo.name.split('.').pop()||'mp4').toLowerCase();
    if(!confirm('Usar FreeConvert? Esta conversão externa pode consumir cota ou créditos do serviço.'))throw Error('Conversão externa cancelada.');
    const inicio=await ig('/post/freeconvert/iniciar','POST',{url,formato,confirmarCusto:true});
    if(!inicio.ok)throw new Error(erroTxt(inicio));
    let estado=null;
    for(let tentativas=0;tentativas<90;tentativas++){
      await new Promise(resolve=>setTimeout(resolve,5000));
      estado=await ig('/post/freeconvert/estado');
      if(!estado.ok)throw new Error(erroTxt(estado));
      if(estado.status==='failed')throw new Error(estado.erro||'Conversão não concluída.');
      if(estado.status==='completed')break;
    }
    if(!estado||estado.status!=='completed')throw new Error('A conversão está demorando. Tente de novo mais tarde.');
    fcMensagem='Baixando e validando o vídeo convertido…';desenhar();
    const ss=sessao();
    const resposta=await fetch(INSTAGRAM_URL+'/post/freeconvert/resultado',{headers:{'X-TK-Whats':ss.whatsapp,'X-TK-Sessao':ss.sessao}});
    if(!resposta.ok){const j=await resposta.json().catch(()=>({}));throw new Error(j.erro||'Falha ao baixar vídeo convertido.')}
    const blob=await resposta.blob();
    if(blob.size>40*1048576)throw new Error('Vídeo convertido excedeu 40 MB.');
    const convertido=new File([blob],arquivo.name.replace(/\.[^.]+$/,'')+'-h264.mp4',{type:'video/mp4'});
    await validarVideosStatus_(nova,[{file:convertido,tipo:'video',nome:convertido.name}]);
    await checarCodecGrupo_(convertido);
    const validacao=await window.TKVideoValidation.validar(convertido,{maxMB:40});
    if(!validacao.ok)throw new Error(validacao.erros.join(' '));
    if(nova.livre.length>=30)throw new Error('Limite de 30 mídias atingido.');
    nova.livre.push({file:convertido,tipo:'video',url:URL.createObjectURL(convertido),nome:convertido.name,hora:'',videoValidado:true});
    fcPendente=null;fcMensagem='Vídeo convertido e adicionado à postagem.';
    aviso=fcMensagem;avisoErro=false;
  }catch(e){fcMensagem='Não foi possível converter: '+(e.message||e);aviso=fcMensagem;avisoErro=true;}
  finally{fcProcessando=false;desenhar();}
}
async function checarCodecGrupo_(file) {
  if (!file) return;
  const bytes=new Uint8Array(await file.arrayBuffer());
  let hevc=false,avc=false;
  for(let i=0;i+3<bytes.length;i++){
    if((bytes[i]===104&&bytes[i+1]===118&&bytes[i+2]===99&&bytes[i+3]===49)||
       (bytes[i]===104&&bytes[i+1]===101&&bytes[i+2]===118&&bytes[i+3]===49)) {hevc=true;break;}
    if(bytes[i]===97&&bytes[i+1]===118&&bytes[i+2]===99&&(bytes[i+3]===49||bytes[i+3]===51)) avc=true;
  }
  if(hevc) throw new Error("Vídeo H.265/HEVC incompatível com Grupo clientes. Converta para MP4 H.264/AAC antes de postar.");
  if(!avc) throw new Error("Não foi possível confirmar H.264 neste vídeo. Para Grupo clientes, envie MP4 H.264/AAC.");
}
function ordenarPartes_(lista,i,acao){
  const m=lista[i];if(!m)return;
  const id=m.serie?.preparo,grupo=x=>id?x.serie?.preparo===id:x===m;
  const indices=lista.map((x,k)=>grupo(x)?k:-1).filter(k=>k>=0),de=indices[0],ate=indices.at(-1);
  if(acao==='x'){preparacoesAtivas_.get(m)?.abort();if(id&&!confirm('Tirar todas as '+indices.length+' partes deste vídeo?'))return;for(let k=lista.length-1;k>=0;k--)if(grupo(lista[k])){try{URL.revokeObjectURL(lista[k].url)}catch(_){}lista.splice(k,1);}return;}
  const dir=acao==='up'?-1:1,alvo=lista[dir<0?de-1:ate+1];if(!alvo)return;
  const lote=lista.splice(de,ate-de+1),a=lista.indexOf(alvo),outro=alvo.serie?.preparo;
  let idx=a;if(dir<0){while(idx>0&&outro&&lista[idx-1].serie?.preparo===outro)idx--;}else{idx++;while(idx<lista.length&&outro&&lista[idx].serie?.preparo===outro)idx++;}
  lista.splice(idx,0,...lote);
}
// Biblioteca independente do rascunho. Os arquivos ficam neste aparelho;
// depois do recebimento, o processamento remoto continua sem o painel aberto.
let videosBiblioteca_=[],videosConta_='',videosCarregando_=true,recuperarVideosAberto_=false,videosIncluindo_=false;
const videosAtivos_=new Map(),videosSelecionados_=new Set(),videosPrevias_=new Map();
function previaBiblioteca_(v){if(!v.partes)return "";let urls=videosPrevias_.get(v.id);if(!urls){urls=v.partes.map(p=>URL.createObjectURL(p.file));videosPrevias_.set(v.id,urls);}return "<details><summary style=\"min-height:48px;display:flex;align-items:center\">Conferir vídeo</summary>"+urls.map((u,i)=>"<p>Parte "+(i+1)+"/"+urls.length+"</p><video controls preload=\"none\" src=\""+esc(u)+"\" style=\"width:100%;max-height:240px;background:#111\"></video>").join("")+"</details>";}
function chaveVideo_(id){return 'video:'+videosConta_+':'+id;}
async function videoLocal_(id,valor){
  const chave=chaveVideo_(id),db=await abrirDbRascunho_();
  try{return await new Promise((ok,erro)=>{const tx=db.transaction('rascunhos','readwrite'),store=tx.objectStore('rascunhos');valor===null?store.delete(chave):store.put(copiarRascunho_(valor),chave);tx.oncomplete=ok;tx.onerror=()=>erro(tx.error);tx.onabort=()=>erro(tx.error);});}finally{db.close();}
}
async function carregarBibliotecaVideos_(){
  const conta=sessao()?.whatsapp||'';if(conta===videosConta_&&!videosCarregando_)return;
  for(const c of videosAtivos_.values())c.abort();videosAtivos_.clear();videosSelecionados_.clear();videosConta_=conta;videosCarregando_=true;
  const db=await abrirDbRascunho_();
  try{videosBiblioteca_=await new Promise((ok,erro)=>{const tx=db.transaction('rascunhos','readonly'),store=tx.objectStore('rascunhos'),a=store.getAll(),k=store.getAllKeys();tx.oncomplete=()=>ok(a.result.filter((v,i)=>String(k.result[i]).startsWith('video:'+conta+':')));tx.onerror=()=>erro(tx.error);});}finally{db.close();}
  const remotos=await ig('/post/video-preparar?partes=1&biblioteca=1');
  if(remotos.ok)for(const job of remotos.videos||[])if(!videosBiblioteca_.some(v=>v.preparacao.id===job.id||v.remotoId===job.id)&&![...(nova?.livre||[]),...(nova?.midias||[])].some(m=>m.preparacao?.id===job.id)){
    const v={id:job.id,remotoId:job.id,nome:job.nome||'Vídeo recebido',file:new File([],job.nome||'video.mp4',{type:'video/mp4'}),criado:job.criado,preparacao:{local:job.id,conta,id:job.id,maxParte:job.inicio,duracao:job.duracao,fase:job.estado==='erro'?'erro':'fila',texto:job.estado==='erro'?job.erro:'Original recebido · consultando preparo',pct:null}};await videoLocal_(v.id,v);videosBiblioteca_.push(v);
  }
  videosBiblioteca_.sort((a,b)=>a.criado-b.criado);videosCarregando_=false;
  // Migração conservadora: só retira o preparo do rascunho após salvar a cópia.
  for(const lista of [nova?.livre||[],nova?.midias||[]])for(const m of [...lista])if(m.preparacao&&m.preparacao.conta===conta){
    const id=m.preparacao.local;
    if(!videosBiblioteca_.some(v=>v.id===id)){const v={id,nome:m.nome,file:m.file,preparacao:{...m.preparacao},criado:Date.now()};await videoLocal_(id,v);videosBiblioteca_.push(v);}
    preparacoesAtivas_.get(m)?.abort();lista.splice(lista.indexOf(m),1);try{URL.revokeObjectURL(m.url);}catch(_){}
  }
  await guardarRascunhoAgora_();
  for(const v of videosBiblioteca_)if(!v.partes&&v.preparacao.fase!=='erro')iniciarVideoBiblioteca_(v);
}
function atualizarBibliotecaVideos_(v){
  document.querySelectorAll('[data-vlib-status="'+v.id+'"]').forEach(e=>e.textContent=v.partes?'Pronto · '+ tkPlural(v.partes.length, 'parte', 'partes') + '':v.preparacao.texto);
  document.querySelectorAll('[data-vlib-progresso="'+v.id+'"]').forEach(e=>{e.hidden=v.preparacao.pct==null;if(!e.hidden)e.value=v.preparacao.pct;});
}
function redesenharBibliotecaVideos_(v){
  if(!(abaAtual==='videos'||abaAtual==='nova'&&recuperarVideosAberto_))return;
  const atual=document.querySelector('[data-vlib-item="'+v.id+'"]');
  if(!atual)return;
  const painel=atual.closest('section'),embutido=painel.classList.contains('po-video-recuperar');
  const temp=document.createElement('div');temp.innerHTML=htmlBibliotecaVideos_(embutido);
  const novo=temp.querySelector('[data-vlib-item="'+v.id+'"]');
  if(!novo)return;
  // Atualiza o resultado, conservando o seletor, a duração e os outros vídeos em uso.
  atual.firstElementChild.replaceChildren(...novo.firstElementChild.childNodes);
  const resumo=painel.querySelector('[data-vlib-resumo]');
  if(resumo)resumo.textContent=temp.querySelector('[data-vlib-resumo]').textContent;
}
function iniciarVideoBiblioteca_(v){
  if(videosAtivos_.has(v.id)||v.partes||v.preparacao.fase==='erro')return;
  const c=new AbortController(),conta=videosConta_,ss=sessao();videosAtivos_.set(v.id,c);
  let fase='';
  (async()=>{try{
    if(!ss||ss.whatsapp!==conta)throw Error('Entre com a mesma conta que enviou este vídeo.');
    const salvar=()=>{if(v.preparacao.id)v.remotoId=v.preparacao.id;return videoLocal_(v.id,v);};
    const arquivos=await TKVideoPreparation.prepararEmFundo(v.file,{forcarServidor:true,base:INSTAGRAM_URL,conta,headers:{'X-TK-Whats':ss.whatsapp,'X-TK-Sessao':ss.sessao},estado:v.preparacao,signal:c.signal,salvar,progresso:()=>{atualizarBibliotecaVideos_(v);if(fase!==v.preparacao.fase){fase=v.preparacao.fase;salvar().catch(()=>{});}}});
    if(c.signal.aborted||conta!==videosConta_)return;
    v.partes=arquivos.map(f=>({file:f,serie:f.tkParte||null}));v.preparacao.fase='pronto';v.preparacao.texto='Pronto';v.preparacao.pct=null;
    await salvar();redesenharBibliotecaVideos_(v);
  }catch(e){if(e.name!=='AbortError'&&conta===videosConta_){v.preparacao.fase='erro';v.preparacao.texto=e.message||'Não foi possível preparar. Tente de novo.';v.preparacao.pct=null;try{await videoLocal_(v.id,v);}catch(_){}redesenharBibliotecaVideos_(v);}}
  finally{if(videosAtivos_.get(v.id)===c)videosAtivos_.delete(v.id);}})();
}
async function adicionarBibliotecaVideos_(arquivos){
  try{
    await carregarBibliotecaVideos_();const erros=[];
    for(const f of arquivos){
      if(!(/^video\//.test(f.type)||/\.(mp4|mov|webm)$/i.test(f.name))||!f.size||f.size>40*1048576){erros.push(f.name+': escolha um vídeo de até 40 MB.');continue;}
      if(videosBiblioteca_.some(v=>v.file?.name===f.name&&v.file?.size===f.size&&v.file?.lastModified===f.lastModified))continue;
      const maxParte=Number($('po-video-duracao')?.value)||Number(nova?.duracaoPartes)||30;
      if(maxParte<3||maxParte>30){erros.push('Escolha partes de 3 a 30 segundos.');break;}
      const id=crypto.randomUUID(),v={id,nome:f.name,file:f,criado:Date.now(),preparacao:{local:id,conta:videosConta_,maxParte,fase:'aguardando',texto:'Aguardando envio…',pct:null}};
      await videoLocal_(id,v);videosBiblioteca_.push(v);iniciarVideoBiblioteca_(v);
    }
    aviso=erros.join(' · ')||(abaAtual==='videos'?'Vídeos adicionados à biblioteca.':'Vídeos que precisam de preparo estão na aba Vídeos. Use Recuperar vídeos quando estiverem prontos.');avisoErro=!!erros.length;desenhar();
  }catch(e){msg('Não consegui guardar o vídeo neste aparelho. Libere espaço e selecione novamente. '+(e.message||''),true);}
}
function htmlBibliotecaVideos_(embutido=false){
  const lista=videosBiblioteca_,prontos=lista.filter(v=>v.partes),pendentes=lista.length-prontos.length;
  let h=embutido?'<section aria-label="Recuperar vídeos" class="po-video-recuperar">':'<section class="po-passo"><h4>Vídeos</h4><p class="po-ajuda">Envie os originais aqui. Quando estiverem prontos, use Recuperar vídeos em Nova postagem.</p><label for="po-video-duracao" class="po-ajuda">Máximo por parte (segundos)</label><input id="po-video-duracao" type="number" min="3" max="30" value="30" style="display:block;width:96px;min-height:48px;margin-bottom:8px"><label for="po-videos-arq" style="display:block;font-weight:700">Adicionar vídeos</label><input id="po-videos-arq" type="file" accept="video/mp4,video/webm,video/quicktime" multiple style="max-width:100%"><p class="po-ajuda">Mantenha a página aberta até aparecer “Original recebido”. Depois disso, o servidor continua preparando mesmo com o painel fechado. Os originais recebidos podem ser recuperados nesta conta por até 24 horas. As cópias prontas também ficam neste aparelho até você excluir.</p>';
  h+='<p class="po-ajuda" role="status" data-vlib-resumo>'+(videosCarregando_?'Carregando vídeos…':prontos.length+' pronto(s) · '+pendentes+' em preparação ou com ação pendente')+'</p>';
  if(!lista.length&&!videosCarregando_)h+='<p class="po-ajuda">Nenhum vídeo na biblioteca. Adicione os originais na aba Vídeos.</p>';
  h+=lista.map(v=>'<div class="po-video-item" data-vlib-item="'+esc(v.id)+'"><div style="min-width:0;flex:1"><b style="overflow-wrap:anywhere">'+esc(v.nome)+'</b><p class="po-ajuda" data-vlib-status="'+v.id+'">'+esc(v.partes?'Pronto · '+ tkPlural(v.partes.length, 'parte', 'partes') + '':v.preparacao.texto)+'</p><progress data-vlib-progresso="'+v.id+'" max="100" aria-label="Envio de '+esc(v.nome)+'" '+(v.preparacao.pct==null?'hidden':'value="'+v.preparacao.pct+'"')+' style="width:100%"></progress>'+previaBiblioteca_(v)+(v.usado?'<small>Incluído em um rascunho. Pode excluir a cópia da biblioteca.</small>':'')+(v.partes&&embutido?'<label class="po-video-selecao"><input type="checkbox" data-vlib-sel="'+v.id+'" '+(videosSelecionados_.has(v.id)?'checked':'')+'> Selecionar vídeo'+(v.partes.length>1?' com todas as partes':'')+'</label>':'')+(v.preparacao.fase==='erro'&&!v.partes?'<button type="button" data-vlib-repetir="'+v.id+'">Tentar de novo</button>':'')+'</div><button type="button" data-vlib-excluir="'+v.id+'" aria-label="Excluir '+esc(v.nome)+'">Excluir</button></div>').join('');
  h+=embutido?'<button type="button" data-a="videos-incluir" '+(videosIncluindo_?'disabled':'')+'>Incluir selecionados na postagem</button> <button type="button" data-a="videos-fechar">Fechar lista</button>':'<button type="button" data-a="videos-nova">Voltar para Nova postagem</button>';
  return h+'</section>';
}
function htmlRecuperarVideos_(){return '<div style="margin:8px 0"><button type="button" data-a="videos-recuperar" aria-expanded="'+recuperarVideosAberto_+'">Recuperar vídeos</button>'+(recuperarVideosAberto_?htmlBibliotecaVideos_(true):'')+'</div>';}
async function incluirVideosBiblioteca_(){
  if(videosIncluindo_)return;videosIncluindo_=true;
  const n=nova,livre=!!n.modoLivre,lista=livre?n.livre:n.midias,selecionados=videosBiblioteca_.filter(v=>videosSelecionados_.has(v.id)&&v.partes),novos=selecionados.filter(v=>!lista.some(m=>m.preparoOrigem===v.id));
  try{
    if(!selecionados.length)return msg('Selecione pelo menos um vídeo pronto.',true);
    if(lista.length+novos.reduce((q,v)=>q+v.partes.length,0)>60)throw Error('As partes ultrapassam 60 mídias. Retire algumas mídias antes de incluir.');
    const antes=lista.slice(),tipo=n.tipo;
    if(n.tipo==='feed'||novos.some(v=>v.partes.length>1)||novos.length>1)n.tipo='story';
    for(const v of novos)for(const p of v.partes){const f=new File([p.file],p.file.name||v.nome,{type:'video/mp4'});lista.push({file:f,tipo:'video',url:URL.createObjectURL(f),nome:f.name,hora:'',avulsa:!livre,sel:true,videoValidado:true,serie:p.serie,preparoOrigem:v.id});}
    if(!await guardarRascunhoAgora_()){for(const m of lista.slice(antes.length))URL.revokeObjectURL(m.url);lista.splice(0,lista.length,...antes);n.tipo=tipo;throw Error('Não consegui salvar o rascunho. A biblioteca foi preservada.');}
    for(const v of selecionados){v.usado=true;await videoLocal_(v.id,v);}
    videosSelecionados_.clear();recuperarVideosAberto_=false;aviso=novos.length+' vídeo(s) incluído(s). As cópias da biblioteca podem ser excluídas sem remover as mídias desta postagem.';avisoErro=false;desenhar();
  }catch(e){msg(e.message,true);}finally{videosIncluindo_=false;}
}
async function excluirVideoBiblioteca_(id){
  const v=videosBiblioteca_.find(v=>v.id===id);if(!v)return;
  if(videosAtivos_.has(id))return msg('Aguarde o preparo terminar antes de excluir. Seu vídeo continua preservado.',true);
  if(!confirm('Excluir este vídeo da biblioteca e seus temporários? As cópias já incluídas em postagens serão preservadas.'))return;
  if(v.preparacao.id){const r=await ig('/post/video-preparar?partes=1&excluir=1&id='+encodeURIComponent(v.preparacao.id),'POST',{});if(!r.ok)return msg(erroTxt(r),true);}
  try{await videoLocal_(id,null);videosBiblioteca_=videosBiblioteca_.filter(x=>x!==v);for(const url of videosPrevias_.get(id)||[])URL.revokeObjectURL(url);videosPrevias_.delete(id);videosSelecionados_.delete(id);desenhar();}catch(_){msg('Não consegui excluir a cópia local. Tente de novo.',true);}
}

const preparacoesAtivas_=new Map(),fasesSalvas_=new WeakMap();
function temPreparo_(n){return !!n&&[...(n.livre||[]),...(n.midias||[])].some(m=>m.preparacao);}
function htmlResumoPreparos_(){
  const midias=[...(nova.livre||[]),...(nova.midias||[])],erros=midias.filter(m=>m.preparacao?.fase==='erro').length,pendentes=midias.filter(m=>m.preparacao&&m.preparacao.fase!=='erro').length,prontos=new Set(midias.map(m=>m.preparoOrigem).filter(Boolean)).size;
  const estados=[];if(prontos)estados.push(prontos===1?'1 vídeo pronto':prontos+' vídeos prontos');if(pendentes)estados.push(pendentes+' em preparação');if(erros)estados.push(erros+' precisa(m) de atenção');
  return estados.length?'<p class="po-ajuda" role="status" style="font-weight:700">'+esc(estados.join(' · '))+'</p>':'';
}
function htmlConferirVideo_(m){return m.tipo==='video'&&!m.preparacao?'<details><summary style="min-height:44px;display:flex;align-items:center;cursor:pointer">Ver vídeo</summary><video controls preload="none" src="'+esc(m.url)+'" style="display:block;width:100%;max-height:240px;background:#111"></video></details>':'';}
function htmlDuracaoPartes_(){return '<label class="po-ajuda" style="display:block;margin:8px 0">Máximo por parte dos próximos vídeos (segundos)<input id="po-duracao-partes" type="number" min="3" max="30" step="0.1" value="'+(Number(nova.duracaoPartes)||30)+'" style="display:block;width:96px;min-height:48px"></label>';}
function htmlPreparo_(m,i,livre){
  const p=m.preparacao;
  return '<div class="po-escolhida po-preparo" data-preparo="'+esc(p.local)+'" style="margin-bottom:8px;align-items:flex-start;overflow-wrap:anywhere"><div style="flex:1;min-width:0"><b>'+esc(m.nome)+'</b><p data-progresso role="status" style="margin:8px 0">'+esc(p.texto||'Aguardando envio…')+'</p><progress aria-label="Envio de '+esc(m.nome)+'" max="100" '+(p.pct==null?'hidden':'value="'+p.pct+'"')+' style="width:100%;height:12px"></progress><button type="button" data-preparo-repetir="'+esc(p.local)+'" '+(p.fase==='erro'?'':'hidden')+' style="min-height:48px">Tentar de novo</button></div><button type="button" '+(livre?'data-lm':'data-pm')+'="x" data-i="'+i+'" aria-label="Remover '+esc(m.nome)+'" style="min-width:48px;min-height:48px">✕</button></div>';
}
function atualizarPreparo_(n,m){
  if(nova!==n)return;
  const e=document.querySelector('[data-preparo="'+m.preparacao.local+'"]');
  if(e){const p=m.preparacao,rotulo=e.querySelector('[data-progresso]');if(rotulo.textContent!==p.texto)rotulo.textContent=p.texto;const bar=e.querySelector('progress');bar.hidden=p.pct==null;if(p.pct!=null)bar.value=p.pct;e.querySelector('[data-preparo-repetir]').hidden=p.fase!=='erro';}
  if(fasesSalvas_.get(m)!==m.preparacao.fase){fasesSalvas_.set(m,m.preparacao.fase);agendarRascunho_();}
}
function redesenharPreparo_(){
  if(document.querySelector('.ed-wrap.full'))return;
  const corpo=$('po-corpo'),scroll=corpo?.scrollTop,foco=document.activeElement,id=foco?.id,ini=foco?.selectionStart,fim=foco?.selectionEnd,topo=foco?.getBoundingClientRect().top;
  desenhar();if(corpo)corpo.scrollTop=scroll;
  const novo=id&&$(id);if(novo){novo.focus({preventScroll:true});try{novo.setSelectionRange(ini,fim);}catch(_){}if(corpo&&corpo.contains(novo))corpo.scrollTop+=novo.getBoundingClientRect().top-topo;}
}
function iniciarPreparo_(n,m,livre){
  if(preparacoesAtivas_.has(m)||!m.preparacao||m.preparacao.fase==='erro')return;
  const controle=new AbortController(),lista=livre?n.livre:n.midias;
  preparacoesAtivas_.set(m,controle);
  const ss=sessao();
  (async()=>{
    try{
      if(!ss||m.preparacao.conta!==ss.whatsapp)throw Error('Entre com a mesma conta que selecionou este vídeo.');
      const arquivos=await TKVideoPreparation.prepararEmFundo(m.file,{base:INSTAGRAM_URL,conta:ss.whatsapp,headers:{'X-TK-Whats':ss.whatsapp,'X-TK-Sessao':ss.sessao},estado:m.preparacao,signal:controle.signal,progresso:()=>atualizarPreparo_(n,m),salvar:()=>nova===n?guardarRascunhoAgora_():Promise.resolve()});
      if(nova!==n||!lista.includes(m)||controle.signal.aborted)return;
      if(lista.length+arquivos.length-1>60)throw Error('As partes ultrapassam 60 mídias. Remova outras mídias e tente de novo.');
      if(arquivos.length>1)n.tipo='story';
      const partes=arquivos.map(f=>({file:f,tipo:'video',url:URL.createObjectURL(f),nome:f.name,hora:m.hora||'',avulsa:!livre,sel:true,videoValidado:true,serie:f.tkParte||null,preparoOrigem:m.preparacao.local}));
      if(!livre&&n.tipo==='reels')lista.forEach(x=>x.sel=false);
      lista.splice(lista.indexOf(m),1,...partes);try{URL.revokeObjectURL(m.url);}catch(_){}
      n.previa=false;await guardarRascunhoAgora_();redesenharPreparo_();
    }catch(e){if(e.name!=='AbortError'&&nova===n&&lista.includes(m)){Object.assign(m.preparacao,{fase:'erro',texto:e.message||'Não foi possível preparar. Tente de novo.',pct:null});atualizarPreparo_(n,m);await guardarRascunhoAgora_();}}
    finally{preparacoesAtivas_.delete(m);}
  })();
}
function retomarPreparacoes_(){if(!nova)return;for(const [lista,livre] of [[nova.livre||[],true],[nova.midias||[],false]])for(const m of lista)if(m.preparacao)iniciarPreparo_(nova,m,livre);}
async function adicionarMidias_(arqs,livre){
  const n=nova,erros=[],lista=livre?n.livre:n.midias;
  for(const f of arqs){
    const video=/^video\//.test(f.type)||/\.(mp4|mov|webm)$/i.test(f.name),foto=/^image\/(jpeg|png|webp)$/.test(f.type);
    if(!video&&!foto){erros.push(f.name+': formato não aceito.');continue;}
    if(video&&(!f.size||f.size>40*1048576)){erros.push(f.name+': escolha um vídeo de até 40 MB, com conteúdo.');continue;}
    if(lista.filter(x=>livre||x.avulsa).length>=60){erros.push('O lote aceita até 60 mídias.');break;}
    if(video&&!await TKVideoPreparation.compativelPostagem(f,30)){await adicionarBibliotecaVideos_([f]);continue;}
    if(video&&lista.some(m=>m.preparacao&&m.nome===f.name&&m.file.size===f.size&&m.file.lastModified===f.lastModified))continue;
    if(video&&n.tipo==='feed'||video&&arqs.filter(x=>/^video\//.test(x.type)).length>1)n.tipo='story';
    const serve=livre||(n.tipo==='feed'?!video:n.tipo==='reels'?video:true);
    if(!livre&&((n.tipo==='feed'&&!video)||(n.tipo==='reels'&&video)))lista.forEach(x=>x.sel=false);
    lista.push({file:f,tipo:video?'video':'imagem',url:URL.createObjectURL(f),nome:f.name,hora:'',avulsa:!livre,sel:serve,videoValidado:false,...(video?{videoValidado:true}:{})});
  }
  let c=0;if(!livre&&n.tipo==='carrossel')n.midias.forEach(x=>{if(x.sel&&++c>10)x.sel=false;});
  n.previa=false;if(erros.length){aviso=erros.join(' · ');avisoErro=true;}desenhar();
  const salvo=await guardarRascunhoAgora_();if(nova===n){if(!salvo){aviso='Não consegui salvar o rascunho neste aparelho. Mantenha o painel aberto até os vídeos ficarem prontos.';avisoErro=true;desenhar();}retomarPreparacoes_();}
}
async function adicionarAvulsas(arqs){return adicionarMidias_(arqs,false);}
async function adicionarLivres(arqs){return adicionarMidias_(arqs,true);}
function gapHumanoMs(ant,tipo,canal){if(regrasCfg&&regrasCfg.canais){const bs=bucketsCli_(tipo,canal);let mn=0,mx=0;if(bs.forEach(b=>{const c=canalCfg_(b);c&&(mn=Math.max(mn,c.gapMin),mx=Math.max(mx,c.gapMax,c.gapMin))}),mx>0)return Math.round((mn+Math.random()*(mx-mn))*1e3)}const curto=ant==="story"&&tipo==="story",mn=curto?1:3,mx=curto?3:9;return Math.round((mn+Math.random()*(mx-mn))*6e4)}async function prepararMidia(m){if(m.file&&m.tipo==="video"){await checarCodecGrupo_(m.file);return{url:await subirBlob(m.file,m.nome||"video.mp4"),tipo:"video"}};if(m.tipo==="video")return{url:m.url,tipo:"video"};const sigG=assinatura_(m);if(m.gerada&&m.gerada.sig===sigG)return{url:m.gerada.url,tipo:"imagem"};const[W,H]=tamanhoAlvo(),c=document.createElement("canvas");c.width=W,c.height=H;try{await carregarFontes_(),await precarregarImgs_();const img=await imagemCache(m.url),efF=itensEfetivos(nova.template,m),fotoEl=efF.lista.some(q=>q.tipo==="foto"&&q.camada);fotoEl&&limitesFoto_(m),desenharTemplate(c.getContext("2d"),fotoEl?img:compor(img,W,H,m),W,H,nova.template,efF,"preencher",fotoEl?{m,ajuste:nova.ajuste,margemCor:nova.margemCor}:null);const blob=await blobDe(c),urlG=await subirBlob(blob,"post.jpg");return m.gerada={url:urlG,sig:sigG},{url:urlG,tipo:"imagem"}}catch(e){if(nova.template==="original"&&/^https:\/\//.test(m.url)&&/\.(jpe?g)(\?|$)/i.test(m.url))return{url:m.url,tipo:"imagem"};throw e}}function rotuloVideoPostagem_() { return 'Status, Grupo e Story: partes automáticas de até 30 s · até 9,5 MB por parte'; }
async function recuperarVideoFila_(original){
  const atual=nova,midia=(original.midias||[]).find(m=>m.tipo==='video');
  if(!midia?.url)return msg('O vídeo original não está disponível. Selecione o arquivo em Nova postagem.',true);
  const temRascunho=atual&&((atual.livre||[]).length||(atual.midias||[]).some(m=>m.sel));
  if(temRascunho&&!confirm('Há um rascunho de postagem. Substituir por uma nova cópia do vídeo? A postagem com erro será preservada na fila.'))return;
  try{
    const resposta=await fetch(midia.url,{signal:AbortSignal.timeout(30000)});if(!resposta.ok)throw Error('Não foi possível recuperar o original.');
    const arquivo=new File([await resposta.blob()],'video-original.mp4',{type:'video/mp4'});
    const pronto=await prepararVideoPostagem_(arquivo);
    if(nova!==atual)throw Error('O rascunho mudou durante a preparação. Selecione o original novamente.');
    novaVazia([]);nova.modoLivre=true;nova.template='original';nova.tipo=original.tipo==='reels'?'reels':'story';nova.legenda=String(original.legenda||'');
    aplicarDestinos_(nova,['grupo']);nova.destTocado=true;nova.livre=(Array.isArray(pronto)?pronto:[pronto]).map(f=>({file:f,tipo:'video',url:URL.createObjectURL(f),nome:f.name,hora:'',videoValidado:true,serie:f.tkParte||null}));
    abaAtual='nova';aviso='Nova cópia pronta. Confira a mídia e os destinos antes de publicar. O registro com erro continua preservado.';avisoErro=false;desenhar();await guardarRascunhoAgora_();
  }catch(e){msg(e.message||'Não foi possível preparar. O original e o rascunho foram preservados.',true);}
}
async function prepararVideoPostagem_(f){
  if(!window.TKVideoPreparation)throw Error('Preparação de vídeo indisponível. Recarregue a página.');
  const ss=sessao();return await TKVideoPreparation.preparar(f,{perfil:'postagens',base:INSTAGRAM_URL,conta:ss.whatsapp,headers:{'X-TK-Whats':ss.whatsapp,'X-TK-Sessao':ss.sessao}});
}
async function validarVideosStatus_(n, midias) {
  if(temPreparo_(n))throw Error("Há vídeos em preparação. Aguarde ou remova esses vídeos.");
  for (const m of midias) {
    if (m.tipo !== 'video') continue;
    let arquivo=m.file;
    if(!arquivo){const r=await fetch(m.url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Não consegui conferir o vídeo. Seu rascunho foi mantido.');arquivo=new File([await r.blob()],m.nome||'video.mp4',{type:'video/mp4'});}
    if(!m.videoValidado){const pronto=await prepararVideoPostagem_(arquivo);if(Array.isArray(pronto)){const lista=n.modoLivre||n.modoCli?n.livre:n.midias,idx=lista.indexOf(m);if(idx<0||lista.length+pronto.length-1>60)throw Error('Não há espaço para todas as partes.');const partes=pronto.map(f=>({...m,file:f,nome:f.name,url:URL.createObjectURL(f),videoValidado:true,serie:f.tkParte}));lista.splice(idx,1,...partes);Object.assign(m,partes[0]);lista[idx]=m;midias.splice(midias.indexOf(m)+1,0,...partes.slice(1));arquivo=m.file;}else arquivo=pronto;}if(arquivo!==m.file){m.file=arquivo;m.nome=arquivo.name;}
    const v=await window.TKVideoValidation.validar(arquivo,{maxBytes:9961472,maxDurationSeconds:30,minDurationSeconds:3});
    if(!v.ok)throw Error((m.nome||'Vídeo')+': '+v.erros.join(' '));
    await checarCodecGrupo_(arquivo);
  }
}
function chavePrevIg_(n,k){return JSON.stringify([n.tipo,n.canal,n.quando,n.data,k,n.seqAgenda,n.gapModo,n.gapMin,n.manual])}const ROT_SOL_IG_={seguir:"Postar assim mesmo",whatsapp:"Só WhatsApp",menos:"Escolher menos",depois:"Agendar mais tarde"};/* v7.84.0: o Instagram aceita 50 publicações por API a cada 24 h. Antes de postar, a tela pergunta ao servidor e mostra o atraso com saídas. */function htmlCotaIg_(n,k){if(n.manual||!destinosPostagem_(n).includes("instagram"))return"";const a=n.alertaIg&&n.alertaIg.chave===chavePrevIg_(n,k)?n.alertaIg:null;if(a)return'<div class="po-saude pausa po-cota-ig" id="po-cota-ig" role="alert" tabindex="-1"><b>Limite do Instagram</b><p style="margin:4px 0 0">'+esc(a.frase)+'</p>'+(a.solucoes[0]&&a.solucoes[0].id==="seguir"?'<p class="po-ajuda" style="color:inherit">'+esc(a.solucoes[0].texto)+"</p>":"")+'<div class="po-acoes">'+a.solucoes.map(s=>'<button type="button" data-a="ig-sol" data-sol="'+esc(s.id)+'"'+(s.id==="seguir"?' class="po-ok"':"")+">"+esc(ROT_SOL_IG_[s.id]||s.id)+"</button>").join("")+"</div></div>";const c=cotaIgInfo;if(!c||!c.limite)return"";return'<p class="po-ajuda" role="status">Instagram: '+c.usadas+" de "+c.limite+" publicações usadas nas últimas 24 h"+(c.usadas>=c.limite&&c.liberaEm?" · próxima vaga às "+new Date(c.liberaEm).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}):"")+(c.ritmoMin?" · na sequência, cerca de 1 a cada "+c.ritmoMin+" min":"")+".</p>"}function solucaoIg_(id){const n=nova;if(!n||!n.alertaIg)return;if(id==="seguir"){n.previsaoOk=n.alertaIg.chave;n.alertaIg=null;return enviar()}n.alertaIg=null;if(id==="whatsapp"){n.canal="whatsapp";n.destTocado=!0;return msg("Destino trocado para só WhatsApp. Confira e toque em Postar.",!1)}if(id==="depois"){n.quando="agendar";return msg("Escolha o dia e a hora em “Quando?”. O aviso confere de novo ao postar.",!1)}return msg("Desmarque algumas mídias. O aviso confere de novo ao postar.",!1)}
const ENVIO_KEY="tk_po_envio_v1";function chaveEnvio_(fp){try{const o=JSON.parse(localStorage.getItem(ENVIO_KEY)||"null");if(o&&o.fp===fp&&/^[A-Za-z0-9_-]{8,64}$/.test(String(o.id)))return o.id}catch(e){}const id=typeof crypto!="undefined"&&crypto.randomUUID?crypto.randomUUID():"po"+Date.now().toString(36)+Math.random().toString(36).slice(2,12);try{localStorage.setItem(ENVIO_KEY,JSON.stringify({fp,id,em:Date.now()}))}catch(e){}return id}function limparChaveEnvio_(){try{localStorage.removeItem(ENVIO_KEY)}catch(e){}}
async function enviar(){if(ocupado)return;if(temPreparo_(nova))return msg("Aguarde os vídeos ficarem prontos ou remova os que não deseja usar.",true);const n=nova,manualIg=n.manual&&destinosPostagem_(n).includes("instagram"),cli=n.modoCli,livre=n.modoLivre||cli,sel=livre?n.livre:n.midias.filter(m=>m.sel);if(!destinosPostagem_(n).length)return msg("Escolha pelo menos um destino para publicar.",!0);if(!livre&&!n.p)return msg("Escolha o produto.",!0);if(livre&&!n.livre.length)return msg(cli?"Escolha fotos na aba “Fotos de clientes”.":"Escolha pelo menos uma foto ou vídeo.",!0);if(n.tipo==="feed"&&(sel.length!==1||sel[0].tipo!=="imagem"))return msg("Para Feed, use exatamente 1 foto.",!0);if(n.tipo==="carrossel"&&(sel.length<2||sel.length>10))return msg("Para Carrossel, use de 2 a 10 mídias.",!0);if(n.tipo==="reels"&&(sel.length!==1||sel[0].tipo!=="video"))return msg("Para Reels, use 1 vídeo (do produto ou do aparelho).",!0);if(n.tipo==="story"&&!sel.length)return msg("Escolha pelo menos uma foto ou vídeo para o Story.",!0);if(n.tipo==="story"&&sel.length>60)return msg("Você selecionou "+sel.length+" fotos ou vídeos. A fila aceita até 60 postagens por envio. Desmarque algumas mídias para enviar em etapas; todos os produtos continuam aqui.",!0);const linkDe=m=>manualIg?livre?String(n.link||"").trim():linkProduto(pecaDe_(m)):"";if(manualIg&&sel.some(m=>!/^https:\/\//i.test(linkDe(m))))return msg("Coloque o link do Story começando com https://",!0);ocupado=!0;try{await validarVideosStatus_(n,sel)}catch(e){ocupado=!1;return msg(e.message||"Não consegui conferir os vídeos do Status.",!0)}finally{ocupado=!1}const nPosts=n.tipo==="story"?sel.length:1;let quandos=[];if(n.quando==="agendar"){const d0=new Date(n.data);if(!n.data||isNaN(d0))return msg("Escolha o dia e a hora.",!0);let t=d0.getTime(),ant=null;for(let k=0;k<nPosts;k++){if(sel[k].serie?.ordem>1&&sel[k-1]?.serie?.preparo===sel[k].serie.preparo){quandos.push(quandos[k-1]);continue;}const proprio=livre&&n.tipo==="story"&&sel[k].hora?new Date(sel[k].hora).getTime():NaN;if(isFinite(proprio)){t=proprio;quandos.push(t);ant="story";continue}k>0&&n.seqAgenda&&n.tipo==="story"&&!(sel[k].serie&&sel[k-1].serie?.preparo===sel[k].serie.preparo)&&(t+=gapEntre_(n,ant)),quandos.push(t),ant="story"}if(quandos.some(q=>q<Date.now()+6e4))return msg("Os horários precisam ser daqui a pelo menos 1 minuto (ou use “Agora mesmo”).",!0);quandos=quandos.map(q=>new Date(q).toISOString())}else quandos=Array.from({length:nPosts},()=>n.quando);const chIg=chavePrevIg_(n,nPosts);if(!manualIg&&destinosPostagem_(n).includes("instagram")&&n.previsaoOk!==chIg){let pv=null;ocupado=!0;try{pv=await ig("/post/previsao-ig","POST",{n:n.tipo==="story"?nPosts:1,tipo:n.tipo,canal:normalizarCanalPostagem(n.canal),quando:n.quando,quandos:n.quando==="agendar"?quandos:void 0,intervalo:(n.quando==="sequencia"||n.quando==="agendar"&&n.seqAgenda)&&n.gapModo==="custom"?Number(n.gapMin)||0:0})}catch(e){pv=null}finally{ocupado=!1}if(pv&&pv.ok&&pv.problema){n.alertaIg=Object.assign({chave:chIg},pv);desenhar();const al=$("po-cota-ig");al&&(al.scrollIntoView({block:"nearest"}),al.focus({preventScroll:!0}));return}}ocupado=!0,aviso="",desenhar();try{const prontas=[];for(const m of sel)prontas.push(await prepararMidia(m));const grupo=livre?(cli?"cliente-":"livre-")+Date.now().toString(36):String(n.p.Codigo||n.p.ID||""),canal=n.canal==="grupo"||n.canal==="whatsapp2"?n.canal:normalizarCanalPostagem(n.canal),base={grupoClientes:n.grupoClientes===!0,status2:n.status2===!0,legenda:n.legenda,produto:livre?"":grupo,template:livre?cli?"elausa":n.template==="original"?"livre":"livre-"+n.template:n.template,por:(typeof funcionarioNome!="undefined"?funcionarioNome:"")||"",canal};const gDe=k=>{const q=pecaDe_(sel[k]);return livre||!q?grupo:String(q.Codigo||q.ID||grupo)};let corpo;n.tipo==="story"?corpo={intervalo:(n.quando==="sequencia"||n.quando==="agendar"&&n.seqAgenda)&&n.gapModo==="custom"&&nPosts>1?Math.max(Math.round(Number(n.gapMin)||0),Math.ceil(gapMinimoMs_(n.tipo,n.canal)/6e4)):void 0,posts:prontas.map((m,k)=>Object.assign({},base,{tipo:"story",quando:quandos[k],midias:[m],fotosOrigem:livre?[]:origensDe_(sel[k]),serie:sel[k].serie||void 0,modo:manualIg?"manual":"auto",link:manualIg?linkDe(sel[k]):void 0,grupo:gDe(k),produto:livre?"":gDe(k)})),por:base.por}:corpo=Object.assign({},base,{tipo:n.tipo,quando:quandos[0],midias:prontas,fotosOrigem:livre?[]:sel.flatMap(origensDe_)});corpo.idLocal=chaveEnvio_(JSON.stringify([n.tipo,n.quando,n.data,n.legenda,n.template,canal,n.grupoClientes===!0,n.status2===!0,!!livre,livre?"":String(n.p&&n.p.ID),sel.map(m=>m.url||m.fotoId||""),quandos]));const r=await ig("/post","POST",corpo);if(!r||!r.ok){if(r&&r.semRede){carregarFila().catch(()=>{});throw new Error("Sem confirmação de que o envio chegou. Toque em “Fila” para conferir antes de tentar de novo; se tocar em Postar outra vez, o sistema não duplica.")}throw new Error(erroTxt(r))}limparChaveEnvio_();const qtd=r.postagensOriginais||(r.ids||[]).length||1,hh=iso=>new Date(iso).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}),extraCanal=(canalUsaWhatsApp(canal)?" Vai para o WhatsApp Status 1.":"")+(n.status2===!0||canal==="whatsapp2"?" Vai para o WhatsApp Status 2.":"")+(n.grupoClientes===!0?" Também vai ao WhatsApp Grupo 1 com legenda.":"");aviso=manualIg?"Pronto! "+qtd+" Story"+(qtd>1?"s":"")+" "+(n.quando==="agendar"?"vão aparecer na aba “Postar à mão” na hora marcada.":"esperando você na aba “Postar à mão”.")+extraCanal:n.quando==="agora"?"Enviado! Em instantes aparece em “Já postadas” (vídeo pode demorar alguns minutos)."+extraCanal:n.quando==="sequencia"?"Na fila! "+(r.quandos&&r.quandos.length?"Sai entre "+hh(r.quandos[0])+" e "+hh(r.quandos[r.quandos.length-1])+", respeitando o intervalo mínimo de cada tipo.":"")+extraCanal:"Agendado! O servidor posta sozinho na hora marcada, mesmo com o celular desligado."+extraCanal,avisoErro=!1;if(sel.some(m=>m.serie))aviso+=" As partes do mesmo vídeo seguem em ordem, após a confirmação da anterior, conforme a regra de partes da fila.";r.ajustes&&r.ajustes.length&&(aviso+=" ⚠ "+r.ajustes.length+" horário(s) foram ajustados pelas regras da fila ("+(r.ajustes[0].motivo==="teto_instagram"?"limite de publicações do Instagram em 24 h; todos os destinos de cada mídia saem juntos":r.ajustes[0].motivo==="pausa"?"pausa da madrugada":"intervalo mínimo entre postagens do mesmo tipo")+"). Veja na Fila.");const feita=livre?"":String(n.p.ID),resto=(n.lote||[]).filter(i=>i!==feita),cfg={tipo:n.tipo,template:n.template,quando:n.quando,data:n.data,manual:n.manual,seqAgenda:n.seqAgenda,grupoClientes:n.grupoClientes===!0,canal};if(cli){const ids=n.livre.map(m=>m.fotoId).filter(Boolean);ids.length&&await ig("/fotos/acao","POST",{ids,acao:"usada"})}if(n.livre.forEach(m=>{try{m.fotoId||URL.revokeObjectURL(m.url)}catch(e){}}),ocupado=!1,!livre&&resto.length){novaVazia(resto),Object.assign(nova,cfg),abaAtual="nova",escolherPeca(resto[0]),aviso+=" Próxima da lista: "+nomeLote(resto[0])+" (faltam "+resto.length+").",desenhar(),carregarFila().catch(()=>{});return}abaAtual=manualIg?"manual":n.quando==="agora"?"hist":"fila",novaVazia([]),desenhar(),limparRascunho_().catch(()=>{}),carregarFila().catch(()=>{})/* 29/11: confirma na hora; a fila se atualiza por trás */}catch(e){ocupado=!1,msg(e&&e.message||"Não deu certo. Tente de novo.",!0)}}window.tkPostarPecas=async function(ids,canal){if(!podePostar()){TKAviso.aviso("Você não tem permissão para postar no Instagram.");return}montar(),nova||novaVazia(),canal&&(nova.canal=normalizarCanalPostagem(canal));const todos=pecasAtivas().map(p=>String(p.ID)),novos=(ids||[]).map(String).filter(i=>todos.indexOf(i)!==-1);if(!novos.length){TKAviso.aviso("Esses produtos não estão ativos (arquivados não vão para postagem).");return}nova.lote=(nova.lote||[]).filter(i=>novos.indexOf(i)===-1).concat(novos),abaAtual="nova",aviso=novos.length>1?novos.length+" produtos na lista para postar. Vamos uma por uma.":"",avisoErro=!1,escolherPeca(novos[0]),abrirComHistorico_("overlay-postagens"),desenhar(),carregarFila()};function naturalSemPreco_(p){return!!p&&!(Number(p.Preco)>0)}function naturalSemPrecoId_(id){return naturalSemPreco_(pecasAtivas().find(x=>String(x.ID)===String(id)))}function nomeLote(id){const p=pecasAtivas().find(x=>String(x.ID)===String(id));return p?(p.Codigo?p.Codigo+" · ":"")+p.Nome:id}function htmlLote(){const l=nova&&nova.lote||[];return l.length?'<div class="po-passo" style="border-color:#c13584"><h4>📋 Lista para postar ('+l.length+")</h4>"+l.map(id=>'<div class="po-escolhida" style="margin-bottom:6px'+(nova.p&&String(nova.p.ID)===String(id)?";border-color:#c13584;background:#fde7f3":"")+'"><button type="button" data-lote="'+esc(id)+'" style="margin:0;background:transparent;flex:1;text-align:left;font-weight:700">'+(nova.p&&String(nova.p.ID)===String(id)?"▶ ":"")+esc(nomeLote(id))+'</button><label style="display:flex;gap:4px;align-items:center;font-size:.78rem;white-space:nowrap;min-height:36px"><input type="checkbox" data-sp="'+esc(id)+'"'+(semPrecoIds[String(id)]||naturalSemPrecoId_(id)?" checked":"")+(naturalSemPrecoId_(id)?" disabled":"")+'> sem preço</label><button type="button" data-lote-x="'+esc(id)+'" aria-label="Tirar da lista">✕</button></div>').join("")+"</div>":""}(async function(){const botao=$("btn-abrir-postagens");botao&&(botao.addEventListener("click",()=>{if(!podePostar()){TKAviso.aviso("Você não tem permissão para postar no Instagram.");return}abrir()}),botao.hidden=!1)})()})();
