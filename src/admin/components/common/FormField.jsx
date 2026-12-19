export default function FormField({ label, name, type = 'text', value, onChange, placeholder }) {
  return (
    <div className="mb-4">
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full h-10 px-3 text-sm bg-white text-slate-800 border border-slate-300 rounded outline-none placeholder:text-slate-400 hover:border-slate-400 focus:border-[#870d4c] focus:ring-2 focus:ring-[#870d4c]/20 transition-colors"
      />
    </div>
  )
}