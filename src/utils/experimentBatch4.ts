import {formatNumber as f,linearFit} from "./graph.ts";
import type {Template,Graph} from "./experimentReports.ts";
const v=(label:string,min:number,max:number,exclusiveMin=false,integer=false)=>({label,min,max,exclusiveMin,integer});
const rad=(d:number)=>d*Math.PI/180;
const point=(x:number,y:number)=>({x,y,dx:0,dy:0});
const plot=(title:string,xLabel:string,yLabel:string,points:Graph["points"],mode:Graph["mode"]="fit"):Graph=>({title,xLabel,yLabel,points,mode});
const invalid=(issue:string,graph?:Graph)=>({metrics:[] as [string,string][],calculation:issue,result:"Not determined from the entered readings.",issue,graph});
const mean=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/xs.length;
const common="Use genuine recorded observations in the displayed units and your instructor-approved method. The fit and repeatability do not constitute a full uncertainty analysis.";
const fitLine=(fit:NonNullable<ReturnType<typeof linearFit>>)=>"Slope = "+f(fit.slope)+"; intercept = "+f(fit.intercept)+"; R² = "+(fit.r2===null?"undefined":f(fit.r2))+".";
const distinct=(p:Graph["points"])=>new Set(p.map(x=>x.x)).size;
function average(label:string,unit:string,xs:number[],detail=""){
 if(!xs.every(x=>Number.isFinite(x)&&x>0))return invalid("The observations do not yield positive finite estimates for this model.");
 const m=mean(xs),sd=xs.length>1?Math.sqrt(xs.reduce((s,x)=>s+(x-m)**2,0)/(xs.length-1)):null;
 return {metrics:[[label+(unit?" ("+unit+")":""),f(m)],["Trials",String(xs.length)],...(sd===null?[]:[["Sample standard deviation"+(unit?" ("+unit+")":""),f(sd)]])] as [string,string][],
 calculation:"Individual estimates: "+xs.map(f).join(", ")+(unit?" "+unit:"")+".\nMean = "+f(m)+(unit?" "+unit:"")+"."+(sd===null?"":"\nSample standard deviation = "+f(sd)+(unit?" "+unit:"")+".")+(detail?"\n"+detail:""),result:label+" = "+f(m)+(unit?" "+unit:"")+"."};
}
const gratingParameters=[v("Grating line density (lines/mm)",0,1e6,true)];
const gratingColumns=[v("Diffraction order m",1,10000,false,true),v("Opposite-order separation (°)",0,179.999,true)];
const gratingDerive=([,a]:number[])=>[a/2];
const wavelengths=(rows:number[][],N:number)=>rows.map(([m,,theta])=>1e6*Math.sin(rad(theta))/(N*m));
export const batch4Templates:Template[]=[
{
 id:"PHYS4011-01",title:"Thermal conductivity — Searle’s apparatus",
 assumption:"Analyze the recorded steady-state water flow and temperature differences for a cylindrical specimen. Heat gained by the water is taken as the conducted heat; uncorrected heat loss limits accuracy.",
 aim:"Determine the thermal conductivity of a metallic rod from steady-state measurements.",
 apparatus:"Recorded rod diameter, thermometer separation, water flow and temperatures from the supervised laboratory.",
 theory:"In steady one-dimensional conduction, heat flow rate is kAΔTrod/L. The rate of sensible heat gain by water is ṁcΔTwater. Equating them under the assumed heat balance gives k.",
 formula:"k = ṁcΔTwater L/(AΔTrod); A = π(d/2)². Convert diameter mm to m, separation cm to m and water mass flow g/s to kg/s. Use specific heat in J/(kg·K).",
 precautions:"Enter steady-state differences as positive magnitudes in K or °C; the thermometer separation is along the rod, not its full length. "+common,
 parameters:[v("Rod diameter d (mm)",0,1e4,true),v("Thermometer separation L (cm)",0,1e5,true),v("Water specific heat c (J/kg·K)",0,1e7,true)],
 columns:[v("Water mass flow (g/s)",0,1e7,true),v("Water temperature rise (°C)",0,1e4,true),v("Rod temperature difference (°C)",0,1e4,true)],computed:[],derive:()=>[],minRows:1,
 analyze(rows,[d,L,c]){const area=Math.PI*(d*.001/2)**2;return average("Mean thermal conductivity","W/(m·K)",rows.map(([flow,water,rod])=>flow*.001*c*water*L*.01/(area*rod)),"Rod cross-section = "+f(area)+" m².");}
},
{
 id:"PHYS4011-02",title:"Thermal conductivity — Lee and Charlton disc",
 assumption:"Use steady-state face temperature difference and the magnitude of the receiver cooling rate evaluated at its steady-state temperature, already corrected for the actual heat-loss geometry if required. Receiver heat capacity must match the approved cooling model.",
 aim:"Estimate thermal conductivity of a poor conductor from the steady heat balance and measured cooling rate.",
 apparatus:"Recorded specimen diameter/thickness, receiver effective heat capacity, temperature difference and corrected cooling-rate measurements.",
 theory:"At steady state, conductive heat flow through the specimen is equated to receiver heat loss. If C is the effective receiver heat capacity and s the corresponding cooling-rate magnitude, the modeled loss is Cs. The specimen conducts kAΔT/x.",
 formula:"k = Cs x/(AΔT), A = π(d/2)². Convert thickness and diameter from mm to m; convert cooling rate K/min to K/s. C is in J/K.",
 precautions:"Do not use an arbitrary average cooling slope: rate must correspond to the appropriate temperature and heat-loss geometry. Apply any apparatus-specific surface-area correction before entry. "+common,
 parameters:[v("Specimen thickness x (mm)",0,1e4,true),v("Specimen diameter d (mm)",0,1e4,true),v("Effective receiver heat capacity C (J/K)",0,1e8,true)],
 columns:[v("Steady face temperature difference (°C)",0,1e4,true),v("Corrected cooling rate magnitude (K/min)",0,1e6,true)],computed:[],derive:()=>[],minRows:1,
 analyze(rows,[x,d,C]){const A=Math.PI*(d*.001/2)**2;return average("Mean thermal conductivity","W/(m·K)",rows.map(([delta,s])=>C*(s/60)*x*.001/(A*delta)),"Specimen cross-section = "+f(A)+" m².");}
},
{
 id:"PHYS4011-08",title:"Temperature coefficient of resistance — Carey Foster bridge",
 assumption:"Use resistance values already determined from your approved Carey Foster bridge calibration. Fit the approximately linear resistance-temperature relationship for one specimen.",
 aim:"Determine the temperature coefficient of resistance at 0°C from calibrated resistance data.",
 apparatus:"Recorded bridge-derived resistances and specimen temperatures.",
 theory:"For a limited temperature range, resistance may be approximated by R(t) = R₀(1 + αt), with t in °C and α referenced to 0°C.",
 formula:"Fit R (Ω) = mt + c. R₀ = c and α = m/c in K⁻¹. A negative coefficient is possible; the fitted R₀ must be positive.",
 precautions:"Apply bridge and lead-resistance corrections before entry. A long extrapolation to 0°C or a nonlinear sample may invalidate the coefficient. "+common,
 parameters:[],columns:[v("Specimen temperature (°C)",-273.15,1e4,true),v("Calibrated resistance (Ω)",0,1e12,true)],computed:[],derive:()=>[],minRows:3,
 analyze(rows){const pts=rows.map(([T,R])=>point(T,R)),g=plot("Resistance versus temperature","Temperature (°C)","Resistance (Ω)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.intercept<=0)return invalid("Use three distinct temperatures and a positive fitted resistance at 0°C.",g);
 const alpha=fit.slope/fit.intercept;return {metrics:[["Temperature coefficient (K⁻¹)",f(alpha)],["Fitted R₀ (Ω)",f(fit.intercept)],["R²",fit.r2===null?"Undefined":f(fit.r2)]],calculation:fitLine(fit)+"\nα = "+f(alpha)+" K⁻¹.",result:"Estimated temperature coefficient of resistance at 0°C = "+f(alpha)+" K⁻¹.",graph:g};}
},
{
 id:"PHYS5013-01",title:"PN junction diode / LED — forward V–I characteristic",
 assumption:"Analyze one device and its recorded forward-bias characteristic at a time. The output is a measured curve and observed static resistance, not an inferred turn-on threshold or reverse characteristic.",
 aim:"Plot the forward voltage-current characteristic and calculate the static resistance of a selected diode or LED.",
 apparatus:"Recorded forward voltage and current magnitudes from the supervised electronics laboratory.",
 theory:"Diodes have a nonlinear forward characteristic. The static resistance at a nonzero current is V/I; it is not the small-signal differential resistance dV/dI.",
 formula:"Static R (Ω) = 1000V(V)/I(mA). Plot measured current versus voltage. Report the highest-current sampled point and its static resistance.",
 precautions:"Record one device’s readings per report and identify it in lab notes. Forward and reverse curves require separate treatment. Do not infer a unique knee voltage from the largest measured current. "+common,
 parameters:[],columns:[v("Forward voltage magnitude (V)",0,1e6),v("Forward current magnitude (mA)",0,1e8)],computed:[],derive:()=>[],minRows:3,
 analyze(rows){const sorted=rows.slice().sort((a,b)=>a[0]-b[0]),pts=sorted.map(([V,I])=>point(V,I)),g=plot("Forward diode characteristic","Forward voltage (V)","Forward current (mA)",pts,"connect");
 if(distinct(pts)<3||distinct(pts)!==pts.length)return invalid("Use at least three different voltages, one reading per voltage.",g);
 const [V,I]=sorted.reduce((a,b)=>b[1]>a[1]?b:a);if(I<=0)return invalid("A positive measured current is required to calculate static resistance.",g);
 const R=1000*V/I;
 return {metrics:[["Highest sampled current (mA)",f(I)],["Voltage at that point (V)",f(V)],["Static resistance at that point (Ω)",f(R)]],calculation:"R = 1000 × "+f(V)+"/"+f(I)+" = "+f(R)+" Ω at the highest-current recorded point.",result:"Recorded forward characteristic; static resistance at the highest-current sampled point = "+f(R)+" Ω.",graph:g};}
},
{
 id:"PHYS5013-04",title:"Common-emitter BJT — fixed-base-current output characteristic",
 assumption:"Use recorded active-region collector-current readings at one fixed base-current magnitude. Analyze one output curve per report; complete input-characteristic or multi-base-current families remain manual.",
 aim:"Plot the active-region output characteristic and estimate DC current gain for a common-emitter transistor.",
 apparatus:"Recorded common-emitter collector-emitter voltages, collector currents and independently recorded fixed base current.",
 theory:"DC current gain β = IC/IB. In the active region β depends on bias and device characteristics; average it only over the chosen recorded region.",
 formula:"β = 1000 × IC(mA)/IB(µA). Plot IC versus VCE; average the individual DC current-gain estimates.",
 precautions:"Use magnitude readings from the approved active region and a single fixed base current; DC current gain is not incremental AC gain. "+common,
 parameters:[v("Fixed base current magnitude (µA)",0,1e8,true)],columns:[v("Collector-emitter voltage magnitude (V)",0,1e6),v("Collector current magnitude (mA)",0,1e8,true)],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[IB]){const sorted=rows.slice().sort((a,b)=>a[0]-b[0]),pts=sorted.map(([V,I])=>point(V,I)),g=plot("BJT active-region output","Collector-emitter voltage (V)","Collector current (mA)",pts,"connect");
 if(distinct(pts)<3||distinct(pts)!==pts.length)return invalid("Use at least three different VCE readings, one per voltage.",g);
 return {...average("Mean DC current gain","",rows.map(([,I])=>1000*I/IB)),graph:g};}
},
{
 id:"PHYS5013-07",title:"IC 741 — inverting or non-inverting DC amplifier",
 assumption:"Analyze the recorded linear, unsaturated DC input/output values for one configuration. Select 1 for inverting or 2 for non-inverting. Rf and Rg are the measured feedback resistor and input/ground-path resistor.",
 aim:"Measure voltage gain of an op-amp and compare it with the ideal closed-loop model.",
 apparatus:"Recorded signed DC input/output voltages and resistor values from the supervised amplifier experiment.",
 theory:"For ideal negative feedback, inverting gain is −Rf/Rg and non-inverting gain is 1 + Rf/Rg. A linear fit of Vout against Vin estimates measured gain and offset.",
 formula:"Fit Vout = mVin + c. Gain = m. Ideal gain = −Rf/Rg (configuration 1) or 1 + Rf/Rg (configuration 2). Percentage deviation = 100|m − ideal|/|ideal|.",
 precautions:"Use only unsaturated readings from the matching configuration, with signed voltage and consistent resistor units. The gain is based on the measured data, not assumed ideal. "+common,
 parameters:[v("Configuration (1 = inverting; 2 = non-inverting)",1,2,false,true),v("Feedback resistance Rf (kΩ)",0,1e9,true),v("Input/ground resistance Rg (kΩ)",0,1e9,true)],
 columns:[v("Signed input voltage (V)",-1e6,1e6),v("Signed output voltage (V)",-1e6,1e6)],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[mode,Rf,Rg]){const pts=rows.map(([x,y])=>point(x,y)),g=plot("Op-amp transfer characteristic","Input voltage (V)","Output voltage (V)",pts),fit=linearFit(pts),ideal=mode===1?-Rf/Rg:1+Rf/Rg;
 if(distinct(pts)<3||!fit||fit.slope*ideal<=0)return invalid("Use three different input voltages and a gain sign matching the selected configuration.",g);
 const dev=100*Math.abs(fit.slope-ideal)/Math.abs(ideal);
 return {metrics:[["Measured voltage gain",f(fit.slope)],["Ideal voltage gain",f(ideal)],["Percentage deviation",f(dev)+"%"],["Fitted output offset (V)",f(fit.intercept)]],calculation:fitLine(fit)+"\nIdeal gain = "+f(ideal)+"; deviation = "+f(dev)+"%.",result:"Measured voltage gain = "+f(fit.slope)+"; ideal model = "+f(ideal)+"; deviation = "+f(dev)+"%.",graph:g};}
},
{
 id:"PHYS5012-03",title:"Hydrogen H-alpha — wavelength and wavenumber",
 assumption:"Use already recorded normal-incidence grating angles for the identified H-alpha line (Hα, red Balmer line). Enter the angular separation of symmetric opposite diffraction orders.",
 aim:"Determine wavelength and spectroscopic wavenumber of the hydrogen H-alpha line.",
 apparatus:"Recorded grating density and calibrated angular separation readings for H-alpha.",
 theory:"At normal incidence a principal diffraction order satisfies mλ = d sin θ. For opposite orders θ is half their angular separation. Spectroscopic wavenumber is reciprocal wavelength (not angular wavenumber).",
 formula:"For N lines/mm, λ(nm) = 10⁶ sin θ/(Nm). Wavenumber (m⁻¹) = 10⁹/λ(nm). Report arithmetic means of individual estimates.",
 precautions:"Use only the identified H-alpha line and corrected symmetric-order separation. Record whether the wavelength convention is air or vacuum. "+common,
 parameters:gratingParameters,columns:gratingColumns,computed:["Diffraction angle θ (°)"],derive:gratingDerive,minRows:1,
 analyze(rows,[N]){const ls=wavelengths(rows,N),a=average("Mean H-alpha wavelength","nm",ls);if(a.metrics.length===0)return a;const wn=mean(ls.map(l=>1e9/l));return {...a,metrics:[...a.metrics,["Mean wavenumber (m⁻¹)",f(wn)]] as [string,string][],calculation:a.calculation+"\nMean reciprocal wavelength = "+f(wn)+" m⁻¹.",result:a.result+" Mean wavenumber = "+f(wn)+" m⁻¹."};}
},
{
 id:"PHYS6014-04",title:"Rydberg constant — hydrogen Balmer series",
 assumption:"Use identified Balmer transitions terminating at n = 2, with recorded wavelengths converted to vacuum values if required. Fit an unconstrained line; the ideal intercept is zero.",
 aim:"Estimate Rydberg constant for hydrogen from measurements of multiple Balmer wavelengths.",
 apparatus:"Recorded identified Balmer upper quantum numbers and corresponding calibrated wavelengths.",
 theory:"For Balmer transitions, 1/λ = R_H(1/2² − 1/n²). A plot of reciprocal wavelength versus the quantum-number expression has slope R_H in consistent units.",
 formula:"x = 1/4 − 1/n²; y = 1000/λ(nm) in µm⁻¹. Fit y = mx + c. R_H = m × 10⁶ m⁻¹. The intercept should ideally be zero.",
 precautions:"Use hydrogen Balmer lines with correctly assigned n ≥ 3. Air/vacuum conventions and calibration affect the result; the unconstrained intercept is a diagnostic, not an extra physical constant. "+common,
 parameters:[],columns:[v("Upper quantum number n",3,1000,false,true),v("Calibrated vacuum wavelength (nm)",0,1e7,true)],computed:["1/4 − 1/n²","Reciprocal wavelength (µm⁻¹)"],derive:([n,l])=>[.25-1/n**2,1000/l],minRows:3,
 analyze(rows){const pts=rows.map(([,,x,y])=>point(x,y)),g=plot("Balmer-series regression","1/4 − 1/n²","Reciprocal wavelength (µm⁻¹)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0)return invalid("Use at least three distinct upper quantum numbers with a positive fitted slope.",g);
 const R=fit.slope*1e6;return {metrics:[["Hydrogen Rydberg constant (m⁻¹)",f(R)],["Intercept (µm⁻¹)",f(fit.intercept)],["R²",f(fit.r2??0)]],calculation:fitLine(fit)+"\nR_H = slope × 10⁶ = "+f(R)+" m⁻¹.",result:"Estimated hydrogen Rydberg constant = "+f(R)+" m⁻¹.",graph:g};}
},
{
 id:"PHYS6014-05",title:"Laser wavelength — plane diffraction grating",
 assumption:"Analyze recorded normal-incidence symmetric-order angular separations for one light source. This is a data-analysis template, not an equipment operation guide.",
 aim:"Determine wavelength from calibrated diffraction grating measurements.",
 apparatus:"Recorded grating line density and angular separation data supplied by the supervised optics laboratory.",
 theory:"For normal incidence, diffraction maxima satisfy mλ = d sin θ; symmetric opposite orders have angular separation 2θ.",
 formula:"d = 1/(1000N) m for N lines/mm. λ(nm) = 10⁶ sin(θ)/(Nm). Use θ equal to half the entered separation.",
 precautions:"Use the same source, positive order magnitude and corrected opposite-order separation. Follow all laboratory safety guidance. "+common,
 parameters:gratingParameters,columns:gratingColumns,computed:["Diffraction angle θ (°)"],derive:gratingDerive,minRows:1,
 analyze(rows,[N]){return average("Mean wavelength","nm",wavelengths(rows,N));}
},
{
 id:"PHYS6012-06",title:"Boltzmann constant — forward diode exponential region",
 assumption:"Use independently known ideality factor and constant absolute junction temperature. Analyze only recorded forward measurements from the selected exponential-current region; otherwise k and ideality factor cannot be independently inferred.",
 aim:"Estimate Boltzmann constant from a diode current-voltage exponential fit.",
 apparatus:"Recorded diode forward voltage/current data, independently known ideality factor and junction temperature.",
 theory:"In the forward exponential regime, I ≈ I₀ exp(eV/(ηkT)). Thus ln(I/1 mA) is approximately linear in V with slope e/(ηkT), for a constant temperature and known ideality factor η.",
 formula:"Fit y = ln(I/[1 mA]) against voltage V. k = e/(ηTs), with s the slope in V⁻¹, T in kelvin and e = 1.602176634 × 10⁻¹⁹ C.",
 precautions:"Use positive currents, independently established ideality factor, and only the selected exponential region. Series resistance, temperature variation and nonideal effects bias the estimate. "+common,
 parameters:[v("Known diode ideality factor η",0,100,true),v("Junction temperature T (K)",0,1e5,true)],columns:[v("Recorded forward voltage (V)",0,1e6),v("Recorded forward current (mA)",0,1e8,true)],computed:["ln(I / 1 mA)"],derive:([,I])=>[Math.log(I)],minRows:3,
 analyze(rows,[eta,T]){const pts=rows.map(([V,,logI])=>point(V,logI)),g=plot("Diode exponential-region fit","Forward voltage (V)","ln(I / 1 mA)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0)return invalid("Use at least three distinct voltages, positive currents and a positive logarithmic slope.",g);
 const k=1.602176634e-19/(eta*T*fit.slope),error=100*Math.abs(k-1.380649e-23)/1.380649e-23;
 return {metrics:[["Boltzmann constant (J/K)",f(k)],["Logarithmic slope (V⁻¹)",f(fit.slope)],["Percentage deviation",f(error)+"%"],["R²",f(fit.r2??0)]],calculation:fitLine(fit)+"\nk = e/(ηTs) = "+f(k)+" J/K.\nDeviation from defined SI value 1.380649 × 10⁻²³ J/K = "+f(error)+"%.",result:"Estimated Boltzmann constant = "+f(k)+" J/K; deviation = "+f(error)+"%.",graph:g};}
}
];
