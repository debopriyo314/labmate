import {formatNumber as f,linearFit} from "./graph.ts";
import type {Template,Graph} from "./experimentReports.ts";
const v=(label:string,min:number,max:number,exclusiveMin=false,integer=false)=>({label,min,max,exclusiveMin,integer});
const pos=(label:string,max=1e9)=>v(label,1e-12,max);
const signed=(label:string)=>v(label,-1e9,1e9);
const p=(x:number,y:number)=>({x,y,dx:0,dy:0});
const plot=(title:string,xLabel:string,yLabel:string,points:Graph["points"],mode:Graph["mode"]="fit"):Graph=>({title,xLabel,yLabel,points,mode});
const invalid=(issue:string,graph?:Graph)=>({metrics:[] as [string,string][],calculation:issue,result:"Not determined from the entered readings.",issue,graph});
const avg=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/xs.length;
const distinct=(pts:Graph["points"])=>new Set(pts.map(x=>x.x)).size;
const fitText=(fit:NonNullable<ReturnType<typeof linearFit>>)=>"Slope = "+f(fit.slope)+"; intercept = "+f(fit.intercept)+"; R² = "+(fit.r2===null?"undefined":f(fit.r2))+".";
const common="Use genuine recorded observations and the instructor-approved method. Repeated values or regression alone do not establish full experimental uncertainty.";
const index=(A:number,D:number)=>Math.sin((A+D)*Math.PI/360)/Math.sin(A*Math.PI/360);
const rms=(xs:number[])=>Math.sqrt(avg(xs.map(x=>x*x)));
export const batch6Templates:Template[]=[
{
 id:"PHYS2011-02",title:"Moment of inertia — regular body by torsional oscillation",
 assumption:"Use a calibrated torsional oscillator with the same fixture and torsion constant for empty and loaded periods. This is the regular-body alternative, not a flywheel friction/energy method.",
 aim:"Determine the moment of inertia of a regular body about the suspension axis from recorded torsional periods.",
 apparatus:"Recorded empty-fixture period, loaded periods and independently calibrated torsion constant.",
 theory:"For small torsional oscillations T²=4π²I/κ. Subtracting the empty-fixture inertia isolates the body's inertia if κ is unchanged.",
 formula:"Ibody = κ(Tloaded²−Tempty²)/(4π²), using periods in seconds and κ in N·m/rad.",
 precautions:"The periods must be the period of one oscillation, not the duration of several; keep the same suspension axis and fixture. "+common,
 parameters:[pos("Calibrated torsion constant κ (N·m/rad)"),pos("Empty-fixture period (s)")],columns:[pos("Loaded oscillation period (s)")],computed:[],derive:()=>[],minRows:1,
 analyze(rows,[k,T0]){const xs=rows.map(([T])=>k*(T*T-T0*T0)/(4*Math.PI**2));if(xs.some(x=>x<=0||!Number.isFinite(x)))return invalid("Every loaded period must exceed the empty-fixture period.");
 const I=avg(xs);return {metrics:[["Mean moment of inertia (kg·m²)",f(I)],["Trials",String(xs.length)]],calculation:"Individual moments (kg·m²): "+xs.map(f).join(", ")+". Mean = "+f(I)+".",result:"Estimated body moment of inertia about the suspension axis = "+f(I)+" kg·m²."};}
},
{
 id:"PHYS3011-06",title:"Ballistic galvanometer — capacitor charge calibration",
 assumption:"Use already recorded first-throw deflections corrected to the loss-free calibration convention, known capacitance and voltage change. The result is a charge-per-deflection constant, not an inferred damping correction.",
 aim:"Estimate ballistic galvanometer charge constant and charge sensitivity from recorded capacitor calibration observations.",
 apparatus:"Recorded capacitance, potential changes and corrected first-throw deflections in the supervised lab.",
 theory:"A capacitor transfers charge |Q|=C|ΔV|. In the small-deflection ballistic range, charge is proportional to corrected first throw.",
 formula:"Calculate Q (µC) = C (µF) × |ΔV| (V); fit charge versus corrected deflection (scale divisions). Charge constant is slope; charge sensitivity is its reciprocal.",
 precautions:"Use the same galvanometer calibration and the corrected first-throw magnitude, not a steady deflection. "+common,
 parameters:[pos("Calibrated capacitance (µF)")],columns:[pos("Recorded potential change magnitude (V)"),pos("Corrected first throw (divisions)")],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[C]){const pts=rows.map(([V,d])=>p(d,C*V)),g=plot("Ballistic charge calibration","Corrected first throw (divisions)","Charge (µC)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0)return invalid("At least three distinct deflections with a positive charge slope are required.",g);
 return {metrics:[["Charge constant (µC/division)",f(fit.slope)],["Charge sensitivity (division/µC)",f(1/fit.slope)],["Charge intercept (µC)",f(fit.intercept)]],calculation:fitText(fit)+"\nCharge constant = "+f(fit.slope)+" µC/division; reciprocal = "+f(1/fit.slope)+" division/µC.",result:"Estimated ballistic charge constant = "+f(fit.slope)+" µC/division.",graph:g};}
},
{
 id:"PHYS3011-07",title:"One-ohm resistance coil — calibrated resistance comparison",
 assumption:"Use recorded calibrated resistance ratios from a comparison bridge, with the ratio defined as unknown divided by standard. This checks the measured coil resistance, not coil construction or lead correction.",
 aim:"Estimate resistance of a nominal one-ohm coil and deviation from its nominal value.",
 apparatus:"Recorded certified standard resistance and corrected unknown-to-standard resistance ratios.",
 theory:"A calibrated resistance comparison gives Runknown/Rstandard. The nominal target is 1 Ω.",
 formula:"Runknown = Rstandard × corrected ratio; mean resistance and signed percentage deviation = 100(mean/1 Ω − 1).",
 precautions:"Enter a ratio already corrected for the actual bridge arrangement and lead/contact effects where required. "+common,
 parameters:[pos("Calibrated standard resistance (Ω)")],columns:[pos("Corrected unknown/standard resistance ratio")],computed:[],derive:()=>[],minRows:1,
 analyze(rows,[R]){const xs=rows.map(([ratio])=>R*ratio),m=avg(xs),err=100*(m-1);return {metrics:[["Mean coil resistance (Ω)",f(m)],["Signed deviation from 1 Ω",f(err)+"%"]],calculation:"Individual resistances (Ω): "+xs.map(f).join(", ")+".\nMean = "+f(m)+" Ω; deviation = "+f(err)+"%.",result:"Estimated coil resistance = "+f(m)+" Ω; signed deviation from nominal = "+f(err)+"%."};}
},
{
 id:"PHYS3012-05",title:"Prism dispersion — Cauchy fit and dispersive power",
 assumption:"Use recorded minimum deviations for known wavelengths and a single prism apex angle. Dispersive power is estimated by the two-term Cauchy model evaluated at entered red, yellow and violet reference wavelengths within the measured range.",
 aim:"Determine two Cauchy constants and estimate prism dispersive power for specified reference wavelengths.",
 apparatus:"Recorded prism angle, wavelengths and corresponding minimum deviations.",
 theory:"At minimum deviation n=sin[(A+D)/2]/sin(A/2). In the transparent spectral range, Cauchy’s approximation is n=a+b/λ². Dispersive power for a thin prism is (nv−nr)/(ny−1).",
 formula:"Convert λ from nm to µm, fit n versus 1/λ² (µm⁻²). Intercept a is dimensionless, slope b in µm². Evaluate the fitted n at the three reference wavelengths.",
 precautions:"Use true minimum deviations and known wavelengths. The fitted model is an approximation, not valid across absorption bands or extrapolated wavelengths. "+common,
 parameters:[v("Prism apex angle (°)",0,179,true),pos("Red reference wavelength (nm)"),pos("Yellow reference wavelength (nm)"),pos("Violet reference wavelength (nm)")],columns:[pos("Known wavelength (nm)"),v("Minimum deviation magnitude (°)",0,179,true)],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[A,r,y,w]){if(!(r>y&&y>w)||w<Math.min(...rows.map(row=>row[0]))||r>Math.max(...rows.map(row=>row[0])))return invalid("Reference wavelengths must be ordered red > yellow > violet and lie inside the measured range.");
 if(rows.some(([,D])=>A+D>=180))return invalid("Apex plus minimum deviation must be below 180°.");
 const pts=rows.map(([l,D])=>p(1/(l/1000)**2,index(A,D))),g=plot("Cauchy dispersion","Inverse wavelength squared (µm⁻²)","Refractive index",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0)return invalid("Use at least three distinct wavelengths and a positive normal-dispersion slope.",g);
 const n=(l:number)=>fit.predict(1/(l/1000)**2),nr=n(r),ny=n(y),nv=n(w);if(nr<=1||ny<=1||nv<=1)return invalid("The fitted reference indices must exceed one.",g);
 const omega=(nv-nr)/(ny-1);return {metrics:[["Cauchy a",f(fit.intercept)],["Cauchy b (µm²)",f(fit.slope)],["Estimated dispersive power",f(omega)]],calculation:fitText(fit)+"\nFitted red, yellow and violet indices: "+[nr,ny,nv].map(f).join(", ")+".\nDispersive power = "+f(omega)+".",result:"Cauchy constants a = "+f(fit.intercept)+", b = "+f(fit.slope)+" µm²; estimated dispersive power = "+f(omega)+".",graph:g};}
},
{
 id:"PHYS4011-05",title:"Platinum resistance thermometer — linear calibration",
 assumption:"Use recorded known temperatures spanning the range of interest and a recorded unknown boiling-point resistance. The model assumes approximately linear platinum resistance over this range and reports α referenced to 0 °C.",
 aim:"Calibrate a platinum resistance thermometer, estimate its temperature coefficient and estimate an unknown boiling temperature.",
 apparatus:"Recorded calibration temperatures, corresponding corrected resistances and unknown boiling-point resistance.",
 theory:"Over a limited range R(T)≈R₀(1+αT). The intercept estimates R₀ and the slope equals R₀α.",
 formula:"Fit R(Ω) versus T(°C). α=slope/intercept; Tunknown=(Runknown−intercept)/slope.",
 precautions:"Use resistance readings corrected for the actual measurement method. An unknown resistance must lie within the measured calibration range; do not assume a boiling point is exactly 100 °C. "+common,
 parameters:[pos("Recorded unknown boiling-point resistance (Ω)")],columns:[v("Known calibration temperature (°C)",-273.15,2000,true),pos("Corrected resistance (Ω)")],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[R]){const pts=rows.map(([t,r])=>p(t,r)),g=plot("Platinum thermometer calibration","Temperature (°C)","Resistance (Ω)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0||fit.intercept<=0)return invalid("Use three distinct temperatures, positive slope and positive zero-degree intercept.",g);
 const T=(R-fit.intercept)/fit.slope;if(T<Math.min(...pts.map(x=>x.x))-1e-8||T>Math.max(...pts.map(x=>x.x))+1e-8)return invalid("Unknown temperature lies outside the fitted calibration range.",g);
 return {metrics:[["Estimated R₀ (Ω)",f(fit.intercept)],["Temperature coefficient (°C⁻¹)",f(fit.slope/fit.intercept)],["Estimated boiling temperature (°C)",f(T)]],calculation:fitText(fit)+"\nα = "+f(fit.slope/fit.intercept)+" °C⁻¹; unknown T = "+f(T)+" °C.",result:"Temperature coefficient = "+f(fit.slope/fit.intercept)+" °C⁻¹; estimated boiling temperature = "+f(T)+" °C.",graph:g};}
},
{
 id:"PHYS4011-06",title:"Thermocouple — null and direct linear calibration",
 assumption:"Use paired recorded null-method and direct-method EMFs for the same known temperature differences within a limited approximately linear range and consistent reference-junction temperature.",
 aim:"Estimate thermocouple sensitivity by both methods and compare their calibration.",
 apparatus:"Recorded temperature differences and measured EMFs from both supervised calibration methods.",
 theory:"The local Seebeck sensitivity is the slope of EMF versus junction temperature difference. Comparing independently fitted slopes and paired observations quantifies method agreement.",
 formula:"Fit E(mV) versus ΔT(°C) separately for each method. Sensitivity = 1000 × slope in µV/K. RMS difference = √mean[(E_null−E_direct)²].",
 precautions:"Use signed EMF readings with the same polarity convention throughout. The linear model does not capture broad-range thermocouple curvature. "+common,
 parameters:[],columns:[signed("Junction temperature difference (°C)"),signed("Null-method EMF (mV)"),signed("Direct-method EMF (mV)")],computed:[],derive:()=>[],minRows:3,
 analyze(rows){const n=rows.map(([t,e])=>p(t,e)),d=rows.map(([t,,e])=>p(t,e)),g=plot("Null-method calibration","Temperature difference (°C)","Null-method EMF (mV)",n),a=linearFit(n),b=linearFit(d);
 if(distinct(n)<3||!a||!b||a.slope===0||b.slope===0)return invalid("Three distinct temperatures and nonzero fitted sensitivities are required.",g);
 const err=rms(rows.map(([,x,y])=>x-y));return {metrics:[["Null sensitivity (µV/K)",f(a.slope*1000)],["Direct sensitivity (µV/K)",f(b.slope*1000)],["RMS method difference (mV)",f(err)]],calculation:"Null fit: "+fitText(a)+"\nDirect fit: "+fitText(b)+"\nPaired RMS difference = "+f(err)+" mV. Graph shows the null-method fit.",result:"Null / direct sensitivities = "+f(a.slope*1000)+" / "+f(b.slope*1000)+" µV/K.",graph:g};}
},
{
 id:"PHYS5012-04",title:"Franck–Hertz — recorded peak spacing",
 assumption:"Use previously recorded, consistently identified current maxima (or consistently minima) and their consecutive integer feature numbers. This analyzes measured peak locations only.",
 aim:"Estimate the mercury excitation potential and excitation energy from repeated Franck–Hertz features.",
 apparatus:"Recorded characteristic feature indices and corresponding accelerating-potential readings.",
 theory:"Repeated characteristic features are approximately separated by the excitation potential. A fitted intercept accommodates a common potential offset; the slope gives average spacing.",
 formula:"Fit recorded potential (V) versus feature number. Excitation potential = slope (V); excitation energy numerically equals slope in eV, or slope × elementary charge in J.",
 precautions:"Do not mix maxima and minima. Features must be identified consistently; skipped features must retain the correct integer numbering. "+common,
 parameters:[],columns:[v("Feature number",0,10000,false,true),v("Recorded feature potential (V)",0,1e6)],computed:[],derive:()=>[],minRows:3,
 analyze(rows){const pts=rows.map(([i,V])=>p(i,V)),g=plot("Franck–Hertz feature spacing","Feature number","Recorded potential (V)",pts),fit=linearFit(pts);
 if(distinct(pts)!==pts.length||!fit||fit.slope<=0)return invalid("Use at least three distinct feature numbers and positive fitted spacing.",g);
 return {metrics:[["Excitation potential (V)",f(fit.slope)],["Excitation energy (eV)",f(fit.slope)],["Excitation energy (J)",f(fit.slope*1.602176634e-19)]],calculation:fitText(fit)+"\nExcitation potential = "+f(fit.slope)+" V; energy = "+f(fit.slope)+" eV.",result:"Estimated excitation potential = "+f(fit.slope)+" V.",graph:g};}
},
{
 id:"PHYS5013-09",title:"Op-amp integration and differentiation — sinusoidal gain",
 assumption:"Analyze previously recorded sinusoidal input and output amplitudes for separate ideal inverting integrator and differentiator circuits in their valid linear frequency ranges. Only magnitude response is compared; phase is not established.",
 aim:"Compare measured voltage gains of integrator and differentiator with their ideal sinusoidal magnitude responses.",
 apparatus:"Recorded frequencies, input/output amplitudes and calibrated RC values for each circuit.",
 theory:"For ideal integration |G|=1/(ωRC); for ideal differentiation |G|=ωRC. Nonideal circuits depart from these approximations.",
 formula:"Convert kΩ and nF to Ω and F; compute predicted gain using ω=2πf. Measured gain = output amplitude/input amplitude. Compare RMS gain errors separately.",
 precautions:"Use the same amplitude convention (e.g. RMS) for input and output. Do not infer waveform phase or time-domain behavior from gains alone. "+common,
 parameters:[pos("Integrator resistance (kΩ)"),pos("Integrator capacitance (nF)"),pos("Differentiator resistance (kΩ)"),pos("Differentiator capacitance (nF)")],columns:[pos("Frequency (Hz)"),pos("Integrator input amplitude (V)"),v("Integrator output amplitude (V)",0,1e6),pos("Differentiator input amplitude (V)"),v("Differentiator output amplitude (V)",0,1e6)],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[Ri,Ci,Rd,Cd]){const gains=rows.map(([freq,vi,vo,di,do_])=>[1/(2*Math.PI*freq*Ri*Ci*1e-6),vo/vi,2*Math.PI*freq*Rd*Cd*1e-6,do_/di]);
 const pts=gains.map(([ideal,actual])=>p(ideal,actual)),g=plot("Integrator magnitude comparison","Ideal gain magnitude","Measured gain magnitude",pts,"scatter");
 if(new Set(rows.map(r=>r[0])).size<3)return invalid("Use at least three distinct frequencies.",g);
 const ei=rms(gains.map(([i,m])=>m-i)),ed=rms(gains.map(([, ,i,m])=>m-i));return {metrics:[["Integrator RMS gain error",f(ei)],["Differentiator RMS gain error",f(ed)]],calculation:"Ideal / measured gain pairs, integrator: "+gains.map(([i,m])=>f(i)+" / "+f(m)).join("; ")+".\nDifferentiator: "+gains.map(([, ,i,m])=>f(i)+" / "+f(m)).join("; ")+".\nGraph shows integrator magnitude only.",result:"RMS gain deviations: integrator "+f(ei)+", differentiator "+f(ed)+".",graph:g};}
},
{
 id:"PHYS6012-04",title:"Stefan’s law — total emission power and exponent",
 assumption:"Use independently corrected total emitted radiant power (not net heat loss or electrical input power), constant effective emitting area and emissivity, and absolute temperature. The total-emission power-law model is separate from the net exchange template.",
 aim:"Test the fourth-power radiation dependence and estimate the Stefan–Boltzmann constant under the assumed gray-body model.",
 apparatus:"Recorded absolute temperatures, total emitted radiant powers, known effective area and emissivity.",
 theory:"P=εσAT⁴ predicts a log-log slope of four. Assuming exponent four, the ratio P/(εAT⁴) estimates σ.",
 formula:"Fit ln[P/(1 W)] versus ln[T/(1 K)] to estimate the exponent; independently compute mean P/(εAT⁴), with A converted from cm² to m².",
 precautions:"Use total radiant emission corrected for ambient/background and nonradiative contributions. Constant effective emissivity is an assumption. "+common,
 parameters:[v("Effective emissivity",0,1,true),pos("Effective radiating area (cm²)")],columns:[pos("Absolute temperature (K)"),pos("Corrected total emitted radiant power (W)")],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[e,A]){const pts=rows.map(([T,P])=>p(Math.log(T),Math.log(P))),g=plot("Radiation power law","ln(T / 1 K)","ln(P / 1 W)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0)return invalid("Three distinct temperatures and a positive power-law slope are required.",g);
 const sigma=avg(rows.map(([T,P])=>P/(e*A*1e-4*T**4)));return {metrics:[["Measured power-law exponent",f(fit.slope)],["Stefan–Boltzmann constant assuming exponent 4 (W/m²·K⁴)",f(sigma)]],calculation:fitText(fit)+"\nExponent = "+f(fit.slope)+". Assuming exponent four, mean σ = "+f(sigma)+" W/(m²·K⁴).",result:"Measured exponent = "+f(fit.slope)+"; fourth-power-model σ = "+f(sigma)+" W/(m²·K⁴).",graph:g};}
},
{
 id:"PHYS6014-01",title:"Crystal refractive indices — principal minimum deviations",
 assumption:"Use recorded minimum deviations for identified ordinary and principal extraordinary rays in an applicable uniaxial prism geometry at a fixed wavelength. The ordinary prism formula is valid for the principal extraordinary index only in the specified principal-direction geometry.",
 aim:"Determine ordinary and principal extraordinary refractive indices and birefringence from recorded minimum deviations.",
 apparatus:"Recorded apex angle and identified minimum deviations from the approved principal-direction prism setup.",
 theory:"For the applicable geometry n=sin[(A+D)/2]/sin(A/2). Birefringence Δn=ne−no; its sign distinguishes positive and negative uniaxial birefringence.",
 formula:"Calculate ordinary and extraordinary indices per paired observation, average separately and subtract. No classification is inferred for a nonprincipal extraordinary ray.",
 precautions:"Use a fixed wavelength, ray identification and the correct principal-direction geometry. Small differences may be inconclusive within experimental uncertainty. "+common,
 parameters:[v("Prism apex angle (°)",0,179,true)],columns:[v("Ordinary minimum deviation (°)",0,179,true),v("Principal extraordinary minimum deviation (°)",0,179,true)],computed:[],derive:()=>[],minRows:1,
 analyze(rows,[A]){if(rows.some(r=>r.some(D=>A+D>=180)))return invalid("Apex plus each deviation must be below 180°.");
 const no=avg(rows.map(([D])=>index(A,D))),ne=avg(rows.map(([,D])=>index(A,D))),delta=ne-no;
 return {metrics:[["Ordinary refractive index",f(no)],["Principal extraordinary refractive index",f(ne)],["Signed birefringence",f(delta)]],calculation:"Mean ordinary index = "+f(no)+"; mean extraordinary index = "+f(ne)+".\nΔn = "+f(delta)+".",result:"Estimated ordinary / extraordinary indices = "+f(no)+" / "+f(ne)+"; Δn = "+f(delta)+". Sign alone does not establish significance without uncertainty."};}
}
];
