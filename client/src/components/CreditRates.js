export default function CreditRates() {
  return <dl className="divide-y divide-bone text-sm text-navy">
    {[
      ['Resume parsing', '1 credit'],
      ['Easy or medium interview, up to 20 minutes', '2 credits'],
      ['Hard interview or any session over 20 minutes', '3 credits'],
    ].map(([label, value]) => <div key={label} className="flex items-center justify-between gap-5 py-4">
      <dt>{label}</dt><dd className="shrink-0 font-semibold text-cobalt">{value}</dd>
    </div>)}
  </dl>;
}
