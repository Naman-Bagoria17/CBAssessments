import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../../services/api';
import Card from '../../components/Card';
import Button from '../../components/Button';
import { ENV } from '../../config/env';

// ~100 word placeholder paragraph
const TYPING_TEXT = `${ENV.COMPANY_NAME} is known for its authentic flavors and fresh ingredients. Providing a seamless customer experience is our top priority. We believe that great service brings people together. Our teams work tirelessly to ensure every detail is crafted with care and precision. Innovation in our processes allows us to maintain high standards across all our outlets. We are constantly looking for passionate individuals who share our vision of delivering joy and excellence. Your role is vital in maintaining the vibrant culture and operational excellence that our brand is celebrated for every single day.`;

const MAX_TAB_SWITCHES = 3;

const TypingTest = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const [test, setTest] = useState(null);
  const [input, setInput] = useState('');
  const [timeLeft, setTimeLeft] = useState(60); // 1 minute typing test by default
  const [isActive, setIsActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [tabWarning, setTabWarning] = useState('');
  const [autoSubmitMsg, setAutoSubmitMsg] = useState('');
  
  const textRef = useRef(TYPING_TEXT.split(' '));
  const submittingRef = useRef(false);
  const tabSwitchesRef = useRef(0);
  const inputRef = useRef('');
  const isActiveRef = useRef(false);
  const timeLeftRef = useRef(60);

  useEffect(() => { tabSwitchesRef.current = tabSwitches; }, [tabSwitches]);
  useEffect(() => { inputRef.current = input; }, [input]);
  useEffect(() => { isActiveRef.current = isActive; }, [isActive]);
  useEffect(() => { timeLeftRef.current = timeLeft; }, [timeLeft]);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('candidateToken');
      if (!token) return navigate('/');
      try {
        const res = await api.get(`/api/tests/candidate/${testId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTest(res.data);
      } catch (err) {
        if (err.response?.status === 409) {
          navigate('/success');
        } else {
          console.error(err);
        }
      }
    };
    fetchData();
  }, [testId, navigate]);

  const calculateStats = useCallback((currentInput = inputRef.current) => {
    const inputWords = currentInput.trim().split(/\s+/);
    const targetWords = textRef.current;
    
    let correct = 0;
    inputWords.forEach((word, idx) => {
      if (word === targetWords[idx]) correct++;
    });
    
    const timeSpent = 60 - timeLeftRef.current;
    const wpm = timeSpent > 0 ? Math.round((correct / timeSpent) * 60) : 0;
    const accuracy = inputWords.length > 0 ? Math.round((correct / inputWords.length) * 100) : 0;
    
    return { wpm, accuracy, totalWords: inputWords.length, correctWords: correct };
  }, []);

  // Centralized submit
  const handleSubmit = useCallback(async (reason = 'manual') => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    
    const stats = calculateStats(inputRef.current);
    let attemptData = {
      testId,
      answers: [],
      typingStats: stats,
      tabSwitches: tabSwitchesRef.current,
      autoSubmitted: reason === 'proctoring',
      violationReason: reason === 'proctoring' ? 'Exceeded tab switch limit' : (reason === 'timer' ? 'Timer expired' : '')
    };

    // If mixed test, merge with aptitude answers
    const savedTest = test || {};
    if (savedTest?.type === 'Mixed') {
      const saved = localStorage.getItem('aptitudeAnswers');
      if (saved) {
        const parsed = JSON.parse(saved);
        attemptData.answers = parsed.answers;
        attemptData.tabSwitches = Math.max(tabSwitchesRef.current, parsed.tabSwitches || 0);
        // Preserve auto-submit flag from aptitude phase if it was auto-submitted
        if (parsed.autoSubmitted) {
          attemptData.autoSubmitted = true;
          attemptData.violationReason = parsed.violationReason || attemptData.violationReason;
        }
      }
    }

    try {
      const token = localStorage.getItem('candidateToken');
      await api.post('/api/attempts/submit', attemptData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      localStorage.removeItem('aptitudeAnswers');
      if (reason === 'proctoring') {
        navigate('/success', { state: { autoSubmitted: true } });
      } else {
        navigate('/success');
      }
    } catch (err) {
      if (err.response?.status === 409) {
        localStorage.removeItem('aptitudeAnswers');
        navigate('/success');
      } else {
        toast.error('Error submitting test.');
        submittingRef.current = false;
        setSubmitting(false);
      }
    }
  }, [testId, navigate, test, calculateStats]);

  // Tab switch detection — 3-strike system
  useEffect(() => {
    let lastHidden = 0;

    const handleVisibilityChange = () => {
      if (!document.hidden) return;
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
    let interval = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      if (!submittingRef.current) handleSubmit('timer');
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, handleSubmit]);

  const handleChange = (e) => {
    if (!isActive && timeLeft > 0) {
      setIsActive(true);
    }
    setInput(e.target.value);
  };

  const renderText = () => {
    const inputWords = input.trim().split(/\s+/);
    return textRef.current.map((word, idx) => {
      let color = 'text-gray-500';
      if (idx < inputWords.length - 1 || (idx === inputWords.length - 1 && input.endsWith(' '))) {
        color = word === inputWords[idx] ? 'text-green-600 font-semibold' : 'text-red-500 bg-red-100 line-through';
      } else if (idx === inputWords.length - 1) {
        color = word.startsWith(inputWords[idx]) ? 'text-cbDark bg-gray-200' : 'text-red-500 bg-red-100';
      }
      return <span key={idx} className={`${color} mr-1 text-lg`}>{word}</span>;
    });
  };

  return (
    <div className="min-h-screen bg-cbBeige flex flex-col select-none" onCopy={e => e.preventDefault()}>
      <div className="bg-white shadow px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <h1 className="text-xl font-bold text-cbDark">Typing Section</h1>
        <div className="font-mono text-2xl font-bold text-cbRed bg-red-50 px-4 py-2 rounded-lg">
          0:{timeLeft < 10 ? '0' : ''}{timeLeft}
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
      
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="max-w-4xl w-full">
          <div className="mb-6 bg-gray-50 p-6 rounded-xl border border-gray-200 leading-relaxed max-h-64 overflow-y-auto">
            {renderText()}
          </div>
          
          <textarea
            value={input}
            onChange={handleChange}
            disabled={timeLeft === 0 || submitting}
            onPaste={e => e.preventDefault()}
            className="w-full h-40 p-4 border-2 border-gray-300 rounded-xl focus:border-cbGreen focus:ring-0 resize-none text-lg"
            placeholder="Start typing here... The timer begins when you type."
            autoFocus
          ></textarea>
          
          <div className="flex justify-between items-center mt-6">
            <div className="flex gap-6 text-sm font-semibold text-gray-600">
              {isActive && (
                <>
                  <span>WPM: {calculateStats().wpm}</span>
                  <span>Accuracy: {calculateStats().accuracy}%</span>
                  {tabSwitches > 0 && <span className="text-red-500">Tab switches: {tabSwitches}/{MAX_TAB_SWITCHES}</span>}
                </>
              )}
            </div>
            <Button onClick={() => handleSubmit('manual')} disabled={submitting || (isActive && timeLeft > 0)}>
              {submitting ? 'Submitting...' : 'Submit Attempt'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default TypingTest;
