(function(){
  const {Cube,randomScramble,parseSeq,Pyraminx}=RT; const log=[]; const P=s=>log.push(s);
  const eq=(a,b)=>JSON.stringify(a.s)===JSON.stringify(b.s);
  // engine
  let t1=true;
  for(const n of [1,2,3,4,5,7,10,16,21]) for(const f of ['U','R','F','D','L','B']) for(let w=1;w<=Math.min(n,3);w++){
    const c=new Cube(n),s=new Cube(n); for(let i=0;i<4;i++)c.applyMove({f,w,inner:false,dir:1}); if(!eq(c,s))t1=false;
    const c2=new Cube(n); for(let i=0;i<4;i++)c2.applyMove({f,w,inner:true,dir:1}); if(!eq(c2,s))t1=false;
  }
  let t2=true;
  for(const n of [2,3,4,5,6,7,11,16,21]){const c=new Cube(n);const sc=randomScramble(n,50);c.applyAll(sc);c.applyAll(RT.invSeq(sc));if(!c.isSolved())t2=false;}
  const sf=new Cube(3); sf.applyAll(parseSeq("U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2",3));
  const S3=RT._3x3;
  const sfOK = S3.CORNERS.every(k=>k.p.every(t=>S3.at(sf,t)===S3.centre(sf,t[0])))
            && S3.EDGES.every(e=>S3.at(sf,e.a)===S3.centre(sf,e.b[0])&&S3.at(sf,e.b)===S3.centre(sf,e.a[0]));
  P(`ENGINE  move^4=identity ${t1?'PASS':'FAIL'} | scramble+inverse ${t2?'PASS':'FAIL'} | superflip ${sfOK?'PASS':'FAIL'}`);

  const run=(name,make,solve,N)=>{
    let ok=0,len=[],why={},t0=performance.now();
    for(let i=0;i<N;i++){const p=make();let r;try{r=solve(p);}catch(e){r={ok:false,reason:'EXC '+e.message};}
      if(r.ok){ok++;len.push(r.steps.reduce((a,s)=>a+s.moves.length,0));}else why[r.reason||'verify']=(why[r.reason||'verify']||0)+1;}
    len.sort((a,b)=>a-b);
    P(`${name.padEnd(9)} ${ok}/${N} solved & verified | moves med ${len[len.length>>1]||'-'} max ${len[len.length-1]||'-'} | ${((performance.now()-t0)/N).toFixed(1)}ms each ${Object.keys(why).length?JSON.stringify(why):''}`);
  };
  run('1x1',()=>new Cube(1),c=>({ok:true,steps:[]}),5);
  run('2x2',()=>{const c=new Cube(2);c.applyAll(randomScramble(2,20));return c;},RT.solve2x2,500);
  run('3x3',()=>{const c=new Cube(3);c.applyAll(randomScramble(3,30));return c;},RT.solve3x3,1000);
  run('Pyraminx',()=>{const p=new Pyraminx();for(let k=0;k<40;k++)p.apply((Math.random()*4)|0,1+((Math.random()*2)|0),Math.random()<.25);return p;},RT.solvePyraminx,500);
  // NxN status
  const X=RT._nxn; let cOK=0;
  for(let i=0;i<4;i++){const c=new Cube(5);c.applyAll(randomScramble(5,40));const s=X.deduceScheme(c);
    try{ if(X.solveCentres(c,s,()=>{})) cOK++; }catch(e){}}
  P(`NxN     centre stage: ${cOK}/4 complete  (edge pairing not implemented -> 4x4+ solve is disabled in the app)`);
  window.__results=log.join('\n');document.getElementById('o').textContent=window.__results;
})();
