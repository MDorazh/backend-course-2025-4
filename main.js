const http = require('http');
const fs = require('fs');
const { Command } = require('commander');
const { XMLBuilder } = require('fast-xml-parser');

const program = new Command();

// CLI аргументи
program
  .requiredOption('-i, --input <path>', 'Input file path')
  .requiredOption('-h, --host <host>', 'Server host')
  .requiredOption('-p, --port <port>', 'Server port');

program.parse(process.argv);

const options = program.opts();

// Перевірка файлу
if (!fs.existsSync(options.input)) {
  console.error('Cannot find input file');
  process.exit(1);
}

// HTTP сервер
const server = http.createServer((req, res) => {

  fs.readFile(options.input, 'utf8', (err, data) => {
    if (err) {
      res.statusCode = 500;
      res.end('Error reading file');
      return;
    }

    let jsonData;
    try {
      jsonData = JSON.parse(data);
    } catch {
      res.statusCode = 500;
      res.end('Invalid JSON');
      return;
    }

    const url = new URL(req.url, `http://${options.host}:${options.port}`);
    const survivedFilter = url.searchParams.get('survived');
    const ageParam = url.searchParams.get('age');

    let result = jsonData;

    // 🔍 Фільтрація
    if (survivedFilter === 'true') {
      result = result.filter(p => p.Survived == 1);
    }

    // 📦 Формування XML
    const passengers = result.map(p => {
      let obj = {
        name: p.Name,
        ticket: p.Ticket
      };

      if (ageParam === 'true') {
        obj.age = p.Age;
      }

      return obj;
    });

    const xmlObj = {
      passengers: {
        passenger: passengers
      }
    };

    const builder = new XMLBuilder();
    const xml = builder.build(xmlObj);

    // 📤 Відповідь
    res.writeHead(200, { 'Content-Type': 'application/xml' });
    res.end(xml);
  });

});

// запуск сервера
server.listen(options.port, options.host, () => {
  console.log(`Server running at http://${options.host}:${options.port}`);
});