const { Notificacion, Usuario } = require("../models");

exports.verNotificaciones = async (req, res) => {
  if (!req.session.user) return res.redirect("/auth/login");

  try {
    const notificacionesRows = await Notificacion.findAll({
      where: { usuario_id: req.session.user.id },
      include: [
        { model: Usuario, as: "actor", attributes: ["id", "nombre", "foto_perfil"] }
      ],
      order: [["fecha", "DESC"]],
    });
    const notificaciones = notificacionesRows.map((notificacion) => {
      const fila = notificacion.get({ plain: true });
      return {
        ...fila,
        actor_nombre: fila.actor?.nombre || "Usuario",
        actor_foto: fila.actor?.foto_perfil || null,
      };
    });

    res.render("notificaciones/index", {
      title: "Notificaciones",
      notificaciones,
    });
  } catch (err) {
    console.error("Error al cargar notificaciones:", err);
    res.redirect("/");
  }
};

exports.marcarLeida = async (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: "No autenticado" });

  try {
    const [actualizadas] = await Notificacion.update(
      { leida: true },
      { where: { id: req.params.id, usuario_id: req.session.user.id } }
    );
    if (req.accepts("json") && !req.accepts("html")) return res.json({ ok: true, actualizadas });
    return res.redirect("/notificaciones");
  } catch (err) {
    res.status(500).json({ error: "Error del servidor" });
  }
};
