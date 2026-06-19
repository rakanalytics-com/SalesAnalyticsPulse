const sql = require('mssql');

const config = {
    server: 'LAPTOP-351ASENR',
    port: 1433,
    database: 'SalesAnalyticsPulse',
    user: 'node_user',
    password: 'NodePass123',
    options: {
        trustServerCertificate: true,
        encrypt: false
    }
};

async function executeQuery(query) {
    try {
        let pool = await sql.connect(config);
        let result = await pool.request().query(query);
        return result.recordset;
    } catch (err) {
        console.error('Query error:', err.message);
        throw err;
    }
}

module.exports = { executeQuery };