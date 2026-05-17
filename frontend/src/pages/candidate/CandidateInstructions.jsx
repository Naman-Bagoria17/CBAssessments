import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Button from '../../components/Button';

const SECTION_ICONS = {
  aptitude: '🧠',
  typing: '⌨️',
  coding: '💻',
  communication: '🗣️',
};

const CandidateInstructions = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);
  const [expired, setExpired] = useState(false);
  const [expiredMsg, setExpiredMsg] = useState('');

  useEffect(() => {
    const fetchTest = async () => {
      try {
        const token = localStorage.getItem('candidateToken');
        if (!token) return navigate('/');
        
        const res = await api.get(`/api/tests/candidate/${testId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTest(res.data);
      } catch (err) {
        if (err.response?.status === 409) {
          setAlreadyCompleted(true);
        } else if (err.response?.status === 403 && err.response?.data?.message?.toLowerCase().includes('expired')) {
          setExpired(true);
          setExpiredMsg(err.response.data.message);
        } else {
          console.error(err);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchTest();
  }, [testId, navigate]);

  const startTest = () => {
    navigate(`/assessment/${testId}`);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  
  if (alreadyCompleted) return (
    <div className="min-h-screen bg-cbBeige flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center">
          <div className="w-16 h-16 bg-cbGreen rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-3 text-cbDark">Assessment Completed</h2>
          <p className="text-gray-600">You have already completed this assessment. Each test can only be attempted once.</p>
          <p className="text-sm text-gray-400 mt-4">If you believe this is an error, please contact the hiring team.</p>
        </Card>
      </div>
    </div>
  );

  if (expired) return (
    <div className="min-h-screen bg-cbBeige flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-3 text-cbDark">Invitation Expired</h2>
          <p className="text-gray-600">{expiredMsg || 'This assessment invitation has expired.'}</p>
          <p className="text-sm text-gray-400 mt-4">Please contact the hiring team if you need a new invitation.</p>
        </Card>
      </div>
    </div>
  );

  if (!test) return <div className="min-h-screen flex items-center justify-center">Test not found.</div>;

  const sections = test.sections || [];
  
  const formatTimeRemaining = (dateString) => {
    if (!dateString) return null;
    const diff = new Date(dateString) - new Date();
    if (diff <= 0) return 'Expired';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} left`;
    return `${hours} hour${hours !== 1 ? 's' : ''} left`;
  };

  return (
    <div className="min-h-screen bg-cbBeige flex flex-col">
      <Navbar />
      <div className="flex-1 max-w-4xl w-full mx-auto p-6 mt-8">
        <Card>
          <h2 className="text-3xl font-bold mb-2 text-cbRed">{test.title}</h2>
          <p className="text-gray-500 mb-6">Please read all instructions carefully before starting.</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Duration</p>
              <p className="text-lg font-bold text-cbDark">{test.durationMinutes} Minutes</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">Sections</p>
              <p className="text-lg font-bold text-cbDark">{sections.length}</p>
            </div>
            {test.expiresAt && (
              <div className="bg-red-50 rounded-xl p-4 border border-red-100">
                <p className="text-xs text-cbRed font-semibold uppercase tracking-wide mb-1">Deadline</p>
                <p className="text-lg font-bold text-cbDark">{formatTimeRemaining(test.expiresAt)}</p>
                <p className="text-xs text-gray-500 mt-1">Expires: {new Date(test.expiresAt).toLocaleDateString()}</p>
              </div>
            )}
          </div>

          {sections.length > 0 && (
            <div className="mb-8">
              <h3 className="font-bold text-lg mb-3 text-cbDark">Assessment Sections</h3>
              <div className="flex flex-col gap-2">
                {sections.map((s, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <span className="text-2xl">{SECTION_ICONS[s.type.toLowerCase()] || '📝'}</span>
                    <div>
                      <p className="font-semibold capitalize text-cbDark">{s.type}</p>
                      <p className="text-xs text-gray-400">Section {i + 1} of {sections.length}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <div className="mb-8">
            <h3 className="font-bold text-lg mb-3 text-cbDark">Important Rules</h3>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-start gap-2">
                <span className="text-red-500 font-bold mt-0.5">•</span>
                Do not refresh the page during the test. Your progress may be lost.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-red-500 font-bold mt-0.5">•</span>
                Tab switching is <strong>strictly prohibited</strong>. You will receive 2 warnings before your assessment is auto-submitted.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-red-500 font-bold mt-0.5">•</span>
                Copy-pasting is disabled during the test.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-red-500 font-bold mt-0.5">•</span>
                The test will auto-submit when the timer runs out.
              </li>
              <li className="flex items-start gap-2">
                <span className="text-red-500 font-bold mt-0.5">•</span>
                Each assessment can only be attempted <strong>once</strong>.
              </li>
            </ul>
          </div>
          
          <div className="flex justify-end">
            <Button onClick={startTest}>I Understand — Start Assessment</Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default CandidateInstructions;
