const { Op } = require("sequelize");
const { sequelize, Publicacion, Interes, Conversacion, Mensaje, Notificacion, Usuario } = require("../models");

exports.mostrarInteres = async (req, res) => {
  const userId = Number(req.session.user.id);
  const { id } = req.params;

  try {
    const publicacion = await Publicacion.findOne({ where: { id, estado: "activa" } });
    if (!publicacion) return res.status(404).json({ ok: false, error: "Publicacion no encontrada." });
    if (Number(publicacion.usuario_id) === userId) {
      return res.status(403).json({ ok: false, error: "No puedes expresar interes en tu propia publicacion." });
    }

    const resultado = await sequelize.transaction(async (transaction) => {
      const [, creado] = await Interes.findOrCreate({
        where: { publicacion_id: publicacion.id, interesado_id: userId },
        defaults: {},
        transaction,
      });
      const [conversacion] = await Conversacion.findOrCreate({
        where: { publicacion_id: publicacion.id, interesado_id: userId },
        defaults: { autor_id: publicacion.usuario_id, ultima_actividad: new Date() },
        transaction,
      });

      if (creado) {
        await Notificacion.create({
          usuario_id: publicacion.usuario_id,
          actor_id: userId,
          tipo: "me_interesa",
          referencia_id: conversacion.id,
        }, { transaction });
      }
      return { conversacion, creado };
    });

    return res.json({ ok: true, conversacionId: resultado.conversacion.id, creado: resultado.creado });
  } catch (error) {
    console.error("Error al registrar interes:", error);
    return res.status(500).json({ ok: false, error: "No se pudo registrar el interes." });
  }
};

exports.listarConversaciones = async (req, res) => {
  const userId = Number(req.session.user.id);
  try {
    const conversaciones = await Conversacion.findAll({
      where: { [Op.or]: [{ autor_id: userId }, { interesado_id: userId }] },
      include: [
        { model: Publicacion, as: "publicacion", attributes: ["id", "titulo", "ruta_archivo", "licencia"] },
        { model: Usuario, as: "autor", attributes: ["id", "nombre", "foto_perfil"] },
        { model: Usuario, as: "interesado", attributes: ["id", "nombre", "foto_perfil"] },
      ],
      order: [["ultima_actividad", "DESC"]],
    });

    res.render("mensajes/index", { title: "Mensajes", conversaciones, userId });
  } catch (error) {
    console.error("Error al listar conversaciones:", error);
    req.flash("error_msg", "No se pudieron cargar los mensajes.");
    res.redirect("/");
  }
};

exports.verConversacion = async (req, res) => {
  const userId = Number(req.session.user.id);
  try {
    const conversacion = await Conversacion.findOne({
      where: {
        id: req.params.id,
        [Op.or]: [{ autor_id: userId }, { interesado_id: userId }],
      },
      include: [
        { model: Publicacion, as: "publicacion", attributes: ["id", "titulo", "ruta_archivo", "licencia"] },
        { model: Usuario, as: "autor", attributes: ["id", "nombre", "foto_perfil"] },
        { model: Usuario, as: "interesado", attributes: ["id", "nombre", "foto_perfil"] },
        {
          model: Mensaje,
          as: "mensajes",
          include: [{ model: Usuario, as: "remitente", attributes: ["id", "nombre", "foto_perfil"] }],
        },
      ],
      order: [[{ model: Mensaje, as: "mensajes" }, "fecha", "ASC"]],
    });

    if (!conversacion) return res.status(404).render("404");
    res.render("mensajes/conversacion", { title: "Conversacion privada", conversacion, userId });
  } catch (error) {
    console.error("Error al abrir conversacion:", error);
    req.flash("error_msg", "No se pudo cargar la conversacion.");
    res.redirect("/mensajes");
  }
};

exports.enviarMensaje = async (req, res) => {
  const userId = Number(req.session.user.id);
  const contenido = req.body.contenido;
  if (typeof contenido !== "string" || !contenido.trim() || contenido.trim().length > 2000) {
    req.flash("error_msg", "El mensaje debe tener entre 1 y 2000 caracteres.");
    return res.redirect(`/mensajes/${req.params.id}`);
  }

  try {
    const enviado = await sequelize.transaction(async (transaction) => {
      const conversacion = await Conversacion.findOne({
        where: {
          id: req.params.id,
          [Op.or]: [{ autor_id: userId }, { interesado_id: userId }],
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!conversacion) return false;

      await Mensaje.create({
        conversacion_id: conversacion.id,
        remitente_id: userId,
        contenido: contenido.trim(),
      }, { transaction });
      await conversacion.update({ ultima_actividad: new Date() }, { transaction });
      return true;
    });
    if (!enviado) return res.status(404).render("404");
    return res.redirect(`/mensajes/${req.params.id}`);
  } catch (error) {
    console.error("Error al enviar mensaje:", error);
    req.flash("error_msg", "No se pudo enviar el mensaje.");
    res.redirect(`/mensajes/${req.params.id}`);
  }
};
