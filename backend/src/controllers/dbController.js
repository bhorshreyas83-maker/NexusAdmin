import { getDBStatus, query, testDatabaseConnection } from '../config/db.js';

export async function testDbEndpoint(_req, res) {
  try {
    const result = await testDatabaseConnection();
    return res.json({
      success: true,
      message: 'AWS RDS MySQL connection successful.',
      data: result,
    });
  } catch (err) {
    const status = getDBStatus();
    return res.status(503).json({
      success: false,
      message: 'Failed to connect to AWS RDS MySQL.',
      data: {
        connected: false,
        type: 'mysql',
        host: status.host,
        port: status.port,
        database: status.name,
        sslMode: status.sslMode,
        sslVerifiedWithCA: status.sslVerifiedWithCA,
        error: err.message,
      },
    });
  }
}

export async function getDbTablesEndpoint(_req, res, next) {
  try {
    const tableRows = await query(
      `SELECT table_name AS tablename
       FROM information_schema.tables
       WHERE table_schema = DATABASE()
       ORDER BY table_name ASC`
    );

    const tables = [];
    for (const row of tableRows) {
      const safeName = String(row.tablename).replace(/`/g, '');
      const countRows = await query(`SELECT COUNT(*) AS count FROM \`${safeName}\``);
      tables.push({
        name: row.tablename,
        rowCount: Number(countRows[0].count),
      });
    }

    res.json({
      success: true,
      data: { tables },
    });
  } catch (err) {
    next(err);
  }
}
