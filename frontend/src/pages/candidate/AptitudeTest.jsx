import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../../services/api';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Button from '../../components/Button';

const MAX_TAB_SWITCHES = 3;

const AptitudeTest = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [test, setTest] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [tabWarning, setTabWarning] = useState('');
  const [loading, setLoading] = useState(true);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [autoSubmitMsg, setAutoSubmitMsg] = useState('');

  // Refs to access current state inside event listeners / timers
  const submittingRef = useRef(false);
  const tabSwitchesRef = useRef(0);
  const answersRef = useRef({});
  const testRef = useRef(null);

  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { tabSwitchesRef.current = tabSwitches; }, [tabSwitches]);
  useEffect(() => { testRef.current = test; }, [test]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('candidateToken');
        if (!token) return navigate('/');
        
        const [testRes, qRes] = await Promise.all([
          api.get(`/api/tests/candidate/${testId}`, { headers: { Authorization: `Bearer ${token}` } }),
          api.get(`/api/questions/attempt/${testId}`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        
        setTest(testRes.data);
        testRef.current = testRes.data;
        setQuestions(qRes.data);
        setTimeLeft(testRes.data.durationMinutes * 60);
      } catch (err) {
        if (err.response?.status === 409) {
          setAlreadyCompleted(true);
        } else {
          console.error(err);
          toast.error('Error loading test data.');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [testId, navigate]);

  // Centralized submit — all submission paths go through here
  const handleSubmit = useCallback(async (reason = 'manual') => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);

    const currentAnswers = answersRef.current;
    const currentTabSwitches = tabSwitchesRef.current;
    const currentTest = testRef.current;

    const attemptData = {
      testId,
      answers: Object.keys(currentAnswers).map(qId => ({ questionId: qId, selectedOption: currentAnswers[qId] })),
      tabSwitches: currentTabSwitches,
      autoSubmitted: reason === 'proctoring',
      violationReason: reason === 'proctoring' ? 'Exceeded tab switch limit' : (reason === 'timer' ? 'Timer expired' : '')
    };

    if (currentTest?.type === 'Mixed') {
      localStorage.setItem('aptitudeAnswers', JSON.stringify(attemptData));
      navigate(`/typing/${testId}`);
      return;
    }

    try {
      const token = localStorage.getItem('candidateToken');
      await api.post('/api/attempts/submit', attemptData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (reason === 'proctoring') {
        navigate('/success', { state: { autoSubmitted: true } });
      } else {
        navigate('/success');
      }
    } catch (err) {
      if (err.response?.status === 409) {
        navigate('/success');
      } else {
        toast.error('Error submitting test. Please try again.');
        submittingRef.current = false;
        setSubmitting(false);
      }
    }
  }, [testId, navigate]);

  // Tab switch detection — 3-strike system
  useEffect(() => {
    let lastHidden = 0;

    const handleVisibilityChange = () => {
      if (!document.hidden) return;
      // Debounce rapid events (< 500ms apart)
      const now = Date.now();
      if (now - lastHidden < 500) return;
      lastHidden = now;

      if (submittingRef.current) return;

      const newCount = tabSwitchesRef.current + 1;
      tabSwitchesRef.current = newCount;
      setTabSwitches(newCount);

      if (newCount >= MAX_TAB_SWITCHES) {
        setTabWarning('');
        setAutoSubmitMsg('Assessment auto-submitted due to repeated tab switching violations.');
        handleSubmit('proctoring');
      } else {
        const remaining = MAX_TAB_SWITCHES - newCount;
        setTabWarning(`Warning: Tab switching is not allowed. ${remaining} warning${remaining === 1 ? '' : 's'} left.`);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [handleSubmit]);

  // Timer
  useEffect(() => {
    if (loading || alreadyCompleted) return;
    if (timeLeft <= 0) {
      if (!submittingRef.current) handleSubmit('timer');
      return;
    }
    if (submitting) return;
    const timer = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft, loading, submitting, alreadyCompleted, handleSubmit]);

  const handleSelect = (questionId, option) => {
    setAnswers(prev => ({ ...prev, [questionId]: option }));
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  if (alreadyCompleted) return (
    <div className="min-h-screen bg-cbBeige flex flex-col">
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center">
          <div className="w-16 h-16 bg-cbGreen rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-3 text-cbDark">Assessment Completed</h2>
          <p className="text-gray-600">You have already completed this assessment.</p>
        </Card>
      </div>
    </div>
  );

  if (!questions.length) return <div className="min-h-screen flex items-center justify-center">No questions found.</div>;

  const currentQ = questions[currentIdx];
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="min-h-screen bg-cbBeige flex flex-col select-none" onCopy={e => e.preventDefault()}>
      <div className="bg-white shadow px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <h1 className="text-xl font-bold text-cbDark">Aptitude Section</h1>
        <div className="font-mono text-2xl font-bold text-cbRed bg-red-50 px-4 py-2 rounded-lg">
          {formatTime(timeLeft)}
        </div>
      </div>

      {/* Proctoring banners */}
      {autoSubmitMsg && (
        <div className="bg-red-600 text-white text-center py-3 font-semibold px-4">
          {autoSubmitMsg}
        </div>
      )}
      {tabWarning && !autoSubmitMsg && (
        <div className="bg-yellow-500 text-white text-center py-3 font-semibold px-4">
          ⚠ {tabWarning}
        </div>
      )}
      
      <div className="flex-1 flex max-w-6xl mx-auto w-full mt-6 gap-6 px-4">
        {/* Sidebar */}
        <Card className="w-1/4 h-fit sticky top-24">
          <h3 className="font-bold mb-4">Questions</h3>
          <div className="grid grid-cols-4 gap-2">
            {questions.map((q, idx) => (
              <button
                key={q._id}
                onClick={() => setCurrentIdx(idx)}
                className={`w-10 h-10 rounded-full font-bold flex items-center justify-center border-2 
                  ${currentIdx === idx ? 'border-cbDark ring-2 ring-cbDark ring-offset-2' : 'border-transparent'}
                  ${answers[q._id] ? 'bg-cbGreen text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
          {tabSwitches > 0 && (
            <div className="mt-4 text-xs text-red-500 font-semibold">
              Tab switches: {tabSwitches} / {MAX_TAB_SWITCHES}
            </div>
          )}
        </Card>
        
        {/* Main Question Area */}
        <Card className="w-3/4 flex flex-col">
          <div className="mb-6 flex justify-between items-center">
            <span className="text-sm font-semibold text-gray-500">Question {currentIdx + 1} of {questions.length}</span>
          </div>
          <h2 className="text-xl font-semibold mb-6">{currentQ.text}</h2>
          
          <div className="space-y-3 mb-8 flex-1">
            {currentQ.options.map((opt, i) => (
              <div 
                key={i}
                onClick={() => handleSelect(currentQ._id, opt)}
                className={`p-4 border-2 rounded-xl cursor-pointer transition-all flex items-center gap-3
                  ${answers[currentQ._id] === opt ? 'border-cbGreen bg-green-50' : 'border-gray-200 hover:border-cbRed'}`}
              >
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center
                  ${answers[currentQ._id] === opt ? 'border-cbGreen' : 'border-gray-400'}`}>
                    {answers[currentQ._id] === opt && <div className="w-2.5 h-2.5 bg-cbGreen rounded-full"></div>}
                </div>
                <span>{opt}</span>
              </div>
            ))}
          </div>
          
          <div className="flex justify-between mt-auto pt-6 border-t border-gray-100">
            <Button variant="outline" onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))} disabled={currentIdx === 0}>
              Previous
            </Button>
            
            {currentIdx === questions.length - 1 ? (
              <Button onClick={() => handleSubmit('manual')} disabled={submitting}>
                {submitting ? 'Submitting...' : (test?.type === 'Mixed' ? 'Next: Typing Test' : 'Submit Assessment')}
              </Button>
            ) : (
              <Button onClick={() => setCurrentIdx(prev => Math.min(questions.length - 1, prev + 1))}>
                Next Question
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AptitudeTest;
