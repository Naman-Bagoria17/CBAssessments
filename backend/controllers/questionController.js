const Question = require('../models/Question');
const csv = require('csv-parser');
const fs = require('fs');

const createQuestion = async (req, res, next) => {
  try {
    const { testId, sectionType, text, options, correctAnswer } = req.body;
    const question = await Question.create({ testId, sectionType, text, options, correctAnswer });
    res.status(201).json(question);
  } catch (error) {
    next(error);
  }
};

const getQuestionsByTestAdmin = async (req, res, next) => {
  try {
    const filter = { testId: req.params.testId };
    if (req.query.sectionType) filter.sectionType = req.query.sectionType;
    const questions = await Question.find(filter);
    res.json(questions);
  } catch (error) {
    next(error);
  }
};

const getQuestionsForAttempt = async (req, res, next) => {
  try {
    const testId = req.params.testId;
    const { sectionType } = req.query;
    const test = await require('../models/Test').findById(testId);
    
    const assignedTests = req.candidate.assignedTests || [];
    const assignment = assignedTests.find(a => a.testId.toString() === testId.toString());
    if (!test || !assignment) {
       res.status(403);
       throw new Error('Not authorized to access this test');
    }
    if (assignment.expiresAt && new Date() > new Date(assignment.expiresAt)) {
       res.status(403);
       throw new Error('This assessment invitation has expired.');
    }

    const Attempt = require('../models/Attempt');
    const existing = await Attempt.findOne({ candidateId: req.candidate._id, testId });
    if (existing) {
      res.status(409);
      throw new Error('You have already completed this assessment.');
    }

    const filter = { testId };
    if (sectionType) filter.sectionType = sectionType;
    
    const questions = await Question.find(filter).select('-correctAnswer');
    // Only randomize MCQ sections; preserve order for others (e.g. Typing passage)
    const isAptitude = sectionType && sectionType.toLowerCase() === 'aptitude';
    const result = isAptitude ? questions.sort(() => Math.random() - 0.5) : questions;
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const uploadQuestions = async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('Please upload a file');
    }
    
    const testId = req.body.testId;
    const sectionType = req.body.sectionType;

    if (!testId) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(400);
      throw new Error('testId is required');
    }
    if (!sectionType) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(400);
      throw new Error('sectionType is required');
    }

    // --- Typing: .txt passage ---
    if (sectionType.toLowerCase() === 'typing') {
      try {
        const passage = fs.readFileSync(req.file.path, 'utf-8').trim();
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        if (!passage) {
          res.status(400);
          throw new Error('Typing passage file is empty');
        }
        // Replace any existing passage for this test's Typing section
        await Question.deleteMany({ testId, sectionType });
        await Question.create({ testId, sectionType, text: passage });
        return res.status(201).json({ message: 'Typing passage uploaded successfully', count: 1 });
      } catch (err) {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        return next(err);
      }
    }

    // --- Aptitude (and future MCQ types): .csv ---
    const results = [];
    const errors = [];

    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        const questionsToInsert = [];
        
        for (let i = 0; i < results.length; i++) {
          const rowNumber = i + 2;
          const { question, optionA, optionB, optionC, optionD, correctAnswer } = results[i];
          
          if (!question || !optionA || !optionB || !optionC || !optionD || !correctAnswer) {
            errors.push(`Row ${rowNumber}: Missing required fields.`);
            continue;
          }
          
          const options = [optionA.trim(), optionB.trim(), optionC.trim(), optionD.trim()];
          const answer = correctAnswer.trim();
          
          if (!options.includes(answer)) {
            errors.push(`Row ${rowNumber}: correctAnswer "${answer}" does not exactly match any of the options.`);
            continue;
          }
          
          questionsToInsert.push({
            testId,
            sectionType,
            text: question.trim(),
            options,
            correctAnswer: answer
          });
        }
        
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        
        if (errors.length > 0) {
          return res.status(400).json({ message: 'CSV Validation failed', errors });
        }
        
        if (questionsToInsert.length === 0) {
          return res.status(400).json({ message: 'No valid questions found in CSV.' });
        }
        
        try {
          await Question.insertMany(questionsToInsert);
          res.status(201).json({ message: 'Questions uploaded successfully', count: questionsToInsert.length });
        } catch (dbErr) {
          next(dbErr);
        }
      })
      .on('error', (err) => {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        next(err);
      });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    next(error);
  }
};

module.exports = { createQuestion, getQuestionsByTestAdmin, getQuestionsForAttempt, uploadQuestions };
