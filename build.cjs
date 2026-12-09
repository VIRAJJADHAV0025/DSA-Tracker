const fs = require('node:fs');
fs.mkdirSync('www', { recursive: true });
for (const f of ['index.html', 'data.json', 'styles.css', 'app.js'])
    fs.copyFileSync(f, 'www/' + f);
