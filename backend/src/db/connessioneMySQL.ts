/**
 * Connessione al MODELLO – pool mysql2/promise.
 *
 * Client verso la componente esterna BLACK-BOX «DBMS MySQL»
 * (contestoSmartMobility.md §1.4.1.4): connection pool, prepared statement
 * parametrizzati, tipi/funzioni spaziali, sessione UTC (SET time_zone='+00:00').
 */

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const pool = mysql.createPool({
  host:             process.env.DB_HOST     || 'localhost',
  user:             process.env.DB_USER     || 'root',
  password:         process.env.DB_PASSWORD || '',
  database:         process.env.DB_NAME     || 'smart_mobility',
  waitForConnections: true,
  connectionLimit:  10,
  timezone:         '+00:00',
});

// Allinea la sessione MySQL a UTC: così NOW()/UTC e le date salvate da mysql2
// (timezone '+00:00') usano lo stesso riferimento, evitando disallineamenti di
// fuso orario nei confronti come "scadenza > NOW()" (UC-7 timer prenotazione).
pool.on('connection', (conn) => {
  conn.query("SET time_zone = '+00:00'");
});
