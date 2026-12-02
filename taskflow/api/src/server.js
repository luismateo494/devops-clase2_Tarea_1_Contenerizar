const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const tarearesRouter = require('./routes/tareas'); // Asegúrate que esta ruta sea correcta
const pino = require('pino');

// 1. Logger estructurado en JSON
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
});

// 2. Validación de variables de entorno
const requiredEnvVars = ['MONGO_URI', 'CORS_ORIGIN'];
const missingEnvVars = requiredEnvVars.filter((varName) => !process.env[varName]);

if (missingEnvVars.length > 0) {
  logger.error(`Faltan las siguientes variables de entorno: ${missingEnvVars.join(', ')}`);
  process.exit(1); // Termina el proceso con error
}

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;
const CORS_ORIGIN = process.env.CORS_ORIGIN;

const app = express();

// Configuración de CORS
const corsOptions = {
  origin: CORS_ORIGIN === '*' ? '*' : CORS_ORIGIN.split(',').map((o) => o.trim()),
};
app.use(cors(corsOptions));
app.use(express.json());

// Middleware de logging para cada petición
app.use((req, res, next) => {
  const inicio = Date.now();
  res.on('finish', () => {
    logger.info({
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration_ms: Date.now() - inicio,
    }, 'Petición HTTP procesada');
  });
  next();
});

// 3. Endpoint /health mejorado
app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'conectado' : 'desconectado';
  const statusCode = mongoose.connection.readyState === 1 ? 200 : 503;
  
  res.status(statusCode).json({
    status: statusCode === 200 ? 'ok' : 'error',
    db: dbStatus,
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// RUTA DE PRUEBA (para diagnosticar)
app.get('/test', (req, res) => res.json({ message: 'Servidor funcionando correctamente' }));
console.log('Cargando router de tareas...');

// Rutas de la aplicación
app.use('/api/tareas', tarearesRouter);
console.log('Ruta /api/tareas cargada correctamente');

// Ruta 404
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// Conexión a MongoDB y arranque del servidor
mongoose
  .connect(MONGO_URI)
  .then(() => {
    logger.info('Conectado a MongoDB exitosamente');
    // Escuchar en 0.0.0.0 para Render
    app.listen(PORT, '0.0.0.0', () => {
      logger.info(`Servidor escuchando en el puerto ${PORT}`);
    });
  })
  .catch((err) => {
    logger.error('Error al conectar a MongoDB:', err.message);
    process.exit(1);
  });

// Apagado limpio
process.on('SIGTERM', async () => {
  logger.info('SIGTERM recibido, cerrando servidor...');
  await mongoose.connection.close();
  process.exit(0);
});