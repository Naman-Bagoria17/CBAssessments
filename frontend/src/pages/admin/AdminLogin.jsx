import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // =========================================================================
  // TEMP_REVIEW_MODE: TEMPORARY PASSWORDLESS ADMIN LOGIN FOR DEMO/REVIEW ONLY
  // To restore production secure login form, change this flag to false.
  // =========================================================================
  const TEMP_REVIEW_MODE = true;

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const payload = TEMP_REVIEW_MODE ? { email } : { email, password };
      const res = await api.post('/api/auth/login', payload);
      localStorage.setItem('adminToken', res.data.token);
      navigate('/admin');
    } catch (err) {
      setError(TEMP_REVIEW_MODE ? 'Unauthorized admin email' : 'Invalid email or password');
    }
  };

  return (
    <div className="min-h-screen bg-cbBeige flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="max-w-md w-full">
          <h2 className="text-2xl font-bold mb-6 text-center text-cbDark">Admin Login</h2>

          {TEMP_REVIEW_MODE && (
            <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 px-4 py-2.5 rounded-xl mb-6 text-xs font-semibold">
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Review Mode Enabled: Enter email address only.</span>
            </div>
          )}

          {error && <div className="bg-red-100 text-red-700 p-3 rounded-xl mb-4 text-sm font-semibold">{error}</div>}
          
          <form onSubmit={handleLogin} className="space-y-4">
            <Input 
              label="Email Address" 
              type="email" 
              required 
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="e.g. admin@yourcompany.com"
            />
            
            {!TEMP_REVIEW_MODE && (
              <Input 
                label="Password" 
                type="password" 
                required 
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            )}

            <Button type="submit" className="w-full !mt-6">Login</Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default AdminLogin;
