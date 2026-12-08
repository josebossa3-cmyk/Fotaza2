const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const DenunciaPublicacion = sequelize.define(
  "DenunciaPublicacion",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    motivo: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    descripcion: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    resuelta: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    usuario_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    publicacion_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    imagen_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: "denuncias_publicacion",
    timestamps: true,
    createdAt: "fecha",
    updatedAt: false,
  }
);

module.exports = DenunciaPublicacion;
