import { validationResult } from 'express-validator';

// Runs express-validator results and stops with 422 if any rule failed.
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      message: 'Validation failed',
      errors: errors.array(),
    });
  }
  return next();
};

export default validate;
