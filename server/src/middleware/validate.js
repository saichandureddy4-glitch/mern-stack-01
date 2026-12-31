const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

function validate(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const details = result.array({ onlyFirstError: true }).map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new ApiError(400, details[0].message, details));
  }
  return next();
}

module.exports = validate;
