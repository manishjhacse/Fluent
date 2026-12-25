class CustomError extends Error {
  constructor(message, statusCode, extraData = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.extraData = extraData; // additional payload (e.g., { requiresOTP: true })
    Error.captureStackTrace(this, this.constructor);
  }
}

export default CustomError;
