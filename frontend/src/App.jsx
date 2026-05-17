import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// Pages
import Home from './pages/Home';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import CandidateAccess from './pages/candidate/CandidateAccess';
import CandidateInstructions from './pages/candidate/CandidateInstructions';
import AssessmentRunner from './pages/candidate/AssessmentRunner';
import AptitudeTest from './pages/candidate/AptitudeTest';
import TypingTest from './pages/candidate/TypingTest';
import TestSuccess from './pages/candidate/TestSuccess';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        
        {/* Candidate Routes */}
        <Route path="/test/:token" element={<CandidateAccess />} />
        <Route path="/instructions/:testId" element={<CandidateInstructions />} />
        <Route path="/assessment/:testId" element={<AssessmentRunner />} />
        {/* Legacy routes kept to avoid 404 on old links */}
        <Route path="/aptitude/:testId" element={<AptitudeTest />} />
        <Route path="/typing/:testId" element={<TypingTest />} />
        <Route path="/success" element={<TestSuccess />} />
        
        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/*" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
