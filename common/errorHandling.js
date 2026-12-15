const { ErrorHandling } = require("../config/database");

module.exports.addErrorHandling = async (req, error) => {
  try {
    let data = {
      errorDetail: error,
      userId: req?.user?.userId,
      companyId: req?.user?.companyId,
      errorMessage: error.message,
      apiEndPoint: req.originalUrl,
      queryParams: req?.url,
      reqBody: req?.body,
      method: req?.method,
      parentId: req.headers.parentid,
      roleId: req.headers.roleid,
      createdBy: req?.user?.userId,
      updatedBy: req?.user?.userId,
    };

    const newErr = await ErrorHandling.create(data);
    return newErr;
  } catch (error) {
    console.error("Error during add error handling:", error);
  }
};

module.exports.addCronErrorHandling = async (
  companyId,
  cronName,
  error,
  req
) => {
  try {
    let data = {
      errorDetail: error,
      companyId: companyId,
      errorMessage: error.message,
      apiEndPoint: cronName,
      isCronError: true,
    };

    const newErr = await ErrorHandling.create(data);
    return newErr;
  } catch (error) {
    console.error("Error during add error handling:", error);
  }
};
