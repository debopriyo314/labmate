import type {Template,Graph} from "./experimentReports.ts";
const int=(label:string,min:number,max:number)=>({label,min,max,integer:true});
const val=(label:string,min=-1e9,max=1e9,exclusiveMin=false)=>({label,min,max,exclusiveMin});
const bit=(label:string)=>int(label,0,1);
const fmt=(x:number)=>Number.isSafeInteger(x)?String(x):String(Number(x.toPrecision(12)));
const mean=(a:number[])=>a.reduce((s,x)=>s+x,0)/a.length;
const bad=(issue:string)=>({metrics:[] as [string,string][],calculation:issue,result:"Not determined from the entered inputs.",issue});
const computational={assumption:"Enter your own numerical test inputs. LabMate computes results and provides reference pseudocode, not verification that an external program was run.",apparatus:"LabMate numerical calculator; instructor-approved programming environment for independent verification.",precautions:"Use your own test cases. Numerical roundoff and the stated method limitations apply. Add your implementation if required.",parameters:[],computed:[],derive:()=>[],minRows:1};
const observed={apparatus:"Recorded input and output observations from the supervised laboratory.",precautions:"Enter actually observed outputs; theoretical predictions are separately calculated. Do not infer a successful hardware test from theoretical values alone.",parameters:[],computed:[],derive:()=>[]};
const matrixText=(A:number[][])=>A.map(r=>r.map(fmt).join("  ")).join("\n");
const multiply=(A:number[][],B:number[][])=>A.map(r=>B[0].map((_,j)=>r.reduce((s,x,k)=>s+x*B[k][j],0)));
function inverse(A:number[][]){
 const n=A.length,M=A.map((r,i)=>[...r,...Array.from({length:n},(_,j)=>i===j?1:0)]),scale=Math.max(...A.flat().map(Math.abs));
 if(!scale)return null;
 for(let j=0;j<n;j++){let pivot=j;for(let i=j+1;i<n;i++)if(Math.abs(M[i][j])>Math.abs(M[pivot][j]))pivot=i;
 if(Math.abs(M[pivot][j])<=scale*1e-12)return null;
 [M[j],M[pivot]]=[M[pivot],M[j]];const d=M[j][j];M[j]=M[j].map(x=>x/d);
 for(let i=0;i<n;i++)if(i!==j){const q=M[i][j];M[i]=M[i].map((x,k)=>x-q*M[j][k]);}}
 return M.map(r=>r.slice(n));
}
type Complex=[number,number];
const add=(a:Complex,b:Complex):Complex=>[a[0]+b[0],a[1]+b[1]];
const sub=(a:Complex,b:Complex):Complex=>[a[0]-b[0],a[1]-b[1]];
const mul=(a:Complex,b:Complex):Complex=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const phase=(theta:number):Complex=>[Math.cos(theta),Math.sin(theta)];
const complexText=([r,i]:Complex)=>fmt(r)+(i<0?" − ":" + ")+fmt(Math.abs(i))+"i";
function dft(x:number[]):Complex[]{return x.map((_,k)=>x.reduce<Complex>((z,a,n)=>add(z,mul([a,0],phase(-2*Math.PI*k*n/x.length))),[0,0]));}
function fft(x:Complex[]):Complex[]{if(x.length===1)return x;const e=fft(x.filter((_,i)=>i%2===0)),o=fft(x.filter((_,i)=>i%2===1)),u=e.map((z,k)=>add(z,mul(o[k],phase(-2*Math.PI*k/x.length)))),l=e.map((z,k)=>sub(z,mul(o[k],phase(-2*Math.PI*k/x.length))));return [...u,...l];}
function sameSet(rows:number[][],keys:string[],key:(r:number[])=>string){return rows.length===keys.length&&new Set(rows.map(key)).size===keys.length&&rows.every(r=>keys.includes(key(r)));}
const logicPairs=["00","01","10","11"];
const gateNames=["AND","OR","NOT","NAND","NOR","XOR","XNOR"];
function gate(k:number,a:number,b:number){return [a&b,a|b,1-a,1-(a&b),1-(a|b),a^b,1-(a^b)][k];}
const comparison=(matched:number,total:number)=>[["Matching observed outputs",String(matched)+" / "+total],["Agreement",fmt(100*matched/total)+"%"]] as [string,string][];
export const batch8Templates:Template[]=[
{
 ...computational,id:"PHYS1011-11",title:"Numerical π — midpoint integration",aim:"Estimate π by numerical quadrature and examine convergence.",
 theory:"The integral of 4/(1+x²) from 0 to 1 equals π, since its antiderivative is 4 arctan(x).",
 formula:"π ≈ (1/N) Σ 4/[1+((i+½)/N)²], i=0,…,N−1.",
 algorithm:"For each N:\n  h = 1/N; sum = 0\n  for i = 0 to N−1:\n    x = (i+0.5)*h\n    sum = sum + 4/(1+x*x)\n  estimate = h*sum\n  output estimate and absolute error",
 columns:[int("Number of intervals N",1,20000)],computed:["π estimate","Absolute error"],derive:([N])=>{let s=0;for(let i=0;i<N;i++){const x=(i+.5)/N;s+=4/(1+x*x);}const p=s/N;return [p,Math.abs(p-Math.PI)];},
 analyze(rows){const [N,p,e]=rows[rows.length-1];return {metrics:[["Last π estimate",fmt(p)],["Absolute error",fmt(e)]],calculation:"Midpoint quadrature results:\n"+rows.map(([n,v,err])=>"N = "+n+": π ≈ "+fmt(v)+"; error = "+fmt(err)).join("\n"),result:"For N = "+N+", π ≈ "+fmt(p)+"."};}
},
{
 ...computational,id:"PHYS5011-01",title:"Discrete and fast Fourier transforms — real sequence",aim:"Compute a direct DFT and radix-2 FFT for the same real input sequence and compare their outputs.",
 assumption:"Enter an ordered real sequence of 2, 4, 8, 16 or 32 samples. Both transforms use the unnormalized forward-sign convention.",
 theory:"X[k]=Σ x[n]exp(−2πikn/N). A radix-2 FFT splits the sequence into even and odd terms and combines their transforms.",
 formula:"Combine E[k] ± exp(−2πik/N)O[k]. Compare complex DFT and FFT outputs bin by bin.",
 algorithm:"DFT: loop over k and n to accumulate complex products.\nFFT: if length = 1, return the sample; split even/odd indices, recursively transform, then combine with twiddle factors.\nCompare complex values and plot |X[k]|.",
 columns:[val("Sample value")],minRows:2,
 analyze(rows){const x=rows.map(([v])=>v);if(![2,4,8,16,32].includes(x.length))return bad("Enter 2, 4, 8, 16 or 32 complete samples for radix-2 FFT.");
 const a=dft(x),b=fft(x.map(v=>[v,0])),mags=b.map(z=>Math.hypot(...z)),err=Math.max(...a.map((z,i)=>Math.hypot(...sub(z,b[i])))),peak=mags.indexOf(Math.max(...mags));
 const graph:Graph={title:"Unnormalized DFT magnitude spectrum",xLabel:"Frequency bin k",yLabel:"|X[k]|",points:mags.map((y,x)=>({x,y,dx:0,dy:0})),mode:"scatter"};
 return {metrics:[["Samples",String(x.length)],["Maximum complex DFT–FFT difference",fmt(err)],["Largest magnitude bin (first if tied)",String(peak)]],calculation:"Bin | direct DFT | radix-2 FFT\n"+a.map((z,k)=>k+" | "+complexText(z)+" | "+complexText(b[k])).join("\n"),result:"DFT and FFT maximum complex difference = "+fmt(err)+".",graph};}
},
{
 ...computational,id:"PHYS5011-05",title:"3 × 3 matrix multiplication",aim:"Multiply two real 3×3 matrices.",
 assumption:"Enter exactly three rows; each row contains three entries of A followed by three entries of B in corresponding row order.",
 theory:"Matrix multiplication uses the dot product of row i of A and column j of B. Order matters.",
 formula:"Cᵢⱼ = Σ AᵢₖBₖⱼ, k=1,2,3.",
 algorithm:"For i, j = 0..2:\n  C[i,j] = 0\n  for k = 0..2:\n    C[i,j] += A[i,k]*B[k,j]\noutput C",
 columns:["A₁","A₂","A₃","B₁","B₂","B₃"].map(l=>val(l)),minRows:3,
 analyze(rows){if(rows.length!==3)return bad("Enter exactly three complete matrix rows.");const A=rows.map(r=>r.slice(0,3)),B=rows.map(r=>r.slice(3)),C=multiply(A,B);
 return {metrics:[["Product C₁₁",fmt(C[0][0])],["Product C₃₃",fmt(C[2][2])]],calculation:"A:\n"+matrixText(A)+"\nB:\n"+matrixText(B)+"\nAB:\n"+matrixText(C),result:"Product AB:\n"+matrixText(C)};}
},
{
 ...computational,id:"PHYS5011-06",title:"Matrix inversion — real 3 × 3",aim:"Invert a nonsingular real 3×3 matrix and verify the product against the identity.",
 assumption:"Enter exactly three rows of a real, well-conditioned 3×3 matrix. Singular and near-singular pivots are rejected.",
 theory:"Gauss–Jordan elimination transforms the augmented matrix [A|I] into [I|A⁻¹] using row operations and partial pivoting.",
 formula:"Check A A⁻¹≈I; report the maximum absolute entrywise residual.",
 algorithm:"Augment A with identity. For each column, choose largest absolute available pivot, swap rows, normalize pivot row, eliminate the column in other rows. Return right block and verify A times inverse.",
 columns:["Column 1","Column 2","Column 3"].map(l=>val(l)),minRows:3,
 analyze(rows){if(rows.length!==3)return bad("Enter exactly three complete matrix rows.");const B=inverse(rows);if(!B)return bad("Matrix is singular or numerically near-singular under the pivot tolerance.");
 const C=multiply(rows,B),res=Math.max(...C.flatMap((r,i)=>r.map((x,j)=>Math.abs(x-(i===j?1:0)))));if(!Number.isFinite(res)||res>1e-6)return bad("Inversion residual too large for a reliable result.");
 return {metrics:[["Maximum identity residual",fmt(res)]],calculation:"A⁻¹:\n"+matrixText(B)+"\nA A⁻¹:\n"+matrixText(C),result:"Inverse matrix:\n"+matrixText(B)};}
},
{
 ...computational,id:"PHYS5011-07",title:"Eigenvalues and eigenvectors — 2 × 2 Hermitian matrices",
 assumption:"Use a 2×2 Hermitian matrix [[a,b+ic],[b−ic,d]], including all three standard Pauli matrices as special cases. This is not an arbitrary-size eigensolver.",
 aim:"Determine eigenvalues and normalized eigenvectors of 2×2 Hermitian matrices.",
 theory:"Hermitian matrices have real eigenvalues and orthogonal eigenvectors. The standard Pauli matrices have eigenvalues ±1.",
 formula:"λ±=(a+d)/2 ± hypot((a−d)/2,b,c). With φ=atan2(c,b) and θ=½ atan2(2 hypot(b,c),a−d), normalized eigenvectors are (cosθ,e^(−iφ)sinθ) and (−sinθ,e^(−iφ)cosθ). In exact degeneracy choose the coordinate basis.",
 algorithm:"Compute radius and eigenvalues; compute rotation and complex phase; choose coordinate basis if degenerate; output both eigenpairs.",
 columns:[val("Diagonal a"),val("Off-diagonal real b"),val("Off-diagonal imaginary c"),val("Diagonal d")],
 computed:["λ+","λ−"],derive:([a,b,c,d])=>{const h=Math.hypot((a-d)/2,b,c),m=(a+d)/2;return [m+h,m-h];},
 analyze(rows){const detail=rows.map(([a,b,c,d,lp,lm])=>{const theta=.5*Math.atan2(2*Math.hypot(b,c),a-d),ph=phase(-Math.atan2(c,b));const plus:Complex[]=[[Math.cos(theta),0],mul(ph,[Math.sin(theta),0])],minus:Complex[]=[[-Math.sin(theta),0],mul(ph,[Math.cos(theta),0])];return "λ+ = "+fmt(lp)+", v+ = ("+plus.map(complexText).join("; ")+")\nλ− = "+fmt(lm)+", v− = ("+minus.map(complexText).join("; ")+")";});const [,,,,lp,lm]=rows[rows.length-1];return {metrics:[["Last λ+",fmt(lp)],["Last λ−",fmt(lm)]],calculation:detail.join("\n\n"),result:"Last eigenpairs:\n"+detail[detail.length-1]};}
},
{
 ...observed,id:"PHYS6013-01",title:"Discrete AND, OR and NOT — truth-table comparison",
 assumption:"Enter all four binary A,B combinations and the actually observed three gate outputs. NOT uses A; repeated NOT observations for both B values are checked.",
 aim:"Compare observed discrete logic gate outputs with their Boolean truth tables.",
 theory:"AND = A·B, OR = A+B (Boolean OR), NOT = complement of A.",
 formula:"Calculate expected bits separately and count matches against the 12 recorded output bits.",
 columns:[bit("Input A"),bit("Input B"),bit("Observed AND"),bit("Observed OR"),bit("Observed NOT A")],
 computed:["Expected AND","Expected OR","Expected NOT A"],derive:([a,b])=>[a&b,a|b,1-a],minRows:4,
 analyze(rows){if(!sameSet(rows,logicPairs,r=>""+r[0]+r[1]))return bad("Enter each of the four A,B combinations exactly once.");
 const n=rows.reduce((s,r)=>s+[0,1,2].filter(i=>r[2+i]===r[5+i]).length,0);return {metrics:comparison(n,12),calculation:"Compared all 12 observed bits to the expected bits in the table. Matched "+n+"; mismatched "+(12-n)+".",result:n===12?"All recorded gate outputs agree with Boolean truth tables.":(12-n)+" recorded output bits differ from the ideal truth tables."};}
},
{
 ...observed,id:"PHYS6013-02",title:"Logic gate IC — selected truth-table comparison",
 assumption:"Select one gate per report. For NOT, set input B to 0 as unused, and enter two rows; for two-input gates enter all four combinations.",
 aim:"Verify observed IC logic outputs against the selected gate's truth table.",
 theory:"AND, OR, NOT, NAND, NOR, XOR, XNOR are Boolean operations on binary inputs.",
 formula:"Compare each observed output bit with the selected ideal Boolean function.",
 parameters:[int("Gate code: 0 AND, 1 OR, 2 NOT, 3 NAND, 4 NOR, 5 XOR, 6 XNOR",0,6)],
 columns:[bit("Input A"),bit("Input B (0 for NOT)"),bit("Observed output")],minRows:2,
 analyze(rows,[k]){const keys=k===2?["00","10"]:logicPairs;if(!sameSet(rows,keys,r=>""+r[0]+r[1]))return bad("Enter the complete selected gate truth table, with each valid combination exactly once.");
 const n=rows.filter(([a,b,y])=>y===gate(k,a,b)).length;return {metrics:[["Selected gate",gateNames[k]],...comparison(n,rows.length)],calculation:rows.map(([a,b,y])=>"A="+a+", B="+b+": observed "+y+", expected "+gate(k,a,b)).join("\n"),result:n+" of "+rows.length+" observed "+gateNames[k]+" outputs match."};}
},
{
 ...observed,id:"PHYS6013-03",title:"Adder/subtractor — half or full truth table",
 assumption:"Select one circuit per report (half/full adder/subtractor). Use C=0 for half circuits; C denotes carry-in or borrow-in for full circuits. Compare actually observed outputs only.",
 aim:"Verify sum/difference and carry/borrow bits against the ideal selected binary circuit.",
 theory:"Sum/difference bit is A XOR B XOR C. Carry is majority of A,B,C; borrow-out is 1 when A−B−C < 0.",
 formula:"Compare observed result bit and carry/borrow bit for every selected valid input combination.",
 parameters:[int("Circuit: 0 half adder, 1 full adder, 2 half subtractor, 3 full subtractor",0,3)],
 columns:[bit("Input A"),bit("Input B"),bit("Carry/borrow input C (0 for half)"),bit("Observed sum/difference"),bit("Observed carry/borrow")],minRows:4,
 analyze(rows,[k]){const keys=logicPairs.flatMap(ab=>k%2===0?[ab+"0"]:[ab+"0",ab+"1"]);if(!sameSet(rows,keys,r=>""+r[0]+r[1]+r[2]))return bad("Enter every selected circuit input combination once; C must be 0 for half circuits.");
 const points=rows.map(([a,b,c,y,z])=>({a,b,c,y,z,expected:a^b^c,carry:k<2?Number(a+b+c>=2):Number(a-b-c<0)}));const n=points.reduce((s,r)=>s+Number(r.y===r.expected)+Number(r.z===r.carry),0);
 return {metrics:comparison(n,2*rows.length),calculation:points.map(r=>""+r.a+r.b+r.c+": observed "+r.y+","+r.z+"; expected "+r.expected+","+r.carry).join("\n"),result:n+" of "+(2*rows.length)+" recorded output bits agree."};}
},
{
 ...observed,id:"PHYS6013-04",title:"Four-bit adder/subtractor — measured output comparison",
 assumption:"Enter A and B as unsigned decimal equivalents of four-bit words, operation 0=add or 1=subtract, observed four-bit result word and carry-out. Subtraction uses A + complement(B) + 1; carry-out 1 means no borrow.",
 aim:"Compare observed four-bit arithmetic results with the ideal modular arithmetic and carry convention.",
 theory:"Four-bit results wrap modulo 16. Addition carry is 1 for A+B≥16; subtraction carry is 1 for A≥B in two's-complement addition.",
 formula:"Result = ((A±B) mod 16 +16) mod16. Expected carry from the stated operation.",
 columns:[int("A (0–15)",0,15),int("B (0–15)",0,15),bit("Operation (0 add, 1 subtract)"),int("Observed result word (0–15)",0,15),bit("Observed carry-out")],
 computed:["Expected result word","Expected carry-out"],derive:([a,b,k])=>[((a+(k?-b:b))%16+16)%16,Number(k?a>=b:a+b>=16)],minRows:2,
 analyze(rows){if(new Set(rows.map(r=>r.slice(0,3).join(","))).size!==rows.length||new Set(rows.map(r=>r[2])).size!==2)return bad("Enter distinct cases covering both operation codes.");
 const n=rows.reduce((s,r)=>s+Number(r[3]===r[5])+Number(r[4]===r[6]),0);return {metrics:comparison(n,rows.length*2),calculation:rows.map(([a,b,k,y,c,e,h])=>a+(k?" − ":" + ")+b+": observed result/carry "+y+"/"+c+", ideal "+e+"/"+h).join("\n"),result:n+" of "+2*rows.length+" recorded word/carry fields agree for the sampled cases (not an exhaustive truth table)."};}
},
{
 ...observed,id:"PHYS6013-09",title:"555 timer — recorded astable and monostable timing",
 assumption:"Analyze already recorded high/low astable intervals and monostable pulse widths for the conventional ideal timer models with known RC values. No equipment control or circuit construction is provided.",
 aim:"Compare recorded timing with ideal 555 astable and monostable timing models.",
 theory:"Conventional astable timing obeys tH=ln(2)(RA+RB)C, tL=ln(2)RBC. Conventional monostable pulse duration is ln(3)RC.",
 formula:"Convert kΩ and µF directly to ms. f (Hz)=1000/(tH+tL in ms). Duty fraction=tH/(tH+tL). Compare measured mean and ideal pulse durations.",
 parameters:[val("Astable RA (kΩ)",1e-6,1e6),val("Astable RB (kΩ)",1e-6,1e6),val("Astable C (µF)",1e-6,1e6),val("Monostable R (kΩ)",1e-6,1e6),val("Monostable C (µF)",1e-6,1e6)],
 columns:[val("Recorded astable high interval (ms)",0,1e9,true),val("Recorded astable low interval (ms)",0,1e9,true),val("Recorded monostable pulse (ms)",0,1e9,true)],minRows:1,
 analyze(rows,[ra,rb,c,r,cm]){const high=Math.log(2)*(ra+rb)*c,low=Math.log(2)*rb*c,pulse=Math.log(3)*r*cm,mh=mean(rows.map(r=>r[0])),ml=mean(rows.map(r=>r[1])),mp=mean(rows.map(r=>r[2])),freq=mean(rows.map(([h,l])=>1000/(h+l))),duty=mean(rows.map(([h,l])=>100*h/(h+l)));
 return {metrics:[["Mean measured frequency (Hz)",fmt(freq)],["Ideal frequency (Hz)",fmt(1000/(high+low))],["Mean measured duty cycle",fmt(duty)+"%"],["Mean monostable pulse (ms)",fmt(mp)],["Ideal monostable pulse (ms)",fmt(pulse)]],calculation:"Mean measured high/low (ms): "+fmt(mh)+"/"+fmt(ml)+". Ideal high/low (ms): "+fmt(high)+"/"+fmt(low)+". Ideal duty = "+fmt(100*high/(high+low))+"%; monostable pulse deviation = "+fmt(100*(mp-pulse)/pulse)+"%.",result:"Measured mean astable frequency = "+fmt(freq)+" Hz; measured mean monostable pulse = "+fmt(mp)+" ms."};}
}
];
