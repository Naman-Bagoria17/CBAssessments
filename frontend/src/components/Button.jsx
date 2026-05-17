import React from 'react';

const Button = ({ children, variant = 'primary', className = '', ...props }) => {
  const baseStyles = "px-6 py-3 rounded-full font-bold transition-all duration-300 transform active:scale-95 shadow-md flex items-center justify-center";
  
  const variants = {
    primary: "bg-cbRed text-white hover:bg-red-700 hover:shadow-lg",
    secondary: "bg-cbGreen text-white hover:bg-green-700 hover:shadow-lg",
    outline: "border-2 border-cbRed text-cbRed hover:bg-cbRed hover:text-white",
    ghost: "bg-transparent text-cbDark hover:bg-gray-100 shadow-none",
  };

  return (
    <button className={`${baseStyles} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

export default Button;
