import {formatNumber as f,linearFit} from "./graph.ts";
import type {Template,Graph} from "./experimentReports.ts";
const v=(label:string,min=-1e9,max=1e9,exclusiveMin=false)=>({label,min,max,exclusiveMin});
const pos=(label:string,max=1e9)=>v(label,0,max,true);
const int=(label:string,min:number,max:number)=>({label,min,max,integer:true});
const pt=(x:number,y:number)=>({x,y,dx:0,dy:0});
const plot=(title:string,xLabel:string,yLabel:string,points:Graph["points"],mode:Graph["mode"]="fit"):Graph=>({title,xLabel,yLabel,points,mode});
const mean=(xs:number[])=>xs.reduce((s,x)=>s+x,0)/xs.length;
const bad=(issue:string,graph?:Graph)=>({metrics:[] as [string,string][],calculation:issue,result:"Not determined from the entered values.",issue,graph});
const fitText=(fit:NonNullable<ReturnType<typeof linearFit>>)=>"Slope = "+f(fit.slope)+"; intercept = "+f(fit.intercept)+"; R² = "+(fit.r2===null?"undefined":f(fit.r2))+".";
const distinct=(p:Graph["points"])=>new Set(p.map(x=>x.x)).size;
const observed={apparatus:"Recorded calibrated observations from the instructor-supervised laboratory.",precautions:"Use actual balance/calibration readings, consistent units and the instructor-approved method. These calculations do not provide apparatus operation instructions or full uncertainty estimates.",parameters:[],computed:[],derive:()=>[],minRows:1};
const computed={apparatus:"LabMate calculator; instructor-approved numerical software for independent implementation.",precautions:"These are computed values, not observations or proof that external software was executed. Add your own implementation and check numerical accuracy.",parameters:[],computed:[],derive:()=>[],minRows:1};
export const batch10Templates:Template[]=[
{
 ...observed,id:"PHYS3011-02",title:"Anderson bridge — calibrated balance equation",
 assumption:"Use the balance equation and resistor naming from the IIT Kharagpur Virtual Labs Anderson bridge theory (asnm-iitkgp.vlabs.ac.in/exp/anderson-bridge/theory.html). Confirm your instructor's resistor labels correspond exactly; this is analysis of already recorded balance values.",
 aim:"Calculate unknown self-inductance from a standard capacitor and recorded balanced resistance values.",
 theory:"At the ideal Anderson bridge balance, the inductive component can be expressed in terms of the known capacitor and resistances.",
 formula:"L=C(R₃/R₄)[r(R₄+R₂)+R₂R₄]. For C in µF and resistances in Ω, L in mH is the numerical product divided by 1000.",
 columns:[pos("Calibrated C (µF)"),pos("Balance R₂ (Ω)"),pos("Balance R₃ (Ω)"),pos("Balance R₄ (Ω)"),v("Auxiliary balance r (Ω)",0,1e9)],
 computed:["Self-inductance (mH)"],derive:([C,R2,R3,R4,r])=>[C/1000*(R3/R4)*(r*(R4+R2)+R2*R4)],
 analyze(rows){const L=mean(rows.map(r=>r[5]));return {metrics:[["Mean self-inductance (mH)",f(L)],["Trials",String(rows.length)]],calculation:"Individual L (mH): "+rows.map(r=>f(r[5])).join(", ")+". Mean = "+f(L)+".",result:"Estimated mean self-inductance = "+f(L)+" mH."};}
},
{
 ...observed,id:"PHYS3011-05",title:"Ballistic galvanometer — charge sensitivity and damping interval",
 assumption:"Use known transferred charge and corrected first throws. Independently enter the instructor-classified total-resistance endpoints of a critical damping bracket: lower resistance overdamped, higher resistance underdamped, for the same galvanometer. Do not infer critical damping from first throws alone.",
 aim:"Estimate charge sensitivity and report an experimentally bracketed critical damping resistance.",
 theory:"In the ballistic linear range corrected deflection is proportional to transferred charge. For a fixed electromagnetic galvanometer circuit the electrical damping decreases as total resistance increases; a bracket bounds the onset of oscillation.",
 formula:"Fit corrected deflection versus charge in µC; slope gives divisions/µC. Report critical resistance interval [Rlow,Rhigh] and midpoint as an approximate estimate, not exact critical resistance.",
 parameters:[pos("Recorded overdamped total resistance (Ω)"),pos("Recorded underdamped total resistance (Ω)")],
 columns:[pos("Known transferred charge (µC)"),pos("Corrected first throw (divisions)")],minRows:3,
 analyze(rows,[lo,hi]){const pts=rows.map(([q,d])=>pt(q,d)),g=plot("Ballistic charge sensitivity","Charge (µC)","Corrected deflection (divisions)",pts),fit=linearFit(pts);
 if(hi<=lo||distinct(pts)<3||!fit||fit.slope<=0)return bad("Require ordered damping endpoints and three distinct charges with positive sensitivity slope.",g);
 const mid=(lo+hi)/2;return {metrics:[["Charge sensitivity (division/µC)",f(fit.slope)],["Critical resistance bracket (Ω)",f(lo)+" – "+f(hi)],["Bracket midpoint (Ω)",f(mid)]],calculation:fitText(fit)+"\nCritical resistance is bounded by the supplied endpoint observations; midpoint = "+f(mid)+" Ω; half-range = "+f((hi-lo)/2)+" Ω (not a statistical uncertainty).",result:"Charge sensitivity = "+f(fit.slope)+" division/µC; critical total resistance bracket "+f(lo)+"–"+f(hi)+" Ω.",graph:g};}
},
{
 ...observed,id:"PHYS3011-09",title:"Carey Foster mutual inductance — calibrated balance",
 assumption:"Use the Foster bridge balance convention given in IIT Kharagpur Virtual Labs (asnm-iitkgp.vlabs.ac.in/exp/carey-foster-bridge/theory.html), rearranged for unknown mutual inductance with known standard capacitance. Only use corresponding R₁ and R₄ labels from your approved setup.",
 aim:"Estimate magnitude of mutual inductance from recorded Foster bridge balance values.",
 theory:"For the stated ideal balance convention C₃=M/(R₁R₄). This formula estimates the mutual inductance magnitude, not its winding polarity.",
 formula:"M=C₃R₁R₄. With C₃ in µF and resistances in Ω, M in mH is C₃R₁R₄/1000.",
 columns:[pos("Calibrated standard C₃ (µF)"),pos("Balance R₁ (Ω)"),pos("Balance R₄ (Ω)")],
 computed:["Mutual inductance (mH)"],derive:([C,a,b])=>[C*a*b/1000],
 analyze(rows){const M=mean(rows.map(r=>r[3]));return {metrics:[["Mean mutual inductance (mH)",f(M)]],calculation:"Individual M (mH): "+rows.map(r=>f(r[3])).join(", ")+". Mean = "+f(M)+".",result:"Estimated mutual inductance magnitude = "+f(M)+" mH."};}
},
{
 ...computed,id:"PHYS4012-01",title:"Numerical arrays and 2D plots — Ohm and Hooke laws",
 assumption:"This covers the Ohm/Hooke array calculation and 2D plot portion of the grouped assignment. A separate 3D plotting or external software task remains manual.",
 aim:"Generate numerical arrays of current and spring force from entered voltage, resistance, displacement and stiffness.",
 theory:"For ideal linear resistance I=V/R. The magnitude/sign of force needed to hold a spring displacement is F=kx (restoring force is −kx).",
 formula:"I(A)=V/R; holding force F(N)=k × x(cm)/100. Output the computed arrays and plot current against voltage.",
 algorithm:"For each input row, divide V by R, multiply displacement in metres by k, append both results to output arrays, then plot current versus voltage.",
 columns:[v("Voltage (V)"),pos("Resistance (Ω)"),v("Displacement (cm)"),pos("Spring stiffness (N/m)")],
 computed:["Current (A)","Holding force (N)"],derive:([V,R,x,k])=>[V/R,k*x/100],
 analyze(rows){const last=rows[rows.length-1];return {metrics:[["Last current (A)",f(last[4])],["Last holding force (N)",f(last[5])]],calculation:"Current array (A): "+rows.map(r=>f(r[4])).join(", ")+"\nHolding-force array (N): "+rows.map(r=>f(r[5])).join(", ")+". Plot shows sampled V,I pairs (not a fit if resistances vary).",result:"Computed "+rows.length+" input/output cases.",graph:plot("Computed Ohm-law values","Voltage (V)","Current (A)",rows.map(r=>pt(r[0],r[4])),"scatter")};}
},
{
 ...computed,id:"PHYS4012-02",title:"Matrices and eigenvectors — coupled equal-mass springs",
 assumption:"This covers the coupled-spring normal-mode portion of the grouped assignment: two equal masses, equal end springs and a center coupling spring. Mesh circuits, Legendre and Bessel functions require separate work.",
 aim:"Determine normal mode eigenvalues, frequencies and eigenvectors for a symmetric two-mass system.",
 theory:"The mass-normalized stiffness matrix is [[(k+kc)/m,−kc/m],[−kc/m,(k+kc)/m]]. In-phase and out-of-phase modes have eigenvectors proportional to (1,1) and (1,−1).",
 formula:"ω₁²=k/m; ω₂²=(k+2kc)/m; frequency in Hz is ω/(2π).",
 algorithm:"For each input, construct the mass-normalized matrix. Compute eigenvalues k/m and (k+2kc)/m; use normalized vectors (1,1)/√2 and (1,−1)/√2. Convert angular frequencies to Hz.",
 columns:[pos("Common mass (kg)"),pos("Common end stiffness (N/m)"),v("Coupling stiffness (N/m)",0,1e9)],
 computed:["In-phase frequency (Hz)","Out-of-phase frequency (Hz)"],derive:([m,k,c])=>[Math.sqrt(k/m)/(2*Math.PI),Math.sqrt((k+2*c)/m)/(2*Math.PI)],
 analyze(rows){const [m,k,c,a,b]=rows[rows.length-1];return {metrics:[["Last in-phase frequency (Hz)",f(a)],["Last out-of-phase frequency (Hz)",f(b)]],calculation:"Last mass-normalized matrix: ["+f((k+c)/m)+", "+f(-c/m)+"; "+f(-c/m)+", "+f((k+c)/m)+"].\nEigenvalues "+f(k/m)+" and "+f((k+2*c)/m)+" s⁻². Normalized modes (1,1)/√2 and (1,−1)/√2; with zero coupling the eigenvalues are degenerate.",result:"Last normal-mode frequencies = "+f(a)+" Hz and "+f(b)+" Hz."};}
},
{
 ...computed,id:"PHYS4012-03",title:"Ordinary differential equations — exponential decay and cooling",
 assumption:"This covers first-order decay and Newton cooling in the grouped ODE assignment. Other ODE, circuit, motion and boundary-value topics remain manual. Use y' = −k(y−yeq) with constant k.",
 aim:"Solve a first-order relaxation ODE with fourth-order Runge–Kutta and compare against its exact solution.",
 theory:"The exact relaxation solution is y(t)=yeq+(y₀−yeq)e^(−kt). Classical RK4 uses four derivative evaluations per time step.",
 formula:"For each requested time, start at y₀, divide the interval into N equal steps, use classic RK4, compare absolute error to the exact exponential solution.",
 algorithm:"For each t use h=t/N. Repeat N times: k1=g(y); k2=g(y+h*k1/2); k3=g(y+h*k2/2); k4=g(y+h*k3); y += h*(k1+2*k2+2*k3+k4)/6, where g(y)=−k(y−yeq). Compare exact solution.",
 parameters:[v("Initial value y₀"),v("Equilibrium value yeq"),pos("Decay rate k (s⁻¹)"),int("RK4 steps per requested time",1,5000)],
 columns:[v("Requested time (s)",0,1e6)],
 analyze(rows,[initial,eq,k,N]){if(rows.some(([t])=>k*t/N>1))return bad("Reduce the time span or increase steps so kΔt ≤ 1 for each requested time.");
 const cases=rows.map(([t])=>{const h=t/N,g=(y:number)=>-k*(y-eq);let y=initial;for(let i=0;i<N;i++){const a=g(y),b=g(y+h*a/2),c=g(y+h*b/2),d=g(y+h*c);y+=h*(a+2*b+2*c+d)/6;}const exact=eq+(initial-eq)*Math.exp(-k*t);return [t,y,exact,Math.abs(y-exact)];});
 if(cases.some(r=>!r.every(Number.isFinite)))return bad("The numerical result is outside the representable range.");
 const last=cases[cases.length-1];return {metrics:[["Last RK4 value",f(last[1])],["Last exact value",f(last[2])],["Maximum absolute error",f(Math.max(...cases.map(r=>r[3])))]],calculation:"t (s) | RK4 | exact | abs error\n"+cases.map(r=>r.map(f).join(" | ")).join("\n"),result:"Last RK4 estimate = "+f(last[1])+"; exact = "+f(last[2])+".",graph:plot("Numerical relaxation","Time (s)","Computed y",cases.map(r=>pt(r[0],r[1])),"scatter")};}
},
{
 ...computed,id:"PHYS4012-04",title:"Signals, beats and perpendicular SHM — numerical samples",
 assumption:"Numerically evaluate two sinusoids with entered amplitudes, frequencies and relative phase. Select 0 for summed signals/beat plot, 1 for perpendicular SHM x–y plot. This is not an XCOS execution or external simulation file.",
 aim:"Calculate superposed sinusoidal signals and perpendicular SHM coordinates.",
 theory:"x=A sin(2πf₁t), y=B sin(2πf₂t+δ). Their sum produces beats when frequencies are close and amplitudes comparable. Perpendicular displacements form a Lissajous trajectory.",
 formula:"Compute x, y and x+y at each requested time. Frequency difference is |f₁−f₂|.",
 algorithm:"For each entered time, evaluate both sine functions and sum them. Plot time versus sum or parametric x versus y in entered chronological order.",
 parameters:[pos("Amplitude A"),pos("Amplitude B"),pos("Frequency f₁ (Hz)"),pos("Frequency f₂ (Hz)"),v("Relative phase (°)",-360,360),int("Plot mode (0 sum, 1 perpendicular SHM)",0,1)],
 columns:[v("Sample time (s)",0,1e6)],minRows:2,
 analyze(rows,[A,B,f1,f2,phase,k]){const times=rows.map(r=>r[0]);if(times.some((t,i)=>i>0&&t<=times[i-1]))return bad("Enter distinct sample times in increasing order.");
 const cases=times.map(t=>[t,A*Math.sin(2*Math.PI*f1*t),B*Math.sin(2*Math.PI*f2*t+phase*Math.PI/180)]),last=cases[cases.length-1];const g=k===0?plot("Computed signal superposition","Time (s)","x+y",cases.map(([t,x,y])=>pt(t,x+y)),"connect"):plot("Perpendicular SHM trajectory","x","y",cases.map(([,x,y])=>pt(x,y)),"connect");
 return {metrics:[["Frequency difference (Hz)",f(Math.abs(f1-f2))],["Last signal sum",f(last[1]+last[2])]],calculation:"t | x | y | x+y\n"+cases.map(([t,x,y])=>[t,x,y,x+y].map(f).join(" | ")).join("\n"),result:"Computed "+cases.length+" signal samples; difference frequency = "+f(Math.abs(f1-f2))+" Hz.",graph:g};}
},
{
 ...computed,id:"PHYS5011-03",title:"Kirchhoff laws by Laplace transform — parallel RC step",
 assumption:"This computational example covers Kirchhoff current law for an ideal parallel RC with initially uncharged capacitor and a constant current step. Other mesh/network configurations remain manual.",
 aim:"Derive and evaluate voltage and branch currents for a parallel RC current step using Laplace transforms.",
 theory:"KCL gives I₀u(t)=v/R+C dv/dt. In the Laplace domain V(s)=(I₀/s)/(1/R+sC)=I₀R/[s(1+sRC)].",
 formula:"v(t)=I₀R(1−e^(−t/RC)); iR=I₀(1−e^(−t/RC)); iC=I₀e^(−t/RC). Use I in mA, R in kΩ and C in µF; RC is in ms and voltage in V.",
 algorithm:"Read I₀,R,C and t. Calculate τ=RC; e=exp(−t/τ); v=I₀R(1−e), iR=I₀(1−e), iC=I₀e. Verify iR+iC=I₀.",
 parameters:[v("Current step I₀ (mA)"),pos("Resistance R (kΩ)"),pos("Capacitance C (µF)")],
 columns:[v("Requested time (ms)",0,1e9)],
 analyze(rows,[I,R,C]){const tau=R*C,cases=rows.map(([t])=>{const e=Math.exp(-t/tau),one=-Math.expm1(-t/tau);return [t,I*R*one,I*one,I*e];}),last=cases[cases.length-1];
 return {metrics:[["Time constant (ms)",f(tau)],["Last node voltage (V)",f(last[1])],["Last resistor current (mA)",f(last[2])],["Last capacitor current (mA)",f(last[3])]],calculation:"t (ms) | V | iR (mA) | iC (mA)\n"+cases.map(r=>r.map(f).join(" | ")).join("\n")+"\nMaximum KCL residual = "+f(Math.max(...cases.map(r=>Math.abs(r[2]+r[3]-I))))+" mA.",result:"Last computed voltage = "+f(last[1])+" V.",graph:plot("Parallel RC step response","Time (ms)","Node voltage (V)",cases.map(r=>pt(r[0],r[1])),"scatter")};}
},
{
 ...observed,id:"PHYS6014-02",title:"Prism spectrometer — mercury line calibration",
 assumption:"Use independently identified mercury line wavelengths and recorded unwrapped scale readings for one fixed optical configuration. Estimate an unknown wavelength only by interpolation inside the measured calibration range.",
 aim:"Construct an empirical spectrometer calibration and estimate wavelength from a recorded scale reading.",
 theory:"Prism dispersion gives a nonlinear but locally monotonic relationship between wavelength and scale reading. Piecewise linear interpolation estimates wavelength between adjacent calibrated lines.",
 formula:"Between bracketing scale values x₁,x₂ use λ=λ₁+(λ₂−λ₁)(x−x₁)/(x₂−x₁). No extrapolation.",
 parameters:[v("Recorded unknown line scale reading")],
 columns:[v("Recorded calibration scale reading"),pos("Identified mercury wavelength (nm)")],minRows:3,
 analyze(rows,[x]){const sorted=rows.slice().sort((a,b)=>a[0]-b[0]),pts=sorted.map(([s,l])=>pt(s,l)),g=plot("Mercury line calibration","Unwrapped scale reading","Wavelength (nm)",pts,"connect");
 if(distinct(pts)!==pts.length||!(pts.slice(1).every((p,i)=>p.y>pts[i].y)||pts.slice(1).every((p,i)=>p.y<pts[i].y)))return bad("Distinct scale readings and strictly monotonic calibrated wavelengths are required.",g);
 if(x<pts[0].x||x>pts[pts.length-1].x)return bad("Unknown line reading is outside the calibration range.",g);
 const i=pts.findIndex(p=>p.x>=x),a=pts[Math.max(0,i-1)],b=pts[i===0?1:i],lambda=a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x);
 return {metrics:[["Interpolated unknown wavelength (nm)",f(lambda)],["Calibration lines",String(pts.length)]],calculation:"Bracketing calibration points: ("+f(a.x)+", "+f(a.y)+") and ("+f(b.x)+", "+f(b.y)+"). Interpolated wavelength = "+f(lambda)+" nm.",result:"Estimated unknown wavelength = "+f(lambda)+" nm.",graph:g};}
},
{
 ...observed,id:"PHYS6014-03",title:"Hartmann dispersion — known offset wavelength",
 assumption:"Use a scale-reading Hartmann relation y=m/(λ−λ₀)+b with independently calibrated λ₀, as in the University of Toronto advanced undergraduate optics laboratory (physics.utoronto.ca/apl/lens/lens.pdf). Same instrument and no extrapolation. This does not fit λ₀ independently.",
 aim:"Verify the scale-reading Hartmann relation and estimate an unknown wavelength.",
 theory:"With known offset λ₀, the scale reading should be approximately linear in reciprocal shifted wavelength.",
 formula:"Fit y versus u=1000/(λ−λ₀), wavelengths in nm; y=s u+b. Recover λ=λ₀+1000s/(y−b); Hartmann m=1000s in scale·nm.",
 parameters:[v("Independently calibrated λ₀ (nm)",-1e6,1e6),v("Recorded unknown line scale reading")],
 columns:[pos("Known calibration wavelength (nm)"),v("Recorded scale reading")],minRows:3,
 analyze(rows,[lambda0,x]){if(rows.some(([l])=>l<=lambda0))return bad("All calibration wavelengths must exceed the calibrated offset for this model.");
 const pts=rows.map(([l,y])=>pt(1000/(l-lambda0),y)),g=plot("Hartmann linear calibration","1000 / (λ − λ₀), λ in nm","Scale reading",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope===0||x===fit.intercept)return bad("Require at least three distinct wavelengths, a nonzero slope and a finite inverse.",g);
 const lambda=lambda0+1000*fit.slope/(x-fit.intercept);if(!Number.isFinite(lambda)||lambda<Math.min(...rows.map(r=>r[0]))-1e-9||lambda>Math.max(...rows.map(r=>r[0]))+1e-9||x<Math.min(...rows.map(r=>r[1]))||x>Math.max(...rows.map(r=>r[1])))return bad("Unknown reading or fitted wavelength is outside the calibration range.",g);
 return {metrics:[["Hartmann m (scale·nm)",f(1000*fit.slope)],["Hartmann b (scale units)",f(fit.intercept)],["Estimated unknown wavelength (nm)",f(lambda)]],calculation:fitText(fit)+"\nλ = "+f(lambda)+" nm.",result:"Hartmann calibrated unknown wavelength = "+f(lambda)+" nm.",graph:g};}
}
];
