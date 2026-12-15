const jwt = require("jsonwebtoken");
const { User, Company, Employee, EmployeeWorkDetail } = require("../config/database");
const config = process.env;

const verifyToken = async (req, res, next) => {
  const token = req.body.token || req.query.token || req.headers["x-access-token"];

  if (!token) {
    return res.status(403).send({ error: "A token is required for authentication" });
  }

  try {
    jwt.verify(token, config.TOKEN_KEY, async (err, decoded) => {
      if (err) {
        return res.status(401).send({ error: "Invalid Token" });
      }

      const userId = decoded.user.userId;
      const sessionId = decoded.sessionId;
      const user = await User.findOne({
        where: { userId },
        include: [
          {
            model: Company,
            as: "companyDetail",
            attributes: ["logoImage", "address", "name", "email", "mobileNo", "companyId", "isActive", "timeZone", "leavePolicy", "workingYear", "isShowSMTPAlert"],
          },
          {
            model: Employee,
            as: "employeeData",
            attributes: ["employeeId", "isActive"],
            include: [
              {
                model: EmployeeWorkDetail,
                as: "workDetail",
                attributes: ["workingHr", "breakHr", "isShiftEndNextDay"],
              },
            ],
          },
        ],
      });

      if (!user) {
        return res.status(401).send({ error: "User not found" });
      }

      if (req.headers["from-screen-capture"] !== "true") {
        // Skip session ID check for admin users
        if (user?.isAdmin === true && user?.isAllowMultipleLogin === false) {
          if (user.currentSession !== sessionId) {
            return res.status(401).send({ error: "Session expired" });
          }
        }

        if (!user.isAdmin && user.currentSession !== sessionId) {
          return res.status(401).send({ error: "Session expired" });
        }
      }
      req.user = user;
      next();
    });
  } catch (err) {
    return res.status(401).send({ error: "Invalid Token" });
  }
};

module.exports = verifyToken;
