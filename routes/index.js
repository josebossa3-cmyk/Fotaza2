const express = require("express");
const router = express.Router();
const publicacionController = require("../controllers/publicacionController");
const notificacionController = require("../controllers/notificacionController");
const seguidosController = require("../controllers/seguidosController");
const usuarioController = require("../controllers/usuarioController");
const validadorController = require("../controllers/validadorController");
const mensajeriaController = require("../controllers/mensajeriaController");
const favoritosController = require("../controllers/favoritosController");
const { ensureAuthenticated } = require("../middlewares/auth");

// Ruta principal
router.get("/", publicacionController.home);

const proximamente = (pageTitle) => (req, res) => {
  res.render("placeholder", {
    title: pageTitle,
    pageTitle,
  });
};

// Explorar (publicaciones)
router.get("/publicaciones", publicacionController.explorar);
router.get("/publicaciones/:id/editar", ensureAuthenticated, publicacionController.editarFormulario);
router.post("/publicaciones/:id/editar", ensureAuthenticated, publicacionController.editar);
router.post("/publicaciones/:id/eliminar", ensureAuthenticated, publicacionController.eliminar);
router.get("/publicaciones/:id", publicacionController.ver);
router.post("/publicaciones/:id/comentar", ensureAuthenticated, publicacionController.comentar);
router.get("/publicaciones/:id/comentarios_api", publicacionController.getComentariosApi);
router.post("/publicaciones/:id/comentar_api", ensureAuthenticated, publicacionController.comentarApi);
router.post("/publicaciones/:id/like", ensureAuthenticated, publicacionController.like);
router.post("/publicaciones/:id/cerrar-comentarios", ensureAuthenticated, publicacionController.cerrarComentarios);
router.post("/publicaciones/:id/valorar", ensureAuthenticated, publicacionController.valorar);
router.post("/publicaciones/:id/interes", ensureAuthenticated, mensajeriaController.mostrarInteres);

// Denuncias y moderación de contenido
router.post("/publicaciones/:id/denunciar", ensureAuthenticated, validadorController.postDenunciarPublicacion);
router.post("/comentarios/:id/denunciar", ensureAuthenticated, validadorController.postDenunciarComentario);
router.post("/comentarios/:id/eliminar", ensureAuthenticated, validadorController.postEliminarComentario);

// Notificaciones
router.get("/notificaciones", ensureAuthenticated, notificacionController.verNotificaciones);
router.post("/notificaciones/:id/leer", ensureAuthenticated, notificacionController.marcarLeida);

// Seguidos
router.get("/seguidos", ensureAuthenticated, seguidosController.verSeguidos);

// Mensajeria privada entre autor e interesado
router.get("/mensajes", ensureAuthenticated, mensajeriaController.listarConversaciones);
router.get("/mensajes/:id", ensureAuthenticated, mensajeriaController.verConversacion);
router.post("/mensajes/:id", ensureAuthenticated, mensajeriaController.enviarMensaje);

// Buscador
router.get("/buscar", usuarioController.buscarUsuarios);

// Placeholders
router.get("/favoritos", ensureAuthenticated, favoritosController.ver);
router.post("/favoritos/colecciones", ensureAuthenticated, favoritosController.crearColeccion);
router.post("/favoritos/guardados/:guardadoId/quitar", ensureAuthenticated, favoritosController.quitar);
router.post("/publicaciones/:id/guardar", ensureAuthenticated, favoritosController.guardar);
router.get("/publicaciones/:id/guardado", ensureAuthenticated, favoritosController.estado);
router.get("/comunidad", proximamente("Comunidad"));
router.get("/privacidad", proximamente("Privacidad"));
router.get("/terminos", proximamente("Términos"));
router.get("/contacto", proximamente("Contacto"));

module.exports = router;
