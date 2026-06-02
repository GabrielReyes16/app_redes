// Manejo de Navegación por Pestañas
function switchTab(tabName) {
  // Ocultar todos los contenidos de pestañas
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });

  // Desactivar todos los botones
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });

  // Activar la pestaña seleccionada
  document.getElementById(`content-${tabName}`).classList.add('active');
  document.getElementById(`tab-${tabName}`).classList.add('active');

  // Si cambiamos a XSS, recargar la lista de comentarios
  if (tabName === 'xss') {
    loadComments();
  }
}

// ==========================================
// Lógica del Laboratorio SQLi
// ==========================================
async function testSQLi() {
  const queryInput = document.getElementById('sqli-input').value;
  const queryDisplay = document.getElementById('sqli-query');
  const resultsBody = document.getElementById('sqli-results-body');

  try {
    const response = await fetch('/api/sqli', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: queryInput })
    });

    const result = await response.json();

    if (result.success) {
      queryDisplay.textContent = result.queryExecuted;
      resultsBody.innerHTML = '';

      if (result.data.length === 0) {
        resultsBody.innerHTML = `<tr><td colspan="5" class="empty-state">No se encontraron usuarios coincidentes.</td></tr>`;
      } else {
        result.data.forEach(user => {
          resultsBody.innerHTML += `
            <tr>
              <td>${user.id}</td>
              <td style="color: #45f3ff; font-weight: bold;">${user.username}</td>
              <td>${user.role}</td>
              <td>${user.email}</td>
              <td style="font-family: 'Fira Code', monospace; color: #ff007f;">${user.secret}</td>
            </tr>
          `;
        });
      }
    } else {
      queryDisplay.textContent = 'Error: ' + result.error;
      resultsBody.innerHTML = `<tr><td colspan="5" class="empty-state" style="color: #ff007f;">${result.error}</td></tr>`;
    }
  } catch (error) {
    console.error('Error in SQLi request:', error);
    queryDisplay.textContent = 'Error de conexión con el servidor.';
  }
}

// ==========================================
// Lógica del Laboratorio XSS
// ==========================================
async function loadComments() {
  const commentsList = document.getElementById('comments-list');
  try {
    const response = await fetch('/api/xss');
    const result = await response.json();

    if (result.success) {
      renderComments(result.data);
    }
  } catch (error) {
    console.error('Error loading comments:', error);
  }
}

function renderComments(comments) {
  const commentsList = document.getElementById('comments-list');
  commentsList.innerHTML = '';

  comments.forEach(comment => {
    const card = document.createElement('div');
    card.className = 'comment-card';

    const authorDiv = document.createElement('div');
    authorDiv.className = 'comment-author';
    // Escapamos el autor para evitar que rompa el layout si inyectan en el autor
    authorDiv.textContent = comment.author; 

    const textDiv = document.createElement('div');
    textDiv.className = 'comment-text';
    
    // ATENCIÓN VULNERABILIDAD INTENCIONADA:
    // Insertamos el texto directamente usando innerHTML sin escapar.
    // Esto permite que las etiquetas inyectadas como <script> o <img onerror> se ejecuten.
    textDiv.innerHTML = comment.text;

    // Ejecución forzada de etiquetas script inyectadas dinámicamente vía innerHTML:
    // innerHTML nativamente no ejecuta etiquetas <script> insertadas después del load del DOM.
    // Esta función auxiliar extrae las etiquetas <script> y las ejecuta manualmente para simular XSS real.
    executeScripts(textDiv);

    card.appendChild(authorDiv);
    card.appendChild(textDiv);
    commentsList.appendChild(card);
  });
}

function executeScripts(container) {
  const scripts = container.getElementsByTagName('script');
  for (let i = 0; i < scripts.length; i++) {
    const script = document.createElement('script');
    script.text = scripts[i].text;
    document.head.appendChild(script).parentNode.removeChild(script);
  }
}

async function submitXSS() {
  const authorInput = document.getElementById('xss-author');
  const textInput = document.getElementById('xss-text');

  if (!authorInput.value || !textInput.value) {
    alert('Por favor rellena ambos campos.');
    return;
  }

  try {
    const response = await fetch('/api/xss', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        author: authorInput.value,
        text: textInput.value
      })
    });

    const result = await response.json();
    if (result.success) {
      renderComments(result.data);
      textInput.value = '';
    } else {
      alert('Error: ' + result.error);
    }
  } catch (error) {
    console.error('Error posting comment:', error);
  }
}

// ==========================================
// Lógica del Laboratorio Command Injection
// ==========================================
async function testPing() {
  const cmdInput = document.getElementById('cmd-input').value;
  const consoleDisplay = document.getElementById('cmd-output');

  if (!cmdInput) {
    alert('Ingresa una IP.');
    return;
  }

  consoleDisplay.textContent = 'C:\\workspace\\web> ping ' + cmdInput + '\nEjecutando proceso en segundo plano...\n';

  try {
    const response = await fetch('/api/ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ip: cmdInput })
    });

    const result = await response.json();
    consoleDisplay.textContent = result.output;
  } catch (error) {
    consoleDisplay.textContent = 'Error de conexión con el servidor.';
    console.error('Error running command:', error);
  }
}
