const field = 'mt-1 block min-h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 font-mono text-base text-slate-100';

export default function TwoSumInputs({ values, onChange, invalid = false, maxCharacters }) {
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_7rem]">
      <label className="min-w-0 text-sm font-medium text-slate-200">
        Array values
        <input className={field} value={values.numbers} onChange={(event) => onChange({ ...values, numbers: event.target.value })} maxLength={maxCharacters} placeholder="2, 7, 11, 15" aria-invalid={invalid} autoComplete="off" spellCheck={false} />
      </label>
      <label className="min-w-0 text-sm font-medium text-slate-200">
        Target
        <input className={field} value={values.target} onChange={(event) => onChange({ ...values, target: event.target.value })} maxLength={12} placeholder="9" aria-invalid={invalid} autoComplete="off" spellCheck={false} />
      </label>
    </div>
  );
}
