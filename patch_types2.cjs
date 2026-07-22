const fs = require('fs');
let code = fs.readFileSync('src/types.ts', 'utf-8');
code = code.replace(/\\n/g, '\n');
fs.writeFileSync('src/types.ts', code);
