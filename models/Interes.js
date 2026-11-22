const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Interes = sequelize.define(
  "Interes",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    publicacion_id: { type: DataTypes.INTEGER, allowNull: false },
    interesado_id: { type: DataTypes.INTEGER, allowNull: false },
  },
  {
    tableName: "intereses",
    timestamps: true,
    createdAt: "fecha",
    updatedAt: false,
    indexes: [{ unique: true, fields: ["publicacion_id", "interesado_id"] }],
  }
);

module.exports = Interes;
