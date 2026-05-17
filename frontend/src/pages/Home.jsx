import React from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import logo from '../assets/logo.png';
import { ENV } from '../config/env';

const Home = () => {
  const navigate = useNavigate();
  const companyName = ENV.COMPANY_NAME;
  const appTitle = ENV.APP_TITLE;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <img
          src={logo}
          alt={companyName}
          className="h-24 sm:h-32 w-auto object-contain mb-8"
        />
        <h1 className="text-4xl sm:text-5xl font-bold mb-6">
          Welcome to {companyName} <br/>
          <span className="text-cbRed">{appTitle}</span>
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mb-10">
          Our online platform for evaluating top talent. If you are a candidate, please check your email for a unique assessment link.
        </p>
        <div className="flex gap-4">
          <Button variant="outline" onClick={() => navigate('/admin/login')}>
            Admin Login
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Home;
