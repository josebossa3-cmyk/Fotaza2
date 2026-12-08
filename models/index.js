const sequelize = require("../config/database");

const Usuario = require("./Usuario");
const Publicacion = require("./Publicacion");
const Imagen = require("./Imagen");
const Etiqueta = require("./Etiqueta");
const PublicacionEtiqueta = require("./PublicacionEtiqueta");
const Comentario = require("./Comentario");
const Notificacion = require("./Notificacion");
const Valoracion = require("./Valoracion");
const Guardado = require("./Guardado");
const Coleccion = require("./Coleccion");
const Seguidor = require("./Seguidor");
const Like = require("./Like");
const DenunciaPublicacion = require("./DenunciaPublicacion");
const DenunciaComentario = require("./DenunciaComentario");
const Interes = require("./Interes");
const Conversacion = require("./Conversacion");
const Mensaje = require("./Mensaje");

// Relaciones Usuario - Publicacion
Usuario.hasMany(Publicacion, { foreignKey: "usuario_id", as: "publicaciones" });
Publicacion.belongsTo(Usuario, { foreignKey: "usuario_id", as: "autor" });
Publicacion.hasMany(Imagen, { foreignKey: "publicacion_id", as: "imagenes", onDelete: "CASCADE" });
Imagen.belongsTo(Publicacion, { foreignKey: "publicacion_id", as: "publicacion" });
Imagen.hasMany(DenunciaPublicacion, { foreignKey: "imagen_id", as: "denunciasImagen" });
DenunciaPublicacion.belongsTo(Imagen, { foreignKey: "imagen_id", as: "imagen" });
Publicacion.belongsToMany(Etiqueta, { through: PublicacionEtiqueta, foreignKey: "publicacion_id", otherKey: "etiqueta_id", as: "etiquetas" });
Etiqueta.belongsToMany(Publicacion, { through: PublicacionEtiqueta, foreignKey: "etiqueta_id", otherKey: "publicacion_id", as: "publicaciones" });

// Relaciones Usuario - Comentario
Usuario.hasMany(Comentario, { foreignKey: "usuario_id", as: "comentarios" });
Comentario.belongsTo(Usuario, { foreignKey: "usuario_id", as: "autor" });

// Relaciones Publicacion - Comentario
Publicacion.hasMany(Comentario, { foreignKey: "publicacion_id", as: "comentarios" });
Comentario.belongsTo(Publicacion, { foreignKey: "publicacion_id", as: "publicacion" });

// Relaciones Usuario - Notificacion
Usuario.hasMany(Notificacion, { foreignKey: "usuario_id", as: "notificaciones" });
Notificacion.belongsTo(Usuario, { foreignKey: "usuario_id", as: "usuario" });
Notificacion.belongsTo(Usuario, { foreignKey: "actor_id", as: "actor" }); 

// Relaciones Valoracion
Usuario.hasMany(Valoracion, { foreignKey: "usuario_id" });
Valoracion.belongsTo(Usuario, { foreignKey: "usuario_id" });
Publicacion.hasMany(Valoracion, { foreignKey: "publicacion_id", as: "valoraciones" });
Valoracion.belongsTo(Publicacion, { foreignKey: "publicacion_id" });

// Relaciones Guardado
Usuario.hasMany(Guardado, { foreignKey: "usuario_id" });
Guardado.belongsTo(Usuario, { foreignKey: "usuario_id" });
Publicacion.hasMany(Guardado, { foreignKey: "publicacion_id", as: "guardados" });
Guardado.belongsTo(Publicacion, { foreignKey: "publicacion_id" });
Usuario.hasMany(Coleccion, { foreignKey: "usuario_id", as: "colecciones" });
Coleccion.belongsTo(Usuario, { foreignKey: "usuario_id", as: "usuario" });
Coleccion.hasMany(Guardado, { foreignKey: "coleccion_id", as: "guardados" });
Guardado.belongsTo(Coleccion, { foreignKey: "coleccion_id", as: "coleccion" });

// Relaciones Like
Usuario.hasMany(Like, { foreignKey: "usuario_id" });
Like.belongsTo(Usuario, { foreignKey: "usuario_id" });
Publicacion.hasMany(Like, { foreignKey: "publicacion_id", as: "likes" });
Like.belongsTo(Publicacion, { foreignKey: "publicacion_id" });

// Relaciones Seguidores (Muchos a Muchos sobre la misma tabla Usuario)
Usuario.belongsToMany(Usuario, {
  through: Seguidor,
  as: "siguiendo",
  foreignKey: "seguidor_id",
  otherKey: "seguido_id",
});
Usuario.belongsToMany(Usuario, {
  through: Seguidor,
  as: "seguidores",
  foreignKey: "seguido_id",
  otherKey: "seguidor_id",
});

const Sesion = require("./Sesion");

// Relaciones Sesion
Usuario.hasMany(Sesion, { foreignKey: "usuario_id" });
Sesion.belongsTo(Usuario, { foreignKey: "usuario_id" });

// Relaciones DenunciaPublicacion
Publicacion.hasMany(DenunciaPublicacion, { foreignKey: "publicacion_id", as: "denuncias" });
DenunciaPublicacion.belongsTo(Publicacion, { foreignKey: "publicacion_id", as: "publicacion" });
Usuario.hasMany(DenunciaPublicacion, { foreignKey: "usuario_id", as: "denunciasRealizadas" });
DenunciaPublicacion.belongsTo(Usuario, { foreignKey: "usuario_id", as: "denunciante" });

// Relaciones DenunciaComentario
Comentario.hasMany(DenunciaComentario, { foreignKey: "comentario_id", as: "denuncias" });
DenunciaComentario.belongsTo(Comentario, { foreignKey: "comentario_id", as: "comentario" });
Usuario.hasMany(DenunciaComentario, { foreignKey: "usuario_id", as: "denunciasComentariosRealizadas" });
DenunciaComentario.belongsTo(Usuario, { foreignKey: "usuario_id", as: "denunciante" });

// Interes y conversacion privada asociada a una publicacion
Interes.belongsTo(Publicacion, { foreignKey: "publicacion_id", as: "publicacion" });
Publicacion.hasMany(Interes, { foreignKey: "publicacion_id", as: "intereses" });
Interes.belongsTo(Usuario, { foreignKey: "interesado_id", as: "interesado" });
Usuario.hasMany(Interes, { foreignKey: "interesado_id", as: "interesesExpresados" });

Conversacion.belongsTo(Publicacion, { foreignKey: "publicacion_id", as: "publicacion" });
Publicacion.hasMany(Conversacion, { foreignKey: "publicacion_id", as: "conversaciones" });
Conversacion.belongsTo(Usuario, { foreignKey: "autor_id", as: "autor" });
Conversacion.belongsTo(Usuario, { foreignKey: "interesado_id", as: "interesado" });
Usuario.hasMany(Conversacion, { foreignKey: "autor_id", as: "conversacionesRecibidas" });
Usuario.hasMany(Conversacion, { foreignKey: "interesado_id", as: "conversacionesIniciadas" });
Conversacion.hasMany(Mensaje, { foreignKey: "conversacion_id", as: "mensajes" });
Mensaje.belongsTo(Conversacion, { foreignKey: "conversacion_id", as: "conversacion" });
Mensaje.belongsTo(Usuario, { foreignKey: "remitente_id", as: "remitente" });
Usuario.hasMany(Mensaje, { foreignKey: "remitente_id", as: "mensajesEnviados" });

module.exports = {
  sequelize,
  Usuario,
  Publicacion,
  Imagen,
  Etiqueta,
  PublicacionEtiqueta,
  Comentario,
  Notificacion,
  Valoracion,
  Guardado,
  Coleccion,
  Seguidor,
  Sesion,
  Like,
  DenunciaPublicacion,
  DenunciaComentario,
  Interes,
  Conversacion,
  Mensaje,
};
