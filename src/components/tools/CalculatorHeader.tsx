type CalculatorHeaderProps = {
  title: string;
  description: string;
};

function CalculatorHeader({
  title,
  description,
}: CalculatorHeaderProps) {
  return (
    <div className="mb-7 text-center">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        {title}
      </h1>

      <p className="mt-3 text-lg text-slate-600">
        {description}
      </p>
    </div>
  );
}

export default CalculatorHeader;
