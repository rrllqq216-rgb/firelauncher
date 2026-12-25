const fs = require('fs');
const path = require('path');
const { nativeImage } = require('electron');
const { getSettings } = require('./store');
const { instanceDir } = require('./instances');

const IMAGE_RE = /\.(png|jpe?g)$/i;

function backgroundFile(id) {
  return path.join(getSettings().gameDir, 'backgrounds', `${id}.jpg`);
}

function saveBackground(id, image) {
  if (image.isEmpty()) throw new Error('Не удалось прочитать картинку. Подойдут PNG и JPG');
  const fitted = image.getSize().width > 1920 ? image.resize({ width: 1920, quality: 'best' }) : image;
  fs.mkdirSync(path.dirname(backgroundFile(id)), { recursive: true });
  fs.writeFileSync(backgroundFile(id), fitted.toJPEG(88));
}

function readBackground(id) {
  try {
    return `data:image/jpeg;base64,${fs.readFileSync(backgroundFile(id)).toString('base64')}`;
  } catch {
    return null;
  }
}

function removeBackground(id) {
  fs.rmSync(backgroundFile(id), { force: true });
}

function screenshotPath(id, name) {
  return path.join(instanceDir(id), 'screenshots', path.basename(name));
}

function listScreenshots(id) {
  const dir = path.join(instanceDir(id), 'screenshots');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((n) => IMAGE_RE.test(n))
    .map((name) => ({ name, time: fs.statSync(path.join(dir, name)).mtimeMs }))
    .sort((a, b) => b.time - a.time)
    .slice(0, 24)
    .map(({ name }) => ({ name, image: nativeImage.createFromPath(path.join(dir, name)) }))
    .filter(({ image }) => !image.isEmpty())
    .map(({ name, image }) => ({ name, thumb: `data:image/jpeg;base64,${image.resize({ width: 300 }).toJPEG(75).toString('base64')}` }));
}

function setBackgroundFromFile(id, file) {
  saveBackground(id, nativeImage.createFromPath(file));
}

function setBackgroundFromBuffer(id, buffer) {
  saveBackground(id, nativeImage.createFromBuffer(buffer));
}

module.exports = { backgroundFile, readBackground, removeBackground, screenshotPath, listScreenshots, setBackgroundFromFile, setBackgroundFromBuffer };
