const fs = require('fs');
let code = fs.readFileSync('index.html', 'utf-8');
const script = `
    <script>
      window.onerror = function(message, source, lineno, colno, error) {
        document.body.innerHTML += '<div style="position:fixed;top:0;left:0;right:0;background:red;color:white;padding:20px;z-index:999999;"><h1>Frontend Error</h1><pre>' + message + '\\n' + (error ? error.stack : '') + '</pre></div>';
      };
      window.onunhandledrejection = function(event) {
        document.body.innerHTML += '<div style="position:fixed;bottom:0;left:0;right:0;background:orange;color:black;padding:20px;z-index:999999;"><h1>Unhandled Promise Rejection</h1><pre>' + event.reason + '</pre></div>';
      };
    </script>
`;
code = code.replace('<head>', '<head>' + script);
fs.writeFileSync('index.html', code);
