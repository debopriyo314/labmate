import { formatNumber as f, linearFit } from "./graph.ts";
import type { Template, Graph } from "./experimentReports.ts";
const v=(label:string,min:number,max:number,exclusiveMin=false,integer=false)=>({label,min,max,exclusiveMin,integer});
const rad=(d:number)=>d*Math.PI/180;
const point=(x:number,y:number)=>({x,y,dx:0,dy:0});
const plot=(title:string,xLabel:string,yLabel:string,points:Graph["points"],mode:Graph["mode"]="fit"):Graph=>({title,xLabel,yLabel,points,mode});
const invalid=(issue:string,graph?:Graph)=>({metrics:[] as [string,string][],calculation:issue,result:"Not determined from the entered readings.",issue,graph});
const mean=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/xs.length;
const common="Use genuine measured observations in the stated units. The calculated spread or fit quality is not full measurement uncertainty. Follow the instructor-approved laboratory method.";
const fitLine=(fit:NonNullable<ReturnType<typeof linearFit>>)=>"Slope = "+f(fit.slope)+"; intercept = "+f(fit.intercept)+"; R² = "+(fit.r2===null?"undefined":f(fit.r2))+".";
const distinct=(points:Graph["points"])=>new Set(points.map(p=>p.x)).size;
function average(label:string,unit:string,xs:number[]){
 if(!xs.every(x=>Number.isFinite(x)&&x>0))return invalid("This model requires positive, finite estimates. Check the readings and conventions.");
 const m=mean(xs),sd=xs.length>1?Math.sqrt(xs.reduce((s,x)=>s+(x-m)**2,0)/(xs.length-1)):null;
 const suffix=unit?" "+unit:"";
 return {metrics:[[label+(unit?" ("+unit+")":""),f(m)],["Trials",String(xs.length)],...(sd===null?[]:[["Sample standard deviation"+(unit?" ("+unit+")":""),f(sd)]])] as [string,string][],calculation:"Individual estimates: "+xs.map(f).join(", ")+suffix+".\nMean = "+f(m)+suffix+"."+(sd===null?"":"\nSample standard deviation = "+f(sd)+suffix+"."),result:label+" = "+f(m)+suffix+"."};
}
export const batch3Templates:Template[]=[
{
 id:"PHYS2011-03",title:"Free fall — acceleration and velocity from digital timing",
 assumption:"Use recorded fall distances and elapsed times from release at rest, with the same release/timing convention. The fit permits a constant position offset, not arbitrary initial velocity.",
 aim:"Determine gravitational acceleration and estimated final velocity from free-fall timing measurements.",
 apparatus:"Recorded digital timing and fall-distance readings from the supervised laboratory.",
 theory:"Ignoring drag and assuming release from rest, downward displacement satisfies h = ½gt². Thus h versus t² is linear and the slope is g/2; instantaneous speed from release is gt.",
 formula:"Fit distance h (m) versus t² (s²). g = 2 × slope. Estimate speed at the longest recorded elapsed time using v = gt. Enter distance in cm; convert to metres.",
 precautions:"Use times measured from release; a timing offset or nonzero initial velocity is not removed by a position intercept. "+common,
 parameters:[],columns:[v("Elapsed time t (s)",0,1e4,true),v("Fall distance h (cm)",0,1e7)],computed:["t² (s²)"],derive:([t])=>[t*t],minRows:3,
 analyze(rows){const pts=rows.map(([,h,t2])=>point(t2,h*.01)),g=plot("Free fall","Elapsed time squared (s²)","Fall distance (m)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0)return invalid("Enter at least three distinct elapsed times with a positive distance slope.",g);
 const gravity=2*fit.slope,time=Math.max(...rows.map(r=>r[0])),speed=gravity*time;
 return {metrics:[["Gravitational acceleration (m/s²)",f(gravity)],["Speed at longest time (m/s)",f(speed)],["Longest elapsed time (s)",f(time)],["R²",f(fit.r2??0)]],calculation:fitLine(fit)+"\ng = 2 × slope = "+f(gravity)+" m/s².\nv("+f(time)+" s) = gt = "+f(speed)+" m/s.",result:"Estimated g = "+f(gravity)+" m/s²; speed at "+f(time)+" s ≈ "+f(speed)+" m/s.",graph:g};}
},
{
 id:"PHYS2011-04",title:"Young’s modulus of wire — calibrated optical-lever extension",
 assumption:"Use a uniform circular wire and extension already converted from optical-lever readings to actual axial extension. The optical-lever geometry/calibration depends on the apparatus and is not inferred.",
 aim:"Determine Young’s modulus of a wire from its elastic load-extension relationship.",
 apparatus:"Recorded wire dimensions, load and calibrated axial extensions from the supervised optical-lever experiment.",
 theory:"In the linear elastic region, stress σ = F/A and strain ε = ΔL/L. Their ratio is Young’s modulus, and a stress versus strain regression estimates Y.",
 formula:"A = π(d/2)²; F = mg; ε = ΔL/L; σ = F/A. Fit σ (Pa) versus ε (dimensionless), so Y = slope. Convert diameter, length and extension consistently.",
 precautions:"Use actual calibrated wire extension, not a raw scale deflection; use diameter (not radius) and remain within the approved linear-elastic data range. "+common,
 parameters:[v("Unstretched wire length L (cm)",0,1e6,true),v("Wire diameter d (mm)",0,1e4,true),v("Local g (m/s²)",0,100,true)],
 columns:[v("Added mass (g)",0,1e7),v("Calibrated axial extension (mm)",0,1e5)],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[L,d,g0]){const area=Math.PI*(d*.001/2)**2,pts=rows.map(([mass,ext])=>point(ext*.001/(L*.01),mass*.001*g0/area)),g=plot("Wire stress–strain","Axial strain","Stress (Pa)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0)return invalid("Use three distinct extensions and a positive stress–strain slope.",g);
 return {metrics:[["Young’s modulus (Pa)",f(fit.slope)],["Cross-sectional area (m²)",f(area)],["R²",f(fit.r2??0)]],calculation:fitLine(fit)+"\nY = "+f(fit.slope)+" Pa ("+f(fit.slope/1e9)+" GPa).",result:"Experimental Young’s modulus = "+f(fit.slope)+" Pa.",graph:g};}
},
{
 id:"PHYS3012-01",title:"Sonometer — frequency calibration and unknown fork",
 assumption:"Fundamental resonance on the same string at unchanged tension and linear density. Use known tuning-fork frequencies and their recorded resonant lengths, plus the unknown fork’s measured length.",
 aim:"Estimate the frequency of an unknown tuning fork from a sonometer calibration.",
 apparatus:"Recorded reference tuning-fork frequencies and resonant string lengths, and the unknown fork’s measured length.",
 theory:"For a stretched string fixed at both ends, fundamental frequency f = u/(2ℓ), where u is transverse wave speed. A plot of f against reciprocal length is linear under constant tension and density.",
 formula:"Fit f (Hz) = a × (1/ℓ in cm⁻¹) + b. Estimate unknown frequency using its reciprocal measured length. In the ideal model b = 0 and u = 2a/100 m/s.",
 precautions:"Use the same tension and fundamental mode. Predictions outside the calibration length range are extrapolations. "+common,
 parameters:[v("Unknown fork resonance length (cm)",0,1e6,true)],columns:[v("Known fork frequency (Hz)",0,1e8,true),v("Resonant length ℓ (cm)",0,1e6,true)],computed:["1/ℓ (cm⁻¹)"],derive:([,L])=>[1/L],minRows:3,
 analyze(rows,[L]){const pts=rows.map(([freq,,x])=>point(x,freq)),g=plot("Sonometer calibration","Reciprocal length (cm⁻¹)","Known frequency (Hz)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0)return invalid("Use at least three distinct calibration lengths and a positive slope.",g);
 const freq=fit.predict(1/L);if(!(freq>0&&Number.isFinite(freq)))return invalid("The calibration predicts a nonpositive or invalid frequency. Check the data and range.",g);
 const lengths=rows.map(r=>r[1]),warning=L<Math.min(...lengths)||L>Math.max(...lengths)?" The unknown length lies outside the reference range (extrapolation).":"";
 return {metrics:[["Unknown frequency (Hz)",f(freq)],["Calibration slope (Hz·cm)",f(fit.slope)],["R²",f(fit.r2??0)]],calculation:fitLine(fit)+"\nPredicted frequency = "+f(freq)+" Hz."+warning,result:"Estimated unknown tuning-fork frequency = "+f(freq)+" Hz."+warning,graph:g};}
},
{
 id:"PHYS3012-10",title:"Polarimeter — solution concentration",
 assumption:"Use an already calibrated polarimeter and independently known specific rotation at the same wavelength and temperature. Enter signed, baseline-corrected rotations; concentration is in g/mL.",
 aim:"Determine the concentration of an optically active solution from recorded rotation.",
 apparatus:"Recorded polarimeter rotations, tube path length and known specific rotation for the solute.",
 theory:"Optical rotation for a given wavelength and temperature is proportional to the optical path length and concentration: α = [α]ℓc under the stated convention.",
 formula:"c = α/([α]ℓ), where α is in degrees, ℓ in dm, c in g/mL and specific rotation in degrees·mL/(dm·g). Average concentration estimates.",
 precautions:"Specific rotation and observed rotation must use matching sign conventions. Subtract the blank rotation before entry. Instrument calibration itself remains a manual step. "+common,
 parameters:[v("Specific rotation (°·mL/(dm·g))",-1e6,1e6),v("Tube path length (dm)",0,1e4,true)],columns:[v("Corrected signed rotation (°)",-360,360)],computed:[],derive:()=>[],minRows:1,
 analyze(rows,[specific,L]){if(specific===0)return invalid("Specific rotation must not be zero.");const cs=rows.map(([a])=>a/(specific*L));if(!cs.every(c=>c>=0&&Number.isFinite(c)))return invalid("Observed rotations and specific rotation have incompatible signs.");
 const c=mean(cs);return {metrics:[["Mean concentration (g/mL)",f(c)],["Mean concentration (g/100 mL)",f(100*c)],["Trials",String(cs.length)]],calculation:"Individual concentrations (g/mL): "+cs.map(f).join(", ")+".\nMean = "+f(c)+" g/mL.",result:"Mean concentration = "+f(c)+" g/mL ("+f(100*c)+" g/100 mL)."};}
},
{
 id:"PHYS4011-04",title:"Thermocouple EMF versus temperature — measured characteristic",
 assumption:"Reference junction temperature and polarity are unchanged throughout the recorded sweep. Enter signed EMF in mV and junction temperature in °C.",
 aim:"Plot thermoelectric EMF against hot-junction temperature and characterize its measured variation.",
 apparatus:"Recorded thermocouple temperatures and EMF from the supervised laboratory.",
 theory:"Thermoelectric EMF depends on the difference in junction temperatures through the temperature-dependent Seebeck coefficient. Its variation need not be exactly linear; a secant sensitivity describes only a specified interval.",
 formula:"Average sensitivity over the measured interval S = [E(Tmax) − E(Tmin)]/[Tmax − Tmin], in mV/°C. Report the recorded curve without forcing a linear fit.",
 precautions:"Keep the reference junction fixed and use consistent EMF polarity. The secant sensitivity is not an instantaneous Seebeck coefficient or a full calibration. "+common,
 parameters:[v("Fixed reference-junction temperature (°C)",-273.15,1e4,true)],columns:[v("Measured junction temperature (°C)",-273.15,1e4,true),v("Signed measured EMF (mV)",-1e6,1e6)],computed:[],derive:()=>[],minRows:3,
 analyze(rows){const sorted=rows.slice().sort((a,b)=>a[0]-b[0]),pts=sorted.map(([T,E])=>point(T,E)),g=plot("Thermocouple characteristic","Junction temperature (°C)","Signed EMF (mV)",pts,"connect");
 if(distinct(pts)<3||distinct(pts)!==pts.length)return invalid("Use at least three distinct temperatures and one reading per temperature (average repeats first).",g);
 const [T1,E1]=sorted[0],[T2,E2]=sorted[sorted.length-1],s=(E2-E1)/(T2-T1);
 return {metrics:[["Average sensitivity (mV/°C)",f(s)],["Temperature interval (°C)",f(T2-T1)],["EMF change (mV)",f(E2-E1)]],calculation:"S = ["+f(E2)+" − ("+f(E1)+")]/["+f(T2)+" − ("+f(T1)+")] = "+f(s)+" mV/°C.",result:"Average measured sensitivity = "+f(s)+" mV/°C over "+f(T1)+" to "+f(T2)+" °C.",graph:g};}
},
{
 id:"PHYS4011-09",title:"Linear thermal expansion — travelling microscope",
 assumption:"Use measured axial length changes already corrected using the approved microscope setup, all relative to a common reference. Enter the original specimen length at that reference.",
 aim:"Estimate the linear thermal expansion coefficient of a specimen from its length change with temperature.",
 apparatus:"Recorded travelling-microscope length changes, original specimen length and temperatures.",
 theory:"For approximately constant linear expansion coefficient α over a limited range, ΔL = αL₀ΔT. A fitted slope of length change against temperature gives αL₀.",
 formula:"α = slope(ΔL vs ΔT)/L₀. Enter ΔL and L₀ in mm and ΔT in °C (temperature difference is numerically equal in K).",
 precautions:"Use signed length changes and temperature changes from the same reference; avoid raw microscope coordinates unless already calibrated to axial length change. "+common,
 parameters:[v("Original specimen length L₀ (mm)",0,1e7,true)],columns:[v("Temperature change ΔT (°C)",-1e4,1e4),v("Measured length change ΔL (mm)",-1e5,1e5)],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[L]){const pts=rows.map(([T,x])=>point(T,x)),g=plot("Linear thermal expansion","Temperature change (°C)","Length change (mm)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||!Number.isFinite(fit.slope))return invalid("Use at least three distinct temperature changes.",g);
 const alpha=fit.slope/L;
 return {metrics:[["Linear expansion coefficient (K⁻¹)",f(alpha)],["Slope (mm/K)",f(fit.slope)],["R²",fit.r2===null?"Undefined":f(fit.r2)]],calculation:fitLine(fit)+"\nα = "+f(fit.slope)+"/"+f(L)+" = "+f(alpha)+" K⁻¹.",result:"Estimated linear expansion coefficient = "+f(alpha)+" K⁻¹.",graph:g};}
},
{
 id:"PHYS4011-10",title:"Pressure coefficient of air — constant volume",
 assumption:"Use recorded absolute (not gauge) pressure at Celsius temperatures, with fixed gas quantity and volume. The fit estimates the reference pressure at 0°C.",
 aim:"Determine the pressure coefficient of air at constant volume from pressure-temperature readings.",
 apparatus:"Recorded absolute pressure and temperature observations from the supervised laboratory.",
 theory:"The ideal-gas relation at fixed volume and amount gives P ∝ T(K). In Celsius, the model is P = P₀(1 + γt), with γ the fractional pressure change per degree at 0°C.",
 formula:"Fit absolute P (kPa) = mt(°C) + c. Then P₀ = c and γ = m/c in K⁻¹. Both slope and intercept must be positive for this model.",
 precautions:"Do not use gauge pressure. Account for atmospheric pressure and other corrections according to the instructor-approved method prior to entry. Extrapolation to 0°C may introduce error. "+common,
 parameters:[],columns:[v("Gas temperature t (°C)",-273.15,1e4,true),v("Absolute gas pressure P (kPa)",0,1e8,true)],computed:[],derive:()=>[],minRows:3,
 analyze(rows){const pts=rows.map(([T,P])=>point(T,P)),g=plot("Constant-volume pressure","Temperature (°C)","Absolute pressure (kPa)",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0||fit.intercept<=0)return invalid("Use at least three distinct temperatures with a positive slope and positive 0°C intercept.",g);
 const gamma=fit.slope/fit.intercept;
 return {metrics:[["Pressure coefficient (K⁻¹)",f(gamma)],["Fitted P₀ (kPa)",f(fit.intercept)],["R²",f(fit.r2??0)]],calculation:fitLine(fit)+"\nγ = slope/intercept = "+f(gamma)+" K⁻¹.",result:"Experimental pressure coefficient = "+f(gamma)+" K⁻¹.",graph:g};}
},
{
 id:"PHYS6012-05",title:"Refractive index — calibrated total-internal-reflection angle",
 assumption:"Use the actual internal critical angle measured from the interface normal, after any Gaussian-eyepiece or apparatus calibration. Light is incident from the sample into a known lower-index medium.",
 aim:"Determine the refractive index of a glass or liquid sample using total internal reflection.",
 apparatus:"Recorded calibrated critical-angle readings and known index of the lower-index medium.",
 theory:"At the critical angle, the refracted ray is tangent to the interface. Snell’s law then gives n₁ sin θc = n₂, with n₁ > n₂.",
 formula:"n₁ = n₂/sin θc, using degrees converted to radians. Average individual estimates for a single sample.",
 precautions:"Use the internal critical angle, not the raw eyepiece angle or the complement. Analyze one sample at a time. "+common,
 parameters:[v("Known lower-medium refractive index n₂",0,1e4,true)],columns:[v("Calibrated critical angle θc (°)",0,89.999,true)],computed:[],derive:()=>[],minRows:1,
 analyze(rows,[n2]){return average("Mean sample refractive index","",rows.map(([theta])=>n2/Math.sin(rad(theta))));}
},
{
 id:"PHYS6012-07",title:"Cauchy’s dispersion relation — refractive index regression",
 assumption:"Use already determined refractive indices for known spectral wavelengths in a transparent region of normal dispersion. This template fits the two-term Cauchy model; raw prism-angle conversion is separate.",
 aim:"Investigate Cauchy’s dispersion relation and estimate its two coefficients.",
 apparatus:"Recorded spectral wavelengths and corresponding refractive indices determined with the approved prism-spectrometer method.",
 theory:"For a transparent spectral range away from absorption, a two-term empirical Cauchy model approximates n(λ) = A + B/λ². A plot of n versus reciprocal squared wavelength is linear in this approximation.",
 formula:"Convert wavelength from nm to µm; x = 1/λ² (µm⁻²). Fit n = A + Bx, where A is dimensionless and B is in µm².",
 precautions:"Use wavelengths and indices from the same material and spectral range. The two-term fit is not a general description near absorption bands. "+common,
 parameters:[],columns:[v("Spectral wavelength λ (nm)",0,1e7,true),v("Measured refractive index n",0,1e4,true)],computed:["1/λ² (µm⁻²)"],derive:([lambda])=>[1/(lambda*.001)**2],minRows:3,
 analyze(rows){const pts=rows.map(([,n,x])=>point(x,n)),g=plot("Cauchy dispersion","Reciprocal squared wavelength (µm⁻²)","Refractive index",pts),fit=linearFit(pts);
 if(distinct(pts)<3||!fit||fit.slope<=0||fit.intercept<=0)return invalid("Use at least three distinct wavelengths with positive normal-dispersion slope and intercept.",g);
 return {metrics:[["Cauchy A",f(fit.intercept)],["Cauchy B (µm²)",f(fit.slope)],["R²",f(fit.r2??0)]],calculation:fitLine(fit)+"\nA = "+f(fit.intercept)+"; B = "+f(fit.slope)+" µm².",result:"Two-term Cauchy coefficients: A = "+f(fit.intercept)+", B = "+f(fit.slope)+" µm².",graph:g};}
},
{
 id:"PHYS5013-05",title:"RC-coupled amplifier — gain and bandwidth",
 assumption:"Use recorded input/output voltage amplitudes of the same kind at each frequency (both RMS, peak, or peak-to-peak). Estimate cutoffs relative to the largest sampled gain; both flanks must be recorded.",
 aim:"Plot an RC-coupled amplifier’s measured frequency response and estimate voltage gain and bandwidth.",
 apparatus:"Recorded amplifier frequency and input/output voltage magnitude measurements from the supervised laboratory.",
 theory:"Voltage gain magnitude is Av = |Vout/Vin|. In decibels G = 20 log₁₀ Av. The half-power voltage gain is Av,max/√2 for unchanged reference impedance, corresponding to approximately 3.01 dB below the reference gain.",
 formula:"Compute G and plot against log₁₀(f/Hz). Interpolate the two crossings of Gmax − 20log₁₀√2 in log-frequency coordinates; bandwidth = f₂ − f₁.",
 precautions:"Use matching amplitude conventions and the same circuit/load. A sampled peak is an estimate of the passband reference; inconsistent sweeps or missing crossings cannot yield bandwidth. "+common,
 parameters:[],columns:[v("Frequency (Hz)",0,1e10,true),v("Input voltage magnitude (V)",0,1e6,true),v("Output voltage magnitude (V)",0,1e6,true)],computed:["Voltage gain magnitude","Gain (dB)"],derive:([,Vin,Vout])=>[Vout/Vin,20*Math.log10(Vout/Vin)],minRows:5,
 analyze(rows){const sorted=rows.slice().sort((a,b)=>a[0]-b[0]),pts=sorted.map(([freq,,,,G])=>point(Math.log10(freq),G)),g=plot("Amplifier frequency response","log₁₀(f/Hz)","Voltage gain (dB)",pts,"connect");
 if(distinct(pts)!==pts.length)return invalid("Use one measured row for each frequency (average repeated observations first).",g);
 const peak=sorted.reduce((i,r,j)=>r[4]>sorted[i][4]?j:i,0),Gmax=sorted[peak][4],threshold=Gmax-20*Math.log10(Math.SQRT2);
 if(peak===0||peak===sorted.length-1)return invalid("The sampled maximum is at a sweep boundary. Both cutoff flanks are required.",g);
 const cross=(a:Graph["points"][number],b:Graph["points"][number])=>10**(a.x+(threshold-a.y)*(b.x-a.x)/(b.y-a.y));
 let low:number|undefined,high:number|undefined;
 for(let i=peak-1;i>=0;i--)if(pts[i].y<=threshold&&pts[i+1].y>threshold){low=cross(pts[i],pts[i+1]);break;}
 for(let i=peak;i<pts.length-1;i++)if(pts[i].y>threshold&&pts[i+1].y<=threshold){high=cross(pts[i],pts[i+1]);break;}
 if(low===undefined||high===undefined||!(high>low))return invalid("The measurements do not bracket the −3.01 dB level on both sides of the sampled passband.",g);
 const bw=high-low;
 return {metrics:[["Maximum sampled voltage gain",f(sorted[peak][3])],["Maximum gain (dB)",f(Gmax)],["Lower cutoff (Hz)",f(low)],["Upper cutoff (Hz)",f(high)],["Bandwidth (Hz)",f(bw)]],calculation:"Reference gain = "+f(Gmax)+" dB.\nCutoff level = "+f(threshold)+" dB.\nInterpolated f₁ = "+f(low)+" Hz; f₂ = "+f(high)+" Hz.\nBandwidth = "+f(bw)+" Hz.",result:"Estimated bandwidth = "+f(bw)+" Hz (from "+f(low)+" to "+f(high)+" Hz); maximum sampled voltage gain = "+f(sorted[peak][3])+".",graph:g};}
}
];
