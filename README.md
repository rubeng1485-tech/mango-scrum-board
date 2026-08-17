# Tablero Kanban — Proyecto Exportación de Pulpa de Mango

Tablero Scrum digital para el Sprint 1 del proyecto de exportación de pulpa de mango
Cundinamarca–España. Funciona en cualquier navegador, sin instalar nada, y puede
sincronizarse en tiempo casi real entre varios integrantes usando Google Apps Script
como backend gratuito.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura del tablero (4 columnas: Pendiente, En proceso, En revisión, Terminada) |
| `styles.css` | Estilos visuales del tablero |
| `app.js` | Lógica: arrastrar tarjetas, guardar, sincronizar con el backend |
| `config.js` | Aquí se pega la URL del backend (Google Apps Script) |
| `Codigo.gs` | Código del backend, se pega en Google Apps Script (no en este repositorio) |

## Uso rápido (sin backend)

Puedes abrir `index.html` con doble clic ahora mismo: el tablero funciona localmente
en tu navegador (guarda los cambios con `localStorage`), pero **no se sincroniza**
entre distintos computadores hasta que actives el backend (ver más abajo).

## Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub (por ejemplo `mango-scrum-board`).
2. Sube estos archivos (`index.html`, `styles.css`, `app.js`, `config.js`) a la rama `main`.
   No es necesario subir `Codigo.gs`: ese archivo se pega directamente en Google Apps Script.
3. Ve a **Settings > Pages** del repositorio, selecciona la rama `main` y la carpeta `/root`.
4. GitHub te dará una URL pública como `https://tu-usuario.github.io/mango-scrum-board/`.

## Activar el backend en tiempo real (Google Apps Script)

Ver el documento **"Cómo interactuar con el tablero Kanban"** para el paso a paso
detallado con capturas conceptuales. Resumen:

1. Crea una hoja de cálculo nueva en Google Sheets.
2. Extensiones → Apps Script.
3. Borra el contenido de `Código.gs` y pega el contenido de `Codigo.gs` de esta carpeta.
4. Implementar → Nueva implementación → Aplicación web → Ejecutar como "Yo",
   acceso "Cualquier usuario".
5. Copia la URL que termina en `/exec` y pégala en `config.js`, en la constante
   `BACKEND_URL`.
6. Vuelve a publicar `config.js` en GitHub Pages (o simplemente recarga si lo
   editaste localmente).

Desde ese momento, cada vez que alguien mueva una tarjeta, el cambio se guarda en
la hoja de cálculo y los demás integrantes lo ven la próxima vez que el tablero se
sincroniza automáticamente (cada 6 segundos).

## Notas

- Esto no es un WebSocket real (no hay "empuje" instantáneo del servidor); es una
  sincronización por consulta periódica (polling), suficientemente rápida para
  el uso de un tablero de equipo.
- Google Apps Script es gratuito para este uso y no requiere tarjeta de crédito.
- Si `config.js` no tiene una URL configurada, el tablero sigue funcionando, pero
  cada persona ve solo su propia copia local.
