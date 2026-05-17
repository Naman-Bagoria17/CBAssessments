const Attempt = require('../models/Attempt');
const Question = require('../models/Question');
const Test = require('../models/Test');

const submitAttempt = async (req, res, next) => {
  try {
    const { testId, sectionResults, tabSwitches, autoSubmitted, violationReason } = req.body;
    const candidateId = req.candidate._id;
    
    const assignedTests = req.candidate.assignedTests || [];
    const assignment = assignedTests.find(a => a.testId.toString() === testId.toString());
    if (!assignment) {
      res.status(403);
      throw new Error('Not authorized to submit attempt for this test');
    }
    if (assignment.expiresAt && new Date() > new Date(assignment.expiresAt)) {
      res.status(403);
      throw new Error('This assessment invitation has expired.');
    }
    
    const existingAttempt = await Attempt.findOne({ candidateId, testId });
    if (existingAttempt) {
      res.status(409);
      throw new Error('You have already completed this assessment.');
    }
    
    const test = await Test.findById(testId);
    if (!test) {
      res.status(404);
      throw new Error('Test not found');
    }

    const questions = await Question.find({ testId });
    const processedSectionResults = [];
    
    if (sectionResults && Array.isArray(sectionResults)) {
      for (const sr of sectionResults) {
        if (!test.sections.find(s => s.type.toLowerCase() === sr.type.toLowerCase())) {
          res.status(400);
          throw new Error(`Section type ${sr.type} is not part of this test.`);
        }
        
        let processedData = { ...sr.data };
        
        if (sr.type.toLowerCase() === 'aptitude') {
           let score = 0;
           const processedAnswers = [];
           if (sr.data && sr.data.answers) {
              for (const answer of sr.data.answers) {
                const question = questions.find(q => q._id.toString() === answer.questionId);
                if (question) {
                  if (question.correctAnswer === answer.selectedOption) {
                    score += 1;
                  }
                  processedAnswers.push({
                    questionId: question._id,
                    selectedOption: answer.selectedOption
                  });
                }
              }
           }
           processedData.score = score;
           processedData.answers = processedAnswers;
        }
        
        processedSectionResults.push({
          type: sr.type,
          data: processedData
        });
      }
    }
    
    const attempt = await Attempt.create({
      candidateId,
      testId,
      sectionResults: processedSectionResults,
      tabSwitches: tabSwitches || 0,
      autoSubmitted: autoSubmitted || false,
      violationReason: violationReason || ''
    });
    
    res.status(201).json({ message: 'Assessment submitted successfully' });
  } catch (error) {
    next(error);
  }
};

const getResultsByTestId = async (req, res, next) => {
  try {
    const { testId } = req.params;
    if (!testId) {
      res.status(400);
      throw new Error('Test ID is required');
    }
    const attempts = await Attempt.find({ testId })
      .populate('candidateId', 'name email')
      .populate('testId', 'title sections isResultReleased')
      .sort({ submittedAt: -1 });
    res.json(attempts);
  } catch (error) {
    next(error);
  }
};

module.exports = { submitAttempt, getResultsByTestId };
