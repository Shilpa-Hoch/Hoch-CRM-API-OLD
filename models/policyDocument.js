const definePolicyDocument = (sequelize, DataTypes) => {
  const PolicyDocument = sequelize.define(
    "PolicyDocument",
    {
      policyDocumentId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      userName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      policyName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      url: { type: DataTypes.TEXT("long"), allowNull: true },
      document: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      documentFileType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      signedDocument: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      shareType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      expiryTime: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      expiryTimeInMinutes: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      subject: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      body: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      view: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      download: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      submit: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      createdBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the createdBy column
      },
      updatedBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the updatedBy column
      },
    },
    {
      timestamps: true,
    }
  );

  PolicyDocument.associate = (models) => {
    PolicyDocument.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    PolicyDocument.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
  };
  return PolicyDocument;
};

module.exports = definePolicyDocument;
