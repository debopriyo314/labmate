import { formatNumber as f, linearFit } from "./graph.ts";
import type { Template, Graph } from "./experimentReports.ts";
const v=(label:string,min:number,max:number,exclusiveMin=false,integer=false)=>({label,min,max,exclusiveMin,integer});
const rad=(d:number)=>d*Math.PI/180;
const point=(x:number,y:number)=>({x,y,dx:0,dy:0});
const plot=(title:string,xLabel:string,yLabel:string,points:Graph["points"],mode:Graph["mode"]="fit"):Graph=>({title,xLabel,yLabel,points,mode});
const invalid=(issue:string,graph?:Graph)=>({metrics:[] as [string,string][],calculation:issue,result:"Not determined from the entered readings.",issue,graph});
const mean=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/xs.length;
const common="Use actual recorded readings in the stated units and your instructor’s approved method. Spread or goodness of fit is not full measurement uncertainty.";
const fitLine=(fit:NonNullable<ReturnType<typeof linearFit>>)=>"Slope = "+f(fit.slope)+"; intercept = "+f(fit.intercept)+"; R² = "+(fit.r2===null?"undefined":f(fit.r2))+".";
function average(label:string,unit:string,xs:number[],extra=""){
  if(!xs.every(x=>Number.isFinite(x)&&x>0))return invalid("The measurements do not yield a positive finite result for this model.");
  const m=mean(xs),sd=xs.length>1?Math.sqrt(xs.reduce((s,x)=>s+(x-m)**2,0)/(xs.length-1)):null;
  const suffix=unit?" "+unit:"";
  return {metrics:[[label+(unit?" ("+unit+")":""),f(m)],["Trials",String(xs.length)],...(sd===null?[]:[["Sample standard deviation"+(unit?" ("+unit+")":""),f(sd)]])] as [string,string][],calculation:"Individual estimates: "+xs.map(f).join(", ")+suffix+".\nArithmetic mean = "+f(m)+suffix+"."+(sd===null?"":"\nSample standard deviation = "+f(sd)+suffix+".")+(extra?"\n"+extra:""),result:label+" = "+f(m)+suffix+"."};
}
export const batch2Templates:Template[]=[
{
 id:"PHYS5012-05",title:"Specific charge of electron — magnetic focusing",
 assumption:"Data analysis only: use the measured axial field, accelerating potential and independently known axial distance for first full-turn focusing in a uniform field. Applicable to the paraxial magnetic-focusing model, not a bar-magnet or magnetron setup.",
 aim:"Estimate the magnitude of electron charge-to-mass ratio from first-turn magnetic focusing data.",
 apparatus:"Recorded magnetic-focusing measurements and instrument calibration supplied by the supervised laboratory.",
 theory:"In a uniform axial magnetic field the nonrelativistic electron follows a helix. Its cyclotron period is 2πm/(eB); for a paraxial trajectory the axial speed is approximately √(2eV/m). The first full-turn axial distance is their product.",
 formula:"|e|/m = 8π²V/(B²ℓ²), where B is in tesla and ℓ is the first full-turn focusing distance in metres. Convert mT to T and cm to m.",
 precautions:"Use the field magnitude, not coil current. Only first-turn focusing data and the stated paraxial model are supported; other methods need the manual draft. "+common,
 parameters:[v("First full-turn focusing distance ℓ (cm)",0,1e5,true)],columns:[v("Accelerating potential V (V)",0,1e6,true),v("Measured axial field B (mT)",0,1e6,true)],computed:[],derive:()=>[],minRows:1,
 analyze(rows,[L]){return average("Mean specific charge","C/kg",rows.map(([V,B])=>8*Math.PI**2*V/((B*1e-3)**2*(L*1e-2)**2)));}
},
{
 id:"PHYS6012-08",title:"Brewster’s law — air incidence",
 assumption:"For light incident from air onto a transparent nonabsorbing sample; θB is the recorded Brewster angle measured from the surface normal.",
 aim:"Determine Brewster angle and estimate the refractive index relative to air.",
 apparatus:"Recorded angular observations from the supervised polarization experiment.",
 theory:"At Brewster incidence, reflected and refracted rays are perpendicular in the ideal dielectric model. With Snell’s law this gives tan θB = n₂/n₁.",
 formula:"n₂/n₁ = tan θB. Convert degrees to radians; average individual index estimates and recorded angles separately.",
 precautions:"Enter the measured minimum of p-polarized reflection, not the complement or scattering angle. "+common,
 parameters:[],columns:[v("Measured Brewster angle θB (°)",0,89.999,true)],computed:["Relative refractive index"],derive:([a])=>[Math.tan(rad(a))],minRows:1,
 analyze(rows){const a=average("Mean relative refractive index","",rows.map(r=>r[1]));const theta=mean(rows.map(r=>r[0]));return {...a,metrics:[["Mean Brewster angle (°)",f(theta)],...a.metrics] as [string,string][],calculation:a.calculation+"\nMean Brewster angle = "+f(theta)+"°.",result:a.result+" Mean Brewster angle = "+f(theta)+"°."};}
},
{
 id:"PHYS3012-03",title:"Ultrasonic velocity — interferometer",
 assumption:"Use recorded adjacent or separated standing-wave maxima from an ultrasonic interferometer. Enter the known frequency and measured distance spanning an integer number of half-wavelength intervals.",
 aim:"Determine ultrasonic speed in a liquid from standing-wave spacing.",
 apparatus:"Recorded ultrasonic interferometer readings, frequency and liquid temperature (note the temperature separately).",
 theory:"Successive equivalent interference maxima are separated by half an acoustic wavelength. If N intervals cover distance Δd, wavelength is 2Δd/N; speed equals frequency times wavelength.",
 formula:"λ = 2Δd/N; u = fλ. Convert MHz to Hz and mm to m. Average the individual velocity estimates.",
 precautions:"N is the number of intervals, not the number of maxima. Use the same liquid and frequency. "+common,
 parameters:[v("Frequency f (MHz)",0,1e5,true)],columns:[v("Measured span Δd (mm)",0,1e6,true),v("Number of intervals N",1,100000,false,true)],computed:["Wavelength (mm)"],derive:([d,n])=>[2*d/n],minRows:1,
 analyze(rows,[freq]){return average("Mean ultrasonic velocity","m/s",rows.map(r=>freq*1e6*r[2]*1e-3));}
},
{
 id:"PHYS3012-09",title:"Plane grating — wavelength of one spectral line",
 assumption:"Normal-incidence diffraction; enter the angular separation between symmetric +m and −m images of the same spectral line. Use separate drafts or export a report for each line.",
 aim:"Determine wavelength of a selected sodium or mercury spectral line using plane diffraction grating readings.",
 apparatus:"Recorded spectrometer angles and grating line density from the supervised laboratory.",
 theory:"For normal incidence, principal maxima obey mλ = d sin θ. Symmetric orders are separated by 2θ, and d is the reciprocal of line density.",
 formula:"d = 1/(1000N) m for N lines/mm; θ = half the separation angle. λ = 10⁹ sin θ/(1000Nm) in nm.",
 precautions:"Use the smaller angular separation of opposite orders, corrected for angle wraparound. Do not mix different colours or use a nonnormal-incidence grating formula. "+common,
 parameters:[v("Grating line density (lines/mm)",0,1e6,true)],columns:[v("Diffraction order m",1,10000,false,true),v("Opposite-order separation (°)",0,179.999,true)],computed:["Diffraction angle θ (°)"],derive:([,a])=>[a/2],minRows:1,
 analyze(rows,[N]){return average("Mean wavelength","nm",rows.map(([m,,theta])=>1e6*Math.sin(rad(theta))/(N*m)));}
},
{
 id:"PHYS2011-05",title:"Rigidity modulus — torsional dynamic method",
 assumption:"For a circular suspension wire and two configurations of the same torsional pendulum with independently known moments of inertia. Configuration 2 must have larger inertia and a longer period.",
 aim:"Determine shear modulus of the suspension wire using the change in torsional oscillation period.",
 apparatus:"Recorded torsional pendulum periods, wire dimensions and calibrated inertia difference from the supervised laboratory.",
 theory:"The torsion constant of a circular wire is κ = πηr⁴/(2L). The period satisfies T² = 4π²I/κ. Subtracting two configurations cancels the common inertia and gives κ = 4π²ΔI/(T₂²−T₁²).",
 formula:"η = 8πLΔI/[r⁴(T₂²−T₁²)]. Convert wire length and radius to metres and use ΔI in kg·m². Enter period per oscillation in seconds.",
 precautions:"Use wire radius, not diameter. The same wire, length and torsion constant must apply to both configurations. "+common,
 parameters:[v("Wire length L (cm)",0,1e5,true),v("Wire radius r (mm)",0,1e3,true),v("Inertia difference ΔI (kg·m²)",0,1e5,true)],
 columns:[v("Period T₁ (s)",0,1e4,true),v("Period T₂ (s)",0,1e4,true)],computed:["T₂² − T₁² (s²)"],derive:([a,b])=>[b>a?b*b-a*a:NaN],minRows:1,
 analyze(rows,[L,r,dI]){return average("Mean rigidity modulus","Pa",rows.map(r0=>8*Math.PI*(L*.01)*dI/((r*.001)**4*r0[2])));}
},
{
 id:"PHYS2011-07",title:"Acceleration due to gravity — bar / reversible pendulum",
 assumption:"Use the already determined equivalent length and common period associated with conjugate suspension points (or matched reversible-pendulum pivots). This template does not determine conjugate points from raw timing curves.",
 aim:"Estimate gravitational acceleration using the matched-period equivalent length of a compound pendulum.",
 apparatus:"Recorded equivalent lengths and matched-period measurements from the supervised pendulum experiment.",
 theory:"A compound pendulum of small angular amplitude has the same period as a simple pendulum of its equivalent length. Conjugate suspension points with equal periods determine that length.",
 formula:"g = 4π²ℓ/T², with equivalent length ℓ in metres and common period T in seconds.",
 precautions:"Use the equivalent length determined by your instructor-approved method, not an arbitrary pivot separation; period is per oscillation. "+common,
 parameters:[],columns:[v("Equivalent length ℓ (cm)",0,1e5,true),v("Common period T (s)",0,1e4,true)],computed:["g (m/s²)"],derive:([L,T])=>[4*Math.PI**2*L*.01/(T*T)],minRows:1,
 analyze(rows){return average("Mean gravitational acceleration","m/s²",rows.map(r=>r[2]));}
},
{
 id:"PHYS5013-02",title:"Zener diode — reverse characteristic (breakdown region)",
 assumption:"Analyze only recorded measurements in the selected reverse breakdown region. Input reverse current and voltage magnitudes. This is a characteristic-analysis template; regulator load/line tests remain in the manual draft.",
 aim:"Analyze the reverse breakdown characteristic and estimate incremental resistance in the selected interval.",
 apparatus:"Recorded reverse-bias Zener diode characteristic measurements from the supervised laboratory.",
 theory:"In the breakdown region the reverse voltage changes comparatively little with current. A local linear approximation V ≈ a + rᵈI estimates incremental resistance over the chosen measured interval; a fitted intercept is not a direct breakdown knee measurement.",
 formula:"Fit V (V) versus I (mA); rᵈ = 1000 × slope in Ω. Report mean measured reverse voltage, local slope and R².",
 precautions:"Only use points known to belong to the intended breakdown region; do not interpret the fitted intercept as a measured knee voltage. "+common,
 parameters:[],columns:[v("Measured reverse current (mA)",0,1e6,true),v("Measured reverse voltage (V)",0,1e5,true)],computed:[],derive:()=>[],minRows:3,
 analyze(rows){const pts=rows.map(([I,V])=>point(I,V)),g=plot("Zener reverse breakdown region","Reverse current (mA)","Reverse voltage (V)",pts);const fit=linearFit(pts);
 if(new Set(pts.map(p=>p.x)).size<3||!fit||fit.slope<0)return invalid("Use at least three different currents with a nonnegative voltage slope.",g);
 const r=1000*fit.slope,m=mean(rows.map(r=>r[1]));return {metrics:[["Mean measured reverse voltage (V)",f(m)],["Incremental resistance (Ω)",f(r)],["R²",fit.r2===null?"Undefined":f(fit.r2)]],calculation:fitLine(fit)+"\nIncremental resistance = 1000 × "+f(fit.slope)+" = "+f(r)+" Ω.",result:"Mean reverse voltage = "+f(m)+" V; incremental resistance ≈ "+f(r)+" Ω in the selected interval.",graph:g};}
},
{
 id:"PHYS5013-03",title:"Solar cell — observed maximum power and efficiency",
 assumption:"Use recorded photovoltaic output voltage and current at constant illumination. Enter irradiance incident on the measured active area. The maximum is the largest sampled power.",
 aim:"Plot the measured power curve and estimate maximum observed power and conversion efficiency.",
 apparatus:"Recorded solar-cell voltage/current data, incident irradiance and active area from the supervised laboratory.",
 theory:"Electrical output power is P = VI. Incident optical power equals irradiance multiplied by active area. The ratio gives conversion efficiency; a discrete sweep estimates rather than determines the continuous maximum.",
 formula:"P(mW) = V(V) × I(mA). Pᵢₙ(W) = irradiance(W/m²) × area(cm²) × 10⁻⁴. η(%) = 100 × Pmax(W)/Pᵢₙ(W).",
 precautions:"Use delivered current magnitudes, constant illumination and actual active area. A peak on the sampled boundary or sparse sampling may miss the true maximum. "+common,
 parameters:[v("Incident irradiance (W/m²)",0,1e8,true),v("Active cell area (cm²)",0,1e8,true)],columns:[v("Output voltage (V)",0,1e5),v("Output current (mA)",0,1e8)],computed:["Output power (mW)"],derive:([V,I])=>[V*I],minRows:3,
 analyze(rows,[irr,area]){const sorted=rows.slice().sort((a,b)=>a[0]-b[0]),pts=sorted.map(([V,,P])=>point(V,P)),g=plot("Solar cell power curve","Output voltage (V)","Output power (mW)",pts,"connect");if(new Set(pts.map(p=>p.x)).size<3)return invalid("Use at least three different output voltages.",g);
 const best=sorted.reduce((a,b)=>b[2]>a[2]?b:a),pin=irr*area*1e-4,eff=100*(best[2]*1e-3)/pin;
 if(!(eff>0&&eff<=100))return invalid("Calculated efficiency is not in the physical range (0–100%); check measured power, irradiance and units.",g);
 const warn=best===sorted[0]||best===sorted.at(-1)?" The peak is at the sampled boundary; the continuous maximum may not be captured.":"";
 return {metrics:[["Maximum observed power (mW)",f(best[2])],["Voltage at sampled maximum (V)",f(best[0])],["Current at sampled maximum (mA)",f(best[1])],["Observed efficiency (%)",f(eff)]],calculation:"Incident power = "+f(pin)+" W.\nMaximum sampled V × I = "+f(best[2])+" mW.\nEfficiency = "+f(eff)+"%."+warn,result:"Maximum observed power = "+f(best[2])+" mW; observed conversion efficiency = "+f(eff)+"%."+warn,graph:g};}
},
{
 id:"PHYS3012-08",title:"Single-slit width — Fraunhofer minima",
 assumption:"For recorded Fraunhofer dark-minimum positions with known wavelength and focal-plane or far-field observation distance. Enter distance from central maximum to one dark minimum, not full fringe width.",
 aim:"Determine single-slit width from the angular positions of diffraction minima.",
 apparatus:"Recorded diffraction pattern measurements, wavelength and observation distance from the supervised optics lab.",
 theory:"Fraunhofer minima satisfy a sin θ = mλ, where a is slit width and m is a nonzero integer. In the stated observation geometry tan θ = x/L.",
 formula:"a = mλ/sin(arctan(x/L)); λ in metres, x and L in the same length unit. Convert a to µm and average.",
 precautions:"Use dark minima of the same wavelength; for a lens system use the applicable focal-plane distance rather than an arbitrary screen distance. "+common,
 parameters:[v("Known wavelength λ (nm)",0,1e7,true),v("Observation distance L (cm)",0,1e6,true)],columns:[v("Dark-minimum order m",1,10000,false,true),v("Distance from center x (mm)",0,1e6,true)],computed:[],derive:()=>[],minRows:1,
 analyze(rows,[lambda,L]){return average("Mean slit width","µm",rows.map(([m,x])=>m*lambda*1e-3/Math.sin(Math.atan(x/(L*10)))));}
},
{
 id:"PHYS2011-01",title:"Spring constant — static Hooke’s-law component",
 assumption:"Only the static Hooke’s-law spring-constant part of this combined syllabus entry is automated; g and rigidity modulus remain manual. Use measured extension relative to the same baseline.",
 aim:"Estimate the spring constant from the proportional relationship between the measured load and extension.",
 apparatus:"Recorded mass and spring extension observations and local value of gravitational acceleration.",
 theory:"Within the elastic linear regime, restoring force is proportional to displacement. In static equilibrium the applied weight balances spring force, so F = kx.",
 formula:"F = mg (mass in kg). Fit F (N) versus extension x (mm): k = 1000 × slope in N/m.",
 precautions:"The fit assumes linear elastic response and a common baseline; no damping or spring-dynamics result is inferred. "+common,
 parameters:[v("Local g (m/s²)",0,100,true)],columns:[v("Added mass (g)",0,1e7),v("Measured extension (mm)",0,1e5)],computed:[],derive:()=>[],minRows:3,
 analyze(rows,[gravity]){const pts=rows.map(([mass,x])=>point(x,mass*.001*gravity)),g=plot("Hooke’s law","Extension (mm)","Added force (N)",pts);const fit=linearFit(pts);
 if(new Set(pts.map(p=>p.x)).size<3||!fit||fit.slope<=0)return invalid("At least three different extensions and a positive force slope are required.",g);
 const k=fit.slope*1000;return {metrics:[["Spring constant (N/m)",f(k)],["Slope (N/mm)",f(fit.slope)],["R²",fit.r2===null?"Undefined":f(fit.r2)]],calculation:fitLine(fit)+"\nk = "+f(k)+" N/m.",result:"Static spring constant = "+f(k)+" N/m.",graph:g};}
}
];
