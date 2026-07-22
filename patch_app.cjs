const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');
// remove the first `import React, { Component, ErrorInfo, ReactNode } from "react";`
code = code.replace(/import React, { Component, ErrorInfo, ReactNode } from "react";/, 'import { Component, ErrorInfo, ReactNode } from "react";');
fs.writeFileSync('src/App.tsx', code);
