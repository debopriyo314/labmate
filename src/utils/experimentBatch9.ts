import type {Template,Graph} from "./experimentReports.ts";
import {linearFit,formatNumber as f} from "./graph.ts";
const v=(label:string,min=-1e9,max=1e9,exclusiveMin=false)=>({label,min,max,exclusiveMin});
const pos=(label:string,max=1e9)=>v(label,0,max,true);
const int=(label:string,min:number,max:number)=>({...v(label,min,max),integer:true});
const bit=(label:string)=>int(label,0,1);
const mean=(x:number[])=>x.reduce((s,n)=>s+n,0)/x.length;
const pt=(x:number,y:number)=>({x,y,dx:0,dy:0});
const plot=(title:string,xLabel:string,yLabel:string,points:Graph["points"],mode:Graph["mode"]="fit"):Graph=>({title,xLabel,yLabel,points,mode});
const invalid=(issue:string,graph?:Graph)=>({metrics:[] as [string,string][],calculation:issue,result:"Not determined from the entered observations.",issue,graph});
const shared={apparatus:"Recorded observations and calibration information from the instructor-supervised laboratory.",precautions:"Use actual recorded observations, consistent units and instructor-approved methods. The models do not establish full measurement uncertainty or provide apparatus operation instructions.",parameters:[],computed:[],derive:()=>[],minRows:1};
const fitLine=(fit:NonNullable<ReturnType<typeof linearFit>>)=>"Slope = "+f(fit.slope)+"; intercept = "+f(fit.intercept)+"; R² = "+(fit.r2===null?"undefined":f(fit.r2))+".";
const distinct=(p:Graph["points"])=>new Set(p.map(r=>r.x)).size;
const comparison=(n:number,total:number)=>[["Matching observed fields",n+" / "+total],["Agreement",f(100*n/total)+"%"]] as [string,string][];
export const batch9Templates:Template[]=[
{
 ...shared,id:"PHYS2011-06",title:"Elastic constants — calibrated extension and torsion",
 assumption:"Use paired recorded axial force/extension and torque/twist observations on the same circular wire, with known gauge length and diameter. The model covers isotropic linear elasticity; this is not an apparatus-specific calibration for every Searle arrangement.",
 aim:"Estimate Young’s modulus, shear modulus and Poisson ratio of a wire using calibrated elastic response.",
 theory:"F=YAΔL/L and torque=GJθ/L; A=πd²/4, J=πd⁴/32 for a circular wire. For an isotropic material ν=Y/(2G)−1.",
 formula:"Fit extension (mm) versus force (N) and twist (rad) versus torque (N·m). Y = L/(A × axial slope in m/N); G=L/(J × torsional slope). Convert dimensions to metres.",
 parameters:[pos("Wire gauge length (cm)",1e5),pos("Wire diameter (mm)",1e3)],
 columns:[v("Recorded axial force (N)",0,1e6),v("Recorded extension (mm)",0,1e6),v("Calibrated torque (N·m)",0,1e6),v("Recorded twist (rad)",0,1e6)],minRows:3,
 analyze(rows,[length,dia]){const L=length/100,d=dia/1000,area=Math.PI*d*d/4,J=Math.PI*d**4/32;
 const ap=rows.map(([F,x])=>pt(F,x)),tp=rows.map(([, ,T,theta])=>pt(T,theta)),g=plot("Axial elastic response","Force (N)","Extension (mm)",ap),a=linearFit(ap),t=linearFit(tp);
 if(distinct(ap)<3||distinct(tp)<3||!a||!t||a.slope<=0||t.slope<=0)return invalid("Three distinct force and torque values and positive slopes are required.",g);
 const Y=L/(area*a.slope*1e-3),G=L/(J*t.slope),nu=Y/(2*G)-1;if(![Y,G,nu].every(Number.isFinite)||nu<=-1||nu>=.5)return invalid("Calculated Poisson ratio is outside the stable isotropic elastic range; check the data or material model.",g);
 return {metrics:[["Young’s modulus (Pa)",f(Y)],["Shear modulus (Pa)",f(G)],["Poisson ratio",f(nu)]],calculation:"Axial fit: "+fitLine(a)+"\nTorsion fit: "+fitLine(t)+"\nY = "+f(Y)+" Pa; G = "+f(G)+" Pa; ν = "+f(nu)+". Graph shows axial response.",result:"Estimated Y = "+f(Y)+" Pa; G = "+f(G)+" Pa; ν = "+f(nu)+".",graph:g};}
},
{
 ...shared,id:"PHYS3011-08",title:"Ballistic galvanometer — calibrated solenoid flux linkage",
 assumption:"Use calibrated changes in total flux linkage of the pickup circuit, known total circuit resistance and corrected loss-free first-throw deflections. Do not enter flux per turn without converting it to total linkage.",
 aim:"Determine the ballistic galvanometer charge constant and charge sensitivity from calibrated solenoid data.",
 theory:"Faraday’s law integrated over a complete transient gives charge magnitude Q=|ΔΛ|/R for a constant-resistance closed circuit whose initial and final induced currents vanish.",
 formula:"With flux linkage in µWb-turn and R in Ω, charge Q in µC = |ΔΛ|/R. Fit Q versus corrected deflection; slope is charge constant, reciprocal is sensitivity.",
 parameters:[pos("Calibrated total circuit resistance (Ω)")],
 columns:[pos("Calibrated flux-linkage change (µWb-turn)"),pos("Corrected first throw (divisions)")],minRows:3,
 analyze(rows,[R]){const pts=rows.map(([phi,d])=>pt(d,phi/R)),g=plot("Solenoid ballistic calibration","Corrected first throw (divisions)","Charge (µC)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0)return invalid("Use three distinct corrected deflections and a positive slope.",g);
 return {metrics:[["Charge constant (µC/division)",f(fit.slope)],["Charge sensitivity (division/µC)",f(1/fit.slope)]],calculation:fitLine(fit)+"\nQ = ΔΛ/R; charge constant = "+f(fit.slope)+" µC/division.",result:"Estimated galvanometer charge constant = "+f(fit.slope)+" µC/division.",graph:g};}
},
{
 ...shared,id:"PHYS3012-02",title:"Sonometer — recorded resonance and AC frequency",
 assumption:"Analyze recorded resonant fundamental lengths and tensions with calibrated linear mass density. An instructor-supplied excitation factor specifies vibration frequency divided by supply frequency (1 or 2). No mains connection, setup or operation instructions are provided.",
 aim:"Estimate AC frequency using recorded sonometer resonance data and the known excitation factor.",
 theory:"The fundamental frequency of a uniform tensioned wire is fwire=(1/2L)√(T/μ). Depending on the approved excitation arrangement, fwire can equal the supply frequency or twice it.",
 formula:"fAC = √(T/μ)/(2L k), where L is in m, μ in kg/m and k is the independently identified excitation factor.",
 parameters:[pos("Calibrated linear mass density (g/m)"),int("Instructor-supplied excitation factor k (1 or 2)",1,2)],
 columns:[pos("Recorded fundamental resonance length (cm)"),pos("Calibrated tension (N)")],
 analyze(rows,[mu,k]){const freq=rows.map(([L,T])=>Math.sqrt(T/(mu/1000))/(2*(L/100)*k)),m=mean(freq);return {metrics:[["Mean estimated AC frequency (Hz)",f(m)],["Trials",String(freq.length)]],calculation:"Individual estimates (Hz): "+freq.map(f).join(", ")+".\nMean = "+f(m)+" Hz.",result:"Estimated AC frequency = "+f(m)+" Hz for excitation factor "+k+"."};}
},
{
 ...shared,id:"PHYS5012-06",title:"Millikan oil drop — recorded static equilibrium",
 assumption:"Use instructor-supplied calibrated droplet radius, density contrast, local g, effective field magnitude and independently assigned positive integer charge multiples. This covers the static force-balance data model, not droplet tracking, charging or apparatus operation.",
 aim:"Estimate elementary charge from recorded calibrated static-equilibrium observations.",
 theory:"For a suspended spherical droplet, electrical force magnitude |q|E balances effective weight (4πr³/3)Δρg. If |q|=ne, then e=|q|/n.",
 formula:"Convert r from µm to m and E from kV/m to V/m. Compute |q|=(4πr³/3)Δρg/E, then e=|q|/n. Report individual estimates and their mean.",
 parameters:[pos("Calibrated oil–air density contrast (kg/m³)",1e5),pos("Local g (m/s²)",100)],
 columns:[pos("Calibrated droplet radius (µm)",1e4),pos("Recorded effective field magnitude (kV/m)",1e6),int("Independently assigned charge multiple n",1,10000)],
 analyze(rows,[rho,g]){const charge=rows.map(([r,E,n])=>4*Math.PI*(r*1e-6)**3*rho*g/(3*E*1000*n)),e=mean(charge);return {metrics:[["Estimated elementary charge (C)",f(e)],["Percentage deviation from SI value",f(100*Math.abs(e/1.602176634e-19-1))+"%"]],calculation:"Individual e estimates (C): "+charge.map(f).join(", ")+". Mean = "+f(e)+" C. Charge multiples are supplied, not discovered by the calculation.",result:"Mean estimated elementary charge = "+f(e)+" C under the static-equilibrium model."};}
},
{
 ...shared,id:"PHYS6012-02",title:"Elliptical polarization — calibrated Babinet retardation",
 assumption:"Use independently calibrated net phase retardation and orthogonal field-amplitude ratio for a fully polarized monochromatic beam. Do not use raw compensator scale readings without calibration.",
 aim:"Calculate polarization ellipse axial ratio and orientation from calibrated amplitude and phase data.",
 theory:"For Ex=A cosωt and Ey=B cos(ωt+δ), squared semiaxes are eigenvalues of [[A²,AB cosδ],[AB cosδ,B²]].",
 formula:"Normalize A=1, B/A=r. λ±=(1+r² ± hypot(1−r²,2r cosδ))/2. Minor/major ratio = |r sinδ|/λ+. Orientation ψ=½ atan2(2r cosδ,1−r²).",
 columns:[pos("Calibrated B/A field amplitude ratio",1e6),v("Calibrated net phase retardation (°)",-360,360)],
 analyze(rows){const values=rows.map(([r,d])=>{const a=d*Math.PI/180,lp=(1+r*r+Math.hypot(1-r*r,2*r*Math.cos(a)))/2,ratio=Math.min(1,Math.abs(r*Math.sin(a))/lp),angle=ratio>1-1e-10?"undefined (circular)":f(.5*Math.atan2(2*r*Math.cos(a),1-r*r)*180/Math.PI)+"°";return {ratio,angle};}),last=values[values.length-1];
 return {metrics:[["Last minor/major axis ratio",f(last.ratio)],["Last major-axis orientation",last.angle]],calculation:values.map((x,i)=>"Trial "+(i+1)+": minor/major = "+f(x.ratio)+"; orientation = "+x.angle).join("\n"),result:"Last ellipse axial ratio = "+f(last.ratio)+"; major-axis orientation = "+last.angle+". Handedness not inferred."};}
},
{
 ...shared,id:"PHYS6012-03",title:"Double refraction — uniaxial crystal classification",
 assumption:"Enter independently obtained paired principal ordinary and extraordinary refractive indices at a fixed wavelength, plus an instructor-estimated absolute bound on the difference. Nonprincipal extraordinary indices cannot establish crystal type.",
 aim:"Determine signed birefringence and classify uniaxial crystal type when the sign is resolved.",
 theory:"A uniaxial crystal is optically positive when principal ne > no and negative when ne < no. If the difference is not resolved within uncertainty, classification is inconclusive.",
 formula:"Δn = ne−no; average paired differences. Classify positive if mean Δn exceeds the supplied bound, negative if below its negative, otherwise inconclusive.",
 parameters:[v("Absolute uncertainty bound for mean Δn",0,10)],
 columns:[v("Principal ordinary refractive index",1,10),v("Principal extraordinary refractive index",1,10)],
 analyze(rows,[u]){const no=mean(rows.map(r=>r[0])),ne=mean(rows.map(r=>r[1])),d=mean(rows.map(([a,b])=>b-a)),type=d>u?"Positive uniaxial":d< -u?"Negative uniaxial":"Inconclusive within supplied bound";
 return {metrics:[["Mean ordinary index",f(no)],["Mean extraordinary index",f(ne)],["Mean signed birefringence",f(d)],["Crystal classification",type]],calculation:"Mean Δn = "+f(d)+"; supplied uncertainty bound = "+f(u)+".",result:type+"; mean Δn = "+f(d)+"."};}
},
{
 ...shared,id:"PHYS6013-05",title:"SR, D, JK and T flip-flops — recorded state transitions",
 assumption:"Select one circuit per report: active-low NAND SR latch (0), D (1), JK (2), T (3) flip-flop. Enter prior Q, actual inputs and observed next Q for all valid combinations; D/T use second input 0. For SR, simultaneous active-low inputs (both 0) are excluded.",
 aim:"Check observed state transitions against selected ideal sequential logic.",
 theory:"Active-low SR: 01 sets, 10 resets, 11 holds. D: Qnext=D. JK: 00 hold, 01 reset, 10 set, 11 toggle. T: 0 hold, 1 toggle.",
 formula:"For each valid state/input combination compute ideal next Q, then compare observed next Q. The analysis does not infer clock-edge or timing behavior.",
 parameters:[int("Circuit code: 0 SR, 1 D, 2 JK, 3 T",0,3)],
 columns:[bit("Prior Q"),bit("Input 1"),bit("Input 2 (0 for D/T)"),bit("Observed next Q")],minRows:4,
 analyze(rows,[k]){const keys=[0,1].flatMap(q=>[0,1].flatMap(a=>[0,1].filter(b=>k===0?a+b>0:k===1||k===3?b===0:true).map(b=>""+q+a+b)));
 if(rows.length!==keys.length||new Set(rows.map(r=>r.slice(0,3).join(""))).size!==keys.length||rows.some(r=>!keys.includes(r.slice(0,3).join(""))))return invalid("Enter each valid selected circuit state/input combination exactly once.");
 const predicted=rows.map(([q,a,b])=>k===0?(a===0?1:b===0?0:q):k===1?a:k===2?(a===0?(b===0?q:0):b===0?1:1-q):q^a),n=rows.filter((r,i)=>r[3]===predicted[i]).length;
 return {metrics:comparison(n,rows.length),calculation:rows.map((r,i)=>r.slice(0,3).join("")+": observed "+r[3]+", expected "+predicted[i]).join("\n"),result:n+" of "+rows.length+" recorded transitions agree."};}
},
{
 ...shared,id:"PHYS6013-06",title:"Master-slave JK — recorded toggle counts",
 assumption:"Analyze previously recorded trials with stable J=K=1, one complete clock event and initial Q for each circuit (same initial Q). Enter observed final master-slave Q and actual toggle counts for both circuits. Repeated level-sensitive toggles are evidence of race-around only in the stated condition.",
 aim:"Compare observed master-slave and level-sensitive JK toggling under the recorded condition.",
 theory:"For J=K=1, an ideal master-slave JK changes state once per complete clock event. A level-sensitive feedback circuit may toggle more than once during an active clock interval.",
 formula:"Expected master-slave next Q = 1−Qinitial, expected toggle count = 1. Count trials with observed level-sensitive toggle count > 1; this is observed evidence, not a timing prediction.",
 columns:[bit("Initial Q (both circuits)"),bit("Observed master-slave final Q"),int("Observed master-slave toggle count",0,10000),int("Observed level-sensitive toggle count",0,10000)],minRows:2,
 analyze(rows){const n=rows.filter(([q,y,t])=>y===1-q&&t===1).length,race=rows.filter(r=>r[3]>1).length,consistent=rows.every(([q,y,t])=>y===(q^(t%2)));
 if(!consistent)return invalid("Master-slave final Q is inconsistent with its recorded toggle-count parity.");
 return {metrics:[["Ideal master-slave trials",n+" / "+rows.length],["Level-sensitive multiple-toggle trials",race+" / "+rows.length]],calculation:rows.map(([q,y,t,l])=>"Initial "+q+": master-slave final "+y+", toggles "+t+"; level-sensitive toggles "+l+".").join("\n"),result:n+" trials matched single-toggle master-slave behavior; "+race+" recorded level-sensitive trials showed multiple toggles."};}
},
{
 ...shared,id:"PHYS6013-07",title:"Four-bit SISO/PIPO shift registers — recorded word transitions",
 assumption:"Choose 0 for right-shifting SISO with input at MSB and serial output from old LSB, or 1 for PIPO parallel load. Enter observed final word and serial output; for PIPO enter -1 for not applicable. Decimal words represent unsigned four-bit patterns.",
 aim:"Verify recorded state and output transitions of a selected four-bit register.",
 theory:"Right-shifting SISO shifts the old word right and inserts serial input into bit 3; the old bit 0 is shifted out. PIPO loads the parallel input word on the active event.",
 formula:"SISO expected final word = floor(initial/2)+8×input bit, serial output = initial mod 2. PIPO expected final word = input word.",
 parameters:[bit("Register mode (0 SISO, 1 PIPO)")],
 columns:[int("Initial word (0–15)",0,15),int("Input bit or parallel word (0–15)",0,15),int("Observed final word (0–15)",0,15),int("Observed shifted-out bit (-1 for PIPO)",-1,1)],minRows:2,
 analyze(rows,[k]){if(rows.some(([,x,,b])=>k===0?(x>1||b<0):b!==-1))return invalid("SISO needs a binary input and shifted-out bit; PIPO requires -1 for the unused serial output.");
 const exp=rows.map(([q,x])=>k===0?[Math.floor(q/2)+8*x,q%2]:[x,-1]),n=rows.reduce((s,r,i)=>s+Number(r[2]===exp[i][0])+(k===0?Number(r[3]===exp[i][1]):0),0),total=rows.length*(k===0?2:1);
 return {metrics:comparison(n,total),calculation:rows.map((r,i)=>"Trial "+(i+1)+": observed "+r[2]+(k===0?"/"+r[3]:"")+"; expected "+exp[i][0]+(k===0?"/"+exp[i][1]:"")).join("\n"),result:n+" of "+total+" recorded register output fields agree."};}
},
{
 ...shared,id:"PHYS6013-08",title:"Four-bit synchronous and asynchronous up-counters",
 assumption:"Use paired recorded stable output words after one count event from identical initial words in both counter types. Up-counting modulo 16 is assumed; this is not a timing or propagation-delay test.",
 aim:"Compare stable observed count transitions for synchronous and asynchronous counters.",
 theory:"Both ideal four-bit binary up-counters increment modulo 16. Ripple and synchronous implementations differ in transition timing but share the same settled count sequence.",
 formula:"Expected next word = (initial word + 1) mod 16. Compare each observed settled word; sampled cases do not verify transient timing.",
 columns:[int("Initial word (0–15)",0,15),int("Observed synchronous next word",0,15),int("Observed asynchronous next word",0,15)],
 computed:["Expected settled next word"],derive:([q])=>[(q+1)%16],minRows:2,
 analyze(rows){if(new Set(rows.map(r=>r[0])).size!==rows.length)return invalid("Use distinct initial-word cases.");const n=rows.reduce((s,r)=>s+Number(r[1]===r[3])+Number(r[2]===r[3]),0);
 return {metrics:comparison(n,rows.length*2),calculation:rows.map(([q,s,a,e])=>q+": synchronous "+s+", asynchronous "+a+", expected "+e).join("\n"),result:n+" of "+rows.length*2+" stable observed outputs agree. Propagation delay is not measured by this report."};}
}
];
