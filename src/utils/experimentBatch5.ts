import {formatNumber as f,linearFit} from "./graph.ts";
import type {Template,Graph} from "./experimentReports.ts";
const v=(label:string,min:number,max:number,exclusiveMin=false,integer=false)=>({label,min,max,exclusiveMin,integer});
const point=(x:number,y:number)=>({x,y,dx:0,dy:0});
const plot=(title:string,xLabel:string,yLabel:string,points:Graph["points"],mode:Graph["mode"]="fit"):Graph=>({title,xLabel,yLabel,points,mode});
const invalid=(issue:string,graph?:Graph)=>({metrics:[] as [string,string][],calculation:issue,result:"Not determined from the entered readings.",issue,graph});
const mean=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/xs.length;
const common="Use actual recorded observations in the displayed units and the approved supervised method. A fit or repeatability is not a complete uncertainty analysis.";
const fitLine=(fit:NonNullable<ReturnType<typeof linearFit>>)=>"Slope = "+f(fit.slope)+"; intercept = "+f(fit.intercept)+"; R² = "+(fit.r2===null?"undefined":f(fit.r2))+".";
const distinct=(p:Graph["points"])=>new Set(p.map(x=>x.x)).size;
function average(label:string,unit:string,xs:number[],detail=""){
 if(!xs.every(x=>Number.isFinite(x)&&x>0))return invalid("The data do not give positive finite estimates under this model.");
 const m=mean(xs),sd=xs.length>1?Math.sqrt(xs.reduce((s,x)=>s+(x-m)**2,0)/(xs.length-1)):null;
 return {metrics:[[label+(unit?" ("+unit+")":""),f(m)],["Trials",String(xs.length)],...(sd===null?[]:[["Sample standard deviation"+(unit?" ("+unit+")":""),f(sd)]])] as [string,string][],
 calculation:"Individual estimates: "+xs.map(f).join(", ")+(unit?" "+unit:"")+".\nMean = "+f(m)+(unit?" "+unit:"")+"."+(sd===null?"":"\nSample standard deviation = "+f(sd)+(unit?" "+unit:"")+".")+(detail?"\n"+detail:""),result:label+" = "+f(m)+(unit?" "+unit:"")+"."};
}
export const batch5Templates:Template[]=[
{
 id:"PHYS3011-01",title:"Thévenin, Norton and maximum power — measured load response",
 assumption:"Analyze recorded terminal-voltage readings across known resistive loads on the same linear DC two-terminal network. The network is modeled with positive Thévenin resistance; direct short-circuit tests are not inferred to have been performed.",
 aim:"Estimate Thévenin and Norton equivalent parameters and compare the maximum-power prediction with sampled load powers.",
 apparatus:"Recorded load resistances and terminal voltages from the supervised laboratory.",
 theory:"A linear source equivalent obeys V = Vth − IRth. Norton current is Vth/Rth. For a resistive load the model predicts maximum load power when RL = Rth, with Pmax = Vth²/(4Rth).",
 formula:"I(A) = V/RL and P(W) = V²/RL. Regress terminal V against I; Vth is intercept and Rth is negative slope. Calculate Norton current and ideal maximum load power, and compare to the highest observed P.",
 precautions:"Use the same network and source state throughout. A fitted Norton current is an estimate, not a measured short-circuit reading. "+common,
 parameters:[],columns:[v("Measured load resistance (Ω)",0,1e12,true),v("Recorded terminal voltage (V)",0,1e6,true)],computed:["Load current (A)","Load power (W)"],derive:([R,V])=>[V/R,V*V/R],minRows:3,
 analyze(rows){const pts=rows.map(([,V,I])=>point(I,V)),g=plot("Equivalent source characteristic","Load current (A)","Terminal voltage (V)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope>=0||fit.intercept<=0)return invalid("Use three distinct load currents with negative fitted slope and positive voltage intercept.",g);
 const R=-fit.slope,V=fit.intercept,In=V/R,p=V*V/(4*R),best=rows.reduce((a,b)=>b[3]>a[3]?b:a);
 return {metrics:[["Thévenin voltage (V)",f(V)],["Thévenin resistance (Ω)",f(R)],["Norton current (A)",f(In)],["Predicted maximum load power (W)",f(p)],["Highest sampled load power (W)",f(best[3])]],calculation:fitLine(fit)+"\nRth = "+f(R)+" Ω; IN = "+f(In)+" A.\nModel maximum P = "+f(p)+" W at RL = "+f(R)+" Ω.\nHighest sampled P = "+f(best[3])+" W at RL = "+f(best[0])+" Ω.",result:"Estimated Thévenin equivalent: "+f(V)+" V, "+f(R)+" Ω; estimated Norton current = "+f(In)+" A. Predicted maximum power = "+f(p)+" W.",graph:g};}
},
{
 id:"PHYS3011-04",title:"Parallel LCR — sampled antiresonance and impedance bandwidth",
 assumption:"Use a recorded frequency-current sweep with constant measured RMS terminal voltage across an approximately parallel resonant network. Bandwidth is defined from the impedance magnitude peak, not dissipated power under voltage drive.",
 aim:"Estimate antiresonance frequency, peak impedance and impedance-bandwidth quality factor.",
 apparatus:"Recorded parallel-network frequencies, RMS currents and constant RMS terminal voltage.",
 theory:"At ideal parallel resonance, susceptances cancel so impedance is largest and terminal current at fixed voltage is smallest. Impedance bandwidth is measured between frequencies at |Z|max/√2.",
 formula:"|Z| = V/I(A). Use sampled minimum current Imin for the antiresonant peak. Interpolate crossings of Imin√2 on either side; Δf = f₂ − f₁; Q ≈ f₀/Δf.",
 precautions:"Use consistent RMS units. The constant-voltage impedance bandwidth is not a direct measurement of dissipated-power bandwidth. Both flanks must bracket the threshold. "+common,
 parameters:[v("Constant RMS terminal voltage (V)",0,1e6,true)],columns:[v("Frequency (Hz)",0,1e10,true),v("RMS terminal current (mA)",0,1e8,true)],computed:[],derive:()=>[],minRows:5,
 analyze(rows,[V]){const sorted=rows.slice().sort((a,b)=>a[0]-b[0]),pts=sorted.map(([freq,I])=>point(freq,V/(I*.001))),g=plot("Parallel LCR impedance response","Frequency (Hz)","Impedance magnitude (Ω)",pts,"connect");
 if(distinct(pts)!==pts.length)return invalid("Use one reading per frequency.",g);
 const i=sorted.reduce((a,b,j)=>b[1]<sorted[a][1]?j:a,0),[f0,I]=sorted[i],threshold=I*Math.SQRT2;
 if(i===0||i===sorted.length-1||sorted.filter(r=>r[1]===I).length>1)return invalid("Use a unique interior current minimum with data on both flanks.",g);
 const cross=(a:number[],b:number[])=>a[0]+(threshold-a[1])*(b[0]-a[0])/(b[1]-a[1]);
 let low:number|undefined,high:number|undefined;
 for(let j=i-1;j>=0;j--)if(sorted[j][1]>=threshold&&sorted[j+1][1]<threshold){low=cross(sorted[j],sorted[j+1]);break;}
 for(let j=i;j<sorted.length-1;j++)if(sorted[j][1]<threshold&&sorted[j+1][1]>=threshold){high=cross(sorted[j],sorted[j+1]);break;}
 if(low===undefined||high===undefined||!(high>low))return invalid("The sweep does not bracket the impedance-bandwidth threshold on both sides.",g);
 const bw=high-low,Q=f0/bw,Z=V/(I*.001);
 return {metrics:[["Sampled antiresonance (Hz)",f(f0)],["Peak impedance (Ω)",f(Z)],["Impedance bandwidth (Hz)",f(bw)],["Estimated Q",f(Q)]],calculation:"Minimum current = "+f(I)+" mA; threshold = "+f(threshold)+" mA.\nInterpolated f₁ = "+f(low)+" Hz; f₂ = "+f(high)+" Hz.\nΔf = "+f(bw)+" Hz; Q = "+f(Q)+".",result:"Antiresonance ≈ "+f(f0)+" Hz; peak impedance ≈ "+f(Z)+" Ω; impedance bandwidth ≈ "+f(bw)+" Hz; Q ≈ "+f(Q)+".",graph:g};}
},
{
 id:"PHYS3012-06",title:"Fresnel biprism — sodium wavelength",
 assumption:"Use calibrated fringe spacing and effective virtual-source separation already determined by the approved method, together with the source-to-observation distance.",
 aim:"Determine wavelength of sodium light from Fresnel biprism fringe measurements.",
 apparatus:"Recorded virtual-source separation, source-to-observation distance and fringe spacing measurements.",
 theory:"In the paraxial two-source interference model, fringe spacing β = λD/d, where d is the separation of the virtual coherent sources and D is their distance to the observation plane.",
 formula:"λ = βd/D. Enter β and d in mm, D in cm. λ(nm) = 10⁵βd/D. Determine fringe spacing from measured span divided by the number of fringe intervals.",
 precautions:"Use intervals rather than number of fringe lines, and the actual virtual-source separation, not raw image separation without calibration. "+common,
 parameters:[v("Calibrated virtual-source separation d (mm)",0,1e6,true),v("Source-to-observation distance D (cm)",0,1e6,true)],columns:[v("Measured fringe span (mm)",0,1e6,true),v("Number of fringe intervals",1,100000,false,true)],computed:["Fringe spacing β (mm)"],derive:([span,n])=>[span/n],minRows:1,
 analyze(rows,[d,D]){return average("Mean wavelength","nm",rows.map(r=>1e5*r[2]*d/D));}
},
{
 id:"PHYS3012-11",title:"Grating resolving power — resolved spectral pair",
 assumption:"Use independently identified wavelengths of a resolved close pair of spectral lines. If the pair is only just resolved, the calculated ratio estimates resolution; otherwise it is a lower bound on the achieved resolving power.",
 aim:"Compare the resolving requirement for a recorded spectral pair with the ideal grating resolving power.",
 apparatus:"Recorded wavelength pair, diffraction order and independently determined illuminated groove count.",
 theory:"Spectral resolving power is λ/Δλ at the resolution limit. An ideal grating has Rayleigh resolving power mN for order m and illuminated groove count N.",
 formula:"λmean = (λ₁+λ₂)/2; Δλ = |λ₂−λ₁|; resolving requirement = λmean/Δλ. Ideal R = mN. Wavelengths must use consistent units.",
 precautions:"Enter a genuinely resolved pair; the wavelength ratio is not automatically the actual instrument limit. The theoretical value assumes ideal illumination and diffraction. "+common,
 parameters:[v("Diffraction order m",1,10000,false,true),v("Illuminated groove count N",1,1e9,false,true)],columns:[v("First spectral wavelength (nm)",0,1e7,true),v("Second spectral wavelength (nm)",0,1e7,true)],computed:["Mean wavelength (nm)","Separation Δλ (nm)","Resolving requirement"],derive:([a,b])=>[(a+b)/2,Math.abs(a-b),a===b?NaN:(a+b)/(2*Math.abs(a-b))],minRows:1,
 analyze(rows,[m,N]){const req=Math.max(...rows.map(r=>r[4])),ideal=m*N;const warn=req>ideal?" The entered resolved pair requires more than the ideal mN estimate; review order, groove count and wavelength identification.":"";
 return {metrics:[["Highest observed resolving requirement",f(req)],["Ideal grating resolving power",f(ideal)]],calculation:"Largest λmean/Δλ = "+f(req)+".\nIdeal mN = "+f(ideal)+"."+warn,result:"Recorded resolving requirement = "+f(req)+" (lower bound unless just resolved); ideal grating resolving power = "+f(ideal)+"."+warn};}
},
{
 id:"PHYS4011-03",title:"Stefan’s constant — corrected net radiation",
 assumption:"Use independently known effective emissivity and radiating area, absolute surface/ambient temperatures, and net radiative power already corrected for nonradiative heat loss. This is a reduced gray-body model.",
 aim:"Estimate Stefan–Boltzmann constant from corrected net radiative power data.",
 apparatus:"Recorded temperatures, corrected radiative power, effective emissivity and emitting area.",
 theory:"For a gray surface exchanging radiation with large surroundings at uniform temperature, P = εσA(T⁴−Tₐ⁴). A linear fit tests proportionality and estimates σ when effective ε and A are known.",
 formula:"Fit P(W) against x = (T⁴−Tₐ⁴)/10¹², with temperatures in K. σ = slope/(10¹²εA), converting area cm² to m².",
 precautions:"Electrical input power is not necessarily radiated power. Correct nonradiative heat loss before entering data; use the actual effective emitting area and kelvin temperatures. "+common,
 parameters:[v("Effective emissivity ε",0,1,true),v("Effective radiating area (cm²)",0,1e10,true)],columns:[v("Surface temperature (K)",0,1e5,true),v("Ambient temperature (K)",0,1e5,true),v("Corrected net radiative power (W)",0,1e10,true)],computed:["(T⁴ − Tₐ⁴)/10¹² (K⁴ scaled)"],derive:([T,Ta])=>[T>Ta?(T**4-Ta**4)/1e12:NaN],minRows:3,
 analyze(rows,[e,A]){const pts=rows.map(([,,P,x])=>point(x,P)),g=plot("Stefan–Boltzmann radiation","(T⁴−Tₐ⁴)/10¹² (scaled K⁴)","Net radiative power (W)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0)return invalid("Use three distinct temperature-power observations with a positive fitted slope.",g);
 const sigma=fit.slope/(1e12*e*A*1e-4),err=100*Math.abs(sigma-5.670374419e-8)/5.670374419e-8;
 return {metrics:[["Stefan–Boltzmann constant (W/m²·K⁴)",f(sigma)],["Percentage deviation",f(err)+"%"],["R²",f(fit.r2??0)]],calculation:fitLine(fit)+"\nσ = "+f(sigma)+" W/(m²·K⁴); percentage deviation = "+f(err)+"%.",result:"Estimated Stefan–Boltzmann constant = "+f(sigma)+" W/(m²·K⁴).",graph:g};}
},
{
 id:"PHYS4011-07",title:"Linear expansion — calibrated optical lever",
 assumption:"Use actual axial length changes already converted from optical-lever readings using the apparatus-specific calibration, referenced to the same initial state.",
 aim:"Estimate the linear expansion coefficient of a metal rod from its calibrated optical-lever extension data.",
 apparatus:"Recorded calibrated axial length changes, initial rod length and temperatures from the supervised experiment.",
 theory:"For a limited temperature interval, ΔL = αL₀ΔT. The slope of extension versus temperature change equals αL₀.",
 formula:"Fit ΔL (mm) against ΔT (K or °C difference). α = slope/L₀ with L₀ in mm. Signed length changes and signed temperature changes are supported.",
 precautions:"Do not enter raw telescope-scale displacement as extension. The optical-lever calibration is specific to the setup and remains a prerequisite. "+common,
 parameters:[v("Initial rod length L₀ (mm)",0,1e7,true)],columns:[v("Temperature change ΔT (°C)",-1e4,1e4),v("Calibrated axial length change (mm)",-1e5,1e5)],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[L]){const pts=rows.map(([T,x])=>point(T,x)),g=plot("Optical-lever thermal expansion","Temperature change (°C)","Axial length change (mm)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||!Number.isFinite(fit.slope))return invalid("At least three distinct temperature changes are required.",g);const alpha=fit.slope/L;
 return {metrics:[["Linear expansion coefficient (K⁻¹)",f(alpha)],["Slope (mm/K)",f(fit.slope)],["R²",fit.r2===null?"Undefined":f(fit.r2)]],calculation:fitLine(fit)+"\nα = "+f(alpha)+" K⁻¹.",result:"Estimated linear expansion coefficient = "+f(alpha)+" K⁻¹.",graph:g};}
},
{
 id:"PHYS5012-01",title:"Electronic charge and work function — photocell",
 assumption:"Use recorded photocell stopping-potential magnitudes and corresponding light wavelengths, with known SI Planck constant. Use at least four distinct wavelengths; LED forward voltage is not a photocell stopping potential.",
 aim:"Estimate elementary charge and photocathode work function from the photoelectric stopping-potential characteristic using independently known Planck constant.",
 apparatus:"Recorded photocell stopping potentials and calibrated wavelengths for the supervised experiment.",
 theory:"Einstein’s photoelectric equation gives eV₀ = hν−φ, so the slope of V₀ versus ν is h/e and intercept is −φ/e. The work function in eV is numerically the negative intercept in volts.",
 formula:"ν = c/λ; fit V₀ versus ν/10¹⁴ Hz. e = h×10¹⁴/slope using h = 6.62607015×10⁻³⁴ J·s and c = 299792458 m/s. φ(eV) = −intercept; φ(J) = e×(−intercept).",
 precautions:"This determination uses independently defined h, not a simultaneous independent estimate of both h and e. The work function requires a physically consistent nonpositive intercept. "+common,
 parameters:[],columns:[v("Calibrated light wavelength (nm)",0,1e7,true),v("Photocell stopping-potential magnitude (V)",0,1e6)],computed:["Frequency (10¹⁴ Hz)"],derive:([lambda])=>[299792458/(lambda*1e-9)/1e14],minRows:4,
 analyze(rows){const pts=rows.map(([,V,nu])=>point(nu,V)),g=plot("Photoelectric stopping potential","Frequency (10¹⁴ Hz)","Stopping potential (V)",pts),fit=linearFit(pts);
 if(distinct(pts)<4||!fit||fit.slope<=0||fit.intercept>0)return invalid("Use at least four distinct wavelengths, positive slope and a nonpositive intercept for the two-quantity model.",g);
 const e=6.62607015e-34*1e14/fit.slope,phi=-fit.intercept,err=100*Math.abs(e-1.602176634e-19)/1.602176634e-19;
 return {metrics:[["Estimated elementary charge (C)",f(e)],["Work function (eV)",f(phi)],["Work function (J)",f(e*phi)],["Charge percentage deviation",f(err)+"%"]],calculation:fitLine(fit)+"\ne = "+f(e)+" C; φ = "+f(phi)+" eV = "+f(e*phi)+" J.",result:"Estimated charge = "+f(e)+" C; photocathode work function = "+f(phi)+" eV.",graph:g};}
},
{
 id:"PHYS5013-08",title:"Op-amp summing amplifier — two-input inverting model",
 assumption:"Analyze recorded signed DC input and output voltages from a two-input inverting summing amplifier operating in its linear unsaturated range. Resistor values must match the approved circuit.",
 aim:"Compare recorded summing-amplifier output with the ideal weighted-sum model.",
 apparatus:"Recorded two input voltages, measured output voltage, feedback and input resistances.",
 theory:"For an ideal two-input inverting summer under negative feedback, Vout = −Rf(V₁/R₁ + V₂/R₂). The measured versus predicted plot can reveal gain and offset errors.",
 formula:"Calculate predicted Vout for each recorded pair, fit measured output against predicted output, and calculate root mean square deviation from the ideal output.",
 precautions:"Use signed voltages and consistent resistance units; this model is for an inverting summer, not an arbitrary non-inverting summing topology. "+common,
 parameters:[v("Feedback resistance Rf (kΩ)",0,1e9,true),v("First input resistance R₁ (kΩ)",0,1e9,true),v("Second input resistance R₂ (kΩ)",0,1e9,true)],columns:[v("First signed input (V)",-1e6,1e6),v("Second signed input (V)",-1e6,1e6),v("Measured signed output (V)",-1e6,1e6)],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[Rf,R1,R2]){const pts=rows.map(([V1,V2,out])=>point(-Rf*(V1/R1+V2/R2),out)),g=plot("Summing amplifier comparison","Predicted output (V)","Measured output (V)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0)return invalid("Use three distinct predicted outputs with a positive measured-versus-predicted slope.",g);
 const rmse=Math.sqrt(mean(pts.map(p=>(p.y-p.x)**2)));
 return {metrics:[["Measured / ideal fitted slope",f(fit.slope)],["Fitted output offset (V)",f(fit.intercept)],["RMS deviation (V)",f(rmse)]],calculation:fitLine(fit)+"\nPredicted / measured pairs (V): "+pts.map(p=>f(p.x)+" / "+f(p.y)).join("; ")+".\nRMS deviation = "+f(rmse)+" V.",result:"Measured-versus-ideal slope = "+f(fit.slope)+"; RMS output deviation = "+f(rmse)+" V.",graph:g};}
},
{
 id:"PHYS6014-06",title:"Laser wavelength — Fraunhofer single slit",
 assumption:"Analyze recorded dark-minimum positions, independently calibrated slit width and applicable far-field or focal-plane observation distance. This does not provide equipment operation instructions.",
 aim:"Determine wavelength from recorded single-slit diffraction minima.",
 apparatus:"Recorded slit width, observation distance and dark-minimum positions supplied by the supervised laboratory.",
 theory:"Fraunhofer dark minima obey a sin θ = mλ. In the stated observation geometry θ = arctan(x/L), where x is distance from the central maximum to a single minimum.",
 formula:"λ(nm) = 1000 a(µm) sin[arctan(x(mm)/(10L(cm)))]/m.",
 precautions:"Enter dark minima, not bright maxima or full separation unless halved. Use the calibrated slit width and the applicable observation geometry. "+common,
 parameters:[v("Calibrated slit width a (µm)",0,1e9,true),v("Applicable observation distance L (cm)",0,1e6,true)],columns:[v("Dark-minimum order m",1,10000,false,true),v("Distance from center x (mm)",0,1e6,true)],computed:[],derive:()=>[],minRows:1,
 analyze(rows,[a,L]){return average("Mean wavelength","nm",rows.map(([m,x])=>1000*a*Math.sin(Math.atan(x/(10*L)))/m));}
},
{
 id:"PHYS5013-06",title:"Wien bridge oscillator — measured frequency comparison",
 assumption:"Compare recorded steady oscillation frequencies with the ideal equal-component Wien bridge model using measured common resistance and capacitance. This analyzes recorded data, not oscillator construction or adjustment.",
 aim:"Determine measured oscillation frequency and its deviation from the equal-component Wien bridge prediction.",
 apparatus:"Recorded steady oscillation frequencies and independently measured common RC values.",
 theory:"For the ideal equal-R, equal-C Wien network, phase shift vanishes at f₀ = 1/(2πRC). Actual frequency may differ due to component tolerances and nonideal amplifier behavior.",
 formula:"fideal = 1/(2πRC); convert R from kΩ to Ω and C from nF to F. Deviation = |fmean−fideal|/fideal × 100%.",
 precautions:"Use only the equal-component configuration for this formula and genuine recorded steady-state frequencies. The template does not infer oscillation start-up or component adjustments. "+common,
 parameters:[v("Common measured resistance (kΩ)",0,1e9,true),v("Common measured capacitance (nF)",0,1e9,true)],columns:[v("Measured oscillation frequency (Hz)",0,1e10,true)],computed:[],derive:()=>[],minRows:1,
 analyze(rows,[R,C]){const ideal=1/(2*Math.PI*R*1e3*C*1e-9),meas=mean(rows.map(r=>r[0])),err=100*Math.abs(meas-ideal)/ideal;return {metrics:[["Mean measured frequency (Hz)",f(meas)],["Ideal frequency (Hz)",f(ideal)],["Percentage deviation",f(err)+"%"]],calculation:"Mean measured frequency = "+f(meas)+" Hz.\nIdeal equal-RC frequency = "+f(ideal)+" Hz.\nPercentage deviation = "+f(err)+"%.",result:"Mean oscillation frequency = "+f(meas)+" Hz; ideal model predicts "+f(ideal)+" Hz."};}
}
];
