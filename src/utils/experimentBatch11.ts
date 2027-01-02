import type {Template,Graph} from "./experimentReports.ts";
import {formatNumber as f} from "./graph.ts";
const v=(label:string,min=-1e9,max=1e9,exclusiveMin=false)=>({label,min,max,exclusiveMin});
const pos=(label:string,min=1e-6,max=1e6)=>v(label,min,max);
const int=(label:string,min:number,max:number)=>({...v(label,min,max),integer:true});
const pt=(x:number,y:number)=>({x,y,dx:0,dy:0});
const graph=(title:string,xLabel:string,yLabel:string,points:Graph["points"],mode:Graph["mode"]="connect"):Graph=>({title,xLabel,yLabel,points,mode});
const bad=(issue:string)=>({metrics:[] as [string,string][],calculation:issue,result:"Not determined from the entered values.",issue});
const common={apparatus:"LabMate numerical calculator; instructor-approved programming environment for independent implementation.",precautions:"Computed values are not measured observations or evidence that external software was executed. Report numerical limitations and independently verify your implementation.",parameters:[],computed:[],derive:()=>[],minRows:1};
const sortedTimes=(r:number[][])=>r.every(([t],i)=>i===0||t>r[i-1][0]);
function response(R:number,L:number,C:number,V:number,q0:number,i0:number,t:number){
 const alpha=R/(2*L),w2=1/(L*C),delta=alpha*alpha-w2,eq=C*V,x=q0-eq;
 let y:number,dy:number;
 if(Math.abs(delta)<=1e-12*Math.max(alpha*alpha,w2)){const b=i0+alpha*x,e=Math.exp(-alpha*t);y=e*(x+b*t);dy=e*(b-alpha*(x+b*t));}
 else if(delta<0){const w=Math.sqrt(-delta),b=(i0+alpha*x)/w,cos=Math.cos(w*t),sin=Math.sin(w*t),e=Math.exp(-alpha*t);y=e*(x*cos+b*sin);dy=e*(-x*w*sin+b*w*cos-alpha*(x*cos+b*sin));}
 else {const d=Math.sqrt(delta),r2=-(alpha+d),r1=-w2/(alpha+d),a=(i0-r2*x)/(r1-r2),b=x-a;y=a*Math.exp(r1*t)+b*Math.exp(r2*t);dy=r1*a*Math.exp(r1*t)+r2*b*Math.exp(r2*t);}
 return [eq+y,dy];
}
function rlc(free:boolean):Template{
 return {...common,id:free?"PHYS5011-04":"PHYS5011-02",title:free?"Series LCR charge and current — free transient":"LCR Laplace analysis — series voltage step",
 assumption:free?"Ideal series RLC with no applied voltage after t=0, known initial capacitor charge and current; all three damping regimes.":"Ideal series RLC with a constant voltage step and zero initial energy; all three damping regimes. Other network topologies remain manual.",
 aim:free?"Calculate transient charge and current of a source-free series LCR circuit.":"Analyze the charge/current response to a voltage step using the Laplace-domain series LCR model.",
 theory:"Lq″+Rq′+q/C=V(t), i=q′. For constant V, the Laplace transform is Q(s)=[V/s+L(sq₀+i₀)+Rq₀]/(Ls²+Rs+1/C). The poles determine the damping regime.",
 formula:"Let x=q−CV, α=R/(2L), ω₀²=1/(LC). Solve x″+2αx′+ω₀²x=0 with initial x₀ and i₀ using the real roots, repeated root or damped sinusoid; recover q=x+CV and i=x′. Use SI internally.",
 algorithm:"Convert mH, µF, µC, mA and ms to SI. Classify discriminant α²−ω₀². Evaluate homogeneous solution with given initial conditions, add CV, then compute derivative for current. Output q in µC and i in mA.",
 parameters:[v("Resistance R (Ω)",0,1e6),pos("Inductance L (mH)"),pos("Capacitance C (µF)"),...(free?[v("Initial charge q₀ (µC)"),v("Initial current i₀ (mA)")]:[v("Voltage step (V)")])],
 columns:[v("Sample time (ms)",0,1e7)],
 analyze(rows,p){const [R,Lm,Cu,a,b]=p,L=Lm*1e-3,C=Cu*1e-6,V=free?0:a,q0=free?a*1e-6:0,i0=free?b*1e-3:0,alpha=R/(2*L),w2=1/(L*C),delta=alpha*alpha-w2;
 if(!sortedTimes(rows))return bad("Enter sample times in strictly increasing order.");
 const cases=rows.map(([t])=>{const [q,i]=response(R,L,C,V,q0,i0,t/1000);return [t,q*1e6,i*1000];});
 if(cases.some(r=>!r.every(Number.isFinite)))return bad("Numerical result out of range.");
 const last=cases[cases.length-1],regime=Math.abs(delta)<=1e-12*Math.max(alpha*alpha,w2)?"Critical":delta<0?"Underdamped":"Overdamped";
 return {metrics:[["Damping regime",regime],["Last charge (µC)",f(last[1])],["Last current (mA)",f(last[2])]],calculation:"Time (ms) | Charge (µC) | Current (mA)\n"+cases.map(r=>r.map(f).join(" | ")).join("\n"),result:"Last charge = "+f(last[1])+" µC; current = "+f(last[2])+" mA.",graph:graph("Series LCR charge response","Time (ms)","Charge (µC)",cases.map(r=>pt(r[0],r[1])))};}
 };
}
function eigen3(input:number[][]){
 const scale=Math.max(...input.flat().map(Math.abs));if(!scale)return {vals:[0,0,0],vectors:[[1,0,0],[0,1,0],[0,0,1]],residual:0};
 const A=input.map(r=>r.map(x=>x/scale)),U=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j):number=>i===j?1:0));
 for(let it=0;it<50;it++){let p=0,q=1;for(const [i,j] of [[0,2],[1,2]])if(Math.abs(A[i][j])>Math.abs(A[p][q])){p=i;q=j;}
 const z=A[p][q];if(Math.abs(z)<1e-14)break;
 const phi=.5*Math.atan2(2*z,A[q][q]-A[p][p]),c=Math.cos(phi),s=Math.sin(phi),app=A[p][p],aqq=A[q][q];
 for(let k=0;k<3;k++)if(k!==p&&k!==q){const x=A[k][p],y=A[k][q];A[k][p]=A[p][k]=c*x-s*y;A[k][q]=A[q][k]=s*x+c*y;}
 A[p][p]=c*c*app-2*c*s*z+s*s*aqq;A[q][q]=s*s*app+2*c*s*z+c*c*aqq;A[p][q]=A[q][p]=0;
 for(let k=0;k<3;k++){const x=U[k][p],y=U[k][q];U[k][p]=c*x-s*y;U[k][q]=s*x+c*y;}}
 const idx=[0,1,2].sort((i,j)=>A[i][i]-A[j][j]),vals=idx.map(i=>A[i][i]*scale),vectors=idx.map(i=>U.map(r=>r[i]));
 const residual=Math.max(...vectors.flatMap((u,j)=>input.map((r,k)=>Math.abs(r.reduce((a,x,i)=>a+x*u[i],0)-vals[j]*u[k])/scale)));
 return {vals,vectors,residual};
}
const dot=(a:number[],b:number[])=>a.reduce((s,x,i)=>s+x*b[i],0);
const norm=(a:number[])=>Math.hypot(...a);
function sturm(diag:number[],off:number,E:number){let p=diag[0]-E,n=0;const tiny=Math.max(1e-280,Math.abs(off)*1e-14);for(let i=0;i<diag.length;i++){if(Math.abs(p)<tiny)p=-tiny;if(p<0)n++;if(i+1<diag.length)p=diag[i+1]-E-off*off/p;}return n;}
function eigenvalue(diag:number[],off:number,index:number){let lo=Math.min(...diag)-2*Math.abs(off)-1,hi=Math.max(...diag)+2*Math.abs(off)+1;for(let i=0;i<100;i++){const mid=(lo+hi)/2;if(mid===lo||mid===hi||hi-lo<1e-10*Math.max(1,Math.abs(mid)))break;if(sturm(diag,off,mid)<=index)lo=mid;else hi=mid;}return (lo+hi)/2;}
function triSolve(diag:number[],off:number,shift:number,rhs:number[]){const n=diag.length,c=new Float64Array(n),d=new Float64Array(n);let pivot=diag[0]-shift;const floor=Math.abs(off)*1e-15;const safe=(x:number)=>Math.abs(x)<floor?(x<0?-floor:floor):x;
 pivot=safe(pivot);c[0]=off/pivot;d[0]=rhs[0]/pivot;for(let i=1;i<n;i++){pivot=safe(diag[i]-shift-off*c[i-1]);c[i]=off/pivot;d[i]=(rhs[i]-off*d[i-1])/pivot;}
 const u=Array(n).fill(0) as number[];u[n-1]=d[n-1];for(let i=n-2;i>=0;i--)u[i]=d[i]-c[i]*u[i+1];return u;}
function radial(N:number,rmax:number,mass:number,potential:(r:number)=>number,index:number){
 const h=rmax/(N+1),K=1973**2/(2*mass),off=-K/(h*h),diag=Array.from({length:N},(_,i)=>-2*off+potential((i+1)*h));
 const E=eigenvalue(diag,off,index),shift=E-Math.max(1e-7,Math.abs(E)*1e-8);let u=diag.map((_,i)=>Math.sin((i+1)*Math.PI/(N+1))+.37*Math.sin(2*(i+1)*Math.PI/(N+1)));
 for(let it=0;it<7;it++){u=triSolve(diag,off,shift,u);const n=norm(u)*Math.sqrt(h);if(!Number.isFinite(n)||n===0)return null;u=u.map(x=>x/n);}
 const imax=u.reduce((best,x,i)=>Math.abs(x)>Math.abs(u[best])?i:best,0);if(u[imax]<0)u=u.map(x=>-x);
 const residual=Math.sqrt(h)*norm(u.map((x,i)=>(diag[i]-E)*x+off*((u[i-1]??0)+(u[i+1]??0))));
 if(!Number.isFinite(E)||!Number.isFinite(residual)||residual>1e-4*Math.max(1,Math.abs(E)))return null;
 const values=[0,...u,0];const sample=(r:number)=>{const j=Math.min(N,Math.floor(r/h)),frac=r/h-j;return values[j]*(1-frac)+values[j+1]*frac;};
 return {E,h,values,residual,sample};
}
function quantum(kind:"both"|"coulomb"|"screened"|"morse"):Template{
 const both=kind==="both",morse=kind==="morse",screened=kind==="screened";
 const id=both?"PHYS6011-01":kind==="coulomb"?"PHYS6011-02":screened?"PHYS6011-03":"PHYS6011-04";
 const title=both?"Hydrogen radial s-wave — ground and first excited states":kind==="coulomb"?"Hydrogen radial Coulomb equation — ground state":screened?"Screened Coulomb potential — numerical ground state":"Hydrogen molecular vibration — Morse-like potential";
 const potentialText=morse?"V=D(exp(−2αz)−B exp(−αz)), z=(r−r₀)/r₀. B=1 reproduces the syllabus expression, B=2 is the conventional Morse form with zero at dissociation.":screened?"V=−(3.795²/r) exp(−r/a) eV, with r,a in Å.":"V=−3.795²/r eV, r in Å.";
 return {...common,id,title,assumption:"Finite radial box with u(0)=u(rmax)=0 for l=0, using syllabus constants ħc=1973 eV·Å and mass energy "+(morse?"940×10⁶ eV. Choose potential convention explicitly; the supplied syllabus omits the usual factor of 2.":"0.511×10⁶ eV.")+" Numerical accuracy depends on grid and box. "+(both?"Compute both energies and choose which radial state to plot.":"Compute the lowest eigenstate."),
 aim:"Numerically estimate "+(both?"the two lowest s-wave bound-state energies and radial wavefunctions.":"the lowest bound-state energy and normalized reduced radial wavefunction."),
 theory:"For reduced radial u=rR, −(ħc)²/(2mc²)u″+Vu=Eu. "+potentialText+" Finite differences produce a symmetric tridiagonal Hamiltonian.",
 formula:"On uniform interior grid h=rmax/(N+1), diagonal=2K/h²+V(r), off-diagonal=−K/h², K=(ħc)²/(2mc²). Obtain lowest eigenvalues using Sturm bisection and normalized eigenvectors by shifted inverse iteration. Compare N and 2N+1 grids.",
 algorithm:"Construct tridiagonal finite-difference Hamiltonian; count eigenvalues below trial energy using Sturm pivots; bisect the desired eigenvalue; inverse-iterate with a shifted tridiagonal solve. Normalize so Σu²h≈1; compare coarse and refined grid energies, and plot the refined u(r).",
 parameters:[pos("Radial box limit rmax (Å)",.2,100),int("Coarse interior grid points N",100,1500),...(both?[int("State to plot (1 ground, 2 excited)",1,2)]:screened?[pos("Screening length a (Å)",.1,100)]:morse?[pos("D (eV)",.001,100),pos("Dimensionless α",.01,10),pos("r₀ (Å)",.01,10),int("Morse convention B (1 syllabus, 2 conventional)",1,2)]:[])],
 columns:[v("Requested radial sample r (Å)",0,100)],
 analyze(rows,p){const [R,N,a,b,c,d]=p;if(rows.some(([r])=>r>R))return bad("Requested radial samples must lie inside the finite box.");
 if(morse&&R<=c)return bad("Radial box must extend beyond r₀.");
 const mass=morse?940e6:511e3,V=morse?(r:number)=>{const z=(r-c)/c;return a*(Math.exp(-2*b*z)-d*Math.exp(-b*z));}:screened?(r:number)=>-(3.795**2)/r*Math.exp(-r/a):(r:number)=>-(3.795**2)/r;
 const coarse=radial(N,R,mass,V,0),fine=radial(2*N+1,R,mass,V,0);if(!coarse||!fine||fine.E>=0)return bad("No reliable negative-energy ground state found in this box. Check potential, grid and box.");
 const excitedCoarse=both?radial(N,R,mass,V,1):null,excited=both?radial(2*N+1,R,mass,V,1):null;
 if(both&&(!excitedCoarse||!excited||excited.E>=0))return bad("Second bound state not reliably resolved; increase box or refine the grid.");
 const selected=both&&a===2?excited!:fine,change=Math.abs(fine.E-coarse.E),metrics:[string,string][]=[["Ground energy (eV)",f(fine.E)],["Ground grid-refinement change (eV)",f(change)],["Ground residual norm (eV)",f(fine.residual)]];
 if(both&&excited&&excitedCoarse)metrics.push(["First excited energy (eV)",f(excited.E)],["Excited grid-refinement change (eV)",f(Math.abs(excited.E-excitedCoarse.E))],["Excited residual norm (eV)",f(excited.residual)]);
 if(morse)metrics.push(["Ground energy (MeV)",f(fine.E/1e6)],["Potential convention B",String(d)]);
 const samples=rows.map(([r])=>[r,fine.sample(r),...(excited?[excited.sample(r)]:[])]),stride=Math.max(1,Math.ceil(selected.values.length/400)),pts=selected.values.flatMap((y,i)=>i%stride===0||i===selected.values.length-1?[pt(i*selected.h,y)]:[]);
 return {metrics,calculation:"Ground coarse/refined energy (eV): "+f(coarse.E)+" / "+f(fine.E)+". "+(excited&&excitedCoarse?"Excited coarse/refined energy (eV): "+f(excitedCoarse.E)+" / "+f(excited.E)+". ":"")+"Fixed-box refinement change is not a complete error bound; vary box size independently before claiming three significant digits.\nRequested r | ground u"+(excited?" | excited u":"")+"\n"+samples.map(r=>r.map(f).join(" | ")).join("\n"),result:"Numerical ground energy = "+f(fine.E)+" eV"+(excited?"; first excited energy = "+f(excited.E)+" eV":"")+". Reduced radial wavefunction is plotted for "+(both&&a===2?"the first excited":"the ground")+" state.",graph:graph("Normalized reduced radial wavefunction","Radius (Å)","u(r) (Å⁻¹/²)",pts)};}
 };
}
export const batch11Templates:Template[]=[
 rlc(false),rlc(true),
 {
 ...common,id:"PHYS5011-08",title:"Inertia tensor diagonalisation — 3 × 3 symmetric tensor",assumption:"Enter the actual symmetric inertia tensor entries about the same origin in kg·m², not the unsigned products of inertia. Degenerate eigenspaces do not have unique principal axes.",
 aim:"Find principal moments and corresponding orthonormal axes by numerical diagonalisation.",theory:"A real symmetric inertia tensor has real eigenvalues and orthogonal eigenvectors. Physical principal moments are nonnegative and obey the triangle inequality.",formula:"Use Jacobi rotations to suppress off-diagonal elements; the eigenvectors are accumulated orthogonal rotations. Check residual ||Iu−λu|| relative to input scale.",
 algorithm:"Build symmetric 3×3 tensor, normalize by max entry, repeatedly apply Jacobi rotations to the largest off-diagonal element; accumulate eigenvectors, sort eigenpairs, verify residual and physical principal moments.",
 columns:["Ixx","Iyy","Izz","Ixy","Ixz","Iyz"].map(l=>v(l+" (kg·m²)")),
 analyze(rows){const cases=rows.map(([a,b,c,d,e,g])=>eigen3([[a,d,e],[d,b,g],[e,g,c]]));if(cases.some(r=>{const [a,b,c]=r.vals,t=1e-10*Math.max(1e-30,...r.vals.map(Math.abs));return a< -t||c>a+b+t||r.residual>1e-9;}))return bad("Tensor is not a physically consistent inertia tensor or numerical diagonalisation failed.");
 const last=cases[cases.length-1];return {metrics:last.vals.map((x,i)=>["Last principal moment "+(i+1)+" (kg·m²)",f(x)] as [string,string]).concat([["Relative eigenpair residual",f(last.residual)]]),calculation:cases.map((r,i)=>"Trial "+(i+1)+":\n"+r.vals.map((x,j)=>f(x)+" : axis ("+r.vectors[j].map(f).join(", ")+")").join("\n")).join("\n\n"),result:"Last principal moments: "+last.vals.map(f).join(", ")+" kg·m². Axes listed in calculation."};}
 },
 {
 ...common,id:"PHYS5011-09",title:"Position–momentum commutator — finite-grid demonstration",assumption:"Dimensionless units with ħ=1. Use centered differences on a finite uniform grid, zero ghost values and a sampled Gaussian test wavefunction. Finite matrices cannot exactly realize the canonical commutator globally.",
 aim:"Calculate the action of the discrete position–momentum commutator and compare with iψ.",theory:"X=diag(x), P=−iD with D the central-difference derivative. [X,P] has imaginary nearest-neighbor entries i/2; its trace vanishes, unlike i times the identity.",formula:"[X,P]ψ at interior node j = i(ψⱼ₋₁+ψⱼ₊₁)/2. Compare relative L² residual with iψ, using zero ghost values.",
 algorithm:"Sample ψ=exp(−x²/(2σ²)) on N interior points. Apply nearest-neighbor commutator, calculate relative Euclidean norm of difference from ψ. Repeat for grid sizes.",
 parameters:[pos("Half-width of grid",.1,100),pos("Gaussian width σ",.01,100)],columns:[int("Interior grid size N",3,2000)],
 analyze(rows,[L,sigma]){const data=rows.map(([N])=>{const h=2*L/(N+1),psi=Array.from({length:N},(_,i)=>Math.exp(-(((-L+(i+1)*h)/sigma)**2)/2)),err=psi.map((x,j)=>((psi[j-1]??0)+(psi[j+1]??0))/2-x);return [N,norm(err)/norm(psi)];});if(data.some(r=>!Number.isFinite(r[1])))return bad("Wavefunction is numerically unresolved on the selected grid.");
 const last=data[data.length-1];return {metrics:[["Last relative commutator residual",f(last[1])],["Finite matrix commutator trace","0"]],calculation:"N | relative residual\n"+data.map(r=>r.map(f).join(" | ")).join("\n"),result:"Finite-grid commutator approaches iψ on a resolved smooth interior state, not an exact finite-dimensional identity. Last residual = "+f(last[1])+".",graph:graph("Commutator convergence","Interior grid points","Relative residual",data.map(r=>pt(r[0],r[1])),"scatter")};}
 },
 {
 ...common,id:"PHYS5011-10",title:"Variational ground state — hydrogenic exponential trial",assumption:"One-electron Coulomb Hamiltonian in atomic units and normalized exponential 1s trial family. This is a specified variational example, not an arbitrary-potential solver.",
 aim:"Estimate ground-state energy and trial radial wavefunction by minimizing energy over entered exponents.",
 theory:"Normalized trial ψ=(a³/π)½exp(−ar) gives kinetic a²/2 and potential −Za, so E(a)=a²/2−Za Hartree.",
 formula:"Evaluate E for each trial a>0, choose the lowest sampled energy. Within this trial family analytic optimum is a=Z, E=−Z²/2. Reduced radial u=2a³/² r exp(−ar).",
 algorithm:"Evaluate trial energy for each entered exponent, retain smallest sampled energy and reconstruct normalized reduced radial wavefunction. Compare to analytic minimum of trial family.",
 parameters:[pos("Nuclear charge Z",.01,100)],columns:[pos("Trial exponent a (bohr⁻¹)",.001,500)],minRows:2,
 analyze(rows,[Z]){const cases=rows.map(([a])=>[a,a*a/2-Z*a]),best=cases.reduce((a,b)=>b[1]<a[1]?b:a),[a,E]=best,pts=Array.from({length:161},(_,i)=>{const r=i*8/(160*a);return pt(r,2*a**1.5*r*Math.exp(-a*r));});return {metrics:[["Best sampled exponent (bohr⁻¹)",f(a)],["Best sampled energy (Hartree)",f(E)],["Analytic trial minimum (Hartree)",f(-Z*Z/2)]],calculation:"Exponent | Energy (Hartree)\n"+cases.map(r=>r.map(f).join(" | ")).join("\n")+"\nWavefunction uses best sampled exponent.",result:"Best sampled variational energy = "+f(E)+" Hartree; analytic trial minimum = "+f(-Z*Z/2)+" Hartree.",graph:graph("Best sampled reduced radial trial function","Radius (bohr)","u(r)",pts)};}
 },
 {
 ...common,id:"PHYS5011-11",title:"Geodesics — Euclidean plane and sphere",assumption:"Mode 0: planar Cartesian endpoints; mode 1: spherical latitude/longitude in degrees, with known positive sphere radius. Reports shortest paths; antipodal sphere endpoints have nonunique geodesics.",
 aim:"Compute shortest geodesic distances in the Euclidean plane and on a sphere.",theory:"In the plane straight lines minimize distance. On a sphere shortest paths are great-circle arcs; central angle θ=atan2(|u×v|,u·v) for unit endpoints.",formula:"Plane distance=hypot(dx,dy); sphere distance=Rθ. Plot last planar segment or projected spherical great-circle arc.",
 algorithm:"Convert spherical lat/long to unit Cartesian vectors; compute central angle via dot and cross products; great-circle interpolate using sin weights, project to equatorial x-y plane. For planar case linearly interpolate endpoints.",
 parameters:[int("Geometry (0 plane, 1 sphere)",0,1),pos("Sphere radius (use 1 for plane)",.0001,1e6)],columns:[v("Start x or latitude"),v("Start y or longitude"),v("End x or latitude"),v("End y or longitude")],
 analyze(rows,[mode,R]){const cases:{distance:number;points:Graph["points"]}[]=[];for(const [a,b,c,d] of rows){if(!mode){cases.push({distance:Math.hypot(c-a,d-b),points:[pt(a,b),pt(c,d)]});continue;}if(Math.abs(a)>90||Math.abs(c)>90||Math.abs(b)>180||Math.abs(d)>180)return bad("Sphere coordinates require latitude ±90° and longitude ±180°.");
 const vec=(la:number,lo:number)=>{la*=Math.PI/180;lo*=Math.PI/180;return [Math.cos(la)*Math.cos(lo),Math.cos(la)*Math.sin(lo),Math.sin(la)];},u=vec(a,b),w=vec(c,d),cross=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],theta=Math.atan2(norm(cross),dot(u,w));if(Math.PI-theta<1e-10)return bad("Antipodal endpoints have no unique shortest great-circle arc.");
 const points=Array.from({length:101},(_,i)=>{const t=i/100,h=theta<1e-10?1-t:Math.sin((1-t)*theta)/Math.sin(theta),k=theta<1e-10?t:Math.sin(t*theta)/Math.sin(theta);return pt(R*(h*u[0]+k*w[0]),R*(h*u[1]+k*w[1]));});cases.push({distance:R*theta,points});}
 const last=cases[cases.length-1];return {metrics:[["Last geodesic distance",f(last.distance)]],calculation:cases.map((r,i)=>"Case "+(i+1)+": "+f(r.distance)).join("\n")+(mode?"\nGraph is equatorial projection, not arc length in the projection.":""),result:"Last shortest geodesic distance = "+f(last.distance)+" in the entered length unit.",graph:graph(mode?"Great-circle arc (equatorial projection)":"Euclidean straight segment","x","y",last.points)};}
 },
 quantum("both"),quantum("coulomb"),quantum("screened"),quantum("morse")
];
