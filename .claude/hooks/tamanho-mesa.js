/* Hook PostToolUse (Edit|Write): avisa quando o mesa.html chega perto do limite de compartilhamento do claude.ai.
   Histórico: 1,45 MB deu erro "grande ou complexa demais para ser revisada"; 707 KB e 773 KB passaram. */
const fs = require('fs');
const LIMITE = +process.env.MESA_LIMITE_AVISO || 900000;
let txt = ''; process.stdin.on('data', c => txt += c); process.stdin.on('end', () => {
  let f = ''; try { const j = JSON.parse(txt); f = (j.tool_input && j.tool_input.file_path) || (j.tool_response && j.tool_response.filePath) || ''; } catch { return; }
  if (!/[\\/]MESA DE RPG[\\/]mesa\.html$/i.test(f)) return;
  let n; try { n = fs.statSync(f).size; } catch { return; }
  if (n <= LIMITE) return;
  const kb = Math.round(n / 1000), msg = `Aviso: o mesa.html está com ${kb} KB, perto do limite de compartilhamento do claude.ai (1,45 MB deu erro; 773 KB passa). Antes de publicar, mover dados ou módulos para arquivos .js separados, como dados-*.js e mesa-*.js.`;
  process.stdout.write(JSON.stringify({systemMessage: msg, hookSpecificOutput: {hookEventName: 'PostToolUse', additionalContext: msg}}));
});
