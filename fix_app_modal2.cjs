const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');
const idx = code.indexOf('function ClearDataModal');
if (idx !== -1) {
  code = code.substring(0, idx);
  fs.writeFileSync('src/App.tsx', code);
}
