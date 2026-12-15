module.exports.generateRandomOTP = async (digit) => {
  let min;
  let max;

  if (digit === 6) {
    min = 100000;
    max = 999999;
  }
  const tempPassword = Math.floor(
    Math.random() * (max - min + 1) + min
  ).toString();

  return tempPassword;
};
