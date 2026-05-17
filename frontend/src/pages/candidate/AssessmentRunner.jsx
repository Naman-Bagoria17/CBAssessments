import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../../services/api';
import Card from '../../components/Card';
import AptitudeSection from './sections/AptitudeSection';
import TypingSection from './sections/TypingSection';

const MAX_TAB_SWITCHES = 3;

// Maps a section type string to its renderer component
const SECTION_RENDERERS = {
  aptitude: AptitudeSection,
  typing: TypingSection,
};

const AssessmentRunner = () => {
  const { testId } = useParams();
  const navigate = useNavigate();

  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);
  const [expired, setExpired] = useState(false);
  const [expiredMsg, setExpiredMsg] = useState('');

  // Section progress
  const [currentSectionIdx, setCurrentSectionIdx] = useState(0);
  const [sectionResults, setSectionResults] = useState({}); // { Aptitude: {answers}, Typing: {typingStats} }

  // Global proctoring state
  const [tabSwitches, setTabSwitches] = useState(0);
  const [tabWarning, setTabWarning] = useState('');
  const [autoSubmitMsg, setAutoSubmitMsg] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Refs for event listeners
  const submittingRef = useRef(false);
  const tabSwitchesRef = useRef(0);
  const sectionResultsRef = useRef({});
  const testRef = useRef(null);
  const currentSectionIdxRef = useRef(0);

  useEffect(() => { tabSwitchesRef.current = tabSwitches; }, [tabSwitches]);
  useEffect(() => { sectionResultsRef.current = sectionResults; }, [sectionResults]);
  useEffect(() => { testRef.current = test; }, [test]);
  useEffect(() => { currentSectionIdxRef.current = currentSectionIdx; }, [currentSectionIdx]);

  // Load test
  useEffect(() => {
    const fetchTest = async () => {
      try {
        const token = localStorage.getItem('candidateToken');
        if (!token) return navigate('/');
        const res = await api.get(`/api/tests/candidate/${testId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTest(res.data);
        testRef.current = res.data;
        setTimeLeft(res.data.durationMinutes * 60);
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

  // Centralized submit — collects all section results and posts one attempt
  const submitAttempt = useCallback(async (reason = 'manual', extraResults = null) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);

    const allResults = extraResults || sectionResultsRef.current;
    const currentTest = testRef.current;

    // Merge section data into the attempt payload
    const formattedSectionResults = Object.keys(allResults).map(type => ({
      type: type,
      data: allResults[type]
    }));

    const attemptData = {
      testId,
      sectionResults: formattedSectionResults,
      tabSwitches: tabSwitchesRef.current,
      autoSubmitted: reason === 'proctoring' || reason === 'timer',
      violationReason: reason === 'proctoring'
        ? 'Exceeded tab switch limit'
        : reason === 'timer'
          ? 'Timer expired'
          : '',
    };

    try {
      const token = localStorage.getItem('candidateToken');
      await api.post('/api/attempts/submit', attemptData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate('/success', { state: { autoSubmitted: reason === 'proctoring' } });
    } catch (err) {
      if (err.response?.status === 409) {
        navigate('/success');
      } else {
        toast.error('Error submitting assessment. Please try again.');
        submittingRef.current = false;
        setSubmitting(false);
      }
    }
  }, [testId, navigate]);

  // Called when a section completes — advance or submit
  const handleSectionComplete = useCallback((sectionType, result) => {
    const updated = { ...sectionResultsRef.current, [sectionType]: result };
    setSectionResults(updated);
    sectionResultsRef.current = updated;

    const sections = testRef.current?.sections || [];
    const nextIdx = currentSectionIdxRef.current + 1;

    if (nextIdx < sections.length) {
      setCurrentSectionIdx(nextIdx);
    } else {
      // All sections done — submit
      submitAttempt('manual', updated);
    }
  }, [submitAttempt]);

  // Global countdown timer
  useEffect(() => {
    if (loading || alreadyCompleted || submitting || timeLeft <= 0) return;
    if (timeLeft <= 0) {
      if (!submittingRef.current) submitAttempt('timer');
      return;
    }
    const t = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, loading, alreadyCompleted, submitting, submitAttempt]);

  // Auto-submit when timer hits 0
  useEffect(() => {
    if (timeLeft === 0 && !loading && !alreadyCompleted && !submittingRef.current) {
      submitAttempt('timer');
    }
  }, [timeLeft, loading, alreadyCompleted, submitAttempt]);

  // Tab-switch proctoring (3-strike)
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
        submitAttempt('proctoring');
      } else {
        const remaining = MAX_TAB_SWITCHES - newCount;
        setTabWarning(`Warning: Tab switching is not allowed. ${remaining} warning${remaining === 1 ? '' : 's'} left.`);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [submitAttempt]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  if (alreadyCompleted) return (
    <div className="min-h-screen bg-cbBeige flex items-center justify-center p-6">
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
  );

  if (expired) return (
    <div className="min-h-screen bg-cbBeige flex items-center justify-center p-6">
      <Card className="max-w-md w-full text-center">
        <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold mb-3 text-cbDark">Invitation Expired</h2>
        <p className="text-gray-600">{expiredMsg || 'This assessment invitation has expired.'}</p>
      </Card>
    </div>
  );

  if (!test) return <div className="min-h-screen flex items-center justify-center text-gray-500">Test not found.</div>;

  const sections = test.sections || [];
  const currentSection = sections[currentSectionIdx];

  if (!currentSection) return <div className="min-h-screen flex items-center justify-center">No sections configured.</div>;

  const SectionComponent = SECTION_RENDERERS[currentSection.type.toLowerCase()];

  return (
    <div className="min-h-screen bg-cbBeige flex flex-col select-none" onCopy={e => e.preventDefault()}>
      {/* Top bar */}
      <div className="bg-white shadow px-6 py-3 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-bold text-cbDark">{test.title}</h1>
          {/* Section progress pills */}
          <div className="hidden sm:flex gap-2">
            {sections.map((s, i) => (
              <span
                key={i}
                className={`text-xs font-semibold px-3 py-1 rounded-full capitalize
                  ${i < currentSectionIdx
                    ? 'bg-cbGreen text-white'
                    : i === currentSectionIdx
                      ? 'bg-cbRed text-white'
                      : 'bg-gray-200 text-gray-500'}`}
              >
                {i < currentSectionIdx ? '✓ ' : ''}{s.type}
              </span>
            ))}
          </div>
        </div>
        <div className={`font-mono text-2xl font-bold px-4 py-2 rounded-lg
          ${timeLeft <= 60 ? 'text-red-600 bg-red-50' : 'text-cbRed bg-red-50'}`}>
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

      {/* Section renderer */}
      {submitting ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-gray-500 text-lg animate-pulse">Submitting assessment...</div>
        </div>
      ) : SectionComponent ? (
        <SectionComponent
          key={currentSection.type}
          testId={testId}
          sectionType={currentSection.type}
          tabSwitches={tabSwitches}
          onComplete={(result) => handleSectionComplete(currentSection.type, result)}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <Card className="max-w-sm text-center">
            <p className="text-gray-500">Section type <strong>{currentSection.type}</strong> is not yet supported.</p>
            <button
              onClick={() => handleSectionComplete(currentSection.type, {})}
              className="mt-4 text-cbRed text-sm underline"
            >
              Skip this section →
            </button>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AssessmentRunner;
