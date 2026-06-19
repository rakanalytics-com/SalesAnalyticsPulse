const express = require('express');
const cors = require('cors');
const sql = require('mssql');

const app = express();
app.use(cors());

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

app.get('/test', (req, res) => {
    res.json({ message: 'Server is working!' });
});

app.get('/products', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query`SELECT * FROM Products`;
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/customers', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query`SELECT * FROM Customers`;
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/search-products', async (req, res) => {
    try {
        const { query } = req.query;
        await sql.connect(config);
        let sqlQuery = `
            SELECT p.ProductID, p.ProductName, p.Category, p.UnitPrice,
                   SUM(s.Quantity) as TotalUnitsSold,
                   SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue
            FROM Products p
            LEFT JOIN Sales s ON p.ProductID = s.ProductID
            WHERE 1=1
        `;
        if (query && query.length > 0) {
            sqlQuery += ` AND p.ProductName LIKE '%${query}%'`;
        }
        sqlQuery += ` GROUP BY p.ProductID, p.ProductName, p.Category, p.UnitPrice ORDER BY p.ProductName`;
        const result = await sql.query(sqlQuery);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/sales', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT s.SaleID, s.SaleDate, s.Quantity, s.Discount,
                   c.CustomerName, c.City, c.Region,
                   p.ProductName, p.Category, p.UnitPrice,
                   (s.Quantity * p.UnitPrice - s.Discount) as TotalAmount
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE 1=1
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        query += ` ORDER BY s.SaleDate DESC`;
        const result = await sql.query(query);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/kpi', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT COUNT(DISTINCT s.SaleID) as TotalSales,
                   SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue,
                   AVG(s.Quantity * p.UnitPrice - s.Discount) as AvgOrderValue,
                   COUNT(DISTINCT s.CustomerID) as UniqueCustomers,
                   SUM(s.Quantity) as TotalUnitsSold
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE 1=1
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        const result = await sql.query(query);
        res.json(result.recordset[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/sales-by-category', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT p.Category, SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE 1=1
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        query += ` GROUP BY p.Category ORDER BY TotalRevenue DESC`;
        const result = await sql.query(query);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/sales-by-region', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT c.Region, SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue,
                   COUNT(DISTINCT s.SaleID) as NumberOfSales
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE c.Region IS NOT NULL
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        query += ` GROUP BY c.Region ORDER BY TotalRevenue DESC`;
        const result = await sql.query(query);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/sales-by-channel', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT s.Channel, SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue,
                   COUNT(DISTINCT s.SaleID) as NumberOfSales
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE s.Channel IS NOT NULL
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        query += ` GROUP BY s.Channel ORDER BY TotalRevenue DESC`;
        const result = await sql.query(query);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/sales-by-payment', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT s.PaymentMethod, SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue,
                   COUNT(DISTINCT s.SaleID) as NumberOfSales
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE s.PaymentMethod IS NOT NULL AND s.PaymentMethod != 'Unknown'
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        query += ` GROUP BY s.PaymentMethod ORDER BY TotalRevenue DESC`;
        const result = await sql.query(query);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/sales-by-salesperson', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT s.Salesperson, SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue,
                   COUNT(DISTINCT s.SaleID) as NumberOfSales
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE s.Salesperson IS NOT NULL AND s.Salesperson != 'Unknown'
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        query += ` GROUP BY s.Salesperson ORDER BY TotalRevenue DESC`;
        const result = await sql.query(query);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/sales-by-dayofweek', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT DATENAME(dw, s.SaleDate) as DayOfWeek,
                   SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue,
                   COUNT(DISTINCT s.SaleID) as NumberOfSales
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE 1=1
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        query += ` GROUP BY DATENAME(dw, s.SaleDate) ORDER BY MIN(s.SaleDate)`;
        const result = await sql.query(query);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/sales-by-hour', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT DATEPART(hour, s.SaleTime) as HourOfDay,
                   SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue,
                   COUNT(DISTINCT s.SaleID) as NumberOfSales
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE s.SaleTime IS NOT NULL
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        query += ` GROUP BY DATEPART(hour, s.SaleTime) ORDER BY HourOfDay`;
        const result = await sql.query(query);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/product-performance', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT p.ProductID, p.ProductName, p.Category,
                   SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue,
                   COUNT(DISTINCT s.SaleID) as TimesSold,
                   SUM(s.Quantity) as TotalUnitsSold
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE 1=1
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        query += ` GROUP BY p.ProductID, p.ProductName, p.Category ORDER BY TotalRevenue DESC`;
        const result = await sql.query(query);
        const allProducts = result.recordset;
        const top10 = allProducts.slice(0, 10);
        const bottom10 = allProducts.slice(-10).reverse();
        res.json({ top10: top10, bottom10: bottom10, allProducts: allProducts });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/sales-by-customer-segment', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT c.CustomerID, c.CustomerName,
                   SUM(s.Quantity * p.UnitPrice - s.Discount) as LifetimeValue,
                   COUNT(DISTINCT s.SaleID) as OrderCount
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE 1=1
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        query += ` GROUP BY c.CustomerID, c.CustomerName`;
        const customerValue = await sql.query(query);
        const customers = customerValue.recordset;
        const segments = { newVsReturning: { 'New Customers (1 order)': 0, 'Returning Customers (2+ orders)': 0 }, highVsLowValue: { 'High Value (>$2000)': 0, 'Mid Value ($500-$2000)': 0, 'Low Value (<$500)': 0 } };
        customers.forEach(c => {
            if (c.OrderCount === 1) segments.newVsReturning['New Customers (1 order)'] += c.LifetimeValue;
            else segments.newVsReturning['Returning Customers (2+ orders)'] += c.LifetimeValue;
            if (c.LifetimeValue > 2000) segments.highVsLowValue['High Value (>$2000)'] += c.LifetimeValue;
            else if (c.LifetimeValue >= 500) segments.highVsLowValue['Mid Value ($500-$2000)'] += c.LifetimeValue;
            else segments.highVsLowValue['Low Value (<$500)'] += c.LifetimeValue;
        });
        const newVsReturningArray = Object.keys(segments.newVsReturning).map(key => ({ segment: key, revenue: segments.newVsReturning[key] }));
        const highVsLowArray = Object.keys(segments.highVsLowValue).map(key => ({ segment: key, revenue: segments.highVsLowValue[key] }));
        res.json({ newVsReturning: newVsReturningArray, highVsLowValue: highVsLowArray, customerDetails: customers });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/inventory-turnover', async (req, res) => {
    try {
        const { startDate, endDate, region, category, channel, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `
            SELECT p.Category, p.ProductID, p.ProductName, p.StockQuantity,
                   SUM(s.Quantity) as UnitsSold,
                   CASE WHEN p.StockQuantity > 0 THEN ROUND(CAST(SUM(s.Quantity) AS FLOAT) / p.StockQuantity, 2) ELSE 0 END as TurnoverRate
            FROM Sales s
            JOIN Customers c ON s.CustomerID = c.CustomerID
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE 1=1
        `;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        if (region && region.length > 0) {
            const regionList = region.split(',').map(r => `'${r}'`).join(',');
            query += ` AND c.Region IN (${regionList})`;
        }
        if (category && category.length > 0) {
            const categoryList = category.split(',').map(c => `'${c}'`).join(',');
            query += ` AND p.Category IN (${categoryList})`;
        }
        if (channel && channel.length > 0) {
            const channelList = channel.split(',').map(ch => `'${ch}'`).join(',');
            query += ` AND s.Channel IN (${channelList})`;
        }
        query += ` GROUP BY p.Category, p.ProductID, p.ProductName, p.StockQuantity ORDER BY TurnoverRate DESC`;
        const result = await sql.query(query);
        const categorySummary = result.recordset.reduce((acc, curr) => {
            if (!acc[curr.Category]) acc[curr.Category] = { totalTurnover: 0, count: 0, totalUnitsSold: 0, totalStock: 0 };
            acc[curr.Category].totalTurnover += curr.TurnoverRate;
            acc[curr.Category].count++;
            acc[curr.Category].totalUnitsSold += curr.UnitsSold;
            acc[curr.Category].totalStock += curr.StockQuantity;
            return acc;
        }, {});
        const categoryAverages = Object.keys(categorySummary).map(category => ({
            category: category,
            avgTurnoverRate: parseFloat((categorySummary[category].totalTurnover / categorySummary[category].count).toFixed(2)),
            totalUnitsSold: categorySummary[category].totalUnitsSold,
            totalStock: categorySummary[category].totalStock
        })).sort((a, b) => b.avgTurnoverRate - a.avgTurnoverRate);
        res.json({ productDetails: result.recordset, categoryAverages: categoryAverages });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== FORECASTING APIs ====================

app.get('/forecast', async (req, res) => {
    try {
        const { startDate, endDate, excludeReturns } = req.query;
        await sql.connect(config);
        let query = `SELECT s.SaleDate, SUM(s.Quantity * p.UnitPrice - s.Discount) as DailyRevenue FROM Sales s JOIN Products p ON s.ProductID = p.ProductID WHERE 1=1`;
        if (startDate && endDate) query += ` AND s.SaleDate BETWEEN '${startDate}' AND '${endDate}'`;
        if (excludeReturns === 'true') query += ` AND s.Discount = 0`;
        query += ` GROUP BY s.SaleDate ORDER BY s.SaleDate`;
        const result = await sql.query(query);
        const salesData = result.recordset;
        if (salesData.length < 7) return res.json({ error: 'Not enough data for forecasting.' });
        const n = salesData.length;
        let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
        for (let i = 0; i < n; i++) {
            const x = i + 1;
            const y = parseFloat(salesData[i].DailyRevenue);
            sumX += x; sumY += y; sumXY += x * y; sumX2 += x * x;
        }
        const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
        const intercept = (sumY - slope * sumX) / n;
        const forecast = [];
        const lastDate = new Date(salesData[salesData.length - 1].SaleDate);
        for (let i = 1; i <= 30; i++) {
            const forecastDate = new Date(lastDate);
            forecastDate.setDate(lastDate.getDate() + i);
            const predictedRevenue = slope * (n + i) + intercept;
            forecast.push({ date: forecastDate.toISOString().split('T')[0], predictedRevenue: Math.max(0, Math.round(predictedRevenue)), lowerBound: Math.max(0, Math.round(predictedRevenue * 0.8)), upperBound: Math.round(predictedRevenue * 1.2) });
        }
        res.json({ historical: salesData, forecast30Days: forecast, metrics: { trend: slope > 0 ? 'Increasing' : slope < 0 ? 'Decreasing' : 'Stable', confidence: 80, nextMonthTotal: forecast.reduce((sum, f) => sum + f.predictedRevenue, 0) } });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/low-stock-alerts', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`SELECT p.ProductID, p.ProductName, p.Category, p.StockQuantity, ISNULL(SUM(s.Quantity), 0) as TotalUnitsSold FROM Products p LEFT JOIN Sales s ON p.ProductID = s.ProductID GROUP BY p.ProductID, p.ProductName, p.Category, p.StockQuantity`);
        const products = result.recordset.map(p => {
            const daysUntilOutOfStock = p.TotalUnitsSold > 0 ? Math.floor(p.StockQuantity / (p.TotalUnitsSold / 90)) : 999;
            let alertLevel = 'none';
            if (daysUntilOutOfStock <= 7) alertLevel = 'critical';
            else if (daysUntilOutOfStock <= 30) alertLevel = 'warning';
            else if (daysUntilOutOfStock <= 60) alertLevel = 'attention';
            return { ...p, daysUntilOutOfStock: daysUntilOutOfStock === 999 ? 'N/A' : daysUntilOutOfStock, alertLevel };
        });
        res.json({ critical: products.filter(p => p.alertLevel === 'critical'), warning: products.filter(p => p.alertLevel === 'warning'), attention: products.filter(p => p.alertLevel === 'attention') });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/what-if-simulation', async (req, res) => {
    try {
        const { priceChangePercent = 10 } = req.query;
        await sql.connect(config);
        const result = await sql.query(`SELECT p.ProductName, p.UnitPrice, SUM(s.Quantity) as TotalUnitsSold, SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue FROM Sales s JOIN Products p ON s.ProductID = p.ProductID GROUP BY p.ProductName, p.UnitPrice`);
        const multiplier = 1 + (parseFloat(priceChangePercent) / 100);
        const products = result.recordset.map(p => ({ productName: p.ProductName, currentPrice: p.UnitPrice, newPrice: Math.round(p.UnitPrice * multiplier), currentRevenue: Math.round(p.TotalRevenue), projectedRevenue: Math.round(p.TotalRevenue * multiplier), impactPercent: Math.round((multiplier - 1) * 100) }));
        const totalCurrent = products.reduce((sum, p) => sum + p.currentRevenue, 0);
        const totalProjected = products.reduce((sum, p) => sum + p.projectedRevenue, 0);
        res.json({ simulationParams: { priceChangePercent: parseFloat(priceChangePercent) }, summary: { totalCurrentRevenue: totalCurrent, totalProjectedRevenue: totalProjected, totalImpactPercent: Math.round(((totalProjected - totalCurrent) / totalCurrent) * 100) }, products });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/seasonal-analysis', async (req, res) => {
    try {
        await sql.connect(config);
        const result = await sql.query(`SELECT DATENAME(month, s.SaleDate) as MonthName, SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue FROM Sales s JOIN Products p ON s.ProductID = p.ProductID GROUP BY MONTH(s.SaleDate), DATENAME(month, s.SaleDate) ORDER BY MONTH(s.SaleDate)`);
        const monthlyData = result.recordset;
        const avgRevenue = monthlyData.reduce((sum, m) => sum + m.TotalRevenue, 0) / monthlyData.length;
        const seasonalFactors = monthlyData.map(m => ({ month: m.MonthName, revenue: m.TotalRevenue, seasonalFactor: (m.TotalRevenue / avgRevenue).toFixed(2), isPeak: m.TotalRevenue > avgRevenue * 1.2, isLow: m.TotalRevenue < avgRevenue * 0.8 }));
        res.json({ seasonalFactors, summary: { peakMonths: seasonalFactors.filter(s => s.isPeak).map(s => s.month), lowMonths: seasonalFactors.filter(s => s.isLow).map(s => s.month) } });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/cities-by-region', async (req, res) => {
    try {
        const { region } = req.query;
        await sql.connect(config);
        const result = await sql.query(`SELECT c.City, SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue FROM Sales s JOIN Customers c ON s.CustomerID = c.CustomerID JOIN Products p ON s.ProductID = p.ProductID WHERE c.Region = '${region}' GROUP BY c.City ORDER BY TotalRevenue DESC`);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/products-by-category', async (req, res) => {
    try {
        const { category } = req.query;
        await sql.connect(config);
        const result = await sql.query(`SELECT p.ProductName, SUM(s.Quantity * p.UnitPrice - s.Discount) as TotalRevenue FROM Sales s JOIN Products p ON s.ProductID = p.ProductID WHERE p.Category = '${category}' GROUP BY p.ProductName ORDER BY TotalRevenue DESC`);
        res.json(result.recordset);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ==================== CORE KPI APIs (YTD, MTD, QTD, Gross vs Net) ====================
app.get('/ytd-sales', async (req, res) => {
    try {
        await sql.connect(config);
        const currentYear = new Date().getFullYear();
        const result = await sql.query(`
            SELECT SUM(s.Quantity * p.UnitPrice - s.Discount) as YTDRevenue
            FROM Sales s
            JOIN Products p ON s.ProductID = p.ProductID
            WHERE YEAR(s.SaleDate) = ${currentYear}
        `);
        res.json({ YTDRevenue: result.recordset[0]?.YTDRevenue || 0 });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/mtd-sales', async (req, res) => {
    try {
        await sql.connect(config);
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth() + 1;
        const result = await sql.query(`SELECT SUM(s.Quantity * p.UnitPrice - s.Discount) as MTDRevenue FROM Sales s JOIN Products p ON s.ProductID = p.ProductID WHERE YEAR(s.SaleDate) = ${currentYear} AND MONTH(s.SaleDate) = ${currentMonth}`);
        res.json({ MTDRevenue: result.recordset[0]?.MTDRevenue || 0 });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/qtd-sales', async (req, res) => {
    try {
        await sql.connect(config);
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth() + 1;
        const quarter = Math.ceil(currentMonth / 3);
        const startMonth = (quarter - 1) * 3 + 1;
        const endMonth = quarter * 3;
        const result = await sql.query(`SELECT SUM(s.Quantity * p.UnitPrice - s.Discount) as QTDRevenue FROM Sales s JOIN Products p ON s.ProductID = p.ProductID WHERE YEAR(s.SaleDate) = ${currentYear} AND MONTH(s.SaleDate) BETWEEN ${startMonth} AND ${endMonth}`);
        res.json({ QTDRevenue: result.recordset[0]?.QTDRevenue || 0 });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/gross-net-revenue', async (req, res) => {
    try {
        await sql.connect(config);
        const grossResult = await sql.query(`SELECT SUM(s.Quantity * p.UnitPrice) as GrossRevenue FROM Sales s JOIN Products p ON s.ProductID = p.ProductID`);
        const netResult = await sql.query(`SELECT SUM(s.Quantity * p.UnitPrice - s.Discount) as NetRevenue FROM Sales s JOIN Products p ON s.ProductID = p.ProductID`);
        const grossRevenue = grossResult.recordset[0]?.GrossRevenue || 0;
        const netRevenue = netResult.recordset[0]?.NetRevenue || 0;
        res.json({ grossRevenue, netRevenue, discountAmount: grossRevenue - netRevenue, discountPercentage: grossRevenue > 0 ? (((grossRevenue - netRevenue) / grossRevenue) * 100).toFixed(2) : 0 });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(3001, () => {
    console.log('Server running on port 3001');
    console.log('');
    console.log('========== ALL APIs AVAILABLE ==========');
    console.log('YTD Sales: http://localhost:3001/ytd-sales');
    console.log('MTD Sales: http://localhost:3001/mtd-sales');
    console.log('QTD Sales: http://localhost:3001/qtd-sales');
    console.log('Gross vs Net: http://localhost:3001/gross-net-revenue');
    console.log('Forecast: http://localhost:3001/forecast');
    console.log('Low Stock Alerts: http://localhost:3001/low-stock-alerts');
    console.log('What-If Simulation: http://localhost:3001/what-if-simulation?priceChangePercent=10');
    console.log('Seasonal Analysis: http://localhost:3001/seasonal-analysis');
    console.log('Search Products: http://localhost:3001/search-products');
    console.log('Cities by Region: http://localhost:3001/cities-by-region');
    console.log('Products by Category: http://localhost:3001/products-by-category');
});