const { Op } = require("sequelize");
const { LeaveTypeMaster, Leave } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.createLeaveType = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const leaveType = await LeaveTypeMaster.findOne({
      where: {
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (leaveType) {
      return res.status(409).json({ error: "Leave Type already exists" });
    }

    const newLeaveType = await LeaveTypeMaster.create(data);
    return res.status(200).json({ status: 200, data: newLeaveType });
  } catch (error) {
    console.error("Error creating leaveType:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getAllLeaveType = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "leaveTypeId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const allLeaveType = await LeaveTypeMaster.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: allLeaveType });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getLeaveType = async (req, res) => {
  const leaveTypeId = req.params.id;
  try {
    if (!leaveTypeId) {
      return res.status(400).send({ error: "LeaveType Id Not Found" });
    }
    const leaveType = await LeaveTypeMaster.findOne({
      where: {
        leaveTypeId: leaveTypeId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: leaveType });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.checkLeavesForLeaveType = async (req, res) => {
  try {
    const leaveTypeId = req.params.id;

    const leaveFound = await Leave.findOne({
      where: {
        leaveTypeId: leaveTypeId,
        status: true,
        [Op.or]: [{ leaveStatus: "accepted" }, { leaveStatus: "pending" }],
      },
    });
    return res.status(200).json({ status: 200, data: leaveFound ? true : false });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateLeaveType = async (req, res) => {
  const leaveTypeId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const leaveType = await LeaveTypeMaster.findByPk(leaveTypeId);
    if (!leaveType) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await LeaveTypeMaster.findOne({
      where: {
        leaveTypeId: { [Op.ne]: leaveTypeId },
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Leave Type already exists" });
    }

    const updatedLeaveType = await LeaveTypeMaster.update(data, {
      where: {
        leaveTypeId: leaveTypeId,
      },
    }).then(() => {
      return LeaveTypeMaster.findByPk(leaveTypeId);
    });
    return res.status(200).json({ status: 200, data: updatedLeaveType });
  } catch (error) {
    console.error("Error update leaveType:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.deleteLeaveType = async (req, res) => {
  const leaveTypeId = req.params.id;
  try {
    const leaveType = await LeaveTypeMaster.findByPk(leaveTypeId);
    if (!leaveType) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedLeaveType = await LeaveTypeMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          leaveTypeId: leaveTypeId,
        },
      }
    ).then(() => {
      return LeaveTypeMaster.findByPk(leaveTypeId);
    });
    return res.status(200).json({ status: 200, data: updatedLeaveType });
  } catch (error) {
    console.error("Error delete leaveType:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
