import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Button from '../../components/Button';

const CandidateAccess = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [availableTests, setAvailableTests] = useState([]);
  const [isVerified, setIsVerified] = useState(false);

  const verifyAccess = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/api/candidates/verify', { token });
      localStorage.setItem('candidateToken', res.data.sessionToken);
      localStorage.setItem('candidateInfo', JSON.stringify(res.data));
      
      const tests = res.data.tests;
      if (tests.length === 0) {
        setError('No tests are currently assigned to you. Please contact the hiring team.');
      } else if (tests.length === 1) {
        navigate(`/instructions/${tests[0]._id}`);
      } else {
        setAvailableTests(tests);
        setIsVerified(true);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed. This link may have expired or was already used.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cbBeige flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center">
          <div className="w-16 h-16 bg-cbGreen rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
          
          {!isVerified ? (
            <>
              <h2 className="text-3xl font-bold mb-4">Assessment Verification</h2>
              <p className="text-gray-600 mb-8">
                You are about to start your hiring assessment. Please ensure you have a stable internet connection and a quiet environment.
              </p>
              
              {error && <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-6">{error}</div>}
              
              <Button 
                className="w-full" 
                onClick={verifyAccess} 
                disabled={loading}
              >
                {loading ? 'Verifying...' : 'Begin Assessment'}
              </Button>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold mb-4">Select an Assessment</h2>
              <p className="text-gray-600 mb-6">You have multiple assessments assigned to you.</p>
              <div className="flex flex-col gap-4">
                {availableTests.map(t => (
                  <Button key={t._id} variant="outline" onClick={() => navigate(`/instructions/${t._id}`)}>
                    {t.title} ({t.durationMinutes} mins)
                  </Button>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
};

export default CandidateAccess;
