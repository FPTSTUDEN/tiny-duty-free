// the words of the result box against what the simulation's own log says happened. Regular customers at every time of day, First day, then dealt customers for 45 seconds
const L=require('./lib.cjs');const U=process.env.PG||'file:///'+__dirname.replace(/\\/g,'/')+'/crowd.html';
(async()=>{const out=await Promise.all([0,1,2].map(async a=>{const p=await L.open({viewport:{width:a===1?390:1366,height:800},reducedMotion:'reduce'});await p.goto(U+'#c=shirts');const o=await p.evaluate(async a=>{
const bad=[],heads={},lines={},idles={},says={},inc=(m,k)=>m[k]=(m[k]||0)+1;let runs1=0,s=0;
const MET1={guests:'no guest was lost',quick:'no guest had to wait',closing:'the owner got their answer'};
const one1=async(who,t)=>{tray=t.slice();reset();document.querySelector('.go').click();while(!run?.done)await new Promise(r=>setTimeout(r,1));runs1++;
 const o=O(),n=people(),r=run.r,res=document.querySelector('.res'),h=res.querySelector('h2').textContent.trim(),next=res.querySelector('h2').nextElementSibling,line=next.tagName==='P'?next.textContent:'',txt=res.textContent,li=[...res.querySelectorAll('ul>li')].map(x=>x.textContent),e=m=>bad.push([who,when,t.join('+'),m,h,line]);
 // worked: who really took a job, from the log
 const worked=x=>r.log.some(q=>q.where===x&&['in','making','joined'].includes(q.how)),nm=x=>SVC[x].name;
 const lostMax=o.care==='closing'?n*.2:0,met=r.left<=lostMax&&(o.care!=='quick'||r.waited===0)&&(o.care!=='closing'||r.club.how==='served');
 const sorted=shelf(o).filter(x=>t.includes(x)),top=best(n,o).some(([b])=>b.join()===sorted.join()),whole=possible(n,o),lone=t.filter(x=>SVC[x].inside&&!t.includes(SVC[x].inside)),idle=t.filter(x=>!Object.values(r.wiring).includes(x)),perfect=met&&top&&whole&&!idle.length;
 if(h.includes('Priority met')&&!h.startsWith('⭕ Priority met: '))e('not at the start');
 if(h.startsWith('⭕ Priority met: ')!==(met&&!perfect))e('priority headline');if(met&&!perfect&&h!=='⭕ Priority met: '+MET1[o.care])e('wrong headline');if(/花丸/.test(h)!==perfect)e('hanamaru');if(!met&&!h.startsWith('✕'))e('missed headline');
 if(perfect&&(r.left||r.waited||o.total&&r.club.how!=='served'))e('perfect day was not');
 const want=!met||perfect?'':!top?'Another tray could do more.':!whole?'No tray can do everything here.':'The tray has something to spare.';if(line!==want)e('line, want '+want);if(want==='The tray has something to spare.'&&(!idle.length||r.left||r.waited))e('spare line untrue');
 if(/undefined|NaN|\*|null|\$\{|\[object/.test(txt+res.innerHTML.replace(/<svg.*?<\/svg>/g,'')))e('stray text');if(/No tray here can do better|They’re happy|care about most/.test(txt))e('old words');
 li.filter(x=>/stops at/.test(x)).forEach(x=>{inc(says,x.replace(/^\d+%/,'n%'));if(!/stops at [\d.]+ seconds?\.$/.test(x))e('unit '+x)});
 // idle sentences: read the names back out of the words
 const split=x=>x.split(/, | and | or /),id=x=>Object.keys(SVC).find(k=>nm(k)===x),told=[];
 const kinds={'ran the code':x=>SVC[x].does==='code','did the saving':x=>!!SVC[x].reads};
 li.forEach(x=>{let m;if(m=/^(.+) (ran the code|did the saving), so (.+) had nothing to do\.$/.exec(x)){inc(idles,x);const by=split(m[1]).map(id),off=split(m[3]).map(id);if([...by,...off].some(q=>!q||!t.includes(q)))e('unknown name '+x);
   by.forEach(q=>{if(!kinds[m[2]](q)||!worked(q)&&!(q===r.wiring.keep&&r.club.kept))e('named but was not doing it '+x)});if(m[2]==='did the saving'&&(by.length!==1||by[0]!==r.wiring.keep||!r.club.kept))e('not the one that saved '+x);
   if(m[2]==='ran the code'&&t.filter(q=>SVC[q].does==='code'&&worked(q)).sort().join()!==by.slice().sort().join())e('someone who ran code is left out '+x);
   off.forEach(q=>{told.push(q);if(worked(q))e('called idle but worked '+x);if(!kinds[m[2]](q))e('other kind '+x)})}
  else if(m=/^Nobody needed (.+)\.$/.exec(x)){inc(idles,x);split(m[1]).map(id).forEach(q=>{told.push(q);if(!q||worked(q))e('called idle but worked '+x);else if(SVC[q].does==='code'&&t.some(z=>z!==q&&SVC[z].does==='code'&&worked(z))||SVC[q].does==='keep'&&r.club.kept)e('something else did that job '+x)})}
  else if(m=/^(.+) needs (.+), so it did nothing\.$/.exec(x)){inc(idles,x);told.push(id(m[1]));if(!lone.includes(id(m[1])))e('lone '+x)}
  else if(/nothing to do|Nobody needed/.test(x))e('unread sentence '+x)});
 if(told.slice().sort().join()!==idle.slice().sort().join())e('idle '+idle+' but told '+told);
 inc(heads,h);inc(lines,line||'(none)')};
const regs=[...REGULARS,'first'];const key1=a;for(const k of regs){cust=k;if(k==='first'){when=0;if(a===0)for(const t of trays(O()))await one1(k,t);continue}when=a;const T=trays(O());for(let i=0;i<T.length;i+=2)await one1(k,T[i]);for(const [t] of best(people(),O()))await one1(k,t)}
const end=performance.now()+45000;for(s=a+1;performance.now()<end;s+=3){newCustomer(s);for(when=0;when<3;when++){const T=trays(O());for(let i=(s*7+when*5)%23;i<T.length;i+=23)await one1('seed'+s,T[i]);for(const [t] of lean(best(people(),O()))){await one1('seed'+s,t);const add=shelf(O()).find(x=>!t.includes(x));if(add&&t.length<4)await one1('seed'+s,[...t,add])}}}
return{runs1,last:s,bad,heads,lines,idles,says}},a);o.bad.push(...p.errs);return o}));
const sum=k=>{const m={};out.forEach(o=>Object.entries(o[k]).forEach(([a,b])=>m[a]=(m[a]||0)+b));return m};console.log(sum('heads'),sum('lines'),sum('says'));if(process.argv[2])console.log(sum('idles'));const bad=out.flatMap(o=>o.bad);console.log('wording runs',out.reduce((a,o)=>a+o.runs1,0),'dealt to seed',Math.min(...out.map(o=>o.last)),'bad',bad.length,JSON.stringify(bad.slice(0,8)));await L.end()})();
