# Un año nuevo, una nueva historia

Página personal hecha con HTML, CSS y JavaScript, compilada con Vite. La carta, las fotos y la música se guardan cifradas (AES-256-GCM, clave derivada con PBKDF2) y se abren en el navegador al escribir la clave.

## Contenido privado

Vive fuera del repositorio, en `../Contenido`:

| Archivo | Uso |
|---|---|
| Un `.docx` o `carta.txt` | La carta, tal cual (si hay un Word, se usa el Word) |
| `clave.txt` | La clave: 12 caracteres o más. No distingue mayúsculas ni tildes |
| `fotos/` | JPG, PNG o WebP. Las que no estén en `descripciones.txt` van al final, por nombre |
| `descripciones.txt` | Opcional. Una línea por foto, `nombre del archivo: texto`. El orden de las líneas es el orden del álbum; sin texto tras los dos puntos, la foto va sin descripción |
| `musica/` | Opcional. Un MP3 o M4A |

Tras cualquier cambio, vuelve a cifrar:

    npm run cifrar

Esto regenera `public/vault`, lo único del contenido que se sube.

## Ver en el equipo

    npm install
    npm run dev

El descifrado requiere `https` o `localhost`; no funciona abriendo la IP del equipo desde el celular.

## Publicar en GitHub Pages

1. En GitHub: *Settings → Pages → Source → GitHub Actions*.
2. Lleva los cambios a la rama `main`. El flujo de `.github/workflows/deploy.yml` compila y publica.

## Límites de la protección

Los archivos cifrados son públicos: cualquiera puede descargarlos e intentar adivinar la clave, así que conviene una frase larga y poco obvia. Cambiar la clave no protege las versiones que ya se subieron. El título, la frase de portada y el cierre no van cifrados.

## Estructura

    index.html            Las cuatro secciones
    scripts/cifrar.mjs    Optimiza y cifra el contenido
    public/vault/         Contenido cifrado (generado)
    src/css/              styles, animations, responsive
    src/js/               main, vault, letter, gallery, thread, navigation, music, motion
