const { addErrorHandling } = require("../../common/errorHandling");
const { paginate } = require("../../common/pagination");
const { Loan, User, LoanGenerate, LoanEMIDetail, Employee } = require("../../config/database");

module.exports.getLoans = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "loanId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };
    if (sort === "employeeId") {
      order = [{ model: User, as: "userName" }, { model: Employee, as: "employeeData" }, "employeeId", sortOrder];
    }
    if (sort === "employeeName") {
      order = [{ model: User, as: "userName" }, "firstName", sortOrder];
    }
    const authUser = req?.user;

    if (!authUser.isAdmin) {
      query["userId"] = authUser.userId;
    }

    const loans = await Loan.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userName",
          attributes: ["profileImage", "firstName", "lastName"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["employeeId"],
            },
          ],
        },
        {
          model: LoanGenerate,
          as: "loanGenerateDetail",
          attributes: ["balanceAmount", "lastPayDate"],
        },
        {
          model: User,
          as: "createdByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "updatedByUser",
          attributes: ["firstName", "lastName"],
        },
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...loans?.rows],
      count: loans?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEmiLoans = async (req, res) => {
  try {
    const loanId = req.params.id;
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "loanEmiId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];

    let query = {
      status: true,
      loanId: loanId,
      companyId: req?.user?.companyId,
    };

    const loans = await LoanEMIDetail.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),

      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...loans?.rows],
      count: loans?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getLoan = async (req, res) => {
  const loanId = req.params.id;
  try {
    if (!loanId) {
      return res.status(400).send({ error: "Loan Id Not Found" });
    }
    const loan = await Loan.findOne({
      where: {
        loanId: loanId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: loan });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createLoan = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.loanAmount)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.applyDate = new Date();
    data.accountYear = new Date().getFullYear();

    data.userId = data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const newLoan = await Loan.create(data);
    return res.status(200).json({ status: 200, data: newLoan });
  } catch (error) {
    console.error("Error creating loan:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateLoanStatus = async (req, res) => {
  const loanId = req.params.id;
  try {
    const data = req.body;
    const loanStatus = data.loanStatus;
    if (!loanStatus || !["approved", "declined"].includes(loanStatus)) {
      return res.status(400).send({ error: "Loan Status is required/invalid" });
    }
    const loan = await Loan.findByPk(loanId);
    if (!loan) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    let updateData = {};
    if (loanStatus === "approved") {
      updateData.loanStatus = loanStatus;
      updateData.loanAmount = data?.loanAmount;
      updateData.approvedAmount = data?.approvedAmount;
      updateData.rateOfInterest = data?.rateOfInterest;
      updateData.emi = data?.emi;
      updateData.approvedDate = new Date();
      updateData.loanDate = new Date();
      updateData.updatedBy = req?.user?.userId;

      await LoanGenerate.create({
        loanId: loanId,
        userId: loan?.userId,
        totalAmount: data?.approvedAmount,
        interestAmount: 0,
        payAmount: 0,
        balanceAmount: data?.approvedAmount,
        lastPayDate: updateData.loanDate,
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
        companyId: req?.user?.companyId,
      });
    } else {
      updateData.loanStatus = loanStatus;
      updateData.updatedBy = req?.user?.userId;
    }

    const updatedLoan = await Loan.update(updateData, {
      where: {
        loanId: loanId,
      },
    }).then(() => {
      return Loan.findByPk(loanId, {
        include: [
          {
            model: User,
            as: "userName",
            attributes: ["firstName", "lastName"],
          },
          {
            model: User,
            as: "createdByUser",
            attributes: ["firstName", "lastName"],
          },
          {
            model: User,
            as: "updatedByUser",
            attributes: ["firstName", "lastName"],
          },
        ],
      });
    });
    return res.status(200).json({ status: 200, data: updatedLoan });
  } catch (error) {
    console.error("Error update loan:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.payLoanEMI = async (req, res) => {
  const loanId = req.params.id;
  try {
    const data = req.body;
    if (!data.emiAmount || !data.emiDate) {
      return res.status(400).send({ error: "Enter required inputs." });
    }
    const loanGenerate = await LoanGenerate.findOne({
      where: {
        loanId: loanId,
        status: true,
        companyId: req?.user?.companyId,
      },
      include: [
        {
          model: Loan,
          as: "loanDetail",
          attributes: ["rateOfInterest"],
        },
      ],
    });
    if (!loanGenerate) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const interest = await this.findInterest(loanGenerate?.balanceAmount, parseFloat(loanGenerate?.loanDetail.rateOfInterest), loanGenerate?.lastPayDate, data.emiDate);

    const payPrincipal = data.emiAmount - interest;

    const payAmount = parseInt(loanGenerate.payAmount) + parseInt(data.emiAmount);
    const interestAmount = parseInt(loanGenerate.interestAmount) + parseInt(interest);

    let updateData = {
      totalAmount: data?.approvedAmount,
      interestAmount: interestAmount,
      payAmount: payAmount,
      balanceAmount: loanGenerate.totalAmount + interestAmount - payAmount,
      lastPayDate: new Date(data.emiDate),
      updatedBy: req?.user?.userId,
    };

    const updatedLoanGenerate = await loanGenerate.update(updateData, {
      where: {
        loanId: loanId,
      },
    });

    data.loanId = loanId;
    data.payPrincipal = payPrincipal;
    data.payInterest = interest;
    data.userId = data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;

    const newLoanEMI = await LoanEMIDetail.create(data);

    return res.status(200).json({ status: 200, data: newLoanEMI });
  } catch (error) {
    console.error("Error pay EMI loan:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.findInterest = async (balanceAmount, rateOfInterest, lastPayDate, emiDate) => {
  try {
    emiDate = new Date(emiDate);

    const differenceInTime = emiDate.getTime() - lastPayDate.getTime();
    const differenceInDays = differenceInTime / (1000 * 3600 * 24);

    const yearlyInterest = (balanceAmount * rateOfInterest) / 100;
    const perDayInterest = yearlyInterest / 365;

    const interest = perDayInterest * differenceInDays.toFixed();
    return interest;
  } catch (error) {
    console.error("Error Find Interest in loan:", error);
    return error;
  }
};
