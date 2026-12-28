const ParameterValueInvalidError = require("../errors/parameter-value-invalid-error");

const getCurrentMoment = () => new Date().toString();

const getFutureMoment = (offsetMs = 0) => {
  const numericOffset = Number(offsetMs);
  if (Number.isNaN(numericOffset)) {
    throw new ParameterValueInvalidError(
      "offsetMs phải là một số hợp lệ (tính bằng mili-giây).",
    );
  }
  return new Date(Date.now() + numericOffset).toISOString();
};

const stimulateDelay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// hh:mm
function convertTimeToMinutes(time) {
  const [hours, minutes] = time.split(":").map((e) => Number(e));
  return hours * 60 + minutes;
}

function convertMinutesToTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours.toString().padStart(2, "0")}:${remainingMinutes.toString().padStart(2, "0")}`;
}

module.exports = {
  getCurrentMoment,
  getFutureMoment,
  stimulateDelay,
  convertTimeToMinutes,
  convertMinutesToTime,
};
