const express = require('express');
const requestIp = require('request-ip');
const geoip = require('geoip-lite');
const UAParser = require('ua-parser-js');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const LOG_FILE = path.join(__dirname, 'logs.json');

app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(requestIp.mw());

// Ensure log file exists
if (!fs.existsSync(LOG_FILE)) {
    fs.writeFileSync(LOG_FILE, JSON.stringify([]));
}

// Function to add log
const addLog = (logData) => {
    const logs = JSON.parse(fs.readFileSync(LOG_FILE));
    logs.unshift(logData); // Add to beginning
    fs.writeFileSync(LOG_FILE, JSON.stringify(logs, null, 2));
};

app.get('/', (req, res) => {
    const ip = req.clientIp;
    const geo = geoip.lookup(ip) || {};
    const parser = new UAParser(req.headers['user-agent']);
    const uaResults = parser.getResult();

    const logData = {
        timestamp: new Date().toISOString(),
        ip: ip,
        country: geo.country || 'Unknown',
        region: geo.region || 'Unknown',
        city: geo.city || 'Unknown',
        device: {
            model: uaResults.device.model || 'Unknown',
            type: uaResults.device.type || 'Desktop',
            vendor: uaResults.device.vendor || 'Unknown'
        },
        os: {
            name: uaResults.os.name || 'Unknown',
            version: uaResults.os.version || ''
        },
        browser: {
            name: uaResults.browser.name || 'Unknown',
            version: uaResults.browser.version || ''
        }
    };

    console.log('New Visitor:', logData);

    // Only log if not a bot (basic filter, optional)
    addLog(logData);

    res.render('index');
});

app.get('/dashboard', (req, res) => {
    const logs = JSON.parse(fs.readFileSync(LOG_FILE));
    res.render('dashboard', { logs });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
