import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../../services/api';
import Navbar from '../../components/Navbar';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import ConfirmModal from '../../components/ConfirmModal';
import TabPanel from '../../components/TabPanel';
import * as XLSX from 'xlsx';
import { ENV } from '../../config/env';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('tests');
  const [tests, setTests] = useState([]);
  const [results, setResults] = useState([]);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [roles, setRoles] = useState([]);
  const [testTypes, setTestTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newTest, setNewTest] = useState({ title: '', durationMinutes: 30, role: '', deadlineValue: 3, deadlineUnit: 'days' });
  const [newTestSections, setNewTestSections] = useState([]); // [{ type }]
  const [sectionTypeInput, setSectionTypeInput] = useState('');
  
  const [newRoleName, setNewRoleName] = useState('');
  const [editingRole, setEditingRole] = useState(null);

  const [newTestTypeName, setNewTestTypeName] = useState('');
  const [editingTestType, setEditingTestType] = useState(null);

  const [file, setFile] = useState(null);
  const [candidateTestId, setCandidateTestId] = useState('');
  
  // Section-based content upload state
  const [contentTestId, setContentTestId] = useState('');
  const [sectionFiles, setSectionFiles] = useState({}); // { [sectionType]: File }
  const [sectionUploading, setSectionUploading] = useState({}); // { [sectionType]: bool }
  const [sectionUploadStatus, setSectionUploadStatus] = useState({}); // { [sectionType]: string }

  const [resultsFilterId, setResultsFilterId] = useState('');

  // Confirm modal state
  const [confirmModal, setConfirmModal] = useState({ open: false, message: '', onConfirm: null });
  const openConfirm = (message, onConfirm) => setConfirmModal({ open: true, message, onConfirm });
  const closeConfirm = () => setConfirmModal({ open: false, message: '', onConfirm: null });

  const COLUMN_CONFIG = {
    aptitude: [
      { label: 'Aptitude Score', key: (data) => data?.score ?? '-' }
    ],
    typing: [
      { label: 'Typing WPM', key: (data) => data?.wpm ?? '-' },
      { label: 'Typing Accuracy (%)', key: (data) => data?.accuracy ? `${data.accuracy}%` : '-' }
    ]
  };

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return navigate('/admin/login');
      
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      const [testsRes, rolesRes, testTypesRes] = await Promise.all([
        api.get('/api/tests', config),
        api.get('/api/roles', config),
        api.get('/api/test-types', config)
      ]);
      
      setTests(testsRes.data);
      setRoles(rolesRes.data);
      setTestTypes(testTypesRes.data);

      setNewTest(prev => ({
        ...prev,
        role: prev.role || (rolesRes.data.length > 0 ? rolesRes.data[0].name : ''),
        deadlineValue: prev.deadlineValue || 3,
        deadlineUnit: prev.deadlineUnit || 'days'
      }));
      setSectionTypeInput(testTypesRes.data.length > 0 ? testTypesRes.data[0].name : '');

    } catch (err) {
      if (err.response?.status === 401) navigate('/admin/login');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [navigate]);

  useEffect(() => {
    const fetchResults = async () => {
      if (!resultsFilterId) {
        setResults([]);
        return;
      }
      setResultsLoading(true);
      try {
        const token = localStorage.getItem('adminToken');
        const res = await api.get(`/api/attempts/results/${resultsFilterId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setResults(res.data);
      } catch (err) {
        console.error(err);
        toast.error('Failed to fetch results');
      } finally {
        setResultsLoading(false);
      }
    };
    fetchResults();
  }, [resultsFilterId]);

  const getConfig = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` }
  });

  const handleAddSection = () => {
    if (!sectionTypeInput) return;
    if (newTestSections.some(s => s.type.toLowerCase() === sectionTypeInput.toLowerCase())) {
      return toast.warning(`Section "${sectionTypeInput}" is already added.`);
    }
    setNewTestSections(prev => [...prev, { type: sectionTypeInput }]);
  };

  const handleRemoveSection = (type) => {
    setNewTestSections(prev => prev.filter(s => s.type !== type));
  };

  const handleCreateTest = async (e) => {
    e.preventDefault();
    if (newTestSections.length === 0) return toast.warning('Add at least one section to the test.');
    try {
      await api.post('/api/tests', { ...newTest, sections: newTestSections }, getConfig());
      toast.success('Test created successfully!');
      setNewTest({ title: '', durationMinutes: 30, role: roles.length > 0 ? roles[0].name : '', deadlineValue: 3, deadlineUnit: 'days' });
      setNewTestSections([]);
      fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create test');
    }
  };

  // --- Roles Management ---
  const handleSaveRole = async (e) => {
    e.preventDefault();
    try {
      if (editingRole) {
        await api.put(`/api/roles/${editingRole._id}`, { name: newRoleName }, getConfig());
        toast.success('Role updated!');
      } else {
        await api.post('/api/roles', { name: newRoleName }, getConfig());
        toast.success('Role created!');
      }
      setNewRoleName('');
      setEditingRole(null);
      fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save role');
    }
  };

  const handleDeleteRole = (role) => {
    openConfirm(`Are you sure you want to delete the role "${role.name}"?`, async () => {
      closeConfirm();
      try {
        await api.delete(`/api/roles/${role._id}`, getConfig());
        toast.success('Role deleted!');
        fetchDashboardData();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to delete role');
      }
    });
  };

  const handleEditRole = (role) => {
    setEditingRole(role);
    setNewRoleName(role.name);
  };

  const cancelEditRole = () => {
    setEditingRole(null);
    setNewRoleName('');
  };

  // --- Test Types Management ---
  const handleSaveTestType = async (e) => {
    e.preventDefault();
    try {
      if (editingTestType) {
        await api.put(`/api/test-types/${editingTestType._id}`, { name: newTestTypeName }, getConfig());
        toast.success('Section type updated!');
      } else {
        await api.post('/api/test-types', { name: newTestTypeName }, getConfig());
        toast.success('Section type created!');
      }
      setNewTestTypeName('');
      setEditingTestType(null);
      fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save section type');
    }
  };

  const handleDeleteTestType = (type) => {
    openConfirm(`Are you sure you want to delete the section type "${type.name}"?`, async () => {
      closeConfirm();
      try {
        await api.delete(`/api/test-types/${type._id}`, getConfig());
        toast.success('Section type deleted!');
        fetchDashboardData();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to delete section type');
      }
    });
  };

  const handleEditTestType = (type) => {
    setEditingTestType(type);
    setNewTestTypeName(type.name);
  };

  const cancelEditTestType = () => {
    setEditingTestType(null);
    setNewTestTypeName('');
  };

  // --- Uploads ---
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.warning('Select a CSV file to upload');
    if (!candidateTestId) return toast.warning('Select a test for the candidates');
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('testId', candidateTestId);
    
    try {
      const config = getConfig();
      config.headers['Content-Type'] = 'multipart/form-data';
      await api.post('/api/candidates/upload', formData, config);
      toast.success('Candidates uploaded and email invites sent!');
      setFile(null);
      setCandidateTestId('');
      fetchDashboardData();
    } catch (err) {
      toast.error('Upload failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleSectionFileUpload = async (sectionType) => {
    const file = sectionFiles[sectionType];
    if (!file || !contentTestId) return;
    setSectionUploading(prev => ({ ...prev, [sectionType]: true }));
    setSectionUploadStatus(prev => ({ ...prev, [sectionType]: '' }));

    const formData = new FormData();
    formData.append('file', file);
    formData.append('testId', contentTestId);
    formData.append('sectionType', sectionType);

    try {
      const config = getConfig();
      config.headers['Content-Type'] = 'multipart/form-data';
      const res = await api.post('/api/questions/admin/upload', formData, config);
      setSectionUploadStatus(prev => ({ ...prev, [sectionType]: `✓ ${res.data.message}` }));
      setSectionFiles(prev => ({ ...prev, [sectionType]: null }));
    } catch (err) {
      const msg = err.response?.data?.errors
        ? 'Errors:\n' + err.response.data.errors.join('\n')
        : err.response?.data?.message || err.message;
      setSectionUploadStatus(prev => ({ ...prev, [sectionType]: `✗ ${msg}` }));
    } finally {
      setSectionUploading(prev => ({ ...prev, [sectionType]: false }));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    navigate('/');
  };

  const selectedTestForResults = useMemo(() => {
    return tests.find(t => t._id === resultsFilterId);
  }, [tests, resultsFilterId]);

  const dynamicColumns = useMemo(() => {
    if (!selectedTestForResults) return [];
    const cols = [];
    (selectedTestForResults.sections || []).forEach(section => {
      const config = COLUMN_CONFIG[section.type.toLowerCase()];
      if (config) {
        config.forEach(col => {
          cols.push({ ...col, sectionType: section.type.toLowerCase() });
        });
      }
    });
    return cols;
  }, [selectedTestForResults]);

  const downloadExcel = () => {
    if (results.length === 0) return;
    const rows = results.map(r => {
      const row = {
        'Candidate Name': r.candidateId?.name || '',
        'Candidate Email': r.candidateId?.email || '',
      };
      
      dynamicColumns.forEach(col => {
        const sectionData = r.sectionResults?.find(sr => sr.type === col.sectionType)?.data || {};
        row[col.label] = col.key(sectionData);
      });

      row['Tab Switches'] = r.tabSwitches ?? 0;
      row['Auto Submitted'] = r.autoSubmitted ? 'Yes' : 'No';
      row['Violation Reason'] = r.violationReason || '-';
      row['Submission Date'] = r.submittedAt ? new Date(r.submittedAt).toLocaleString() : '';

      return row;
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    // Auto-size columns
    const colWidths = Object.keys(rows[0] || {}).map(key => ({ wch: Math.max(key.length, 18) }));
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    const sheetName = selectedTestForResults ? selectedTestForResults.title : 'Results';
    XLSX.utils.book_append_sheet(wb, ws, sheetName.substring(0, 31));
    const companyInitials = ENV.COMPANY_NAME.split(' ').map(w => w[0]).join('').toUpperCase() || 'CB';
    XLSX.writeFile(wb, `${companyInitials}_Results_${sheetName.replace(/\s+/g, '_')}.xlsx`);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <ConfirmModal
        open={confirmModal.open}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={closeConfirm}
      />
      <Navbar isAdmin onLogout={handleLogout} />
      
      <div className="flex-1 max-w-7xl mx-auto w-full p-6">
        <h1 className="text-3xl font-bold mb-6 text-cbDark">Admin Dashboard</h1>
        
        {/* Tab bar */}
        <div className="tab-bar flex gap-1 mb-8 border-b border-gray-200 overflow-x-auto pb-px">
          {['tests', 'content', 'candidates', 'results', 'roles', 'section types'].map(tab => {
            const label = tab === 'section types' ? 'Section Types' : tab.charAt(0).toUpperCase() + tab.slice(1);
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`relative px-4 py-2.5 text-sm font-semibold whitespace-nowrap rounded-t-lg transition-all duration-200
                  ${isActive
                    ? 'text-cbRed bg-red-50'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'}`}
              >
                {label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-cbRed rounded-full" />
                )}
              </button>
            );
          })}
        </div>
        
        {activeTab === 'tests' && (
          <TabPanel key="tests">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
              <h2 className="text-xl font-bold mb-4">Create New Test</h2>
              <form onSubmit={handleCreateTest}>
                <Input label="Test Title" value={newTest.title} onChange={e => setNewTest({...newTest, title: e.target.value})} required />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <Input label="Duration (Minutes)" type="number" value={newTest.durationMinutes} onChange={e => setNewTest({...newTest, durationMinutes: e.target.value})} required />
                  <div className="flex flex-col">
                    <label className="mb-2 block font-semibold text-sm text-gray-700">Deadline</label>
                    <div className="flex gap-2">
                      <input 
                        type="number" 
                        min="1" 
                        className="w-1/2 px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-cbRed" 
                        value={newTest.deadlineValue} 
                        onChange={e => setNewTest({...newTest, deadlineValue: e.target.value})} 
                        required 
                      />
                      <select 
                        className="w-1/2 px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-cbRed"
                        value={newTest.deadlineUnit}
                        onChange={e => setNewTest({...newTest, deadlineUnit: e.target.value})}
                      >
                        <option value="hours">Hours</option>
                        <option value="days">Days</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section builder */}
                <div className="mb-4">
                  <label className="mb-2 block font-semibold text-sm text-gray-700">Sections</label>
                  {testTypes.length === 0 ? (
                    <div className="text-sm text-red-500 mb-2">No section types available. Create one in the Section Types tab.</div>
                  ) : (
                    <div className="flex gap-2">
                      <select
                        className="flex-1 px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-cbRed capitalize"
                        value={sectionTypeInput}
                        onChange={e => setSectionTypeInput(e.target.value)}
                      >
                        {testTypes.map(t => (
                          <option key={t._id} value={t.name}>{t.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddSection}
                        className="px-4 py-2 bg-cbRed text-white rounded-xl font-semibold hover:bg-red-700 transition-colors whitespace-nowrap"
                      >
                        + Add
                      </button>
                    </div>
                  )}
                  {newTestSections.length > 0 && (
                    <div className="mt-3 flex flex-col gap-2">
                      {newTestSections.map((s, i) => (
                        <div key={i} className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                          <span className="capitalize text-sm font-semibold text-cbDark">#{i+1} {s.type}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSection(s.type)}
                            className="text-red-400 hover:text-red-600 font-bold text-lg leading-none"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {newTestSections.length === 0 && (
                    <p className="text-xs text-gray-400 mt-2">No sections added yet. Add at least one.</p>
                  )}
                </div>

                <div className="mb-4">
                  <label className="mb-2 block font-semibold text-sm text-gray-700">Assign to Role</label>
                  {roles.length === 0 ? (
                    <div className="text-sm text-red-500 mb-2">No roles available. Please create one in the Roles tab.</div>
                  ) : (
                    <select 
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-cbRed capitalize"
                      value={newTest.role} 
                      onChange={e => setNewTest({...newTest, role: e.target.value})}
                      required
                    >
                      {roles.map(r => (
                        <option key={r._id} value={r.name}>{r.name}</option>
                      ))}
                    </select>
                  )}
                </div>
                
                <Button type="submit" disabled={testTypes.length === 0 || newTestSections.length === 0}>Create Test</Button>
              </form>
            </Card>
            
            <Card>
              <h2 className="text-xl font-bold mb-4">Existing Tests</h2>
              <ul className="space-y-3">
                {tests.map(test => (
                  <li key={test._id} className="p-3 border rounded-lg flex justify-between items-center bg-white shadow-sm">
                    <div>
                      <p className="font-bold text-cbDark">{test.title}</p>
                      <p className="text-sm text-gray-400 mb-1">{test.durationMinutes} mins{test.role ? ` • ${test.role}` : ''}</p>
                      <div className="flex flex-wrap gap-1">
                        {(test.sections || []).map((s, i) => (
                          <span key={i} className="text-xs bg-cbRed text-white px-2 py-0.5 rounded-full capitalize">{s.type}</span>
                        ))}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
            </div>
          </TabPanel>
        )}

        {activeTab === 'roles' && (
          <TabPanel key="roles">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
              <h2 className="text-xl font-bold mb-4">{editingRole ? 'Edit Role' : 'Create New Role'}</h2>
              <form onSubmit={handleSaveRole}>
                <Input 
                  label="Role Name" 
                  placeholder="e.g. Frontend Developer"
                  value={newRoleName} 
                  onChange={e => setNewRoleName(e.target.value)} 
                  required 
                />
                <div className="flex space-x-2">
                  <Button type="submit">{editingRole ? 'Update Role' : 'Create Role'}</Button>
                  {editingRole && (
                    <Button type="button" onClick={cancelEditRole} className="bg-gray-500 hover:bg-gray-600">Cancel</Button>
                  )}
                </div>
              </form>
            </Card>
            
            <Card>
              <h2 className="text-xl font-bold mb-4">Existing Roles</h2>
              <ul className="space-y-3">
                {roles.map(role => (
                  <li key={role._id} className="p-3 border rounded-lg flex justify-between items-center bg-white shadow-sm">
                    <div>
                      <p className="font-bold text-cbDark capitalize">{role.name}</p>
                    </div>
                    <div className="flex space-x-2">
                      <button onClick={() => handleEditRole(role)} className="text-blue-500 hover:underline text-sm font-semibold">Edit</button>
                      <button onClick={() => handleDeleteRole(role)} className="text-red-500 hover:underline text-sm font-semibold">Delete</button>
                    </div>
                  </li>
                ))}
                {roles.length === 0 && <p className="text-gray-500 text-sm">No roles found.</p>}
              </ul>
            </Card>
            </div>
          </TabPanel>
        )}

        {activeTab === 'section types' && (
          <TabPanel key="section-types">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card>
              <h2 className="text-xl font-bold mb-4">{editingTestType ? 'Edit Section Type' : 'Create New Section Type'}</h2>
              <form onSubmit={handleSaveTestType}>
                <Input 
                  label="Section Type Name" 
                  placeholder="e.g. Aptitude, Typing, Coding"
                  value={newTestTypeName} 
                  onChange={e => setNewTestTypeName(e.target.value)} 
                  required 
                />
                <div className="flex space-x-2">
                  <Button type="submit">{editingTestType ? 'Update Section Type' : 'Create Section Type'}</Button>
                  {editingTestType && (
                    <Button type="button" onClick={cancelEditTestType} className="bg-gray-500 hover:bg-gray-600">Cancel</Button>
                  )}
                </div>
              </form>
            </Card>
            
            <Card>
              <h2 className="text-xl font-bold mb-4">Existing Section Types</h2>
              <ul className="space-y-3">
                {testTypes.map(type => (
                  <li key={type._id} className="p-3 border rounded-lg flex justify-between items-center bg-white shadow-sm">
                    <div>
                      <p className="font-bold text-cbDark capitalize">{type.name}</p>
                    </div>
                    <div className="flex space-x-2">
                      <button onClick={() => handleEditTestType(type)} className="text-blue-500 hover:underline text-sm font-semibold">Edit</button>
                      <button onClick={() => handleDeleteTestType(type)} className="text-red-500 hover:underline text-sm font-semibold">Delete</button>
                    </div>
                  </li>
                ))}
                {testTypes.length === 0 && <p className="text-gray-500 text-sm">No test types found.</p>}
              </ul>
            </Card>
            </div>
          </TabPanel>
        )}
        
        {activeTab === 'content' && (
          <TabPanel key="content">
            <div className="space-y-6">
            <Card>
              <h2 className="text-xl font-bold mb-4">Upload Section Content</h2>
              <div className="mb-4">
                <label className="mb-2 block font-semibold text-sm text-gray-700">Select Test</label>
                <select
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-cbRed"
                  value={contentTestId}
                  onChange={e => { setContentTestId(e.target.value); setSectionFiles({}); setSectionUploadStatus({}); }}
                >
                  <option value="">Select a test</option>
                  {tests.map(t => <option key={t._id} value={t._id}>{t.title}</option>)}
                </select>
              </div>

              {contentTestId && (() => {
                const selectedTest = tests.find(t => t._id === contentTestId);
                const sections = selectedTest?.sections || [];
                if (sections.length === 0) return <p className="text-sm text-gray-400">This test has no sections configured.</p>;

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {sections.map((section) => {
                      const st = section.type;
                      const isTyping = st.toLowerCase() === 'typing';
                      const status = sectionUploadStatus[st] || '';
                      const isSuccess = status.startsWith('✓');
                      const isError = status.startsWith('✗');
                      return (
                        <div key={st} className="border-2 border-gray-200 rounded-xl p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="text-lg">{isTyping ? '⌨️' : '🧠'}</span>
                            <h3 className="font-bold capitalize text-cbDark">{st} Section</h3>
                          </div>
                          <p className="text-xs text-gray-400 mb-3">
                            {isTyping
                              ? 'Upload a .txt file containing the typing passage (single paragraph).'
                              : 'Upload a .csv file. Columns: question, optionA, optionB, optionC, optionD, correctAnswer'}
                          </p>
                          <input
                            type="file"
                            accept={isTyping ? '.txt' : '.csv'}
                            className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-cbRed file:text-white hover:file:bg-red-700 mb-3"
                            onChange={e => setSectionFiles(prev => ({ ...prev, [st]: e.target.files[0] || null }))}
                          />
                          <button
                            onClick={() => handleSectionFileUpload(st)}
                            disabled={!sectionFiles[st] || sectionUploading[st]}
                            className="w-full py-2 bg-cbDark text-white rounded-lg text-sm font-semibold hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                          >
                            {sectionUploading[st] ? 'Uploading...' : `Upload ${st} Content`}
                          </button>
                          {status && (
                            <p className={`text-xs mt-2 font-semibold ${isSuccess ? 'text-green-600' : isError ? 'text-red-500' : 'text-gray-500'}`}>
                              {status}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </Card>
            </div>
          </TabPanel>
        )}
        
        {activeTab === 'candidates' && (
          <TabPanel key="candidates">
            <div className="flex justify-center">
            <Card className="max-w-xl w-full">
              <h2 className="text-2xl font-bold mb-6 text-center text-cbDark">Upload Candidates</h2>
              <form onSubmit={handleUpload}>
                <div className="mb-6">
                  <label className="mb-2 block font-semibold text-sm text-gray-700">Select Test to Assign</label>
                  <select 
                    required
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-cbRed bg-white"
                    value={candidateTestId} 
                    onChange={e => setCandidateTestId(e.target.value)}
                  >
                    <option value="">Select a test</option>
                    {tests.map(t => <option key={t._id} value={t._id}>{t.title} ({(t.sections||[]).map(s=>s.type).join(', ')})</option>)}
                  </select>
                </div>
                
                <div className="mb-6">
                  <label className="mb-2 block font-semibold text-sm text-gray-700">CSV File</label>
                  <Input type="file" accept=".csv" onChange={e => setFile(e.target.files[0])} required />
                  <p className="text-xs text-gray-500 mt-2">Format required: <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">name, email</span></p>
                </div>

                <Button type="submit" className="w-full py-3 text-lg" disabled={!candidateTestId}>Upload & Send Invites</Button>
              </form>
              
              <div className="mt-6 p-4 bg-red-50 border border-red-100 rounded-xl">
                <p className="text-sm text-cbRed font-medium text-center">
                  All uploaded candidates will immediately receive an email invitation to take the selected assessment.
                </p>
              </div>
            </Card>
            </div>
          </TabPanel>
        )}
        
        {activeTab === 'results' && (
          <TabPanel key="results">
            <div className="space-y-6">
            <div className="flex justify-center">
              <Card className="max-w-xl w-full">
                <h2 className="text-2xl font-bold mb-6 text-center text-cbDark">Select Assessment to View Results</h2>
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <select
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-cbRed bg-white text-lg font-medium"
                    value={resultsFilterId}
                    onChange={e => setResultsFilterId(e.target.value)}
                  >
                    <option value="">-- Select Test --</option>
                    {tests.map(t => (
                      <option key={t._id} value={t._id}>{t.title}</option>
                    ))}
                  </select>
                  <button
                    onClick={downloadExcel}
                    disabled={!resultsFilterId || results.length === 0}
                    className="w-full sm:w-auto px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-base font-semibold rounded-xl transition-colors whitespace-nowrap flex justify-center items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Export Excel
                  </button>
                </div>
              </Card>
            </div>

            {resultsFilterId && (
              <Card className="overflow-x-auto">
                <h2 className="text-xl font-bold mb-6">Results: {selectedTestForResults?.title}</h2>
                {resultsLoading ? (
                  <div className="text-center py-8 text-gray-500">Loading results...</div>
                ) : (
                  <table className="min-w-full text-left">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="p-3 font-semibold">Candidate</th>
                        {dynamicColumns.map((col, idx) => (
                          <th key={idx} className="p-3 font-semibold">{col.label}</th>
                        ))}
                        <th className="p-3 font-semibold">Tab Switches</th>
                        <th className="p-3 font-semibold">Auto Submitted</th>
                        <th className="p-3 font-semibold">Violation</th>
                        <th className="p-3 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map(r => (
                        <tr key={r._id} className="border-b">
                          <td className="p-3 font-medium">{r.candidateId?.name} <br/><span className="text-xs font-normal text-gray-500">{r.candidateId?.email}</span></td>
                          {dynamicColumns.map((col, idx) => {
                            const sectionData = r.sectionResults?.find(sr => sr.type === col.sectionType)?.data || {};
                            return <td key={idx} className="p-3">{col.key(sectionData)}</td>;
                          })}
                          <td className="p-3">{r.tabSwitches > 0 ? <span className="text-red-500 font-bold">{r.tabSwitches}</span> : '0'}</td>
                          <td className="p-3">
                            {r.autoSubmitted
                              ? <span className="inline-block bg-red-100 text-red-600 text-xs font-bold px-2 py-1 rounded-full">Yes</span>
                              : <span className="text-gray-400 text-xs">No</span>}
                          </td>
                          <td className="p-3 text-xs text-gray-600">{r.violationReason || '—'}</td>
                          <td className="p-3">{new Date(r.submittedAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                      {results.length === 0 && (
                        <tr><td colSpan={dynamicColumns.length + 5} className="p-8 text-center text-gray-500 text-lg">No submissions yet for this assessment.</td></tr>
                      )}
                    </tbody>
                  </table>
                )}
              </Card>
            )}
            </div>
          </TabPanel>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
