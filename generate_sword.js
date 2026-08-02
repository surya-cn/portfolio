const fs = require('fs');

const size = 24;
const grid = Array(size).fill(null).map(() => Array(size).fill('.'));

// Color map
const colors = {
  '#': '#000000',
  '+': '#ffffff',
  '@': '#cccccc',
  '=': '#d4af37', // Gold
  '%': '#8b4513', // Brown
  '*': '#ff0000'  // Ruby red
};

// Mirror function
const set = (x, y, char, mirrorCol = true) => {
  grid[y][x] = char;
  if (mirrorCol) {
    if (char === '+') char = '@';
    else if (char === '@') char = '+';
    grid[x][y] = char;
  }
};

// Center diagonal blade
for (let i = 2; i <= 10; i++) set(i, i, '+');
// Center diagonal hilt
for (let i = 13; i <= 18; i++) set(i, i, '%');
// Pommel
set(19, 19, '*');
set(20, 20, '*');

// Upper edge blade (+)
for (let i = 3; i <= 10; i++) set(i, i - 1, '+');
// Upper edge hilt (%)
for (let i = 14; i <= 18; i++) set(i, i - 1, '%');
// Upper edge pommel (*)
set(20, 19, '*');
set(21, 20, '*');

// Crossguard
set(11, 11, '=');
set(12, 12, '=');
set(13, 11, '=');
set(14, 11, '=');
set(15, 11, '=');
set(13, 12, '=');
set(14, 12, '=');
set(15, 12, '=');
set(12, 11, '=');

// Blade outline
for (let i = 2; i <= 10; i++) set(i, i - 2, '#');
set(1, 2, '#');
set(1, 1, '#');
set(2, 1, '#');

// Hilt outline
for (let i = 14; i <= 18; i++) set(i, i - 2, '#');

// Pommel outline
set(21, 19, '#');
set(22, 20, '#');
set(22, 21, '#');
set(21, 22, '#');
set(20, 21, '#');
set(19, 21, '#');

// Crossguard outline
set(12, 10, '#');
set(13, 10, '#');
set(14, 10, '#');
set(15, 10, '#');
set(16, 11, '#');
set(16, 12, '#');
set(16, 13, '#'); // This will mirror to 13, 16
set(15, 13, '#'); // This will mirror to 13, 15
set(14, 13, '#'); // This will mirror to 13, 14, Wait, (14,13) is Hilt %! 

// Let's refine the right crossguard outline:
set(12, 10, '#');
set(13, 10, '#');
set(14, 10, '#');
set(15, 10, '#');
set(16, 10, '#');
set(16, 11, '#');
set(16, 12, '#');
set(15, 13, '#');
// We need to connect (15,13) to the hilt outline at (14,12) -> wait, hilt outline starts at (14,12)?
// Hilt is 13,12 to 18,17. So hilt outline is 14,12 to 19,17.
set(14, 12, '#');

// Generate SVG string
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="32" height="32">\n`;
for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const char = grid[y][x];
    if (char !== '.') {
      svg += `  <rect x="${x}" y="${y}" width="1" height="1" fill="${colors[char]}" />\n`;
    }
  }
}
svg += `</svg>`;

fs.writeFileSync('public/cursor-sword.svg', svg);
console.log('SVG generated at public/cursor-sword.svg');
