type Props = { label: string; isOn: boolean; onChange: (isOn: boolean) => void }

export function Switch({ label, isOn, onChange }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={() => onChange(!isOn)}
      className="inline-flex min-h-11 items-center gap-3 rounded-full font-semibold"
    >
      <span
        aria-hidden="true"
        className={`h-7 w-12 rounded-full border-2 border-pistachio p-0.5 transition-colors duration-200 ${isOn ? 'bg-persimmon' : ''}`}
      >
        <span
          className={`block size-5 rounded-full bg-pistachio transition-transform duration-200 ease-out motion-reduce:transition-none ${isOn ? 'translate-x-5' : ''}`}
        />
      </span>
      {label}
    </button>
  )
}
