import React, { useState, useEffect } from 'react';
import api from '../../../services/api';
import Card from '../../../components/Card';
import Button from '../../../components/Button';

const AptitudeSection = ({ testId, sectionType, onComplete, tabSwitches }) => {
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const token = localStorage.getItem('candidateToken');
        const res = await api.get(`/api/questions/attempt/${testId}?sectionType=${encodeURIComponent(sectionType)}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setQuestions(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load questions.');
      } finally {
        setLoading(false);
      }
    };
    fetchQuestions();
  }, [testId, sectionType]);

  const handleSelect = (questionId, option) => {
    setAnswers(prev => ({ ...prev, [questionId]: option }));
  };

  const handleFinish = () => {
    const formatted = Object.keys(answers).map(qId => ({
      questionId: qId,
      selectedOption: answers[qId]
    }));
    onComplete({ answers: formatted });
  };

  const goToQuestion = (idx) => {
    setCurrentIdx(idx);
    setPaletteOpen(false);
  };

  if (loading) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-gray-500 animate-pulse">Loading questions...</div>
    </div>
  );

  if (error) return (
    <div className="flex-1 flex items-center justify-center p-6">
      <div className="text-red-500 font-semibold text-center">{error}</div>
    </div>
  );

  if (!questions.length) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-gray-500">No questions found for this section.</div>
    </div>
  );

  const currentQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;

  /* ---- Mobile: single-column; Desktop: sidebar + main ---- */
  return (
    <div className="flex-1 flex flex-col lg:flex-row max-w-6xl mx-auto w-full mt-4 lg:mt-6 gap-4 lg:gap-6 px-3 sm:px-4 pb-6">

      {/* ===== MOBILE: collapsible question palette bar ===== */}
      <div className="lg:hidden">
        <button
          onClick={() => setPaletteOpen(prev => !prev)}
          className="w-full flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm font-semibold text-cbDark"
        >
          <span>
            Q {currentIdx + 1} / {questions.length}
            <span className="ml-3 text-xs text-cbGreen font-semibold">
              {answeredCount}/{questions.length} answered
            </span>
          </span>
          <svg
            className={`w-5 h-5 text-gray-500 transition-transform ${paletteOpen ? 'rotate-180' : ''}`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Dropdown grid */}
        {paletteOpen && (
          <div className="mt-2 bg-white border border-gray-200 rounded-xl p-4 shadow-lg">
            <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
              {questions.map((q, idx) => (
                <button
                  key={q._id}
                  onClick={() => goToQuestion(idx)}
                  className={`h-10 rounded-lg font-bold text-sm flex items-center justify-center border-2
                    ${currentIdx === idx ? 'border-cbDark ring-2 ring-cbDark ring-offset-1' : 'border-transparent'}
                    ${answers[q._id] ? 'bg-cbGreen text-white' : 'bg-gray-100 text-gray-700'}`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
            {tabSwitches > 0 && (
              <p className="mt-3 text-xs text-red-500 font-semibold text-center">
                Tab switches: {tabSwitches} / 3
              </p>
            )}
          </div>
        )}
      </div>

      {/* ===== DESKTOP: sticky sidebar ===== */}
      <Card className="hidden lg:block w-64 flex-shrink-0 h-fit sticky top-24 !p-5">
        <h3 className="font-bold mb-4 text-cbDark">Questions</h3>
        <div className="grid grid-cols-4 gap-2">
          {questions.map((q, idx) => (
            <button
              key={q._id}
              onClick={() => setCurrentIdx(idx)}
              className={`w-10 h-10 rounded-full font-bold flex items-center justify-center border-2 text-sm
                ${currentIdx === idx ? 'border-cbDark ring-2 ring-cbDark ring-offset-2' : 'border-transparent'}
                ${answers[q._id] ? 'bg-cbGreen text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
        {tabSwitches > 0 && (
          <div className="mt-4 text-xs text-red-500 font-semibold">
            Tab switches: {tabSwitches} / 3
          </div>
        )}
      </Card>

      {/* ===== Main Question Card ===== */}
      <Card className="flex-1 flex flex-col min-w-0">
        <div className="mb-4 flex justify-between items-center">
          <span className="text-sm font-semibold text-gray-500">
            Question {currentIdx + 1} of {questions.length}
          </span>
          <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full capitalize">
            {sectionType}
          </span>
        </div>

        <h2 className="text-base sm:text-xl font-semibold mb-5 leading-snug">{currentQ.text}</h2>

        <div className="space-y-3 mb-6 flex-1">
          {currentQ.options.map((opt, i) => (
            <div
              key={i}
              onClick={() => handleSelect(currentQ._id, opt)}
              className={`p-3 sm:p-4 border-2 rounded-xl cursor-pointer transition-all flex items-center gap-3 active:scale-[0.99]
                ${answers[currentQ._id] === opt
                  ? 'border-cbGreen bg-green-50'
                  : 'border-gray-200 hover:border-cbRed'}`}
            >
              <div className={`w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center
                ${answers[currentQ._id] === opt ? 'border-cbGreen' : 'border-gray-400'}`}>
                {answers[currentQ._id] === opt && (
                  <div className="w-2.5 h-2.5 bg-cbGreen rounded-full" />
                )}
              </div>
              <span className="text-sm sm:text-base">{opt}</span>
            </div>
          ))}
        </div>

        {/* Navigation */}
        <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 mt-auto pt-4 border-t border-gray-100">
          <Button
            variant="outline"
            onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
            disabled={currentIdx === 0}
            className="w-full sm:w-auto"
          >
            ← Previous
          </Button>

          {currentIdx === questions.length - 1 ? (
            <Button onClick={handleFinish} className="w-full sm:w-auto">
              Finish Aptitude →
            </Button>
          ) : (
            <Button
              onClick={() => setCurrentIdx(prev => Math.min(questions.length - 1, prev + 1))}
              className="w-full sm:w-auto"
            >
              Next →
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

export default AptitudeSection;
