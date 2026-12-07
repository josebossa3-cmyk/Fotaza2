const express = require("express");
const router = express.Router();
const { uploadPerfil } = require("../middlewares/multerUploads");
const { ensureAuthenticated } = require("../middlewares/auth");
const usuarioController = require("../controllers/usuarioController");

// GET para mostrar la página de edición
router.get("/editar", ensureAuthenticated, usuarioController.getEditar);

// POST para guardar los cambios
router.post(
  "/editar",
  ensureAuthenticated,
  uploadPerfil.single("foto_perfil"),
  usuarioController.postEditar
);

// Ruta para ver perfil de usuario
router.get("/:id", ensureAuthenticated, usuarioController.verPerfil);

// Ruta para seguir usuario
router.post("/:id/seguir", ensureAuthenticated, usuarioController.seguir);

// Ruta para dejar de seguir
router.post("/:id/dejar-seguir", ensureAuthenticated, usuarioController.dejarSeguir);

// Estado de seguimiento
router.get("/:id/seguir/status", ensureAuthenticated, usuarioController.estadoSeguimiento);

module.exports = router;
