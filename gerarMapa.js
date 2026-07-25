import fs from 'fs';
import path from 'path';

const outputFile = 'ESTRUTURA_PROJETO.txt';

// 1. O que vamos IGNORAR (pastas pesadas ou irrelevantes)
const ignoredDirs = new Set([
  'node_modules', 'dist', 'build', '.git', '.vscode', '.idea',
  'android', 'ios', 'coverage', 'public', 'assets', 'images', 'icons'
]);

// 2. O que vamos MOSTRAR (foco no código da V2)
const allowedExtensions = new Set([
  '.ts', '.tsx',  // Lógica e Componentes React
  '.js', '.jsx',  // Scripts e Configurações
  '.json',        // Configurações e Firebase
  '.css'          // Estilos Tailwind
]);

function getTree(dir, prefix = '') {
  let output = '';
  let entries;

  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return ''; 
  }

  // Filtra pastas ignoradas e arquivos irrelevantes
  const filtered = entries.filter(entry => {
    if (entry.isDirectory()) {
      return !ignoredDirs.has(entry.name);
    }
    const ext = path.extname(entry.name).toLowerCase();
    // Ignora o próprio script e arquivos de trava (lock)
    return allowedExtensions.has(ext) && !entry.name.includes('gerarMapa') && entry.name !== 'package-lock.json';
  });

  // Ordena: Pastas primeiro, depois arquivos
  filtered.sort((a, b) => {
    if (a.isDirectory() && !b.isDirectory()) return -1;
    if (!a.isDirectory() && b.isDirectory()) return 1;
    return a.name.localeCompare(b.name);
  });

  filtered.forEach((entry, index) => {
    const isLast = index === filtered.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    const childPrefix = prefix + (isLast ? '    ' : '│   ');

    output += `${prefix}${connector}${entry.name}\n`;

    if (entry.isDirectory()) {
      output += getTree(path.join(dir, entry.name), childPrefix);
    }
  });

  return output;
}

console.log('🔍 Luna está gerando o Mapa da Estrutura (FocoFinance V2)...');
try {
  const header = `================================================\n` +
                 `MAPA DA ESTRUTURA - PROJETO FOCOFINANCE\n` +
                 `Gerado em: ${new Date().toLocaleString('pt-BR')}\n` +
                 `================================================\n\n`;
  
  const map = getTree('.');
  fs.writeFileSync(outputFile, header + map);
  console.log('✅ MAPA ATUALIZADO COM SUCESSO!');
  console.log(`📂 Verifique o arquivo: ${outputFile}`);
} catch (error) {
  console.error('❌ Erro:', error);
}