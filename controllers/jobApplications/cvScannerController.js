const { paginate } = require("../../common/pagination");
const moment = require("moment/moment");
const { JobApplication, CvScanner, CvResult, CvScannerProcess } = require("../../config/database");
const { Op } = require("sequelize");
const { default: axios } = require("axios");
const { addErrorHandling } = require("../../common/errorHandling");
const { getIo } = require("../../common/soket");

module.exports.getAllcv = async (req, res) => {
  try {
    const jobTitle = req?.query?.jobTitle;
    const designation = req?.query?.designation;
    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;
    const search = req?.query?.search;

    let query = {
      applicationStatus: "pending",
      reApply: false,
      companyId: req?.user?.companyId,
      status: true,
    };

    if (jobTitle) {
      query["jobTitle"] = { [Op.like]: `%${jobTitle}%` }; // Case-insensitive match
    }
    if (designation) {
      query["designation"] = { [Op.like]: `%${designation}%` }; // Case-insensitive match
    }

    // Apply date filters using the AND logic
    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: moment(fromDate, "YYYY-MM-DD").startOf("day").toDate(), // Greater than or equal to start date
        [Op.lt]: moment(toDate, "YYYY-MM-DD").add(1, "day").startOf("day").toDate(), // Less than next day
      };
    }

    if (search) {
      query[Op.or] = [
        { jobTitle: { [Op.like]: `%${search}%` } },
        { designation: { [Op.like]: `%${search}%` } },
        { contact: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { experience: { [Op.like]: `%${search}%` } },
        { firstName: { [Op.like]: `%${search}%` } },
        { lastName: { [Op.like]: `%${search}%` } },
      ];
    }

    // Apply date filters using [Op.between] if startDate and/or endDate are provided

    const jobApplicaition = await JobApplication.findAndCountAll({
      where: query,
      atttibutes: ["document"],
    });

    return res.status(200).json({
      status: 200,
      data: [...jobApplicaition?.rows],
      count: jobApplicaition?.count,
    });
  } catch (error) {
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const processResponseById = async (cvScannerProcessId) => {
  const cvScannerProcess = await CvScannerProcess.findByPk(cvScannerProcessId);

  const predefinedStatuses = ["fail", "matched", "notMatched", "pending", "total"]; // Define all expected statuses

  let result = await CvScanner.aggregate("scannerStatus", "count", {
    plain: false,
    group: ["scannerStatus"],
    where: {
      cvScannerProcessId: cvScannerProcessId,
    },
  });

  const totalCount = await CvScanner.count({
    where: {
      cvScannerProcessId: cvScannerProcessId, // Assuming this is the foreign key
    },
  });

  // Initialize formattedResult with predefined statuses set to 0
  const formattedResult = predefinedStatuses.reduce((acc, status) => {
    acc[status] = 0;
    return acc;
  }, {});

  // Populate counts from the query result
  result.forEach(({ scannerStatus, count }) => {
    if (scannerStatus !== null) {
      formattedResult[scannerStatus] = count;
    }
  });

  formattedResult["total"] = totalCount;

  // Add the count to each cvScannerProcess record
  const resultResponse = {
    ...cvScannerProcess?.dataValues,
    cvresult: {
      count: formattedResult, // The formatted result with default values
    },
  };
  console.log("resultResponse : ", resultResponse);
  const io = getIo();
  io.emit("process_response", resultResponse);
};

module.exports.matchCV = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.processName && data?.jobTitle && data?.skills && data?.education && data?.resumes)) {
      return res.status(400).send({ error: "All input is required" });
    }

    let CvScannerProcessesData = await CvScannerProcess.findOne({
      where: {
        processName: data?.processName,
        status: 1,
      },
    });
    if (CvScannerProcessesData) {
      return res.status(400).send({ error: "Already Process name is exist" });
    }

    let createRecord = {
      processName: data?.processName,
      jobTitle: data?.jobTitle,
      skills: (data?.skills).toString(),
      education: (data?.education).toString(),
      companyId: req?.user?.companyId,
      minExpYears: data?.minExpYears || null,
      maxExpYears: data?.maxExpYears || null,
      country: data?.country || null,
      state: data?.state || null,
      city: data?.city || null,
      pincode: data?.pincode || null,
      minSkillPercentage: data?.minSkillPercentage,
      createdBy: req?.user?.userId,
      updatedBy: req?.user?.userId,
      scannerProcessStatus: "pending",
    };

    let createScannerProcessesRecord = await CvScannerProcess.create(createRecord);

    if (createScannerProcessesRecord) {
      if (data.resumes.length > 0) {
        for (let i = 0; i < data.resumes.length; i++) {
          let resume = data.resumes[i];

          let createRecordforCvScanner = {
            cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
            companyId: req?.user?.companyId,
            cv: resume,
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
            scannerStatus: "pending",
          };

          await CvScanner.create(createRecordforCvScanner);
        }
      }
    }

    res.status(200).json({ status: 200, message: "Process initiated" });

    // Process resumes in batches of 5
    let pendingResumes;
    do {
      pendingResumes = await CvScanner.findAll({
        where: {
          cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
          scannerStatus: "pending",
        },
        limit: 5,
      });

      if (pendingResumes.length > 0) {
        let resumeList = pendingResumes.map((resume) => ({ link: resume.cv }));

        let requestForPython = {
          job_title: data?.jobTitle,
          skills: data?.skills,
          education: data?.education,
          min_exp_years: data?.minExpYears || null,
          max_exp_years: data?.maxExpYears || null,
          country: data?.country || null,
          state: data?.state || null,
          city: data?.city || null,
          pincode: data?.pincode || null,
          resumes: resumeList,
          process_name: data?.processName,
          cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
          min_skill_percentage: data?.minSkillPercentage || null,
        };

        try {
          const response = await axios.post(process.env.PYTHON_API_URL + "match_resumes", requestForPython);

          if (response?.data?.status) {
            // Handle matched resumes
            for (const match of response?.data?.resume_matching || []) {
              await CvResult.create({
                companyId: req?.user?.companyId,
                cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                cv: match.link,
                createdBy: req?.user?.userId,
                updatedBy: req?.user?.userId,
                order: match?.order || 1,
                score: match.score,
              });

              await CvScanner.update(
                { scannerStatus: "matched" },
                {
                  where: {
                    cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                    cv: match.link,
                  },
                }
              );
            }

            // Handle not matched resumes
            for (const notMatched of response?.data?.resume_not_matching || []) {
              await CvScanner.update(
                { scannerStatus: "notMatched" },
                {
                  where: {
                    cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                    cv: notMatched,
                  },
                }
              );
            }
            // Handle fail resumes
            for (const failed of response?.data?.failed_resumes || []) {
              await CvScanner.update(
                { scannerStatus: "fail" },
                {
                  where: {
                    cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                    cv: failed,
                  },
                }
              );
            }
            processResponseById(createScannerProcessesRecord?.cvScannerProcessId);
          } else {
            console.error("Error calling external API in else :", response?.data?.status);

            // throw new Error("API response status is false");
            const failedResumes = pendingResumes.map((resume) => resume.cv);
            await CvScanner.update(
              { scannerStatus: "fail" },
              {
                where: {
                  cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                  cv: failedResumes,
                },
              }
            );
            processResponseById(createScannerProcessesRecord?.cvScannerProcessId);
          }
        } catch (error) {
          console.error("Error calling external API:", error.message);

          // Mark the current batch of 5 resumes as failed
          const failedResumes = pendingResumes.map((resume) => resume.cv);
          await CvScanner.update(
            { scannerStatus: "fail" },
            {
              where: {
                cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                cv: failedResumes,
              },
            }
          );
          processResponseById(createScannerProcessesRecord?.cvScannerProcessId);
          // // Mark all remaining resumes as failed
          // await CvScanner.update(
          //   { scannerStatus: "fail" },
          //   {
          //     where: {
          //       cvScannerProcessId:
          //         createScannerProcessesRecord?.cvScannerProcessId,
          //       scannerStatus: "pending",
          //     },
          //   }
          // );

          // Exit the loop as the API is not functional
          // break;
        }
      }
    } while (pendingResumes.length > 0);

    // Update the scanner process status to completed if no pending resumes
    const remainingResumes = await CvScanner.count({
      where: {
        cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
        scannerStatus: "pending",
      },
    });

    console.log("remainingResumes : ", remainingResumes);

    if (remainingResumes === 0) {
      await CvScannerProcess.update(
        { scannerProcessStatus: "completed" },
        {
          where: {
            cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
          },
        }
      );
      processResponseById(createScannerProcessesRecord?.cvScannerProcessId);
    }
  } catch (error) {
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getCvResult = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    let cvScannerProcessId = req?.query?.cvScannerProcessId;
    let query = {
      companyId: req?.user?.companyId,
      status: true,
    };
    if (cvScannerProcessId) {
      query["cvScannerProcessId"] = cvScannerProcessId;
    }
    // Step 1: Fetch the CvScannerProcess records
    const cvScannerProcess = await CvScannerProcess.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      order: [["createdAt", "DESC"]],
      raw: true, // Retrieve plain objects
    });

    const predefinedStatuses = ["fail", "matched", "notMatched", "pending", "total"]; // Define all expected statuses

    const dataWithCounts = await Promise.all(
      cvScannerProcess?.rows.map(async (process) => {
        // Perform aggregation on CvScanner for each process
        let result = await CvScanner.aggregate("scannerStatus", "count", {
          plain: false,
          group: ["scannerStatus"],
          where: {
            cvScannerProcessId: process.cvScannerProcessId,
          },
        });

        const totalCount = await CvScanner.count({
          where: {
            cvScannerProcessId: process.cvScannerProcessId, // Assuming this is the foreign key
          },
        });

        // Initialize formattedResult with predefined statuses set to 0
        const formattedResult = predefinedStatuses.reduce((acc, status) => {
          acc[status] = 0;
          return acc;
        }, {});

        // Populate counts from the query result
        result.forEach(({ scannerStatus, count }) => {
          if (scannerStatus !== null) {
            formattedResult[scannerStatus] = count;
          }
        });

        formattedResult["total"] = totalCount;

        // Add the count to each cvScannerProcess record
        return {
          ...process,
          cvresult: {
            count: formattedResult, // The formatted result with default values
          },
        };
      })
    );

    // Step 3: Return the modified response
    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: dataWithCounts,
      count: cvScannerProcess?.count,
    });
  } catch (error) {
    console.error("Error:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllCvScanner = async (req, res) => {
  try {
    let query = {
      companyId: req?.user?.companyId,
      status: true,
    };

    const cvScannerProcess = await CvScannerProcess.findAll({
      where: query,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      status: 200,
      data: cvScannerProcess,
    });
  } catch (error) {
    console.error("Error:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getScannerResultCv = async (req, res) => {
  try {
    let cvScannerProcessId = req.params.cvScannerProcessId;
    let scannerStatus = req?.query?.scannerStatus;
    if (!cvScannerProcessId) {
      return res.status(400).send({ error: "cvScannerProcessId is required" });
    }
    let include = [
      {
        model: CvScannerProcess,
        as: "cvScannerProcessDetail",
        attributes: ["processName", "cvScannerProcessId"],
      },
    ];
    let data;
    if (scannerStatus) {
      data = await CvScanner.findAll({
        where: {
          cvScannerProcessId: cvScannerProcessId,
          companyId: req?.user?.companyId,
          scannerStatus: scannerStatus,
        },
      });
    } else {
      data = await CvResult.findAll({
        where: {
          cvScannerProcessId: cvScannerProcessId,
          companyId: req?.user?.companyId,
        },
        include: include,
        order: [
          ["score", "DESC"], // If `order` is the same, sort by `score` in descending order
        ],
      });
    }

    return res.status(200).json({
      status: 200,
      data: data,
    });
  } catch (error) {
    console.error("Error:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.reProcessCv = async (req, res) => {
  try {
    let cvScannerProcessId = req.params.cvScannerProcessId;
    if (!cvScannerProcessId) {
      return res.status(400).send({ error: "cvScannerProcessId is required" });
    }

    console.log(cvScannerProcessId, "cvScannerProcessId");

    let findCvProcess = await CvScannerProcess.findOne({
      where: {
        cvScannerProcessId: cvScannerProcessId,
        responseStatus: false,
      },
    });

    if (!findCvProcess) {
      return res.status(404).send({ error: "No CV Process found for the provided process name" });
    }

    if (!findCvProcess.responseStatus) {
      let findAllCv = await CvScanner.findAll({
        where: {
          cvScannerProcessId: cvScannerProcessId,
        },
      });

      let resumeList = [];
      for (let i = 0; i < findAllCv.length; i++) {
        resumeList.push({ link: findAllCv[i].cv });
      }

      let createRecord = {
        processName: findCvProcess?.processName,
        jobTitle: findCvProcess?.jobTitle,
        skills: findCvProcess?.skills,
        education: findCvProcess?.education,
        companyId: req?.user?.companyId,
        minExpYears: findCvProcess?.minExpYears || null,
        maxExpYears: findCvProcess?.maxExpYears || null,
        country: findCvProcess?.country || null,
        state: findCvProcess?.state || null,
        city: findCvProcess?.city || null,
        pincode: findCvProcess?.pincode || null,
        minSkillPercentage: findCvProcess?.minSkillPercentage,
        scannerProcessStatus: "pending",
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
      };

      // Update the previous failed entry status
      await CvScannerProcess.update(
        { status: 0 },
        {
          where: {
            cvScannerProcessId: cvScannerProcessId,
          },
        }
      );

      let createScannerProcessesRecord = await CvScannerProcess.create(createRecord);

      let requestForPython = {
        job_title: findCvProcess?.jobTitle,
        skills: findCvProcess?.skills.split(","),
        education: findCvProcess?.education.split(","),
        min_exp_years: findCvProcess?.minExpYears || null,
        max_exp_years: findCvProcess?.maxExpYears || null,
        country: findCvProcess?.country || null,
        state: findCvProcess?.state || null,
        city: findCvProcess?.city || null,
        pincode: findCvProcess?.pincode || null,
        minSkillPercentage: findCvProcess?.minSkillPercentage,
        resumes: resumeList,
        process_name: findCvProcess?.processName,
        cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
        min_skill_percentage: findCvProcess?.minSkillPercentage || null,
      };

      if (findAllCv.length > 0) {
        for (let i = 0; i < findAllCv.length; i++) {
          let data = findAllCv[i];

          let createRecordforCvScanner = {
            cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
            companyId: req?.user?.companyId,
            cv: data.cv,
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
            scannerStatus: "pending",
          };

          await CvScanner.create(createRecordforCvScanner);
        }
      }

      res.status(200).json({ status: 200, message: "Process done" });

      console.log(requestForPython, "requestForPython");
      console.log(process.env.PYTHON_API_URL + "match_resumes");

      try {
        const response = await axios.post(process.env.PYTHON_API_URL + "match_resumes", requestForPython);

        console.log(response?.data, "--------");

        if (response?.data?.status) {
          if (response?.data?.resume_matching?.length > 0) {
            for (let i = 0; i < response?.data?.resume_matching.length; i++) {
              let resume = response?.data?.resume_matching[i].link;

              let createRecordForCvResult = {
                companyId: req?.user?.companyId,
                cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                cv: resume,
                createdBy: req?.user?.userId,
                updatedBy: req?.user?.userId,
                order: i + 1,
                score: response?.data?.resume_matching[i]?.score || null,
              };

              await CvResult.create(createRecordForCvResult);

              await CvScanner.update(
                {
                  scannerStatus: "matched",
                  responseStatus: response?.data?.status,
                },
                {
                  where: {
                    cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                    cv: resume,
                  },
                }
              );
            }

            await CvScannerProcess.update(
              {
                responseStatus: response?.data?.status,
                scannerProcessStatus: "completed",
              },
              {
                where: {
                  cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                },
              }
            );
          }

          if (response?.data?.resume_not_matching?.length > 0) {
            await CvScanner.update(
              { scannerStatus: "notMatched" },
              {
                where: {
                  cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                  cv: response?.data?.resume_not_matching,
                },
              }
            );
            await CvScannerProcess.update(
              {
                responseStatus: response?.data?.status,
                scannerProcessStatus: "completed",
              },
              {
                where: {
                  cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                },
              }
            );
          }

          if (response?.data?.failed_resumes?.length > 0) {
            await CvScanner.update(
              { scannerStatus: "fail" },
              {
                where: {
                  cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                  cv: response?.data?.failed_resumes,
                },
              }
            );
            await CvScannerProcess.update(
              {
                responseStatus: response?.data?.status,
                scannerProcessStatus: "completed",
              },
              {
                where: {
                  cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
                },
              }
            );
          }
        } else {
          await CvScannerProcess.update(
            {
              responseStatus: response?.data?.status,
              scannerProcessStatus: "fail",
            },
            {
              where: {
                cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
              },
            }
          );
        }
      } catch (error) {
        console.error("Error in background API call:", error.message);

        await CvScannerProcess.update(
          { responseStatus: false, scannerProcessStatus: "fail" },
          {
            where: {
              cvScannerProcessId: createScannerProcessesRecord?.cvScannerProcessId,
            },
          }
        );
      }
    }
  } catch (error) {
    console.error("Error last message:", error.message);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.reProcessFailCv = async (req, res) => {
  try {
    let cvScannerProcessId = req.params.cvScannerProcessId;
    if (!cvScannerProcessId) {
      return res.status(400).send({ error: "cvScannerProcessId is required" });
    }

    let findCvProcess = await CvScannerProcess.findOne({
      where: {
        cvScannerProcessId: cvScannerProcessId,
        responseStatus: true,
      },
    });

    if (!findCvProcess) {
      return res.status(404).send({ error: "No CV Process found for the provided process name" });
    }

    findCvProcess.scannerProcessStatus = "pending";
    findCvProcess.updatedBy = req?.user?.userId;
    await findCvProcess.save();

    let findAllCv = await CvScanner.findAll({
      where: {
        cvScannerProcessId: cvScannerProcessId,
        scannerStatus: "fail",
      },
    });

    let resumeList = [];
    for (let i = 0; i < findAllCv.length; i++) {
      resumeList.push({ link: findAllCv[i].cv });
    }

    let requestForPython = {
      job_title: findCvProcess?.jobTitle,
      skills: findCvProcess?.skills.split(","),
      education: findCvProcess?.education.split(","),
      min_exp_years: findCvProcess?.minExpYears || null,
      max_exp_years: findCvProcess?.maxExpYears || null,
      country: findCvProcess?.country || null,
      state: findCvProcess?.state || null,
      city: findCvProcess?.city || null,
      pincode: findCvProcess?.pincode || null,
      minSkillPercentage: findCvProcess?.minSkillPercentage,
      resumes: resumeList,
      process_name: findCvProcess?.processName,
      cvScannerProcessId: cvScannerProcessId,
      min_skill_percentage: findCvProcess?.minSkillPercentage || null,
    };

    res.status(200).json({ status: 200, message: "Process done" });

    console.log(requestForPython, "requestForPython");
    console.log(process.env.PYTHON_API_URL + "match_resumes");

    try {
      const response = await axios.post(process.env.PYTHON_API_URL + "match_resumes", requestForPython);

      console.log(response?.data, "--------");

      if (response?.data?.status) {
        if (response?.data?.resume_matching?.length > 0) {
          for (let i = 0; i < response?.data?.resume_matching.length; i++) {
            let resume = response?.data?.resume_matching[i].link;

            let createRecordForCvResult = {
              companyId: req?.user?.companyId,
              cvScannerProcessId: cvScannerProcessId,
              cv: resume,
              createdBy: req?.user?.userId,
              updatedBy: req?.user?.userId,
              order: i + 1,
              score: response?.data?.resume_matching[i]?.score || null,
            };

            await CvResult.create(createRecordForCvResult);

            await CvScanner.update(
              {
                scannerStatus: "matched",
                responseStatus: response?.data?.status,
              },
              {
                where: {
                  cvScannerProcessId: cvScannerProcessId,
                  cv: resume,
                },
              }
            );
          }

          await CvScannerProcess.update(
            {
              responseStatus: response?.data?.status,
              scannerProcessStatus: "completed",
            },
            {
              where: {
                cvScannerProcessId: cvScannerProcessId,
              },
            }
          );
        }

        if (response?.data?.resume_not_matching?.length > 0) {
          await CvScanner.update(
            { scannerStatus: "notMatched" },
            {
              where: {
                cvScannerProcessId: cvScannerProcessId,
                cv: response?.data?.resume_not_matching,
              },
            }
          );
          await CvScannerProcess.update(
            {
              responseStatus: response?.data?.status,
              scannerProcessStatus: "completed",
            },
            {
              where: {
                cvScannerProcessId: cvScannerProcessId,
              },
            }
          );
        }

        if (response?.data?.failed_resumes?.length > 0) {
          await CvScanner.update(
            { scannerStatus: "fail" },
            {
              where: {
                cvScannerProcessId: cvScannerProcessId,
                cv: response?.data?.failed_resumes,
              },
            }
          );
          await CvScannerProcess.update(
            {
              responseStatus: response?.data?.status,
              scannerProcessStatus: "completed",
            },
            {
              where: {
                cvScannerProcessId: cvScannerProcessId,
              },
            }
          );
        }
      } else {
        await CvScannerProcess.update(
          {
            scannerProcessStatus: "fail",
          },
          {
            where: {
              cvScannerProcessId: cvScannerProcessId,
            },
          }
        );
      }
    } catch (error) {
      console.error("Error in background API call:", error.message);

      await CvScannerProcess.update(
        {
          scannerProcessStatus: "fail",
        },
        {
          where: {
            cvScannerProcessId: cvScannerProcessId,
          },
        }
      );
    }
  } catch (error) {
    console.error("Error last message:", error.message);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.reProcessFailCvNew = async (req, res) => {
  try {
    let cvScannerProcessId = req.params.cvScannerProcessId;
    if (!cvScannerProcessId) {
      return res.status(400).send({ error: "cvScannerProcessId is required" });
    }

    let findCvProcess = await CvScannerProcess.findOne({
      where: {
        cvScannerProcessId: cvScannerProcessId,
      },
    });

    if (!findCvProcess) {
      return res.status(404).send({ error: "No CV Process found for the provided process name" });
    }

    findCvProcess.scannerProcessStatus = "pending";
    findCvProcess.updatedBy = req?.user?.userId;
    await findCvProcess.save();

    let updateFailCV = await CvScanner.update(
      { scannerStatus: "pending" },
      {
        where: {
          cvScannerProcessId: cvScannerProcessId,
          scannerStatus: "fail",
        },
      }
    );

    res.status(200).json({ status: 200, message: "Process initiated" });

    // Process resumes in batches of 5
    let pendingResumes;

    do {
      pendingResumes = await CvScanner.findAll({
        where: {
          cvScannerProcessId: cvScannerProcessId,
          scannerStatus: "pending",
        },
        limit: 5,
      });

      if (pendingResumes.length > 0) {
        let resumeList = pendingResumes.map((resume) => ({ link: resume.cv }));

        let requestForPython = {
          job_title: findCvProcess?.jobTitle,
          skills: findCvProcess?.skills.split(","),
          education: findCvProcess?.education.split(","),
          min_exp_years: findCvProcess?.minExpYears || null,
          max_exp_years: findCvProcess?.maxExpYears || null,
          country: findCvProcess?.country || null,
          state: findCvProcess?.state || null,
          city: findCvProcess?.city || null,
          pincode: findCvProcess?.pincode || null,
          minSkillPercentage: findCvProcess?.minSkillPercentage,
          resumes: resumeList,
          process_name: findCvProcess?.processName,
          cvScannerProcessId: cvScannerProcessId,
          min_skill_percentage: findCvProcess?.minSkillPercentage || null,
        };

        try {
          const response = await axios.post(process.env.PYTHON_API_URL + "match_resumes", requestForPython);

          if (response?.data?.status) {
            // Handle matched resumes
            for (const match of response?.data?.resume_matching || []) {
              await CvResult.create({
                companyId: req?.user?.companyId,
                cvScannerProcessId: cvScannerProcessId,
                cv: match.link,
                createdBy: req?.user?.userId,
                updatedBy: req?.user?.userId,
                order: match?.order || 1,
                score: match.score,
              });

              await CvScanner.update(
                { scannerStatus: "matched" },
                {
                  where: {
                    cvScannerProcessId: cvScannerProcessId,
                    cv: match.link,
                  },
                }
              );
            }

            // Handle not matched resumes
            for (const notMatched of response?.data?.resume_not_matching || []) {
              await CvScanner.update(
                { scannerStatus: "notMatched" },
                {
                  where: {
                    cvScannerProcessId: cvScannerProcessId,
                    cv: notMatched,
                  },
                }
              );
            }
            // Handle fail resumes
            for (const failed of response?.data?.failed_resumes || []) {
              await CvScanner.update(
                { scannerStatus: "fail" },
                {
                  where: {
                    cvScannerProcessId: cvScannerProcessId,
                    cv: failed,
                  },
                }
              );
            }
            processResponseById(cvScannerProcessId);
          } else {
            console.error("Error calling external API in else :", response?.data?.status);

            // throw new Error("API response status is false");
            const failedResumes = pendingResumes.map((resume) => resume.cv);
            await CvScanner.update(
              { scannerStatus: "fail" },
              {
                where: {
                  cvScannerProcessId: cvScannerProcessId,
                  cv: failedResumes,
                },
              }
            );
            processResponseById(cvScannerProcessId);
          }
        } catch (error) {
          console.error("Error calling external API:", error.message);

          // Mark the current batch of 5 resumes as failed
          const failedResumes = pendingResumes.map((resume) => resume.cv);
          await CvScanner.update(
            { scannerStatus: "fail" },
            {
              where: {
                cvScannerProcessId: cvScannerProcessId,
                cv: failedResumes,
              },
            }
          );

          // // Mark all remaining resumes as failed
          // await CvScanner.update(
          //   { scannerStatus: "fail" },
          //   {
          //     where: {
          //       cvScannerProcessId:
          //         createScannerProcessesRecord?.cvScannerProcessId,
          //       scannerStatus: "pending",
          //     },
          //   }
          // );

          // Exit the loop as the API is not functional
          // break;
          processResponseById(cvScannerProcessId);
        }
      }
    } while (pendingResumes.length > 0);

    // Update the scanner process status to completed if no pending resumes
    const remainingResumes = await CvScanner.count({
      where: {
        cvScannerProcessId: cvScannerProcessId,
        scannerStatus: "pending",
      },
    });
    console.log("remainingResumes : ", remainingResumes);

    if (remainingResumes === 0) {
      await CvScannerProcess.update(
        { scannerProcessStatus: "completed" },
        {
          where: {
            cvScannerProcessId: cvScannerProcessId,
          },
        }
      );
    }
    processResponseById(cvScannerProcessId);
  } catch (error) {
    console.error("Error last message:", error.message);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
