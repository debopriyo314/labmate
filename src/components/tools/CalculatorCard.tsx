import type { ReactNode } from "react";

type CalculatorCardProps = {
  children: ReactNode;
};

function CalculatorCard({ children }: CalculatorCardProps) {
  return (
    <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      {children}
    </div>
  );
}

export default CalculatorCard;
