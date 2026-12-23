// Branche d'essai : glisse le pilote dans la page embarquée (assets/web/index.html, jamais versionnée)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), F = process.argv[2] || path.resolve(HERE, '../assets/web/index.html');
const js = fs.readFileSync(path.join(HERE, 'pilote.js'), 'utf8'), html = fs.readFileSync(F, 'utf8');
if (!html.includes('<head>')) throw new Error('page inattendue');
fs.writeFileSync(F, html.replace('<head>', () => `<head>\n<script>\n${js}\n</script>`));
console.log('pilote posé dans', F);
