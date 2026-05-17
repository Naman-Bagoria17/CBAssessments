import React from 'react';

const Input = React.forwardRef(({ label, error, className = '', ...props }, ref) => {
  return (
    <div className={`flex flex-col mb-4 ${className}`}>
      {label && <label className="mb-2 font-semibold text-sm text-gray-700">{label}</label>}
      <input
        ref={ref}
        className={`px-4 py-3 rounded-xl border ${error ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-cbRed'} focus:outline-none focus:ring-2 bg-white/50 backdrop-blur-sm transition-all`}
        {...props}
      />
      {error && <span className="text-red-500 text-xs mt-1">{error}</span>}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
