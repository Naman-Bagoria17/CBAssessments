import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from '../../../services/api';
import Card from '../../../components/Card';
import Button from '../../../components/Button';

const TypingSection = ({ testId, onComplete }) => {
  const [passage, setPassage] = useState('');
  const [input, setInput] = useState('');
  const [timeLeft, setTimeLeft] = useState(60);
  const [isActive, setIsActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [finished, setFinished] = useState(false);

  const timeLeftRef = useRef(60);
  const inputRef = useRef('');
  const wordsRef = useRef([]);

  useEffect(() => { timeLeftRef.current = timeLeft; }, [timeLeft]);
  useEffect(() => { inputRef.current = input; }, [input]);

  useEffect(() => {
    const fetchPassage = async () => {
      try {
        const token = localStorage.getItem('candidateToken');
        const res = await api.get(`/api/questions/attempt/${testId}?sectionType=Typing`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data && res.data.length > 0) {
          const text = res.data[0].text;
          setPassage(text);
          wordsRef.current = text.split(' ');
        } else {
          setError('No typing passage found for this section.');
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load passage.');
      } finally {
        setLoading(false);
      }
    };
    fetchPassage();
  }, [testId]);

  const calculateStats = useCallback((currentInput = inputRef.current) => {
    const inputWords = currentInput.trim().split(/\s+/);
    const targetWords = wordsRef.current;
    let correct = 0;
    inputWords.forEach((word, idx) => {
      if (word === targetWords[idx]) correct++;
    });
    const timeSpent = 60 - timeLeftRef.current;
    const wpm = timeSpent > 0 ? Math.round((correct / timeSpent) * 60) : 0;
    const accuracy = inputWords.length > 0 ? Math.round((correct / inputWords.length) * 100) : 0;
    return { wpm, accuracy, totalWords: inputWords.length, correctWords: correct };
  }, []);

  const handleFinish = useCallback(() => {
    if (finished) return;
    setFinished(true);
    setIsActive(false);
    onComplete({ typingStats: calculateStats(inputRef.current) });
  }, [finished, onComplete, calculateStats]);

  // Timer
  useEffect(() => {
    if (!isActive) return;
    if (timeLeft <= 0) {
      handleFinish();
      return;
    }
    const interval = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [isActive, timeLeft, handleFinish]);

  const handleChange = (e) => {
    if (!isActive && timeLeft > 0 && !finished) setIsActive(true);
    setInput(e.target.value);
  };

  const renderText = () => {
    const inputWords = input.trim().split(/\s+/);
    return wordsRef.current.map((word, idx) => {
      let color = 'text-gray-500';
      if (idx < inputWords.length - 1 || (idx === inputWords.length - 1 && input.endsWith(' '))) {
        color = word === inputWords[idx]
          ? 'text-green-600 font-semibold'
          : 'text-red-500 bg-red-100 line-through';
      } else if (idx === inputWords.length - 1 && !input.endsWith(' ')) {
        color = word.startsWith(inputWords[idx])
          ? 'text-cbDark bg-gray-200'
          : 'text-red-500 bg-red-100';
      }
      return <span key={idx} className={`${color} mr-1 text-lg`}>{word}</span>;
    });
  };

  if (loading) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-gray-500 animate-pulse">Loading passage...</div>
    </div>
  );

  if (error) return (
    <div className="flex-1 flex items-center justify-center p-6">
      <div className="text-red-500 font-semibold">{error}</div>
    </div>
  );

  const stats = calculateStats();

  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <Card className="max-w-4xl w-full">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-semibold text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
            Typing Section
          </span>
          <span className={`font-mono text-2xl font-bold px-4 py-2 rounded-lg
            ${timeLeft <= 10 ? 'text-red-600 bg-red-50' : 'text-cbRed bg-red-50'}`}>
            0:{timeLeft < 10 ? '0' : ''}{timeLeft}
          </span>
        </div>

        <div className="mb-6 bg-gray-50 p-6 rounded-xl border border-gray-200 leading-relaxed max-h-48 overflow-y-auto">
          {renderText()}
        </div>

        <textarea
          value={input}
          onChange={handleChange}
          disabled={timeLeft === 0 || finished}
          onPaste={e => e.preventDefault()}
          className="w-full h-36 p-4 border-2 border-gray-300 rounded-xl focus:border-cbGreen focus:ring-0 resize-none text-lg"
          placeholder="Start typing here... The timer begins when you start."
          autoFocus
        />

        <div className="flex justify-between items-center mt-4">
          <div className="flex gap-6 text-sm font-semibold text-gray-600">
            {isActive && (
              <>
                <span>WPM: {stats.wpm}</span>
                <span>Accuracy: {stats.accuracy}%</span>
              </>
            )}
          </div>
          <Button
            onClick={handleFinish}
            disabled={finished || (isActive && timeLeft > 0)}
          >
            {finished ? 'Done ✓' : 'Submit Typing →'}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default TypingSection;
