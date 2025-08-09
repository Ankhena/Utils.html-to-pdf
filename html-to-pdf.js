const puppeteer = require('puppeteer');
const express = require('express');
const fs = require('fs');
const path = require('path');
const http = require('http');

// Константы с путями
const FILE_NAME = 'index';
const HTML_PATH = `./${FILE_NAME}.html` ; // Путь к вашему HTML-файлу
const PDF_PATH = `./${FILE_NAME}.pdf`; // Куда сохранять PDF

const CSS_PATH = './styles/styles-for-PDF.css'; // Путь к дополнительному CSS только для PDF
const SERVER_PORT = 3008; // Порт для локального сервера (обычно 3000, но у разработчиков часто бывает занят проектом)

// Размеры PDF в пикселях
// Ширину задаем, а высоту вычисляем пропорционально
const PDF_WIDTH_PX = 1100;
const A4_RATIO = 297 / 210; // Пропорция A4 (высота/ширина)
const PDF_HEIGHT_PX = Math.round(PDF_WIDTH_PX * A4_RATIO);

// Запуск express-сервера
function startServer(staticDir, port) {
  return new Promise((resolve) => {
    const app = express();
    app.use(express.static(staticDir));
    const server = http.createServer(app);
    server.listen(port, () => resolve(server));
  });
}

(async () => {
  // 1. Запускаем сервер
  const server = await startServer(path.resolve(__dirname), SERVER_PORT);

  // 2. Запускаем Puppeteer
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();

  // 3. Устанавливаем ширину viewport
  await page.setViewport({
    width: PDF_WIDTH_PX,
    height: PDF_HEIGHT_PX, // Высота не критична, PDF будет по контенту
  });

  // 4. Открываем страницу по URL
  const htmlFileName = path.basename(HTML_PATH);
  await page.goto(`http://localhost:${SERVER_PORT}/${htmlFileName}`, { waitUntil: 'networkidle0' });

  // 5. Добавляем стили из CSS-файла
  const css = fs.readFileSync(CSS_PATH, 'utf8');
  await page.addStyleTag({ content: css });

  // 6. Сохраняем страницу в PDF с нужной шириной
  await page.pdf({
    path: PDF_PATH,
    width: `${PDF_WIDTH_PX}px`,
    height: `${PDF_HEIGHT_PX}px`,
    printBackground: true,
    margin: { top: '20mm', right: '20mm', bottom: '20mm', left: '20mm' }
    // Высоту не указываем — будет по контенту
  });

  await browser.close();

  // 7. Останавливаем сервер
  await new Promise((resolve, reject) => {
    server.close((err) => {
      if (err) return reject(err);
      console.log('Сервер остановлен.');
      console.log(`PDF успешно сохранён: ${PDF_PATH}`);
      resolve();
    });
  });

  process.exit(0);
})();
