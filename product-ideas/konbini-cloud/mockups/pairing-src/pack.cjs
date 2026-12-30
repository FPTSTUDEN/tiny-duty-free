// joins crowd.html and sim.js into the one page people open: ../pairing-next.html
const fs = require('fs'), d = __dirname + '/', read = (f) => fs.readFileSync(d + f, 'utf8').replace(/\r\n/g, '\n');
const sim = read('sim.js').split('if (typeof module')[0], tag = '<script src="sim.js"></script>\n<script>\n', page = read('crowd.html');
if (page.split(tag).length !== 2) throw Error('the sim.js script tag has moved');
fs.writeFileSync(d + '../pairing-next.html', page.replace(tag, () => '<script>\n' + sim).replaceAll('../../fonts/', '../fonts/').replace('comes from ORDERS in sim.js', 'comes from ORDERS'));
