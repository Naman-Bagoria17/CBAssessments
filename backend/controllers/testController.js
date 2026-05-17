const Test = require('../models/Test');

const createTest = async (req, res, next) => {
  try {
    const { title, durationMinutes, sections, role, deadlineValue, deadlineUnit } = req.body;
    if (!deadlineValue || deadlineValue <= 0) {
      res.status(400);
      throw new Error('Valid deadlineValue is required');
    }
    if (!deadlineUnit || !['hours', 'days'].includes(deadlineUnit)) {
      res.status(400);
      throw new Error('Valid deadlineUnit (hours or days) is required');
    }
    if (!sections || !Array.isArray(sections) || sections.length === 0) {
      res.status(400);
      throw new Error('At least one section is required');
    }
    const orderedSections = sections.map((s, i) => ({ type: s.type, order: i }));
    const test = await Test.create({ title, durationMinutes, sections: orderedSections, role, deadlineValue, deadlineUnit });
    res.status(201).json(test);
  } catch (error) {
    next(error);
  }
};

const getTests = async (req, res, next) => {
  try {
    const tests = await Test.find({});
    res.json(tests);
  } catch (error) {
    next(error);
  }
};

const getTestById = async (req, res, next) => {
  try {
    // Both Admin and Candidate might need this.
    const test = await Test.findById(req.params.id);
    if (test) {
      if (req.candidate) {
        const assignedTests = req.candidate.assignedTests || [];
        const assignment = assignedTests.find(a => a.testId.toString() === test._id.toString());
        if (!assignment) {
          res.status(403);
          throw new Error('Not authorized to access this test');
        }
        if (assignment.expiresAt && new Date() > new Date(assignment.expiresAt)) {
          res.status(403);
          throw new Error('This assessment invitation has expired.');
        }
        const Attempt = require('../models/Attempt');
        const existing = await Attempt.findOne({ candidateId: req.candidate._id, testId: test._id });
        if (existing) {
          res.status(409);
          throw new Error('You have already completed this assessment.');
        }
        const testObj = test.toObject();
        testObj.expiresAt = assignment.expiresAt;
        res.json(testObj);
      } else {
        res.json(test);
      }
    } else {
      res.status(404);
      throw new Error('Test not found');
    }
  } catch (error) {
    next(error);
  }
};

const updateTestResultFlag = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id);
    if (test) {
      test.isResultReleased = req.body.isResultReleased;
      const updatedTest = await test.save();
      res.json(updatedTest);
    } else {
      res.status(404);
      throw new Error('Test not found');
    }
  } catch (error) {
    next(error);
  }
};

module.exports = { createTest, getTests, getTestById, updateTestResultFlag };
