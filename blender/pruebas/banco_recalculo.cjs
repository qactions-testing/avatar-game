// Peor caso: 1024 deformaciones activas (3,7 M deltas) + 10 prendas de 8000 vertices.
const {chromium}=require('playwright');(async()=>{
const b=await chromium.launch(); const p=await b.newPage(); const c=await p.context().newCDPSession(p);
for(const freno of [1,6]){ await c.send('Emulation.setCPUThrottlingRate',{rate:freno});
 console.log('CPU /'+freno, await p.evaluate(()=>{
  const V=19158,pos=new Float32Array(V*3);
  const mk=n=>{const i=new Uint16Array(n),d=new Int16Array(n*3);for(let k=0;k<n;k++){i[k]=Math.random()*V;d[k*3]=k%99}return{i,d}};
  const todo=mk(3703929),uno=mk(14800); const G=80000,t=new Uint16Array(G*3).map(()=>Math.random()*V),w=new Float32Array(G*3).fill(.33),o=new Float32Array(G*3),out=new Float32Array(G*3);
  const ap=({i,d})=>{for(let k=0,j=0;k<i.length;k++,j+=3){const v=i[k]*3;pos[v]+=d[j]*1e-5;pos[v+1]+=d[j+1]*1e-5;pos[v+2]+=d[j+2]*1e-5}};
  const ro=()=>{for(let g=0;g<G;g++){const a=g*3,x=t[a]*3,y=t[a+1]*3,z=t[a+2]*3;for(let q=0;q<3;q++)out[a+q]=pos[x+q]*w[a]+pos[y+q]*w[a+1]+pos[z+q]*w[a+2]+o[a+q]}};
  const m=f=>{f();const r=[];for(let k=0;k<9;k++){const s=performance.now();f();r.push(performance.now()-s)}return +r.sort((a,b)=>a-b)[4].toFixed(2)};
  return {todas_ms:m(()=>ap(todo)),un_deslizador_grande_ms:m(()=>ap(uno)),diez_prendas_ms:m(ro)}}));}
await b.close();
})();
