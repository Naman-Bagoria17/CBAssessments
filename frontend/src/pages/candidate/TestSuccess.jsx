import React from 'react';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { ENV } from '../../config/env';

const TestSuccess = () => {
  const companyName = ENV.COMPANY_NAME;

  return (
    <div className="min-h-screen bg-cbBeige flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center">
          <div className="w-20 h-20 bg-cbGreen rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          </div>
          <h2 className="text-3xl font-bold mb-4 text-cbDark">Assessment Submitted!</h2>
          <p className="text-gray-600 mb-8">
            Thank you for completing the {companyName} hiring assessment. Your results have been recorded securely. Our HR team will review your performance and get back to you soon.
          </p>
          <Button variant="outline" className="w-full" onClick={() => window.location.href = '/'}>
            Return Home
          </Button>
        </Card>
      </div>
    </div>
  );
};

export default TestSuccess;
