const { getCurrentMoment } = require("../utils/time-util");

function logging(req, res, next) {
  console.log(`Request to: ${req.method} ${req.url} at ${getCurrentMoment()}`);
  next();
}

module.exports = logging;
