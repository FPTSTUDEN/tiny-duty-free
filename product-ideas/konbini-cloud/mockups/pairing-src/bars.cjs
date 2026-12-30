// do the bars tell the truth? all fine -> nothing fails; any "no" about people -> somebody is late or leaves; a "no" on the total -> the owner waits
const S=require('./sim.js');const {deal,trays,states,simulate,ORDERS}=S;const [p,n]=process.argv.slice(2).map(Number);
let c={fine:0,no:0,maybe:0},bad=0,runs=0,ex=[],orders=0,un={};const end=Date.now()+45000;
const one=(name,o)=>{orders++;for(const people of o.crowds)for(const t of trays(o)){const s=states(t,people,o),x=simulate(t,people,o);runs++;const late=!!(x.left||x.waited),slow=!!o.total&&x.club.how!=='served';const pe=s.filter(a=>a[0][0]!=='3'),to=s.filter(a=>a[0][0]==='3');
const allp=pe.every(a=>a[1]===2),nop=pe.some(a=>!a[1]),e=(m)=>{bad++;if(ex.length<14)ex.push(`${name} ${people} ${t.join('+')} ${m} [${s.filter(a=>a[1]<2).map(a=>a.join(':'))}] ${x.served}/${x.waited}/${x.left} ${x.club.how} ${Object.keys(x.why)} ${JSON.stringify(o.job||'')} b${o.buyers} p${o.prompt} ${x.P.find(q=>q.end.how==='waited')?.on}`)};
if(x.served+x.waited+x.left!==people)e('count');if(allp&&late)e('fine but failed');if(nop&&!late)e('no but passed');if(to.length){if(to[0][1]===2&&allp&&slow)e('total fine but slow');if(!to[0][1]&&!slow&&x.left<=people*.2)e('total no but ok')}
c[nop?'no':allp?'fine':'maybe']++;if(!nop&&!allp)un[late?'maybe failed':'maybe passed']=(un[late?'maybe failed':'maybe passed']||0)+1}};
if(!n)for(const [k,o] of Object.entries(ORDERS))one(k,o);else for(let s=p+1;s<=400&&Date.now()<end;s+=n)one(s,deal(s));
console.log('orders',orders,'runs',runs,c,un,'bad',bad);console.log(ex.join('\n'));
