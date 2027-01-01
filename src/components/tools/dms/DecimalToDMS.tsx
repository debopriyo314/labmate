import { useState } from "react";
import { useRecordSaver } from "../../../utils/useRecordSaver";

import CalculatorCard from "../CalculatorCard";
import InputField from "../InputField";
import ActionButtons from "../ActionButtons";
import ResultCard from "../ResultCard";

import { decimalToDMS } from "../../../utils/calculations";

function DecimalToDMS() {
  const [decimal, setDecimal] = useState("");

  const records = useRecordSaver();
  const [result, setResult] = useState<{
    degrees: number;
    minutes: number;
    seconds: number;
  } | null>(null);

  const convert = () => {
    if (decimal === "") {
      alert("Please enter a decimal value.");
      return;
    }

    const converted = decimalToDMS(Number(decimal));

    setResult(converted);
    if ([converted.degrees, converted.minutes, converted.seconds].every(Number.isFinite)) records.save({ kind: "calculation", tool: "dms", title: "Decimal → DMS", detail: `Decimal degrees: ${decimal}`, result: `${converted.degrees}° ${converted.minutes}′ ${converted.seconds.toFixed(2)}″` });
    else records.clearStatus();
  };

  const reset = () => {
    setDecimal("");
    setResult(null);
    records.clearStatus();
  };

  return (
    <>
      <CalculatorCard>
        <InputField
          label="Decimal Degrees"
          value={decimal}
          onChange={setDecimal}
          placeholder="Example: 25.7583"
        />

        <ActionButtons
          onCalculate={convert}
          onReset={reset}
        />
      </CalculatorCard>

      {result && (
        <ResultCard recordStatus={records.status}
          formula="Decimal → DMS"
          calculation={`${decimal}°`}
          resultContent={
            <div className="text-center">
              <p className="text-4xl font-bold text-blue-600">
                {result.degrees}°
                {" "}
                {result.minutes}'
                {" "}
                {result.seconds.toFixed(2)}"
              </p>
            </div>
          }
        />
      )}
    </>
  );
}

export default DecimalToDMS;
