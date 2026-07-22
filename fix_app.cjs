const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const modalRegex = /<ClearDataModal\s+isOpen=\{isClearModalOpen\}\s+onClose=\{\(\) => setIsClearModalOpen\(false\)\}\s+onConfirm=\{handleClearData\}\s+isClearing=\{isClearing\}\s+\/>/g;
code = code.replace(modalRegex, '');

fs.writeFileSync('src/App.tsx', code);
