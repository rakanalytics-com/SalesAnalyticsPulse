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

async function test() {
    try {
        console.log('Attempting to connect...');
        let pool = await sql.connect(config);
        console.log('Connected!');
        let result = await pool.request().query('SELECT * FROM Products');
        console.log('Products:', result.recordset);
    } catch (err) {
        console.error('Error:', err.message);
    }
}

test();