// ============================================================
// CONFIGURACIÓN DEL TABLERO
// ============================================================
// Pega aquí la URL de tu Google Apps Script publicado (paso 5 del
// documento "Cómo interactuar con el tablero"). Debe verse así:
// https://script.google.com/macros/s/AKfycb.../exec
//
// Mientras esta URL esté vacía, el tablero funciona solo en tu
// navegador (guardado local) y NO se sincroniza entre integrantes.
const BACKEND_URL = "https://script.google.com/macros/s/AKfycbzTMNjn3yYNmk9dT209b2m5pR7roB-akO8310d2smM-S4l1SRLU2vEukhga_iFHBC3loQ/exec";

// Nombre de la hoja de cálculo donde se guardan las tarjetas
// (debe coincidir con el nombre usado en el Apps Script, hoja "Tarjetas").
const SHEET_NAME = "Tarjetas";

// Intervalo, en milisegundos, con el que el tablero vuelve a
// consultar el backend para reflejar cambios de otros integrantes.
const SYNC_INTERVAL_MS = 6000;
