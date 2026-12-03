export default function FormField({ label, children, error, required }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-text">
        {label}{required && <span className="text-danger-text"> *</span>}
      </span>
      <span className="block [&_input]:rounded-xl [&_select]:rounded-xl [&_textarea]:rounded-xl [&_input]:focus:ring-2 [&_input]:focus:ring-link/30 [&_select]:focus:ring-2 [&_select]:focus:ring-link/30 [&_textarea]:focus:ring-2 [&_textarea]:focus:ring-link/30">
        {children}
      </span>
      {error && <span className="mt-1 block text-xs text-danger-text">{error}</span>}
    </label>
  );
}
