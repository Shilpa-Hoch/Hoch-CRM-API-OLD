const axios = require("axios");
const crypto = require("crypto");

const APP_URL = process.env.APP_URL;
const SALT_KEY = process.env.SALT_KEY;
const MERCHANT_ID = process.env.MERCHANT_ID;
const MERCHANT_BASE_URL = process.env.MERCHANT_BASE_URL;
const MERCHANT_STATUS_URL = process.env.MERCHANT_STATUS_URL;
const SUCCESS_URL = process.env.SUCCESS_URL;
const FAILURE_URL = process.env.FAILURE_URL;
const SALT_INDEX = process.env.SALT_INDEX;

// const prod_URL = "https://api.phonepe.com/apis/hermes/pg/v1/pay"
// const prod_URL = "https://api.phonepe.com/apis/hermes/pg/v1/status"

const successUrl = APP_URL + SUCCESS_URL;
const failureUrl = APP_URL + FAILURE_URL;

module.exports.createPaymentOrder = async (paymentPayload) => {
  const payload = Buffer.from(JSON.stringify(paymentPayload)).toString(
    "base64"
  );

  const string = payload + "/pg/v1/pay" + SALT_KEY;
  const sha256 = crypto.createHash("sha256").update(string).digest("hex");
  const checksum = sha256 + "###" + SALT_INDEX;

  console.log(
    "======================= paymentPayload =============== : ",
    paymentPayload
  );

  const option = {
    method: "POST",
    url: MERCHANT_BASE_URL,
    headers: {
      accept: "application/json",
      "Content-Type": "application/json",
      "X-VERIFY": checksum,
    },
    data: {
      request: payload,
    },
  };
  try {
    console.log("======================= option =============== : ", option);

    const response = await axios.request(option);
    // Start polling the status API
    return response;
    // pollPaymentStatus(paymentPayload?.merchantTransactionId);
  } catch (error) {
    console.log("error in create payment order : ", error);
    return error;
  }
};

module.exports.checkStatus = async (merchantTransactionId) => {
  console.log("merchantTransactionId : ", merchantTransactionId);
  const string =
    `/pg/v1/status/${MERCHANT_ID}/${merchantTransactionId}` + SALT_KEY;
  const sha256 = crypto.createHash("sha256").update(string).digest("hex");
  const checksum = sha256 + "###" + SALT_INDEX;

  const option = {
    method: "GET",
    url: `${MERCHANT_STATUS_URL}/${MERCHANT_ID}/${merchantTransactionId}`,
    headers: {
      accept: "application/json",
      "Content-Type": "application/json",
      "X-VERIFY": checksum,
      "X-MERCHANT-ID": MERCHANT_ID,
    },
  };

  const result = await axios
    .request(option)
    .then((response) => {
      //   console.log(response);
      if (response.data.code === "PAYMENT_SUCCESS") {
        return { url: successUrl, statusCode: response.data.code };
      } else {
        return { url: failureUrl, statusCode: response.data.code };
      }
    })
    .catch((error) => {
      console.log(error);
      return { url: failureUrl, statusCode: "PAYMENT_ERROR" };
    });

  return result;
};
