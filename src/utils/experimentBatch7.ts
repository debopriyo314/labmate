import type {Template,Graph} from "./experimentReports.ts";
const int=(label:string,min:number,max:number)=>({label,min,max,integer:true});
const real=(label:string,min:number,max:number)=>({label,min,max});
const text=(x:number)=>Number.isSafeInteger(x)?String(x):String(Number(x.toPrecision(12)));
const common="This is a deterministic calculation from your inputs, not a measured experiment or evidence that a separate C program was executed. The pseudocode is a reference; add and run your own implementation if required.";
const shared={assumption:"Enter your own test inputs. LabMate computes the outputs and includes the reference algorithm; it does not compile external source code.",apparatus:"LabMate numeric calculator; instructor-approved programming environment for independent implementation.",precautions:common,parameters:[],minRows:1};
const last=(rows:number[][])=>rows[rows.length-1];
const factorial=(n:number)=>{let a=1;for(let i=2;i<=n;i++)a*=i;return a;};
const squares=(n:number)=>{let sum=0;for(let i=1;i<=n;i++)sum+=i*i;return sum;};
const fib=(n:number)=>{const values:number[]=[];let a=0,b=1;for(let i=0;i<n;i++){values.push(a);[a,b]=[b,a+b];}return values;};
type SeriesKind="sine"|"cosine"|"exponential";
function series(kind:SeriesKind,x:number,n:number){
 let term=kind==="sine"?x:1,sum=term;
 for(let k=1;k<n;k++){term*=kind==="sine"?-x*x/((2*k)*(2*k+1)):kind==="cosine"?-x*x/((2*k-1)*(2*k)):x/k;sum+=term;}
 return sum;
}
function seriesTemplate(id:string,kind:SeriesKind):Template{
 const name=kind==="sine"?"sin":kind==="cosine"?"cos":"exp";
 const ref=kind==="sine"?Math.sin:kind==="cosine"?Math.cos:Math.exp;
 const initial=kind==="sine"?"x":"1";
 const recurrence=kind==="sine"?"-x*x / ((2*k)*(2*k+1))":kind==="cosine"?"-x*x / ((2*k-1)*(2*k))":"x / k";
 return {...shared,id,title:kind[0].toUpperCase()+kind.slice(1)+" series expansion — finite sum",aim:"Approximate "+name+"(x) by summing a finite Taylor series and compare with the library reference.",
 theory:kind==="sine"?"sin x = x − x³/3! + x⁵/5! − …":kind==="cosine"?"cos x = 1 − x²/2! + x⁴/4! − …":"exp x = 1 + x + x²/2! + …",
 formula:"Start with "+initial+"; successive terms multiply by "+recurrence+". Sum exactly N terms. Absolute error = |sum − reference|.",
 algorithm:"For each input (x, N):\n  term = "+initial+"\n  sum = term\n  for k = 1 to N−1:\n    term = term * ("+recurrence+")\n    sum = sum + term\n  output sum and absolute error",
 precautions:common+" Angles for sine and cosine are in radians. The finite sum may be inaccurate for too few terms or large |x|; floating-point roundoff is possible.",
 columns:[real(kind==="exponential"?"Argument x":"Angle x (rad)",-10,10),int("Number of terms N",1,50)],computed:["Series approximation","Library reference","Absolute error"],
 derive:([x,N])=>{const s=series(kind,x,N),r=ref(x);return [s,r,Math.abs(s-r)];},
 analyze(rows){const [x,N,s,r,e]=last(rows);
 const points=rows.map(([x,,y])=>({x,y,dx:0,dy:0})),g:Graph|undefined=new Set(points.map(p=>p.x)).size>1?{title:"Computed "+name+" series values",xLabel:kind==="exponential"?"Argument x":"Angle x (rad)",yLabel:name+"(x) approximation",points,mode:"scatter"}:undefined;
 return {metrics:[["Last series approximation",text(s)],["Library reference",text(r)],["Absolute error",text(e)]],calculation:"For each input, use the stated term recurrence. Last case: x = "+text(x)+", N = "+N+"; series = "+text(s)+"; reference = "+text(r)+"; absolute error = "+text(e)+".",result:"Last input approximation = "+text(s)+" (absolute error "+text(e)+"). See input/output table for all cases.",graph:g};}
 };
}
const arrayColumn=[int("Array element (integer)",-1e9,1e9)];
export const batch7Templates:Template[]=[
{
 ...shared,id:"PHYS1011-01",title:"Factorial — iterative product",aim:"Compute factorials of nonnegative integers, including zero.",
 theory:"n! is the product of integers 1 through n, with 0! = 1 by convention.",formula:"n! = ∏(i=1…n) i; empty product = 1.",
 algorithm:"For each integer n:\n  result = 1\n  for i = 2 to n:\n    result = result * i\n  output result",
 precautions:common+" Integer input is limited to 0–18 so the computed factorial remains exactly representable as a safe JavaScript integer.",
 columns:[int("Nonnegative integer n",0,18)],computed:["Factorial n!"],derive:([n])=>[factorial(n)],
 analyze(rows){const [n,y]=last(rows);return {metrics:[["Last factorial",String(y)],["Test cases",String(rows.length)]],calculation:rows.map(([n,y])=>n+"! = "+y).join("\n"),result:n+"! = "+y+" for the last input."};}
},
{
 ...shared,id:"PHYS1011-02",title:"Sum of squares of natural numbers",aim:"Calculate the sum of the squares of the first n natural numbers by iteration.",
 theory:"The finite sum 1²+2²+…+n² is n(n+1)(2n+1)/6; the loop and closed form provide an independent arithmetic comparison.",
 formula:"S = Σ i², i=1…n. Closed-form check S=n(n+1)(2n+1)/6.",
 algorithm:"For each n:\n  sum = 0\n  for i = 1 to n:\n    sum = sum + i*i\n  output sum",
 columns:[int("Number of natural numbers n",0,10000)],computed:["Iterative sum","Formula check"],derive:([n])=>[squares(n),n*(n+1)*(2*n+1)/6],
 analyze(rows){const [n,s,c]=last(rows);return {metrics:[["Last sum of squares",String(s)],["Formula check",String(c)]],calculation:rows.map(([n,s,c])=>"n="+n+": loop = "+s+"; formula = "+c).join("\n"),result:"Sum of squares for n = "+n+" is "+s+"."};}
},
{
 ...shared,id:"PHYS1011-03",title:"Sphere surface area and volume",aim:"Compute surface area and volume for entered sphere radii.",
 theory:"A sphere has surface area 4πr² and enclosed volume 4πr³/3.",formula:"A = 4πr²; V = (4/3)πr³.",
 algorithm:"For each radius r:\n  area = 4 * pi * r * r\n  volume = (4 / 3) * pi * r * r * r\n  output area and volume",
 columns:[real("Radius (cm)",0,1e6)],computed:["Surface area (cm²)","Volume (cm³)"],derive:([r])=>[4*Math.PI*r*r,4/3*Math.PI*r**3],
 analyze(rows){const [r,a,v]=last(rows);return {metrics:[["Last surface area (cm²)",text(a)],["Last volume (cm³)",text(v)]],calculation:"For last r = "+text(r)+" cm, A = "+text(a)+" cm²; V = "+text(v)+" cm³.",result:"Last sphere: area = "+text(a)+" cm²; volume = "+text(v)+" cm³."};}
},
{
 ...shared,id:"PHYS1011-04",title:"Fibonacci sequence — iterative generation",aim:"Generate the first N Fibonacci terms with F₀=0 and F₁=1.",
 theory:"Each subsequent term equals the sum of its two predecessors.",formula:"F₀=0; F₁=1; Fₖ=Fₖ₋₁+Fₖ₋₂.",
 algorithm:"For each N:\n  a = 0; b = 1\n  repeat N times:\n    output a\n    next = a + b\n    a = b; b = next",
 columns:[int("Number of terms N",1,50)],computed:["Last term"],derive:([n])=>[fib(n).at(-1)!],
 analyze(rows){const [n,end]=last(rows);return {metrics:[["Last sequence length",String(n)],["Last term",String(end)]],calculation:rows.map(([n])=>"N = "+n+": "+fib(n).join(", ")).join("\n"),result:"Last sequence ("+n+" terms): "+fib(n).join(", ")+"."};}
},
 seriesTemplate("PHYS1011-05","sine"),
 seriesTemplate("PHYS1011-06","cosine"),
 seriesTemplate("PHYS1011-07","exponential"),
{
 ...shared,id:"PHYS1011-08",title:"Array sorting — ascending and descending",aim:"Arrange the entered integer array in ascending and descending order using insertion sort.",
 theory:"Insertion sort incrementally inserts each next element into an already ordered prefix; reversing an ascending array gives descending order.",
 formula:"For each subsequent element, shift larger preceding values one position right until its insertion position is reached.",
 algorithm:"Copy input into array A.\nfor i = 1 to length(A)−1:\n  key = A[i]; j = i−1\n  while j >= 0 and A[j] > key:\n    A[j+1] = A[j]; j = j−1\n  A[j+1] = key\noutput A and reversed A",
 columns:arrayColumn,computed:[],derive:()=>[],
 analyze(rows){const A=rows.map(([x])=>x),sorted=A.slice();for(let i=1;i<sorted.length;i++){const key=sorted[i];let j=i-1;while(j>=0&&sorted[j]>key){sorted[j+1]=sorted[j];j--;}sorted[j+1]=key;}const rev=sorted.slice().reverse();
 return {metrics:[["Elements",String(A.length)],["Minimum",String(sorted[0])],["Maximum",String(sorted.at(-1))]],calculation:"Input: "+A.join(", ")+"\nAscending: "+sorted.join(", ")+"\nDescending: "+rev.join(", "),result:"Ascending: "+sorted.join(", ")+"\nDescending: "+rev.join(", ")};}
},
{
 ...shared,id:"PHYS1011-09",title:"Separate even and odd integers",aim:"Partition an integer array into even and odd groups while retaining input order.",
 theory:"An integer is even if its remainder on division by 2 is zero, otherwise odd. Zero is even; negative integers follow the same rule.",formula:"Even if n mod 2 = 0; odd otherwise.",
 algorithm:"even = empty list; odd = empty list\nfor each n in input:\n  if n mod 2 == 0: append n to even\n  else: append n to odd\noutput even and odd",
 columns:arrayColumn,computed:[],derive:()=>[],
 analyze(rows){const A=rows.map(([x])=>x),even=A.filter(x=>x%2===0),odd=A.filter(x=>x%2!==0);const out="Even: "+(even.join(", ")||"(none)")+"\nOdd: "+(odd.join(", ")||"(none)");
 return {metrics:[["Even count",String(even.length)],["Odd count",String(odd.length)]],calculation:out,result:out};}
},
{
 ...shared,id:"PHYS1011-10",title:"Maximum and minimum in an array",aim:"Determine the largest and smallest element by scanning a nonempty integer array.",
 theory:"Maintain the extrema of the processed prefix; compare each subsequent value with both current extrema.",
 formula:"min ← min(min,x); max ← max(max,x), initialized to first element.",
 algorithm:"min = A[0]; max = A[0]\nfor every remaining element x:\n  if x < min: min = x\n  if x > max: max = x\noutput min and max",
 columns:arrayColumn,computed:[],derive:()=>[],
 analyze(rows){const A=rows.map(([x])=>x);let lo=A[0],hi=A[0];for(const x of A.slice(1)){if(x<lo)lo=x;if(x>hi)hi=x;}
 return {metrics:[["Minimum",String(lo)],["Maximum",String(hi)],["Elements",String(A.length)]],calculation:"Input: "+A.join(", ")+"\nMinimum = "+lo+"; maximum = "+hi+".",result:"Minimum = "+lo+"; maximum = "+hi+"."};}
}
];
