const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// 1. LABORATORIO DE INYECCIÓN SQL (SQLi)
// ==========================================
const usersDb = [
  { id: 1, username: 'admin', role: 'Administrator', email: 'admin@cyberlab.local', secret: 'FLAG{SQL_INJECTION_PWNED_99}' },
  { id: 2, username: 'gabriel', role: 'Developer', email: 'gabriel@cyberlab.local', secret: 'gabrielPassSecure2026' },
  { id: 3, username: 'invitado', role: 'Guest', email: 'guest@cyberlab.local', secret: 'guestpassword123' },
  { id: 4, username: 'root', role: 'SuperUser', email: 'root@cyberlab.local', secret: 'FLAG{ROOT_SQL_ACCESSIBLE}' }
];

app.post('/api/sqli', (req, res) => {
  const { query } = req.body;
  if (!query) {
    return res.json({ success: false, error: 'La consulta no puede estar vacía.' });
  }

  console.log(`[SQLi Lab] Ejecutando: SELECT * FROM users WHERE username = '${query}'`);

  // Simulación realista del comportamiento de la Inyección SQL
  const normalized = query.toLowerCase().replace(/\s+/g, '');
  
  // Si la inyección es del tipo ' OR '1'='1 o similar, devolvemos toda la base de datos
  const isSqliBypass = normalized.includes("'or'1'='1") || 
                        normalized.includes("'or'a'='a") || 
                        normalized.includes("'or1=1") || 
                        normalized.includes("or'1'='1") ||
                        normalized.includes("or1=1") ||
                        normalized.includes("'or''='");

  if (isSqliBypass) {
    return res.json({
      success: true,
      queryExecuted: `SELECT * FROM users WHERE username = '${query}'`,
      data: usersDb
    });
  }

  // Búsqueda normal exacta o parcial de usuario
  const matchedUsers = usersDb.filter(user => 
    user.username.toLowerCase() === query.toLowerCase()
  );

  return res.json({
    success: true,
    queryExecuted: `SELECT * FROM users WHERE username = '${query}'`,
    data: matchedUsers
  });
});


// ==========================================
// 2. LABORATORIO DE XSS
// ==========================================
let commentsDb = [
  { author: 'Admin', text: 'Bienvenido al Muro XSS. ¡Intenta inyectar una etiqueta script!' },
  { author: 'HackerPro', text: '¡Hola! Este sitio es vulnerable a XSS Almacenado.' }
];

app.get('/api/xss', (req, res) => {
  res.json({ success: true, data: commentsDb });
});

app.post('/api/xss', (req, res) => {
  const { author, text } = req.body;
  if (!author || !text) {
    return res.json({ success: false, error: 'Autor y comentario requeridos.' });
  }

  console.log(`[XSS Lab] Guardando comentario de ${author}: ${text}`);
  
  // Guardamos SIN sanitizar (vulnerable)
  commentsDb.push({ author, text });
  
  res.json({ success: true, data: commentsDb });
});


// ==========================================
// 3. LABORATORIO DE INYECCIÓN DE COMANDOS
// ==========================================
app.post('/api/ping', (req, res) => {
  const { ip } = req.body;
  if (!ip) {
    return res.json({ success: false, output: 'Especifica una dirección IP.' });
  }

  console.log(`[Command Injection Lab] Ejecutando: ping ${ip}`);

  // Simulación segura de Inyección de Comandos en Windows/Linux
  // Detecta operadores de encadenamiento de comandos: ;, &&, |, &
  const operators = [';', '&&', '|', '&'];
  let detectedOperator = null;
  let commandParts = [];

  for (const op of operators) {
    if (ip.includes(op)) {
      detectedOperator = op;
      commandParts = ip.split(op);
      break;
    }
  }

  const baseIp = commandParts.length > 0 ? commandParts[0].trim() : ip.trim();
  let output = `Haciendo ping a ${baseIp} con 32 bytes de datos:\n`;
  output += `Respuesta desde ${baseIp}: bytes=32 tiempo=14ms TTL=54\n`;
  output += `Respuesta desde ${baseIp}: bytes=32 tiempo=12ms TTL=54\n`;
  output += `Respuesta desde ${baseIp}: bytes=32 tiempo=15ms TTL=54\n\n`;
  output += `Estadísticas de ping para ${baseIp}:\n`;
  output += `    Paquetes: enviados = 3, recibidos = 3, perdidos = 0 (0% perdidos)\n`;

  if (detectedOperator) {
    const injectedCmd = commandParts.slice(1).join(detectedOperator).trim();
    output += `\n[SISTEMA OS]: Ejecutando comando inyectado: "${injectedCmd}"...\n\n`;

    const normalizedCmd = injectedCmd.toLowerCase();

    if (normalizedCmd.includes('whoami')) {
      output += `desktop-user-hacking\\local_administrator\n`;
    } else if (normalizedCmd.includes('dir') || normalizedCmd.includes('ls')) {
      output += ` Directorio de C:\\workspace\\web\n\n`;
      output += `02/06/2026  17:24    <DIR>          .\n`;
      output += `02/06/2026  17:24    <DIR>          ..\n`;
      output += `02/06/2026  17:24             1,240 app.js\n`;
      output += `02/06/2026  17:24             2,512 index.html\n`;
      output += `02/06/2026  17:24               245 package.json\n`;
      output += `02/06/2026  17:24             3,120 server.js\n`;
      output += `02/06/2026  17:24             4,210 styles.css\n`;
      output += `02/06/2026  17:25                42 flag.txt\n`;
      output += `               6 archivos            11,369 bytes\n`;
    } else if (normalizedCmd.includes('ipconfig') || normalizedCmd.includes('ifconfig')) {
      output += `Adaptador de Ethernet Ethernet0:\n\n`;
      output += `   Sufijo DNS específica de la conexión. : \n`;
      output += `   Dirección IPv4. . . . . . . . . . . . . : 192.168.23.128\n`;
      output += `   Máscara de subred . . . . . . . . . . . : 255.255.255.0\n`;
      output += `   Puerta de enlace predeterminada . . . . : 192.168.23.2\n`;
    } else if (normalizedCmd.includes('type flag.txt') || normalizedCmd.includes('cat flag.txt')) {
      output += `FLAG{CONGRATS_YOU_GET_RCE_ON_SERVER}\n`;
    } else {
      output += `Comando '${injectedCmd}' no reconocido.\n`;
      output += `Prueba con comandos como: whoami, dir, ipconfig, type flag.txt\n`;
    }
  }

  res.json({ success: true, output });
});


// Iniciar servidor
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(` Servidor de pruebas iniciado en http://localhost:${PORT}`);
  console.log(`==================================================`);
});
