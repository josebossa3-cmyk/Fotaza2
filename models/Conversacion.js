const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Conversacion = sequelize.define(
  "Conversacion",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    publicacion_id: { type: DataTypes.INTEGER, allowNull: false },
    autor_id: { type: DataTypes.INTEGER, allowNull: false },
    interesado_id: { type: DataTypes.INTEGER, allowNull: false },
    ultima_actividad: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "conversaciones",
    timestamps: true,
    createdAt: "fecha_creacion",
    updatedAt: false,
    indexes: [{ unique: true, fields: ["publicacion_id", "interesado_id"] }],
  }
);

module.exports = Conversacion;
