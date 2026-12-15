const { paginate } = require("../../common/pagination");
const { Team, User, TeamMember } = require("../../config/database");
const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getTeams = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "teamId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const teamLeadId = req.query.teamLeadId;
    const teamId = req.query?.teamId;

    let query = {
      status: true,
      isActive: true,
      companyId: req?.user?.companyId,
    };

    if (teamLeadId) {
      query["teamLeadId"] = teamLeadId;
    }

    if (teamId) {
      query["teamId"] = teamId;
    }

    const teams = await Team.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "teamLeadDetail",
          attributes: ["firstName", "lastName"],
        },
        {
          model: TeamMember,
          as: "teamMembers",
          attributes: ["userId", "teamMemberId"],
          where: { status: true },
          include: [
            {
              model: User,
              as: "userDetail",
              attributes: ["firstName", "lastName"],
            },
          ],
          required: false,
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...teams?.rows],
      count: teams?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getTeam = async (req, res) => {
  const teamId = req.params.id;
  try {
    if (!teamId) {
      return res.status(400).send({ error: "Team Id Not Found" });
    }
    const team = await Team.findOne({
      where: {
        teamId: teamId,
        status: true,
      },
      include: [
        {
          model: User,
          as: "teamLeadDetail",
          attributes: ["firstName", "lastName"],
        },
        {
          model: TeamMember,
          as: "teamMembers",
          attributes: ["userId", "teamMemberId"],
          where: { status: true },
          include: [
            {
              model: User,
              as: "userDetail",
              attributes: ["firstName", "lastName"],
            },
          ],
          required: false,
        },
      ],
    });
    return res.status(200).json({ status: 200, data: team });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllTeams = async (req, res) => {
  try {
    const authUser = req?.user;
    let query = {
      companyId: req?.user?.companyId,
      status: true,
      isActive: true,
    };

    if (!authUser?.isAdmin) {
      query["teamLeadId"] = req?.user?.userId;
    }

    const teams = await Team.findAll({
      where: query,

      attributes: ["name", "teamId"],
    });
    return res.status(200).json({ status: 200, data: teams });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllTeamMemberFromTeam = async (req, res) => {
  try {
    const teamId = req?.params?.id;

    let query = {
      teamId: teamId,
      status: true,
    };

    const teamMembers = await TeamMember.findAll({
      where: query,
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
          where: { status: true },
        },
      ],
      attributes: ["userId", "teamId", "teamMemberId"],
    });
    return res.status(200).json({ status: 200, data: teamMembers });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createTeam = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const checkAlreadyExists = await Team.findOne({
      where: {
        name: data?.name,
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Team already exists" });
    }

    data.companyId = req?.user?.companyId;
    data.createdBy = data.updatedBy = req?.user?.userId;

    const newTeamData = await Team.create(data);

    if (data?.teamMembers?.length) {
      for (const teamMember of data?.teamMembers) {
        let createData = {};
        createData.userId = teamMember;
        createData.teamId = newTeamData?.teamId;
        createData.companyId = req?.user?.companyId;
        createData.createdBy = createData.updatedBy = req?.user?.userId;
        let newTeamMember = await TeamMember.create(createData);
      }
    }

    return res.status(200).json({ status: 200, data: newTeamData });
  } catch (error) {
    console.error("Error creating team:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateTeam = async (req, res) => {
  const teamId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const team = await Team.findByPk(teamId);
    if (!team) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    const checkAlreadyExists = await Team.findOne({
      where: {
        teamId: { [Op.ne]: teamId },
        name: data?.name,
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Team already exists" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedTeam = await Team.update(data, {
      where: {
        teamId: teamId,
      },
    }).then(() => {
      return Team.findByPk(teamId);
    });

    if (data?.teamMembers?.length) {
      const memberDetails = await TeamMember.findAll({
        where: { teamId: teamId, status: true },
      });
      const itemsData = memberDetails.map((item) => item.dataValues);

      const existingMemberIds = itemsData.map((item) => item.userId);

      const itemsToDelete = existingMemberIds.filter((oldItem) => !data?.teamMembers.includes(oldItem));
      const itemsToCreate = data?.teamMembers.filter((newItem) => !existingMemberIds.includes(newItem));

      if (itemsToDelete.length) {
        for (const userId of itemsToDelete) {
          await TeamMember.update(
            { status: false, updatedBy: req?.user?.userId },
            {
              where: { teamId: teamId, userId: userId },
            }
          );
        }
      }

      if (itemsToCreate?.length) {
        for (const userId of itemsToCreate) {
          let memberData = {
            teamId: teamId,
            userId: userId,
            companyId: req?.user?.companyId,
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
          };
          const newTeamMember = await TeamMember.create(memberData);
        }
      }
    } else {
      const memberDetails = await TeamMember.findAll({
        where: { teamId: teamId, status: true },
      });
      const itemsData = memberDetails.map((item) => item.dataValues);
      const existingMemberIds = itemsData.map((item) => item.userId);

      for (const userId of existingMemberIds) {
        await TeamMember.update(
          { status: false, updatedBy: req?.user?.userId },
          {
            where: { teamId: teamId, userId: userId },
          }
        );
      }
    }

    return res.status(200).json({ status: 200, data: updatedTeam });
  } catch (error) {
    console.error("Error update team:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.teamTransfer = async (req, res) => {
  const teamId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const team = await Team.findByPk(teamId);
    if (!team) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    const oldTeamMembers = await TeamMember.findAll({
      where: { teamId: teamId, status: true },
    });

    const newTeam = await Team.findByPk(data?.teamId);
    if (!newTeam) {
      return res.status(404).json({ status: 404, error: "New Team Not found!" });
    }

    let newTeamMember = await TeamMember.findAll({
      where: { teamId: data?.teamId, status: true },
    });

    if (!newTeam) {
      return res.status(404).json({ status: 404, error: "New Team Not found!" });
    }

    if (newTeamMember?.length) {
      newTeamMember = newTeamMember?.map((val) => val?.dataValues?.userId.toString());
    }
    if (oldTeamMembers?.length) {
      for (const teamMember of oldTeamMembers) {
        if (newTeamMember?.length && !newTeamMember.includes(teamMember?.userId?.toString())) {
          let createData = {};
          createData.userId = teamMember?.userId;
          createData.teamId = data?.teamId;
          createData.companyId = req?.user?.companyId;
          createData.createdBy = createData.updatedBy = req?.user?.userId;
          let newTeamMember = await TeamMember.create(createData);
        } else {
          let createData = {};
          createData.userId = teamMember?.userId;
          createData.teamId = data?.teamId;
          createData.companyId = req?.user?.companyId;
          createData.createdBy = createData.updatedBy = req?.user?.userId;
          let newTeamMember = await TeamMember.create(createData);
        }
      }
    }
    team.isActive = false;
    team.updatedBy = req?.user?.userId;
    await team.save();

    return res.status(200).json({ status: 200, data: newTeam });
  } catch (error) {
    console.error("Error transfer team:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
