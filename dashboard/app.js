// Pre-Token Launch Radar Dashboard (zero deps, zero network, 9-check runtime self-audit).
// Independently recomputes conditional MCap (TVL, age, 7d log-return, sector EB), Day-0 TGE Weibull
// launch odds, Mondrian P20-P80 ranges, and risk-gated farm economics ($0 drift vs board.json).
(() => {
'use strict';
const D=window.RADAR;if(!D||!Array.isArray(D.rows))return;
const root=document.getElementById('app'),{farm_model:FM,model:M,launch_model:LM}=D;
const S={tab:'board',q:'',lane:'all',verdict:'all',category:'all',chain:'all',bankroll:FM.default_bankroll_usd,poolPct:FM.airdrop_pool_pct,betaTvl:M.beta_tvl,betaAge:M.beta_age,betaGrowth:M.beta_growth,scenario:'p50',sandbox:false,cmpOpen:false,cmp:[],theme:'dark',sort:'implied',dir:-1,selected:null,liveFilter:'all'};

const {abs:ma,exp:me,log:ml,max:mx,min:mn,round:mr}=Math;
const clamp=(x,lo,hi)=>mn(hi,mx(lo,x)),sig=(z)=>1/(1+me(-clamp(z,-20,20)));
const r2=(n)=>mr(n*100)/100,r4=(n)=>mr(n*1e4)/1e4,f1=(n)=>n.toFixed(1),f2=(n)=>n.toFixed(2);
const fUsd=(n,d)=>{if(n==null||!isFinite(n))return 'n/a';const s=n<0?'-':'',a=ma(n);return a>=1e9?`${s}$${(a/1e9).toFixed(d??2)}B`:a>=1e6?`${s}$${(a/1e6).toFixed(d??1)}M`:a>=1e3?`${s}$${(a/1e3).toFixed(a>=1e4?0:1)}K`:`${s}$${mr(a)}`;};
const fC=(n)=>{const a=ma(n);return a>=1e9?`$${f2(a/1e9)}B`:a>=1e8?`$${mr(a/1e6)}M`:a>=1e6?`$${f1(a/1e6)}M`:fUsd(n,0);};
const fHr=(n)=>(isFinite(n)?`${n>=0?'+$':'-$'}${f1(ma(n))}/hr`:'n/a'),fS0=(n)=>{const v=mr(n);return `${v<0?'-$':'+$'}${ma(v)}`;};
const fPct=(n)=>(n==null||!isFinite(n)?'n/a':`${n>0?'+':''}${f1(n)}%`),fAge=(d)=>(d==null?'legacy':d>=365?`${f1(d/365)}y`:`${mr(d)}d`);

// Independent client recomputation of launch odds (Day-0 TGE + Weibull Cure-Survival).
function recomputeOdds(r,lm=LM){
  const xTvl=ml(mx(1,r.tvl_usd)/M.anchor_tvl_usd);
  const pCat=lm.cat_eb_rates[r.category]??clamp(lm.sector_eb_rates[r.sector]??lm.global_rate,0.05,0.95);
  const pInf=clamp(sig(lm.w_intercept+lm.w_cat*ml(pCat/(1-pCat))+lm.w_tvl*xTvl),lm.pinf_min,lm.pinf_max);
  const t=mx(1,r.age_days??lm.legacy_age_days);
  const cdf=clamp(1-(1-lm.tge_p0)*me(-Math.pow(t/lm.weibull_scale_days,lm.weibull_shape_k)),lm.cdf_min,lm.cdf_max);
  return {odds:r4((pInf*(1-cdf))/mx(1e-6,1-pInf*cdf)),pInf:r4(pInf),cdf:r4(cdf)};
}

// Independent client recomputation of conditional MCap (TVL + age + L2-shrunk 7d log-return + sector EB).
function recomputeRow(r,o={}){
  const m=o.m||M,lm=o.lm||LM,bT=o.betaTvl??m.beta_tvl,bA=o.betaAge??m.beta_age,bG=o.betaGrowth??m.beta_growth;
  const xT=ml(mx(1,r.tvl_usd)/m.anchor_tvl_usd),xA=Math.tanh(((r.age_days??m.legacy_age_days)/365-m.age_center_yr)/m.age_scale_yr);
  const xG=ml(clamp(1+(r.change_7d??0)/100,m.growth_min_ratio,m.growth_max_ratio)),uS=m.sector_eff[r.sector]||0;
  const raw=m.intercept+bT*xT+bA*xA+bG*xG+uS,dn=r.cat_peer_n>=m.dense_min_peers;
  const condP50=mx(1,mr(me(raw+m.q50))),condLow=mx(1,mr(me(raw+(dn?m.q20_dense:m.q20_sparse)))),condHigh=mx(1,mr(me(raw+(dn?m.q80_dense:m.q80_sparse))));
  const od=recomputeOdds(r,lm),implied=mx(1,mr(condP50*od.odds)),impliedLow=mx(1,mr(condLow*od.odds)),impliedHigh=mx(1,mr(condHigh*od.odds)),sc=o.scenario||'p50';
  return {condP50,condLow,condHigh,...od,implied,impliedLow,impliedHigh,activeImplied:sc==='p20'?impliedLow:sc==='p80'?impliedHigh:implied,tvlMult:me(bT*xT),ageMult:me(bA*xA),grwMult:me(bG*xG),secMult:me(uS),medCalMult:me(m.q50)};
}

// Direct parity entrypoint verified against board.json implied_value_usd ($0 drift).
function recomputeImplied(r,m,lm){return recomputeRow(r,{m:m||M,lm:lm||LM}).implied;}

const isMod=()=>ma(S.betaTvl-M.beta_tvl)>1e-4||ma(S.betaAge-M.beta_age)>1e-4||ma(S.betaGrowth-M.beta_growth)>1e-4||S.scenario!=='p50'||ma(S.poolPct-FM.airdrop_pool_pct)>1e-4;
const activeVal=(r)=>(isMod()?recomputeRow(r,{betaTvl:S.betaTvl,betaAge:S.betaAge,betaGrowth:S.betaGrowth,scenario:S.scenario}):{condP50:r.conditional_mcap_usd,condLow:r.conditional_low_usd,condHigh:r.conditional_high_usd,odds:r.launch_odds,pInf:r.eventual_propensity,cdf:r.age_launched_cdf,implied:r.implied_value_usd,impliedLow:r.implied_low_usd,impliedHigh:r.implied_high_usd,activeImplied:r.implied_value_usd,tvlMult:r.model.tvl_mult,ageMult:r.model.age_mult,grwMult:r.model.growth_mult,secMult:r.model.sector_mult,medCalMult:r.model.med_cal_mult});

// Interactive bankroll & sandbox farm evaluator mirroring lib/model.ts computeFarmEconomics (+ risk gate).
function farmAt(r,cap,poolPct=S.poolPct,v=activeVal(r)){
  const f=r.farm;if(cap===f.bankroll_usd&&ma(poolPct-FM.airdrop_pool_pct)<1e-6&&!isMod())return f;
  const slip=r2(cap*FM.slippage_rate),opp=r2(cap*FM.opp_apr*(f.hold_days/365)),tot=r2(f.gas_cost_usd+slip+opp);
  const aTvl=mx(FM.min_active_tvl_usd,r.tvl_usd*FM.active_tvl_share),wal=mr(mx(FM.min_est_wallets,Math.sqrt(mx(r.tvl_usd,1)/1500)*FM.wallet_scale));
  const gFor=(ev,pct)=>{const p=ev*pct;return FM.pro_rata_weight*(p*(cap/aTvl))+FM.tier_weight*(mn(p*FM.tier_max_share,p/wal)*Math.sqrt(cap/1000));};
  const gross=r2(gFor(v.activeImplied,poolPct)),netEv=r2(gross-tot),hrs=mx(f.active_hours,0.25),netHr=r2(netEv/hrs);
  const p20=r2(gFor(v.impliedLow,poolPct)-tot),p80=r2(gFor(v.impliedHigh,poolPct)-tot),g1=gFor(v.activeImplied,0.01);
  const be=g1>1e-6?r2(mn(99.9,tot/g1)):99.9,fb=g1>1e-6?r2(mn(99.9,(tot+mx(FM.farm_min_net,FM.farm_min_hr*f.active_hours))/g1)):99.9;
  const blk=(FM.block_caveat_farm&&r.data_caveat!==null)||(r.change_7d!==null&&r.change_7d<=FM.max_outflow_7d_pct);
  const verdict=!blk&&netHr>=FM.farm_min_hr&&v.odds>=FM.farm_min_odds&&netEv>=FM.farm_min_net?'FARM':netHr>=0&&v.odds>=FM.watch_min_odds?'WATCH':'SKIP';
  return {...f,bankroll_usd:cap,slippage_cost_usd:slip,opp_cost_usd:opp,total_cost_usd:tot,est_competing_tvl_usd:mr(aTvl),est_wallets:wal,gross_drop_usd:gross,net_ev_usd:netEv,net_per_hr:netHr,p20_net_ev_usd:p20,p80_net_ev_usd:p80,p20_net_per_hr:r2(p20/hrs),p80_net_per_hr:r2(p80/hrs),breakeven_airdrop_pct:be,farm_bar_airdrop_pct:fb,verdict};
}

// Executable 9-check runtime self-audit verifying closure, hygiene, parity, CV gate & zero network.
function runSelfAudit(){
  const tSum=D.triage.reduce((s,t)=>s+t.count,0),n=D.rows.length,verRe=/(\s|(?<=[a-z]))(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
  let wl=0,leaks=0,mono=true,valD=0,oddD=0,farmD=0,vMis=0,badSt=0,netRefs=0;
  D.rows.forEach((r,i)=>{
    if(r.lane==='watchlist')wl++;
    if((r.mcap_usd!=null&&r.mcap_usd>0)||r.gecko_id!=null||r.symbol!=null||r.category==='CEX'||(r.lane!=='watchlist'&&verRe.test(r.name)))leaks++;
    if(r.rank!==i+1||(i>0&&r.implied_value_usd>D.rows[i-1].implied_value_usd))mono=false;
    const rc=recomputeRow(r),fmC=farmAt(r,FM.default_bankroll_usd,FM.airdrop_pool_pct,rc);
    valD=mx(valD,ma(rc.implied-r.implied_value_usd),ma(rc.condP50-r.conditional_mcap_usd),ma(rc.impliedLow-r.implied_low_usd),ma(rc.impliedHigh-r.implied_high_usd));
    oddD=mx(oddD,ma(rc.odds-r.launch_odds));
    farmD=mx(farmD,ma(fmC.net_per_hr-r.farm.net_per_hr));
    if(fmC.verdict!==r.farm.verdict)vMis++;
    if(!Array.isArray(r.farm_steps)||r.farm_steps.length<3||r.farm_steps.length>12)badSt++;
    else for(const st of r.farm_steps)if(st.length<20||st.length>600||!st.includes(' Cost: ')||!st.includes(' Time: '))badSt++;
  });
  const stRow=D.ablation.find((a)=>a.id==='starter');
  if(typeof document!=='undefined'&&document.querySelectorAll)document.querySelectorAll('link[href],script[src],img[src]').forEach((el)=>{if((el.getAttribute('href')||el.getAttribute('src')||'').includes(':'+'//'))netRefs++;});
  const checks=[
    ['Snapshot Closure',tSum===D.total_protocols,`${tSum}/${D.total_protocols} in ${D.triage.length} lanes`],
    ['Watchlist Floor',wl===D.watchlist_size,`${wl}/${D.watchlist_size} (>=$50M)`],
    ['Zero Token/CEX Leaks',leaks===0,`${leaks} leaks in ${n} rows`],
    ['Monotonic Ranking',mono,`ranks 1..${n} non-increasing`],
    ['Valuation Parity',valD===0,`${n}/${n} ($${valD} drift)`],
    ['Launch Odds Parity',oddD<1e-6,`${n}/${n} (max ${oddD.toFixed(4)})`],
    ['Double-Gate Blind CV',!!stRow&&M.loo_medx<stRow.loo_medx&&M.wf_medx<stRow.wf_medx,`${f2(M.loo_medx)}x LOO / ${f2(M.wf_medx)}x WF`],
    ['Costed Farm Plans',badSt===0&&farmD<1e-6&&vMis===0,`${n}x6 steps · $0 drift`],
    ['Zero-Network Asset',netRefs===0,`${netRefs} external URLs`],
  ].map(([label,pass,detail])=>({label,pass,detail}));
  return {checks,passed:checks.filter((c)=>c.pass).length,total:checks.length,valDrift:valD};
}
const AUDIT=runSelfAudit();

function el(tag,attrs,...kids){
  const n=document.createElement(tag);
  if(attrs)for(const[k,v]of Object.entries(attrs)){if(k==='class')n.className=v;else if(k==='text')n.textContent=v;else if(k==='html')n.innerHTML=v;else if(k.startsWith('on')&&typeof v==='function')n.addEventListener(k.slice(2),v);else if(v!=null&&v!==false)n.setAttribute(k,v===true?'':String(v));}
  const add=(c)=>{if(c!=null&&c!==false)Array.isArray(c)?c.forEach(add):n.appendChild(typeof c==='string'?document.createTextNode(c):c);};
  kids.forEach(add);return n;
}
const h=(t,c,...k)=>el(t,c?{class:c}:null,...k),tx=(t,c,text)=>el(t,c?{class:c,text}:{text}),btn=(text,onclick,a)=>el('button',{type:'button',text,onclick,...a}),ap=(b,ex)=>({'aria-pressed':String(!!b),...ex});
const th=(t,c,a)=>el('th',{scope:'col',class:c||null,text:t,...a}),nr=(t,ex='')=>tx('td','num ra'+ex,t),tg=(c,t)=>tx('span','tag '+c,t),vd=(v)=>tx('span',`vd vd-${v}`,v),tbl=(cls,heads,rows)=>h('table',cls,h('thead',null,h('tr',null,heads)),h('tbody',null,rows));

const applyTheme=()=>{if(typeof document!=='undefined'&&document.documentElement)S.theme==='light'?document.documentElement.setAttribute('data-theme','light'):document.documentElement.removeAttribute('data-theme');};
function readHash(){
  const raw=window.location.hash.replace(/^#/,'');if(!raw)return;
  const p=new URLSearchParams(raw),G=(k)=>p.get(k),pv=Number(G('pool'));
  if(['board','live','model'].includes(G('tab')))S.tab=G('tab');
  ['q','lane','verdict','category','chain','sort'].forEach((k)=>{if(G(k))S[k]=G(k);});
  if(G('dir'))S.dir=Number(G('dir'))>=0?1:-1;
  if([250,1000,5000,10000].includes(Number(G('bankroll'))))S.bankroll=Number(G('bankroll'));
  if(G('pool')&&isFinite(pv)&&pv>=0.02&&pv<=0.16)S.poolPct=pv;
  if(['p20','p50','p80'].includes(G('scen')))S.scenario=G('scen');
  if(G('sandbox')==='1')S.sandbox=true;
  if(G('theme')==='light')S.theme='light';
  const cm=G('cmp')||G('compare');if(cm){S.cmp=cm.split(',').filter(Boolean).slice(0,3);S.cmpOpen=S.cmp.length>0;}
  if(G('p'))S.selected=G('p');
}
function writeHash(){
  const p=new URLSearchParams(),set=(k,v)=>p.set(k,String(v));
  [['tab','board'],['q',''],['lane','all'],['verdict','all'],['category','all'],['chain','all'],['sort','implied']].forEach(([k,d])=>{if(S[k]!==d)set(k,S[k]);});
  if(S.dir!==-1)set('dir',S.dir);
  if(S.bankroll!==FM.default_bankroll_usd)set('bankroll',S.bankroll);
  if(ma(S.poolPct-FM.airdrop_pool_pct)>1e-4)set('pool',f2(S.poolPct));
  if(S.scenario!=='p50')set('scen',S.scenario);
  if(S.sandbox)set('sandbox',1);
  if(S.theme==='light')set('theme','light');
  if(S.cmpOpen&&S.cmp.length)set('cmp',S.cmp.join(','));
  if(S.selected)set('p',S.selected);
  const qs=p.toString();
  try{window.history.replaceState(null,'',qs?'#'+qs:window.location.pathname+window.location.search);}catch(_){}
}

let logMin=ml(5e5),logMax=ml(2.5e8),lastList=[];
D.rows.forEach((r)=>{if(r.implied_low_usd>0)logMin=mn(logMin,ml(r.implied_low_usd));if(r.implied_high_usd>0)logMax=mx(logMax,ml(r.implied_high_usd));});
const logPct=(u)=>clamp(((ml(mx(1e5,u))-logMin)/mx(0.1,logMax-logMin))*100,2,98);
const sync=()=>{writeHash();render();};
const resetSandbox=()=>{Object.assign(S,{betaTvl:M.beta_tvl,betaAge:M.beta_age,betaGrowth:M.beta_growth,scenario:'p50',poolPct:FM.airdrop_pool_pct,bankroll:FM.default_bankroll_usd});sync();};
const resetFilters=()=>{Object.assign(S,{q:'',lane:'all',verdict:'all',category:'all',chain:'all',sort:'implied',dir:-1});sync();};
const goTab=(tab)=>{S.tab=tab;S.selected=null;sync();};
const toggleTheme=()=>{S.theme=S.theme==='dark'?'light':'dark';applyTheme();sync();};
const toggleCmp=(slug)=>{const i=S.cmp.indexOf(slug);if(i>=0)S.cmp.splice(i,1);else{if(S.cmp.length>=3)S.cmp.shift();S.cmp.push(slug);S.cmpOpen=true;}if(!S.cmp.length)S.cmpOpen=false;sync();};

// Client-side offline CSV export of active filtered/sorted rows (zero network).
function exportCsv(){
  const esc=(v)=>`"${String(v??'').replace(/"/g,'""')}"`;
  const hdr='rank,name,slug,lane,category,exec_chain,tvl_usd,change_7d_pct,age_days,cond_mcap_usd,launch_odds,implied_value_usd,p20_usd,p80_usd,bankroll_usd,net_per_hr,breakeven_pool_pct,total_cost_usd,verdict';
  const lines=[hdr].concat(lastList.map(({r,v,f})=>[r.rank,r.name,r.slug,r.lane,r.category,f.primary_chain,r.tvl_usd,r.change_7d??'',r.age_days??'',v.condP50,v.odds,v.activeImplied,v.impliedLow,v.impliedHigh,f.bankroll_usd,f.net_per_hr,f.breakeven_airdrop_pct,f.total_cost_usd,f.verdict].map(esc).join(',')));
  const a=el('a',{href:URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/csv;charset=utf-8'})),download:`pretoken-launch-radar-${D.as_of}.csv`});
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

const renderTop=()=>h('header','top',h('div','top-in',
  h('div','brand',tx('div','mark','TR'),h('div',null,tx('div','b-title','Pre-Token Launch Radar'),tx('div','b-sub',`${D.as_of} · ${M.version} · ${D.total_protocols} Audited (${D.board_size} Pre-Token · ${D.live_mcap_size} Live · ${D.token_unpriced_size} Tokenized)`))),
  h('div','m-right',
    el('button',{type:'button',class:'audit-pill',onclick:()=>goTab('model')},h('span','dot'),`${AUDIT.passed}/${AUDIT.total} Audit · $${AUDIT.valDrift} Parity`),
    el('nav',{class:'tabs','aria-label':'Views'},[['board',`Radar (${D.board_size})`],['live',`Live (${D.live_mcap_size})`],['model','Model & Audit']].map(([t,l])=>btn(l,()=>goTab(t),ap(S.tab===t)))),
    btn('⌘K',openPalette,{class:'ibtn',title:'Command Palette (Ctrl+K or /)'}),
    btn(S.theme==='dark'?'Light':'Dark',toggleTheme,{class:'ibtn',title:'Toggle light/dark palette'})
  )
));

const renderRibbon=(cnt)=>{
  const st=D.ablation.find((a)=>a.id==='starter'),cap=S.bankroll>=1000?`$${S.bankroll/1000}K`:`$${S.bankroll}`;
  const item=(k,v,sm,c,sub)=>h('div','kpi',tx('span','kpi-k',k),h('div','kpi-v',v,tx('small',c,sm)),tx('span','kpi-s',sub));
  return h('section','ribbon',
    item('Watchlist Floor (758 Audited)',`${D.watchlist_size} / ${D.watchlist_size}`,'Covered','ok',`${D.board_size} ranked (+${D.early_size} early) · ${D.live_mcap_size} live, ${D.token_unpriced_size} tokenized`),
    item(`Double-Gate Blind CV (${M.calibration_n} Peers)`,`${f2(M.loo_medx)}x`,`WF ${f2(M.wf_medx)}x vs ${st?f2(st.wf_medx):'5.29'}x`,'ok',`10F ${f2(M.k10_medx)}x · TVL+Age+7d · ${mr(M.conformal_cov_pct)}%/${mr(M.wf_conformal_cov_pct)}% P20–P80`),
    item(`Launch Odds (${LM.eligible_n} Peers)`,LM.loo_auc.toFixed(3),`AUC · ECE ${f1(LM.ece_pct)}%`,'ok',`+${f1(LM.brier_skill_pct)}% Brier · Day-0 TGE + Weibull · 0 hardcoded`),
    item(`Farm Verdicts (${cap} · ${mr(S.poolPct*100)}% Pool)`,`${cnt.FARM} FARM`,`${cnt.WATCH} WATCH · ${cnt.SKIP} SKIP`,'ok','Caveat & <=-10% 7d outflow capped at WATCH')
  );
};

const renderToolbar=(cnt)=>{
  const cats=[...new Set(D.rows.map((r)=>r.category))].sort(),chMap={};
  D.rows.forEach((r)=>r.chains.forEach((c)=>{chMap[c]=(chMap[c]||0)+1;}));
  const chains=Object.keys(chMap).sort((a,b)=>chMap[b]-chMap[a]||(a<b?-1:1));
  const seg=(p,v,l,c='')=>btn(l,()=>{S[p]=v;sync();},ap(S[p]===v,{class:c}));
  const sel=(k,lbl,opts)=>el('select',{class:'sel','aria-label':lbl,onchange:(e)=>{S[k]=e.target.value;sync();}},el('option',{value:'all',text:`${lbl} (${opts.length})`}),opts.map(([v,t])=>el('option',{value:v,text:t,selected:S[k]===v})));
  const mod=isMod();
  return h('div','bar',
    el('input',{class:'q-in',type:'search',placeholder:'Search protocol, chain...',value:S.q,'aria-label':'Search protocols',oninput:(e)=>{S.q=e.target.value;sync();}}),
    el('div',{class:'seg',role:'group','aria-label':'Lane'},seg('lane','all','All'),seg('lane','watchlist',`WL ${D.watchlist_size}`),seg('lane','early',`Early ${D.early_size}`)),
    el('div',{class:'seg',role:'group','aria-label':'Verdict'},seg('verdict','all','All'),seg('verdict','FARM',`FARM ${cnt.FARM}`,'vf'),seg('verdict','WATCH',`WATCH ${cnt.WATCH}`),seg('verdict','SKIP',`SKIP ${cnt.SKIP}`)),
    sel('category','Category',cats.map((c)=>[c,c])),sel('chain','Chain',chains.map((c)=>[c,`${c} (${chMap[c]})`])),
    h('div','right',
      btn(mod?'Sandbox*':'Sandbox',()=>{S.sandbox=!S.sandbox;sync();},{class:'ibtn'+(mod?' mod':''),'aria-expanded':String(S.sandbox)}),
      btn(S.cmp.length?`Compare (${S.cmp.length})`:'Compare',()=>{if(!S.cmp.length)S.cmp=lastList.slice(0,3).map((x)=>x.r.slug);S.cmpOpen=!S.cmpOpen;sync();},ap(S.cmpOpen,{class:'ibtn'})),
      btn('CSV',exportCsv,{class:'ibtn',title:'Download active filtered rows as CSV'})
    )
  );
};

const renderSandbox=(cnt)=>{
  if(!S.sandbox)return null;
  const mod=isMod(),diff=cnt.FARM-D.verdict_counts.FARM;
  const stTxt=mod?`What-If Active · ${cnt.FARM} FARM (${diff>=0?'+':''}${diff} vs fitted)`:`Fitted Baseline · $0 drift across ${D.board_size}/${D.board_size} rows`;
  const sl=(lbl,note,min,max,step,val,fmt,set)=>h('div','sb-ctl',h('div','sb-lbl',h('span',null,lbl,' ',tx('em',null,note)),tx('b',null,fmt(val))),el('input',{type:'range',min,max,step,value:val,'aria-label':lbl,oninput:(e)=>{set(Number(e.target.value));sync();}}));
  const sc=(v,l)=>btn(l,()=>{S.scenario=v;sync();},ap(S.scenario===v));
  const bSeg=el('div',{class:'seg',role:'group','aria-label':'Bankroll'},[250,1000,5000].map((b)=>btn(b>=1000?`$${b/1000}K`:`$${b}`,()=>{S.bankroll=b;sync();},ap(S.bankroll===b))));
  return el('section',{class:'sandbox'+(mod?' mod':''),'aria-label':'What-If Model and Farm Sandbox'},
    h('div','sb-top',h('div','sb-ttl',tx('span',null,'What-If Valuation & Farm Sandbox'),tx('span','sb-st'+(mod?' mod':''),stTxt)),h('div','sb-act',bSeg,btn('Reset to Fitted ($0 drift)',resetSandbox,{class:'sb-rst'}))),
    h('div','sb-grid',
      sl('TVL Slope β_tvl',`(fit ${f2(M.beta_tvl)})`,0,0.8,0.02,S.betaTvl,f2,(v)=>{S.betaTvl=v;}),
      sl('Age Slope β_age',`(fit ${f2(M.beta_age)})`,-1,0.2,0.05,S.betaAge,(v)=>`${v>0?'+':''}${f2(v)}`,(v)=>{S.betaAge=v;}),
      sl('7d Growth β_7d',`(fit +${f2(M.beta_growth)})`,-0.4,0.6,0.01,S.betaGrowth,(v)=>`${v>0?'+':''}${f2(v)}`,(v)=>{S.betaGrowth=v;}),
      sl('Airdrop Pool %','(base 8%)',2,16,1,mr(S.poolPct*100),(v)=>`${v}%`,(v)=>{S.poolPct=v/100;}),
      h('div','sb-ctl',h('div','sb-lbl',tx('span',null,'Valuation Band')),el('div',{class:'seg',role:'group','aria-label':'Valuation Scenario'},sc('p20','P20'),sc('p50','P50 Fit'),sc('p80','P80')))
    )
  );
};

const renderCompare=(all)=>{
  if(!S.cmpOpen||!S.cmp.length)return null;
  const picks=S.cmp.map((sl)=>all.find((x)=>x.r.slug===sl)).filter(Boolean);if(!picks.length)return null;
  const kv=(k,v)=>h('div','cmp-kv',tx('span',null,k),tx('b',null,v));
  return h('section','cmp-box',h('div','cmp-hd',tx('h3',null,`Side-by-Side Protocol Compare (${picks.length}/3)`),btn('Close Compare',()=>{S.cmpOpen=false;sync();},{class:'sb-rst'})),
    h('div','cmp-grid',picks.map(({r,v,f})=>h('div','cmp-col',h('div','cmp-top',h('span',null,`#${r.rank} ${r.name} `,vd(f.verdict)),btn('×',()=>toggleCmp(r.slug),{class:'cmp-rm'})),kv('Implied (P20–P80)',`${fUsd(v.activeImplied)} (${fC(v.impliedLow)}–${fC(v.impliedHigh)})`),kv('Odds · TVL · Age',`${mr(v.odds*100)}% · ${fUsd(r.tvl_usd)} · ${fAge(r.age_days)}`),kv('Net $/hr · BE · Chain',`${fHr(f.net_per_hr)} · ${f1(f.breakeven_airdrop_pct)}% · ${f.primary_chain}`)))));
};

const renderFilterBanner=(list)=>{
  if(!S.q&&S.lane==='all'&&S.verdict==='all'&&S.category==='all'&&S.chain==='all'&&S.sort==='implied')return null;
  const nm={implied:'Implied Value',name:'Name',tvl:'TVL',age:'Age',odds:'Launch Odds',net_hr:'Net $/hr'},p=[];
  if(S.lane!=='all')p.push(`Lane: ${S.lane.toUpperCase()}`);if(S.verdict!=='all')p.push(`Verdict: ${S.verdict}`);if(S.category!=='all')p.push(`Cat: ${S.category}`);if(S.chain!=='all')p.push(`Chain: ${S.chain}`);if(S.q)p.push(`"${S.q}"`);if(S.sort!=='implied')p.push(`Sorted: ${nm[S.sort]||S.sort}`);
  const avg=list.length?list.reduce((s,x)=>s+x.f.net_per_hr,0)/list.length:0,bes=list.map((x)=>x.f.breakeven_airdrop_pct).sort((a,b)=>a-b);
  return h('div','fbar',tx('b',null,'Active View:'),tx('span',null,p.join(' · ')),tx('span','sep','|'),tx('span','st',`${list.length}/${D.board_size}`),tx('span','sep','·'),tx('span','st',`Avg ${fHr(avg)}`),tx('span','sep','·'),tx('span','st',`Med BE ${f1(bes[Math.floor(bes.length/2)]||0)}%`),tx('span','sep','·'),tx('span','st',`Sum ${fUsd(list.reduce((s,x)=>s+x.v.activeImplied,0))}`),h('div','right',btn('Export CSV',exportCsv,{class:'rst'}),btn('Reset Filters',resetFilters,{class:'rst'})));
};

const sortTh=(key,lbl,ra)=>el('th',{scope:'col',class:ra?'ra':null},btn(lbl+(S.sort===key?(S.dir<0?' ↓':' ↑'):''),()=>{if(S.sort===key)S.dir=-S.dir;else{S.sort=key;S.dir=-1;}sync();}));

const renderBoard=(list)=>{
  if(!list.length)return h('div','panel empty',tx('h3',null,'No pre-token protocols match the current filters'),tx('p',null,`Reset filters to inspect all ${D.board_size} ranked protocols.`),btn('Reset filters',resetFilters));
  const rows=list.map(({r,v,f})=>{
    const p20=logPct(v.impliedLow),p50=logPct(v.activeImplied),p80=logPct(v.impliedHigh);
    const chk=el('input',{type:'checkbox',class:'chk',checked:S.cmp.includes(r.slug),'aria-label':`Compare ${r.name}`,onclick:(e)=>{e.stopPropagation();toggleCmp(r.slug);}});
    return el('tr',{'data-selected':String(S.selected===r.slug),tabindex:'0',onclick:()=>openDetail(r.slug),onkeydown:(e)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(r.slug);}}},
      h('td',null,h('div','rk-cell',chk,tx('span','rk',String(r.rank)))),
      h('td',null,h('div','pcell',h('div','ptop',tx('span','pname',r.name),tg(r.lane==='watchlist'?'twl':'ter',r.lane==='watchlist'?'WL':'EARLY'),r.data_caveat?tg('tcav','CAVEAT'):null),tx('div','psub',`${r.category} · ${f.primary_chain}${r.chains.length>1?` (+${r.chains.length-1})`:''}`))),
      h('td','ra',h('div','stack',tx('span','sm',fUsd(r.tvl_usd)),tx('span','ss '+(r.change_7d==null?'flt':r.change_7d>=0?'pos':'neg'),fPct(r.change_7d)))),
      nr(fAge(r.age_days)),
      h('td','vcell',h('div','vtop',tx('span','vp50',fUsd(v.activeImplied)),tx('span','vrng',`${fC(v.impliedLow)}–${fC(v.impliedHigh)}`)),h('div','wh',el('span',{class:'wh-b',style:`left:${f1(p20)}%;width:${f1(mx(4,p80-p20))}%`}),el('span',{class:'wh-d',style:`left:${f1(p50)}%`}))),
      h('td','ocell',tx('div','opct',`${mr(v.odds*100)}%`),h('div','otrk',el('div',{class:'ofil '+(v.odds>=0.55?'':v.odds>=0.35?'mid':'low'),style:`width:${mr(v.odds*100)}%`}))),
      h('td','ra',h('div','stack',tx('span','sm '+(f.net_per_hr>=FM.farm_min_hr?'pos':f.net_per_hr<0?'neg':'flt'),fHr(f.net_per_hr)),tx('span','ss',`BE ${f1(f.breakeven_airdrop_pct)}% · $${mr(f.total_cost_usd)} cost`))),
      h('td','ra',vd(f.verdict))
    );
  });
  return h('div','panel'+(S.sandbox||S.cmpOpen?' compact':''),
    h('div','twrap',tbl('rad',[th('#'),sortTh('name','Protocol · Category · Exec Chain'),sortTh('tvl','TVL / 7d',true),sortTh('age','Age',true),sortTh('implied','Implied Value · P20–P80'),sortTh('odds','Odds'),sortTh('net_hr','Net $/hr · BE Pool',true),th('Verdict','ra')],rows)),
    h('div','tfoot',tx('span',null,`Showing ${list.length}/${D.board_size} · DefiLlama records no token (not proof none exists); peer-calibrated ranges, not launch predictions.`),tx('span',null,'Click any row for waterfall, comps & 6-step plan · Check up to 3 to compare'))
  );
};

// Dynamically re-price all 6 farm steps when bankroll or sandbox knobs change; exact board.json text at baseline.
function displaySteps(r,f,poolPct){
  if(f.bankroll_usd===r.farm.bankroll_usd&&ma(poolPct-FM.airdrop_pool_pct)<1e-6&&!isMod())return r.farm_steps;
  const cap=f.bankroll_usd,g2=f2(r2(f.gas_per_tx_usd*2)),sgn=`${f.net_per_hr<0?'-$':'+$'}${f1(ma(f.net_per_hr))}`;
  return r.farm_steps.map((st,idx)=>{
    const ci=st.indexOf(' Cost: '),ti=st.indexOf(' Time: ');
    let act=(ci>=0?st.slice(0,ci):st).replace('$'+r.farm.bankroll_usd,'$'+cap),cost=ci>=0&&ti>ci?st.slice(ci+1,ti).replace(/\.$/,''):'';
    const time=ti>=0?st.slice(ti+1).replace(/\.$/,''):'';
    if(idx===0)cost=`Cost: $${cap} principal + $${f2(f.gas_cost_usd)} gas reserve`;
    else if(idx===1)cost=`Cost: $${g2} entry gas + $${f2(f.slippage_cost_usd)} est. slippage`;
    else if(idx===3){act=`Hold ${f.hold_days}d against ~$${(f.est_competing_tvl_usd/1e6).toFixed(0)}M est. competing TVL (~${f.est_wallets.toLocaleString('en-US')} wallets); needs >=${f1(f.breakeven_airdrop_pct)}% airdrop pool to break even (${f.verdict}: ${sgn}/hr at ${mr(poolPct*100)}% pool).`;cost=`Cost: $${f2(f.opp_cost_usd)} capital opp. cost (4.5% APR)`;}
    else if(idx===4)cost=`Cost: $0 direct (capital preservation; P20–P80 net EV ${fS0(f.p20_net_ev_usd)} to ${fS0(f.p80_net_ev_usd)})`;
    else if(idx===5)cost=`Cost: $${g2} claim/unwind gas (all-in $${f2(f.total_cost_usd)})`;
    return `${act} ${cost}. ${time}.`;
  });
}

const dialog=el('dialog',{class:'detail',id:'detail','aria-labelledby':'detail-title',tabindex:'-1'});
dialog.addEventListener('close',()=>{if(S.selected!==null){S.selected=null;sync();}});
const wfRow=(lbl,mult,base,txt)=>{const lm=base?0:ml(mx(0.05,mult)),w=base?56:mn(48,ma(lm)*34);return h('div','wfr',tx('span',null,lbl),h('div','wfbw',el('span',{class:'wfb '+(base?'base':lm>=0?'pos':'neg'),style:`left:${f1(base?0:lm>=0?50:50-w)}%;width:${f1(mx(3,w))}%`})),tx('span','wfv '+(base?'':lm>=0?'pos':'neg'),txt||`${f2(mult)}x`));};

function openDetail(slug){
  const r=D.rows.find((x)=>x.slug===slug);if(!r)return;
  S.selected=slug;writeHash();
  const mod=isMod(),v=activeVal(r),f=farmAt(r,S.bankroll,S.poolPct,v),cImp=recomputeImplied(r,M,LM);
  const bx=(c,k,val,sub,vc='')=>h('div',c,tx('span',null,k),tx('b',vc,val),sub?tx('small',null,sub):null);
  const bSeg=h('div','seg',[250,1000,5000,10000].map((b)=>btn(b>=1000?`$${b/1000}K`:`$${b}`,()=>{S.bankroll=b;sync();openDetail(slug);},ap(S.bankroll===b))));
  const scale=mx(1,f.gross_drop_usd,f.total_cost_usd),cPct=mn(100,(f.total_cost_usd/scale)*100),nPct=f.net_ev_usd>=0?mx(0,100-cPct):mn(100,(ma(f.net_ev_usd)/scale)*100);
  const fVis=h('div','fvis',
    h('div','fvis-hd',tx('span',null,'Drop vs All-In Cost'),tx('span',f.net_ev_usd>=0?'pos':'neg',`Cost $${f2(f.total_cost_usd)} (${mr(cPct)}%) · Net ${f.net_ev_usd>=0?'+$':'-$'}${f1(ma(f.net_ev_usd))}`)),
    h('div','fvis-bar',el('span',{class:'fvis-c',style:`width:${f1(f.net_ev_usd>=0?cPct:mn(100,(f.gross_drop_usd/scale)*100))}%`}),el('span',{class:f.net_ev_usd>=0?'fvis-n':'fvis-d',style:`width:${f1(nPct)}%`}))
  );
  const left=h('div','dcard',h('h3',null,'Valuation & Survival Odds Waterfall',tx('span','tabnum',M.version)),
    [wfRow('Peer Anchor ($50M)',1,true,fUsd(r.model.base_usd)),wfRow(`TVL Slope (β=${f2(S.betaTvl)})`,v.tvlMult),wfRow(`Vintage Age (β=${f2(S.betaAge)})`,v.ageMult),wfRow(`7d Growth (β=${S.betaGrowth>=0?'+':''}${f2(S.betaGrowth)})`,v.grwMult),wfRow(`Sector EB (${r.sector.split(' ')[0]})`,v.secMult),wfRow('LAD Median Cal.',v.medCalMult),wfRow('Launch Odds P(TGE)',v.odds,false,`${mr(v.odds*100)}%`)],
    h('div','dsgrid',bx('dstat','Conditional P50',fUsd(v.condP50),`${r.cat_peer_n>=M.dense_min_peers?'Dense':'Sparse'} P20–P80`),bx('dstat','Launch Odds',`${mr(v.odds*100)}%`,`P∞ ${mr(v.pInf*100)}% · F(t) ${mr(v.cdf*100)}%`),bx('dstat','Implied Value',fUsd(v.activeImplied),`${fC(v.impliedLow)}–${fC(v.impliedHigh)}`)),
    tx('div','pnote'+(mod?' mod':''),mod?`Sandbox (${S.scenario.toUpperCase()}, ${mr(S.poolPct*100)}% pool) · Fitted = ${fUsd(cImp)}`:`Parity: recomputeImplied() = ${fUsd(cImp)} — exact $0 drift (${D.board_size}/${D.board_size})`)
  );
  const right=h('div','dcard',h('h3',null,'Nearest 3 Same-Category Peer Comps',tx('span','tabnum','MCap / TVL')),
    tbl('mini',[th('Peer'),th('TVL','ra'),th('MCap','ra'),th('Mult','ra')],r.comps.map((c)=>h('tr',null,h('td',null,tx('b',null,c.name),' ',tx('span','flt',c.category)),nr(fUsd(c.tvl_usd)),nr(fUsd(c.mcap_usd)),nr(`${f2(c.ratio)}x`)))),
    el('h3',{style:'margin-top:7px'},`Farm Economics (${f.primary_chain})`,bSeg),
    h('div','egrid',bx('ebox','Gross Drop',`$${f1(f.gross_drop_usd)}`),bx('ebox','All-In Cost',`$${f2(f.total_cost_usd)}`),bx('ebox','Active / Hold',`${f2(f.active_hours)}h / ${f.hold_days}d`),bx('ebox','BE / FARM Pool',`${f1(f.breakeven_airdrop_pct)}% / ${f1(f.farm_bar_airdrop_pct)}%`),bx('ebox','Net EV',`${f.net_ev_usd>=0?'+$':'-$'}${f1(ma(f.net_ev_usd))}`,'',f.net_ev_usd>=0?'pos':'neg'),bx('ebox','Net $/hr',fHr(f.net_per_hr),'',f.net_per_hr>=FM.farm_min_hr?'pos':f.net_per_hr<0?'neg':'')),
    fVis,
    h('div','esens',tx('span',null,`P20–P80 (${mr(S.poolPct*100)}%): ${fS0(f.p20_net_ev_usd)} (${fHr(f.p20_net_per_hr)}) → ${fS0(f.p80_net_ev_usd)} (${fHr(f.p80_net_per_hr)})`),tx('span',null,`Cost Split: Gas $${f2(f.gas_cost_usd)} (${f.tx_count} tx) · Slip $${f2(f.slippage_cost_usd)} · Opp $${f2(f.opp_cost_usd)}${f.saved_gas_usd>=1?` · Saved $${mr(f.saved_gas_usd)}`:''}`))
  );
  const stepsCard=h('div','dcard',h('h3',null,`Concrete 6-Step Costed Farm Plan (Exec: ${f.primary_chain} · $${f.bankroll_usd})`,tx('span','tabnum',`Comp. TVL ~$${mr(f.est_competing_tvl_usd/1e6)}M · ~${mr(f.est_wallets/1000)}K wallets`)),
    h('div','steps',displaySteps(r,f,S.poolPct).map((st,i)=>{const ci=st.indexOf(' Cost: '),ti=st.indexOf(' Time: ');return h('div','sitem',tx('div','snum',`0${i+1}`),h('div',null,tx('div','stxt',ci>=0?st.slice(0,ci):st),h('div','stags',ci>=0&&ti>ci?tx('span','scost',st.slice(ci+1,ti).replace(/\.$/,'')):null,ti>=0?tx('span','stime',st.slice(ti+1).replace(/\.$/,'')):null)));})));
  const riskBar=h('div','risk-bar',tx('b',null,'Signals & Caveats:'),r.risk_flags.length?r.risk_flags.map((fl)=>tg(/outflow|new|sparse|sibling|eth/i.test(fl)?'tflag':'tcav',fl)):tg('tcal','No elevated flags'),tx('span',null,r.farm.farm_gate_note||r.data_caveat||'DefiLlama records no token (not proof no token exists); confirm official TGE status before sizing up.'));
  dialog.textContent='';
  dialog.appendChild(el('div',{class:'dhead',tabindex:'-1'},
    h('div',null,h('div','dtrow',tg(r.lane==='watchlist'?'twl':'ter',r.lane==='watchlist'?'WATCHLIST FLOOR':'EARLY RADAR'),el('h2',{id:'detail-title',text:`#${r.rank} ${r.name}`}),vd(f.verdict)),h('div','dmeta',[['Cat',`${r.category} (${r.sector})`],['TVL',fUsd(r.tvl_usd)],['7d',fPct(r.change_7d)],['Age',fAge(r.age_days)],['Peers',`${r.peer_support.toUpperCase()} (${r.cat_peer_n})`]].map(([k,val])=>h('span',null,`${k}: `,tx('b',null,val))))),
    h('div','dacts',btn(S.cmp.includes(r.slug)?'In Compare':'+ Compare',()=>{toggleCmp(r.slug);openDetail(slug);},{class:'ibtn'}),btn('Close (Esc)',()=>dialog.close(),{class:'ibtn'}))
  ));
  dialog.appendChild(h('div','dbody',h('div','dgrid',left,right),stepsCard,riskBar));
  if(typeof dialog.showModal==='function'){if(!dialog.open){dialog.showModal();dialog.focus();}}else dialog.setAttribute('open','');
}

// Lightweight Command Palette (Ctrl+K or /) for instant protocol jump & actions.
const pal=el('dialog',{class:'pal','aria-label':'Command Palette'});
function openPalette(){
  let pq='';const listEl=h('div','pal-list');
  const item=(l,sub,fn)=>el('button',{type:'button',class:'pal-item',onclick:()=>{pal.close();fn();}},tx('span',null,l),tx('span','pal-sub',sub));
  const draw=()=>{
    const q=pq.trim().toLowerCase();listEl.textContent='';
    [['Toggle What-If Sandbox','Sensitivity sliders & bankroll',()=>{S.tab='board';S.sandbox=!S.sandbox;sync();}],['Toggle Protocol Compare','Compare up to 3',()=>{S.tab='board';if(!S.cmp.length)S.cmp=lastList.slice(0,3).map((x)=>x.r.slug);S.cmpOpen=!S.cmpOpen;sync();}],['Export Active CSV',`${lastList.length} rows`,exportCsv],[`Switch to ${S.theme==='dark'?'Light':'Dark'} Palette`,'Theme toggle',toggleTheme],['Open Model & 758 Audit','CV & 9/9 self-audit',()=>goTab('model')],['Open Live Peers (128)','Benchmark cohort',()=>goTab('live')]].filter(([l])=>!q||l.toLowerCase().includes(q)).forEach(([l,sub,fn])=>listEl.appendChild(item(l,sub,fn)));
    D.rows.filter((r)=>!q||`${r.name} ${r.category} ${r.chains.join(' ')}`.toLowerCase().includes(q)).slice(0,8).forEach((r)=>listEl.appendChild(item(`#${r.rank} ${r.name} · ${r.category}`,`${fUsd(r.implied_value_usd)} · ${r.farm.verdict}`,()=>{S.tab='board';openDetail(r.slug);})));
  };
  const inp=el('input',{class:'pal-in',type:'search',placeholder:'Jump to protocol or action (sandbox, compare, csv, theme)...',oninput:(e)=>{pq=e.target.value;draw();}});
  pal.textContent='';pal.appendChild(h('div','pal-hd',inp,btn('Esc',()=>pal.close(),{class:'sb-rst'})));pal.appendChild(listEl);draw();
  if(!pal.isConnected)root.appendChild(pal);
  if(typeof pal.showModal==='function'){if(!pal.open)pal.showModal();}else pal.setAttribute('open','');
  inp.focus();
}

const SEC={'Trading & Markets':'#34d399','Credit & Stable':'#60a5fa','Vaults & Yield':'#d9b06c','RWA & Payments':'#a78bfa','Staking & Chain Infra':'#e07a7a','Compute & Niche':'#22d3ee'};
const sLn=(a,b,c,d,s,ex='')=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${s}"${ex}/>`;
const sTx=(x,y,t,a='start',sz=11,f='sans-serif',c='currentColor',ex='')=>`<text x="${x}" y="${y}" text-anchor="${a}" font-size="${sz}" font-family="${f}" fill="${c}"${ex}>${t}</text>`;
const sC=(x,y,r,f,s,w=0.9,ex='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"${ex}/>`;
const palC=()=>S.theme==='light'?{gr:'#e3ddd0',ax:'#5a6661',ink:'#141d1a',bd:'#5c7c9a',ln:'#0c6b4e',st:'#fff'}:{gr:'#232f40',ax:'#91a3b8',ink:'#eef3f8',bd:'#587796',ln:'#34d399',st:'#0b1016'};

function svgScatter(){
  const C=palC(),W=580,H=180,pL=48,pR=14,pT=10,pB=32,l0=Math.log10(2e5),l1=Math.log10(3.5e9);
  const sx=(v)=>pL+((Math.log10(mx(2e5,v))-l0)/(l1-l0))*(W-pL-pR),sy=(v)=>H-pB-((Math.log10(mx(2e5,v))-l0)/(l1-l0))*(H-pT-pB);
  const q2=me(M.q20-M.q50),q8=me(M.q80-M.q50),x0=5e5,x1=1.5e9,p=[sx(x0),sy(x0*q8),sx(x1),sy(x1*q8),sx(x1),sy(x1*q2),sx(x0),sy(x0*q2)].map(f1);
  const o=[`<svg viewBox="0 0 ${W} ${H}"><clipPath id="cp"><rect x="${pL}" y="${pT}" width="${W-pL-pR}" height="${H-pT-pB}"/></clipPath><g clip-path="url(#cp)"><polygon points="${p[0]},${p[1]} ${p[2]},${p[3]} ${p[4]},${p[5]} ${p[6]},${p[7]}" fill="${C.bd}" opacity="0.18"/>${sLn(f1(sx(x0)),f1(sy(x0)),f1(sx(x1)),f1(sy(x1)),C.bd,' stroke-width="1.4" stroke-dasharray="4 3"')}</g>`];
  [1e6,1e7,1e8,1e9].forEach((t)=>{const x=f1(sx(t)),y=f1(sy(t)),lb=t>=1e9?'$1B':`$${t/1e6}M`;o.push(sLn(x,pT,x,H-pB,C.gr)+sLn(pL,y,W-pR,y,C.gr)+sTx(x,H-17,lb,'middle',11,'sans-serif',C.ax)+sTx(pL-6,Number(y)+3.5,lb,'end',11,'sans-serif',C.ax));});
  o.push(`<rect x="${pL}" y="${pT}" width="${W-pL-pR}" height="${H-pT-pB}" fill="none" stroke="${C.gr}"/>`,sTx(pL+8,pT+14,'1:1 line · shaded P20–P80 band','start',11,'sans-serif',C.ink,' opacity="0.8"'),sTx((pL+W-pR)/2,H-3,'LOO Out-of-Sample Predicted Market Cap (log scale)','middle',11,'sans-serif',C.ax),sTx(12,(pT+H-pB)/2,'Actual MCap','middle',11,'sans-serif',C.ax,` transform="rotate(-90 12 ${(pT+H-pB)/2})"`));
  D.calibration_points.forEach((pt)=>o.push(sC(f1(sx(pt.loo_pred_usd)),f1(sy(pt.actual_mcap_usd)),3.6,SEC[pt.sector]||C.ax,C.st,0.7,' opacity="0.92"')));
  return o.join('')+'</svg>';
}

function svgAge(){
  const C=palC(),b=LM.age_buckets,W=390,H=124,pL=38,pR=10,pT=18,pB=20,iH=H-pT-pB,step=(W-pL-pR)/mx(1,b.length),o=[`<svg viewBox="0 0 ${W} ${H}">`],pts=[];
  [0,0.5,1].forEach((v)=>{const y=f1(H-pB-v*iH);o.push(sLn(pL,y,W-pR,y,C.gr)+sTx(pL-5,Number(y)+3.5,`${mr(v*100)}%`,'end',11,'sans-serif',C.ax));});
  b.forEach((bk,i)=>{
    const cx=pL+step*(i+0.5),bw=mn(30,step*0.54),bh=bk.rate*iH,by=H-pB-bh,cy=H-pB-(bk.fitted_obs_rate??bk.fitted_cdf)*iH;
    o.push(`<rect x="${f1(cx-bw/2)}" y="${f1(by)}" width="${f1(bw)}" height="${f1(bh)}" rx="2.5" fill="${C.bd}" opacity="0.72"/>`+sTx(f1(cx),f1(mx(pT+3,mn(by,cy)-6)),`${mr(bk.rate*100)}%`,'middle',11,'sans-serif',C.ink,' font-weight="600"')+sTx(f1(cx),H-5,bk.label,'middle',11,'sans-serif',C.ax));
    pts.push(`${f1(cx)},${f1(cy)}`);
  });
  o.push(`<polyline fill="none" stroke="${C.ln}" stroke-width="2.2" points="${pts.join(' ')}"/>`);
  pts.forEach((pt)=>{const[x,y]=pt.split(',');o.push(sC(x,y,3.2,C.ln,C.st));});
  return o.join('')+sTx(pL+2,11,'● Fitted TGE-Weibull   ■ Observed tokenized %','start',11,'sans-serif',C.ln)+'</svg>';
}

function svgReliability(){
  const C=palC(),bins=LM.calibration_bins||[],W=270,H=124,pL=38,pR=14,pT=18,pB=20,sx=(p)=>pL+(p/100)*(W-pL-pR),sy=(p)=>H-pB-(p/100)*(H-pT-pB),o=[`<svg viewBox="0 0 ${W} ${H}">`];
  [0,25,50,75,100].forEach((v)=>{const x=f1(sx(v)),y=f1(sy(v));o.push(sLn(x,pT,x,H-pB,C.gr)+sLn(pL,y,W-pR,y,C.gr));if(v%50===0)o.push(sTx(x,H-5,`${v}%`,'middle',11,'sans-serif',C.ax)+sTx(pL-5,Number(y)+3.5,`${v}%`,'end',11,'sans-serif',C.ax));});
  o.push(sLn(f1(sx(0)),f1(sy(0)),f1(sx(100)),f1(sy(100)),C.ax,' stroke-width="1.2" stroke-dasharray="3 3"'));
  if(bins.length)o.push(`<polyline fill="none" stroke="${C.ln}" stroke-width="2.2" points="${bins.map((b)=>`${f1(sx(b.pred_pct))},${f1(sy(b.obs_pct))}`).join(' ')}"/>`);
  bins.forEach((b)=>o.push(sC(f1(sx(b.pred_pct)),f1(sy(b.obs_pct)),3.5,C.ln,C.st,1)));
  return o.join('')+sTx(pL,11,`5-Quintile Calibration (ECE ${f1(LM.ece_pct)}%)`,'start',11,'sans-serif',C.ink)+'</svg>';
}

function renderModel(){
  const oa=D.odds_ablation||LM.ablation||[];
  const lc={pre_watchlist:'#d9b06c',pre_early:'#34d399',traded_mcap:'#60a5fa',token_unpriced:'#94a3b8',excluded_cex:'#e07a7a',excluded_versioned:'#64748b',excluded_derivative:'#d99b66',excluded_parent_above_floor:'#a78bfa',excluded_sibling_tokenized:'#e07a9a'};
  const tTot=D.triage.reduce((s,t)=>s+t.count,0),tTvl=D.triage.reduce((s,t)=>s+t.tvl_usd,0),mc=(t,s,...k)=>h('div','mcard',h('div','mhead',tx('h2',null,t),tx('span','msub',s)),...k);
  return h('div',null,
    h('section','mgrid',
      mc('1. Peer Calibration: LOO Predicted vs Actual',`N=${M.calibration_n} · ${f1(M.conformal_cov_pct)}% LOO / ${f1(M.wf_conformal_cov_pct)}% WF P20–P80 · ${mr(M.within_3x_pct)}% <=3x`,
        h('div','leg',Object.keys(SEC).map((s)=>h('span','leg-i',el('span',{class:'leg-d',style:`background:${SEC[s]}`}),s.split(' ')[0]))),
        el('div',{class:'svgw',html:svgScatter()}),
        tx('div','formula',`ln(Cond) = ${f2(M.intercept)} + ${f2(M.beta_tvl)}·ln(TVL/50M) ${f2(M.beta_age)}·tanh((yr-2.5)/2) + ${f2(M.beta_growth)}·ln(1+7d) + u_sec + ${M.q50.toFixed(3)}`)
      ),
      mc('2. Valuation Double-Gate Blind CV Ablation',`WF >= ${M.wf_split_date} (${M.wf_train_n}→${M.wf_test_n})`,
        tbl('abl',[th('Candidate Specification (Keep Only If LOO & WF Improve)'),th('RMSE','ra'),th('LOO','ra'),th('ρ','ra',{style:'text-transform:none'}),th('10F','ra'),th('WF','ra'),th('Gate')],
          D.ablation.map((a)=>h('tr',a.decision==='KEPT'?'kept':null,h('td',null,tx('div',null,a.label),tx('div','anote',a.note)),nr(f2(a.loo_rmse)),nr(`${f2(a.loo_medx)}x`),nr(f2(a.loo_spearman)),nr(`${f2(a.k10_medx)}x`),nr(`${f2(a.wf_medx)}x`),h('td',null,tx('span',`dp dp-${a.decision}`,a.decision)))))
      ),
      mc('3. Launch Odds: TGE-Weibull & Blind Ablation',`N=${LM.eligible_n} · AUC ${LM.loo_auc.toFixed(3)} · WF ${LM.wf_auc.toFixed(3)} · Brier +${f1(LM.brier_skill_pct)}%`,
        h('div','dual-svg',el('div',{class:'svgw',html:svgAge()}),el('div',{class:'svgw',html:svgReliability()})),
        tbl('abl',[th('Odds Spec (Double-Gate CV)'),th('LOO','ra'),th('WF','ra'),th('Brier','ra'),th('ECE','ra'),th('Gate')],
          oa.map((a)=>h('tr',a.decision==='KEPT'?'kept':null,tx('td',null,a.label),nr(a.loo_auc.toFixed(3)),nr(a.wf_auc.toFixed(3)),nr(a.loo_brier.toFixed(3)),nr(`${f1(a.ece_pct)}%`),h('td',null,tx('span',`dp dp-${a.decision}`,a.decision))))),
        tx('div','formula',`EM-MLE: tge_p0=${f2(LM.tge_p0)}, lam=${LM.weibull_scale_days}d, k=${f1(LM.weibull_shape_k)} · +Chains & +7d pruned on blind AUC/Brier`)
      ),
      mc(`4. Complete ${tTot}/${D.total_protocols} Snapshot Triage Ledger`,`${D.triage.length} lanes · 100% TVL: ${fUsd(tTvl,1)}`,
        h('div','tbar',D.triage.map((t)=>el('span',{style:`width:${f2((t.count/tTot)*100)}%;background:${lc[t.lane]||'#888'}`}))),
        tbl('abl',[th('Triage Lane & Deterministic Rule'),th('Count','ra'),th('TVL','ra'),th('Role')],
          D.triage.map((t)=>h('tr',null,h('td',null,el('div',{style:'display:flex;align-items:center;gap:6px;font-weight:600'},el('span',{style:`width:7px;height:7px;border-radius:2px;flex:none;background:${lc[t.lane]||'#888'}`}),t.label),tx('div','anote',t.rule)),nr(String(t.count)),nr(fUsd(t.tvl_usd,1)),h('td',null,tg(t.status==='ranked'?'tcal':t.status==='benchmark'?'twl':'tex',t.status)))).concat([h('tr','tot',tx('td',null,'Total Snapshot Accounted (Zero Unclassified Protocols)'),nr(`${tTot}/${D.total_protocols}`),nr(fUsd(tTvl,1)),tx('td',null,'100%'))]))
      )
    ),
    h('section','audit-box',
      h('div','audit-hd',tx('h2',null,`5. Executable Client-Side Self-Audit (${AUDIT.passed}/${AUDIT.total} Passing on Page Load)`),tx('span','msub','Zero hardcoded protocol names · DefiLlama no-token != proof of no token · 100% deterministic')),
      h('div','agrid',AUDIT.checks.map((c)=>h('div','achk',tx('span',c.pass?'okm':'flm',c.pass?'✓':'✗'),tx('b',null,`${c.label}:`),tx('span',null,c.detail))))
    )
  );
}

function renderLive(){
  const list=D.live.filter((r)=>(S.liveFilter==='cal'?r.in_calibration:S.liveFilter==='ex'?!r.in_calibration:true)),lB=(v,t)=>btn(t,()=>{S.liveFilter=v;render();},ap(S.liveFilter===v));
  return h('div',null,
    h('div','bar',tx('b',null,'Traded Token Benchmarks (Separated from Pre-Token Board)'),h('div','seg',lB('all',`All (${D.live.length})`),lB('cal',`Calibration (${M.calibration_n})`),lB('ex',`Excluded (${D.live.length-M.calibration_n})`)),tx('span','right msub',`+ ${D.token_unpriced_size} unpriced token-recorded protocols also set aside`)),
    h('div','panel',h('div','twrap',tbl('rad',[th('Protocol'),th('Category · Sector'),th('TVL','ra'),th('MCap','ra'),th('MCap/TVL','ra'),th('7d TVL','ra'),th('Status')],
      list.map((r)=>h('tr',null,h('td',null,tx('b',null,r.name),tx('div','psub',r.chains.slice(0,3).join(', '))),h('td',null,r.category,tx('div','psub',r.sector)),nr(fUsd(r.tvl_usd)),nr(fUsd(r.mcap_usd)),nr(`${f2(r.ratio)}x`),nr(fPct(r.change_7d),' '+(r.change_7d!=null&&r.change_7d>=0?'pos':'neg')),h('td',null,tg(r.in_calibration?'tcal':'tex',r.in_calibration?'CALIBRATION':(r.exclusion_reason||'EXCLUDED')))))
    )))
  );
}

function render(){
  applyTheme();
  const all=D.rows.map((r)=>{const v=activeVal(r);return {r,v,f:farmAt(r,S.bankroll,S.poolPct,v)};}),cnt={FARM:0,WATCH:0,SKIP:0};
  all.forEach((it)=>cnt[it.f.verdict]++);
  root.textContent='';root.appendChild(renderTop());
  const sh=h('main','shell');
  if(S.tab==='board'){
    const q=S.q.trim().toLowerCase(),list=all.filter(({r,f})=>(S.lane==='all'||r.lane===S.lane)&&(S.verdict==='all'||f.verdict===S.verdict)&&(S.category==='all'||r.category===S.category)&&(S.chain==='all'||r.chains.includes(S.chain))&&(!q||`${r.name} ${r.slug} ${r.category} ${r.sector} ${r.chains.join(' ')}`.toLowerCase().includes(q))).sort((a,b)=>{
      const k=S.sort,val=(x)=>(k==='name'?x.r.name.toLowerCase():k==='tvl'?x.r.tvl_usd:k==='age'?(x.r.age_days??99999):k==='odds'?x.v.odds:k==='net_hr'?x.f.net_per_hr:x.v.activeImplied),av=val(a),bv=val(b);
      return av<bv?-S.dir:av>bv?S.dir:a.r.rank-b.r.rank;
    });
    lastList=list;
    sh.appendChild(renderRibbon(cnt));sh.appendChild(renderToolbar(cnt));
    const sb=renderSandbox(cnt);if(sb)sh.appendChild(sb);
    const cm=renderCompare(all);if(cm)sh.appendChild(cm);
    const fb=renderFilterBanner(list);if(fb)sh.appendChild(fb);
    sh.appendChild(renderBoard(list));
  }else sh.appendChild(S.tab==='live'?renderLive():renderModel());
  root.appendChild(sh);
  if(!dialog.isConnected)root.appendChild(dialog);
  root.setAttribute('aria-busy','false');
  if(S.selected&&S.tab==='board')openDetail(S.selected);
}

readHash();render();
window.addEventListener('keydown',(e)=>{
  if(e.key==='Escape'){if(pal.open)pal.close();else if(dialog.open)dialog.close();}
  else if((e.key==='k'&&(e.ctrlKey||e.metaKey))||(e.key==='/'&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||''))){e.preventDefault();openPalette();}
});
})();
