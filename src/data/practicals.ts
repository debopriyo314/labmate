// University of Burdwan B.Sc. Physics (CCFUP, eff. 2023–24), Semesters I–VI.
// Major-paper entries only; short descriptive titles, not full syllabus text.
export type Practical = { id: string; title: string; semester: number; paper: string; paperTitle: string; pages: string; kind: "experimental" | "computational" };
type Paper = { semester: number; code: string; title: string; pages: string; kind: Practical["kind"]; entries: string[] };
const papers: Paper[] = [
  {semester:1,code:"PHYS1011",title:"Mathematical Physics I",pages:"9–10",kind:"computational",entries:[
    "Factorial (including zero)","Sum of squares of natural numbers","Surface area and volume of a sphere","Fibonacci series","Sine series expansion","Cosine series expansion","Exponential series","Ascending and descending array sorting","Separate even and odd integers","Maximum and minimum in an array","Numerical calculation of π"]},
  {semester:2,code:"PHYS2011",title:"Mechanics",pages:"13",kind:"experimental",entries:[
    "Spring motion: spring constant, g and rigidity modulus","Moment of inertia: flywheel or regular body","Free fall: g and velocity using digital timing","Young’s modulus of a wire by optical lever","Rigidity modulus by Maxwell’s needle or dynamical method","Elastic constants by Searle’s apparatus","g by bar or Kater’s pendulum","Young’s modulus by flexure"]},
  {semester:3,code:"PHYS3011",title:"Electricity and Magnetism",pages:"30–31",kind:"experimental",entries:[
    "Thévenin, Norton and maximum power transfer theorems","Self-inductance by Anderson’s bridge","Series LCR resonance, impedance, Q and bandwidth","Parallel LCR antiresonance and Q","Ballistic galvanometer: charge sensitivity and critical damping resistance","Ballistic galvanometer constant by capacitor charging/discharging","One-ohm resistance coil","Ballistic galvanometer constant by solenoid","Mutual inductance by Carey Foster’s method"]},
  {semester:3,code:"PHYS3012",title:"Waves and Optics",pages:"35",kind:"experimental",entries:[
    "Sonometer frequency–length curve and unknown tuning fork","AC mains frequency by sonometer","Ultrasonic velocity in a liquid","Prism refractive index for sodium light","Prism dispersive power and Cauchy constants","Sodium wavelength by Fresnel biprism","Sodium wavelength by Newton’s rings","Single-slit width by Fraunhofer diffraction","Sodium wavelength and mercury spectral lines by grating","Polarimeter calibration and solution concentration","Grating resolving power"]},
  {semester:4,code:"PHYS4011",title:"Heat and Thermodynamics",pages:"41–42",kind:"experimental",entries:[
    "Thermal conductivity of copper by Searle’s apparatus","Thermal conductivity by Lee and Charlton’s disc","Stefan’s constant","Thermocouple EMF versus temperature","Platinum resistance thermometer: temperature coefficient and boiling point","Thermocouple calibration by null and direct methods","Linear expansion of a metal rod by optical lever","Resistance temperature coefficient by Carey Foster’s bridge","Thermal expansion by travelling microscope","Pressure coefficient of air at constant volume"]},
  {semester:4,code:"PHYS4012",title:"Mathematical Physics II",pages:"45–46",kind:"computational",entries:[
    "Numerical software: arrays, 2D/3D plots, Ohm and Hooke laws","Matrices and eigenvectors: mesh circuits, coupled springs, Legendre and Bessel functions","ODEs: decay, circuits, cooling, motion, oscillators and boundary-value problems","XCOS: signals, beats and perpendicular SHMs"]},
  {semester:5,code:"PHYS5011",title:"Mathematical Physics III",pages:"52–53",kind:"computational",entries:[
    "Discrete and fast Fourier transforms","LCR analysis by Laplace transforms","Kirchhoff laws by Laplace transforms","Series LCR charge and current by Laplace transforms","3 × 3 matrix multiplication","Matrix inversion","Eigenvalues and eigenvectors of matrices and Pauli matrices","Inertia tensor diagonalisation and principal axes","Position–momentum commutator","Variational ground-state energy and wavefunction","Geodesics in Euclidean and other spaces"]},
  {semester:5,code:"PHYS5012",title:"Elements of Modern Physics",pages:"56–57",kind:"experimental",entries:[
    "Electronic charge and work function from stopping potential versus frequency","Planck’s constant from photocell stopping potentials (at least four LED colours)","Hydrogen H-alpha wavelength and wavenumber","Mercury excitation potential: Franck–Hertz","Specific charge of electron (e/m): magnetic focusing or bar magnet","Millikan oil-drop electronic charge"]},
  {semester:5,code:"PHYS5013",title:"Analog Systems and Applications",pages:"59–60",kind:"experimental",entries:[
    "PN junction diode and LED V–I characteristics","Zener diode characteristics and regulation","Solar cell V–I and power curves, maximum power and efficiency","Common-emitter BJT characteristics","RC-coupled transistor amplifier frequency response","Wien bridge oscillator with op-amp","IC 741 inverting and non-inverting amplifier","Op-amp summing amplifier","Op-amp integration and differentiation"]},
  {semester:6,code:"PHYS6011",title:"Quantum Mechanics",pages:"63–64",kind:"computational",entries:[
    "Hydrogen s-wave ground and first excited state energies and wavefunctions","Hydrogen radial equation with Coulomb potential","Ground-state energy and wavefunction for screened Coulomb potential","Hydrogen molecule vibration with Morse potential"]},
  {semester:6,code:"PHYS6012",title:"Electromagnetic Theory",pages:"67",kind:"experimental",entries:[
    "Malus’s law","Elliptical polarization with Babinet compensator","Double refraction and crystal type","Stefan’s law and constant","Glass and liquid refractive indices by total internal reflection","Boltzmann constant from PN diode V–I characteristics","Cauchy dispersion relation by prism spectrometer","Brewster’s law and angle"]},
  {semester:6,code:"PHYS6013",title:"Digital Systems and Applications",pages:"69–70",kind:"experimental",entries:[
    "AND, OR and NOT using discrete components","Logic gate truth tables using ICs","Half and full adders and subtractors","Four-bit binary adder/subtractor with IC 7483","SR, D, JK and T flip-flops using NAND gates","Master-slave JK flip-flop and race-around condition","Four-bit SISO and PIPO shift registers","Four-bit synchronous and asynchronous counters","IC 555 astable and monostable multivibrators"]},
  {semester:6,code:"PHYS6014",title:"Atomic and Molecular Physics",pages:"73",kind:"experimental",entries:[
    "Ordinary and extraordinary crystal refractive indices","Prism spectrometer calibration by mercury lines","Hartmann dispersion relation by constant-deviation spectrometer","Rydberg constant from hydrogen spectrum","Laser wavelength by plane grating","Laser wavelength by single-slit diffraction"]},
];
export const practicals: Practical[] = papers.flatMap(paper => paper.entries.map((title, index) => ({
  id: paper.code + "-" + String(index + 1).padStart(2,"0"),
  title, semester:paper.semester,paper:paper.code,paperTitle:paper.title,pages:paper.pages,kind:paper.kind,
})));
