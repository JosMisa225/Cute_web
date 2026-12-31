// Lee la carpeta privada Contenido, optimiza las fotos y lo guarda todo cifrado
// en public/vault. Uso: npm run cifrar            (usa ../Contenido)
//                       npm run cifrar -- <ruta>  (usa otra carpeta)
import { readFile, readdir, writeFile, rm, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomBytes, webcrypto } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { unzipSync, strFromU8 } from 'fflate';
import { ITERATIONS, normalizePassphrase } from '../src/js/passphrase.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.resolve(process.argv[2] ?? path.join(root, '..', 'Contenido'));
const output = path.join(root, 'public', 'vault');
const MIN_LENGTH = 12;

function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

async function readText(name) {
  const file = path.join(source, name);
  return existsSync(file) ? (await readFile(file, 'utf8')).replace(/^\uFEFF/, '') : '';
}

async function listFiles(folder, pattern) {
  const dir = path.join(source, folder);
  if (!existsSync(dir)) return [];
  return (await readdir(dir))
    .filter((name) => pattern.test(name))
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
}

const decodeXml = (text) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

function docxParagraphs(buffer) {
  const xml = strFromU8(unzipSync(new Uint8Array(buffer))['word/document.xml']);
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map(([paragraph]) =>
    [...paragraph.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:(br|cr|tab)\b[^>]*\/>/g)]
      .map(([, text, control]) => (control ? (control === 'tab' ? '\t' : '\n') : decodeXml(text)))
      .join(''),
  );
}

// El texto se conserva literalmente: solo se separa en párrafos.
async function readLetter() {
  const documents = (await readdir(source)).filter((n) => /\.docx$/i.test(n) && !n.startsWith('~$'));
  if (documents.length > 1) fail(`Hay más de un Word en ${source}. Deja solo el de la carta.`);
  const paragraphs = documents.length
    ? docxParagraphs(await readFile(path.join(source, documents[0])))
    : (await readText('carta.txt')).split(/\r?\n/);
  const written = paragraphs.filter((p) => p.trim());
  if (!written.length) fail(`No encontré la carta en ${source}.`);
  return written;
}

if (!existsSync(source)) fail(`No existe la carpeta ${source}.`);
const passphrase = normalizePassphrase(await readText('clave.txt'));
if (passphrase.length < MIN_LENGTH) {
  fail(`Escribe la clave en ${path.join(source, 'clave.txt')}.\nDebe tener al menos ${MIN_LENGTH} caracteres; lo mejor son cuatro o más palabras.`);
}

const salt = randomBytes(16);
const material = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
const key = await webcrypto.subtle.deriveKey(
  { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
  material,
  { name: 'AES-GCM', length: 256 },
  false,
  ['encrypt'],
);

const sealed = new Map();
async function seal(bytes) {
  const iv = randomBytes(12);
  const cipher = await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes);
  const name = `${randomBytes(8).toString('hex')}.bin`;
  sealed.set(name, Buffer.concat([iv, Buffer.from(cipher)]));
  return name;
}

const letter = await readLetter();

const PHOTO = /\.(jpe?g|png|webp|avif|tiff?|heic|heif)$/i;
const photoId = (name) => name.replace(PHOTO, '').normalize('NFC').trim().toLowerCase();

// descripciones.txt define el texto y también el orden de las fotos.
const captions = new Map(
  (await readText('descripciones.txt'))
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*([^:]+?)\s*:\s*(.*?)\s*$/))
    .filter(Boolean)
    .map(([, name, text]) => [photoId(name), text]),
);

const order = [...captions.keys()];
const position = (name) => (order.includes(photoId(name)) ? order.indexOf(photoId(name)) : order.length);
const files = (await listFiles('fotos', PHOTO)).sort((a, b) => position(a) - position(b));

const photos = [];
for (const name of files) {
  try {
    // rotate() aplica la orientación; al convertir se eliminan GPS y demás metadatos.
    const image = sharp(path.join(source, 'fotos', name)).rotate();
    const resize = (size, quality) =>
      image
        .clone()
        .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
        .webp({ quality })
        .toBuffer({ resolveWithObject: true });
    const small = await resize(1000, 78);
    const large = await resize(2000, 84);
    const id = photoId(name);
    photos.push({
      small: await seal(small.data),
      large: await seal(large.data),
      width: small.info.width,
      height: small.info.height,
      caption: captions.get(id) ?? '',
    });
    captions.delete(id);
  } catch (error) {
    fail(`No pude leer la foto ${name}. Si es HEIC (iPhone), expórtala como JPG.\n${error.message}`);
  }
}
for (const id of captions.keys()) console.warn(`Aviso: la descripción «${id}» no coincide con ninguna foto.`);

const [song] = await listFiles('musica', /\.(mp3|m4a)$/i);
const music = song
  ? {
      file: await seal(await readFile(path.join(source, 'musica', song))),
      type: /\.mp3$/i.test(song) ? 'audio/mpeg' : 'audio/mp4',
    }
  : null;

const manifest = await seal(new TextEncoder().encode(JSON.stringify({ letter, photos, music })));

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const [name, data] of sealed) await writeFile(path.join(output, name), data);
await writeFile(path.join(output, 'index.json'), JSON.stringify({ salt: salt.toString('base64'), iterations: ITERATIONS, manifest }));

const megabytes = [...sealed.values()].reduce((sum, data) => sum + data.length, 0) / 1e6;
console.log(`Listo: carta de ${letter.length} párrafos, ${photos.length} fotos, ${music ? 'con' : 'sin'} música (${megabytes.toFixed(1)} MB cifrados).`);
