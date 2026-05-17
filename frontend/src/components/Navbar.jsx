import React from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png';
import { ENV } from '../config/env';

const Navbar = ({ isAdmin, onLogout }) => {
  const navigate = useNavigate();
  const companyName = ENV.COMPANY_NAME;

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-4">

        {/* Brand */}
        <div
          className="flex items-center gap-3 cursor-pointer flex-shrink-0 transition-opacity hover:opacity-80"
          onClick={() => navigate(isAdmin ? '/admin' : '/')}
        >
          <img
            src={logo}
            alt={`${companyName} logo`}
            className="h-9 w-auto object-contain"
          />
          <span className="text-xl font-bold tracking-tight text-cbDark hidden sm:block">
            {companyName === 'California Burrito' ? (
              <>California <span className="text-cbGreen">Burrito</span></>
            ) : (
              companyName
            )}
          </span>
        </div>

        {/* Logout — explicitly visible on all screen sizes when onLogout handler is provided */}
        {onLogout && (
          <button
            onClick={onLogout}
            className="flex-shrink-0 flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-cbRed transition-colors duration-200 px-3 py-1.5 rounded-lg hover:bg-red-50"
            aria-label="Logout"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span>Logout</span>
          </button>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
