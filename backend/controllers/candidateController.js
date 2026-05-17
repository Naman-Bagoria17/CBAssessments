const Candidate = require('../models/Candidate');
const Attempt = require('../models/Attempt');
const Test = require('../models/Test');
const crypto = require('crypto');
const csv = require('csv-parser');
const fs = require('fs');
const { sendInviteEmail } = require('../utils/mailer');
const { generateCandidateToken } = require('../utils/generateToken');
const env = require('../config/env');

const uploadCandidates = async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('Please upload a CSV file');
    }

    const testId = req.body.testId;
    if (!testId) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(400);
      throw new Error('Please select a test');
    }

    const testExists = await Test.findById(testId);
    if (!testExists) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(400);
      throw new Error('Selected test does not exist');
    }

    // Ensure all sections have uploaded content before sending invites
    const Question = require('../models/Question');
    const sections = testExists.sections || [];
    if (sections.length === 0) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(400);
      throw new Error('This test has no sections configured. Please add sections before inviting candidates.');
    }

    const missingSections = [];
    for (const section of sections) {
      const count = await Question.countDocuments({ testId, sectionType: section.type });
      if (count === 0) missingSections.push(section.type);
    }

    if (missingSections.length > 0) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(400);
      throw new Error(
        `Cannot send invites — the following sections have no content uploaded: ${missingSections.join(', ')}. Please upload content for all sections first.`
      );
    }

    const results = [];
    const errors = [];
    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        const candidatesCreated = [];
        
        for (let i = 0; i < results.length; i++) {
          const rowNumber = i + 2;
          const { name, email } = results[i];
          
          if (!name || !email) {
            errors.push(`Row ${rowNumber}: Missing name or email.`);
            continue;
          }

          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(email)) {
             errors.push(`Row ${rowNumber}: Invalid email format.`);
             continue;
          }
          
          let candidate = await Candidate.findOne({ email: email.toLowerCase() });
          
          const inviteSentAt = new Date();
          const expiresAt = new Date(Date.now() + (testExists.deadlineUnit === 'hours' ? testExists.deadlineValue * 60 * 60 * 1000 : testExists.deadlineValue * 24 * 60 * 60 * 1000));

          if (!candidate) {
            const token = crypto.randomBytes(16).toString('hex');
            const tokenExpiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // Token valid for a long time, individual tests handle expiry
            
            candidate = await Candidate.create({
              name, 
              email: email.toLowerCase(), 
              token, 
              tokenExpiresAt,
              assignedTests: [{ testId, inviteSentAt, expiresAt }]
            });
          } else {
            if (!candidate.assignedTests) candidate.assignedTests = [];
            
            // Remove legacy ObjectIds to prevent crashes
            candidate.assignedTests = candidate.assignedTests.filter(a => a && a.testId);
            
            const existingAssignmentIndex = candidate.assignedTests.findIndex(a => a.testId.toString() === testId.toString());
            if (existingAssignmentIndex === -1) {
               candidate.assignedTests.push({ testId, inviteSentAt, expiresAt });
            } else {
               candidate.assignedTests[existingAssignmentIndex].inviteSentAt = inviteSentAt;
               candidate.assignedTests[existingAssignmentIndex].expiresAt = expiresAt;
            }
            candidate.tokenExpiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
            await candidate.save();
          }
          
          candidatesCreated.push(candidate);
          const inviteLink = `${env.FRONTEND_URL}/test/${candidate.token}`;
          
          const deadlineText = `Complete within ${testExists.deadlineValue} ${testExists.deadlineUnit}`;
          const exactExpiry = expiresAt.toLocaleString('en-US', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' IST';
          
          await sendInviteEmail(candidate.email, candidate.name, inviteLink, deadlineText, exactExpiry);
        }
        
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);

        if (errors.length > 0) {
          return res.status(400).json({ message: 'CSV Validation failed', errors });
        }
        
        res.status(201).json({ message: 'Candidates uploaded successfully', count: candidatesCreated.length });
      });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    next(error);
  }
};


const getCandidates = async (req, res, next) => {
  try {
    const candidates = await Candidate.find({});
    res.json(candidates);
  } catch (error) {
    next(error);
  }
};

const verifyToken = async (req, res, next) => {
  try {
    const { token } = req.body;
    const candidate = await Candidate.findOne({ token });
    
    if (!candidate) {
      res.status(401);
      throw new Error('Invalid token');
    }
    
    if (new Date() > candidate.tokenExpiresAt) {
      res.status(401);
      throw new Error('Token has expired');
    }
    
    const tests = candidate.assignedTests && candidate.assignedTests.length > 0 
      ? await Test.find({ _id: { $in: candidate.assignedTests.map(a => a.testId) } }) 
      : [];
    
    res.json({
      _id: candidate._id,
      name: candidate.name,
      email: candidate.email,
      role: candidate.role,
      tests,
      sessionToken: generateCandidateToken(candidate._id)
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadCandidates, getCandidates, verifyToken };
