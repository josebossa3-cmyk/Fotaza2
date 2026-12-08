const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Imagen = sequelize.define("Imagen", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  publicacion_id: { type: DataTypes.INTEGER, allowNull: false },
  nombre_archivo: { type: DataTypes.STRING(255), allowNull: false },
  ruta_archivo: { type: DataTypes.TEXT, allowNull: false },
  tipo_archivo: { type: DataTypes.STRING(50), allowNull: false, defaultValue: "image/jpeg" },
  tamano_bytes: { type: DataTypes.BIGINT, allowNull: true },
  orden: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  licencia: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "libre" },
  marca_agua: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  texto_marca: { type: DataTypes.STRING(100), allowNull: true },
}, {
  tableName: "imagenes",
  timestamps: true,
  createdAt: "fecha",
  updatedAt: false,
  indexes: [{ unique: true, fields: ["publicacion_id", "orden"] }],
});

module.exports = Imagen;
