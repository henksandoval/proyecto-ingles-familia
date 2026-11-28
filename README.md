# Inglés en Familia — Puente Español → Inglés

Aplicación web familiar dockerizada y ultraligera (**1 solo contenedor con SQLite en local**, lista para desplegar **gratis 24/7 desde GitHub en Render + Turso**).

## Características
- **Contraseña familiar única** (`FAMILY_PASSWORD`) + **4 perfiles personalizables**.
- **Temario (18 módulos · Fases 0–4):** Atajo Mental, Puente desde el Español, Fórmula LEGO (`+`, `−`, `?`), transformador en vivo con audio, trampas típicas, práctica en familia y retos interactivos.
- **Matriz de Verbos (2.505 verbos):** ordenados por frecuencia de uso (`#1 be` → `#2505`), guía desde el español, audio, autoevaluación inline tapando columnas y práctica configurable (`10 / 25 / 50 / 100 / 200`).
- **Vocabulario y Gramática (556 palabras):** sustantivos, adjetivos, adverbios, preposiciones, conectores, pronombres y expresiones con autoevaluación y práctica configurable.
- **Evaluación Integral (30 / 60 / 100 preguntas):** evalúa los 3 pilares con nota sobre 100, desglose por área, historial y tablero familiar.

---

## 1. Ejecutar en local con Docker (1 solo contenedor, ~60 MB RAM)

```powershell
docker compose up -d --build
```
Abre **http://localhost:3000** (contraseña por defecto: `familia2026`).

Para reiniciar desde cero (borrar progreso local):
```powershell
docker compose down -v
docker compose up -d
```

---

## 2. Publicar GRATIS 24/7 desde GitHub (Render + Turso)

Así puedes **apagar tu PC** y usar la app desde cualquier móvil u ordenador con URL fija HTTPS:

### Paso A — Crear tu base de datos gratuita en Turso (SQLite en la nube)
1. Crea una cuenta gratuita en [turso.tech](https://turso.tech) (puedes entrar con GitHub).
2. Crea una base de datos llamada `ingles-familia`.
3. Copia dos valores del panel de Turso:
   - **`TURSO_DATABASE_URL`** (ej. `libsql://ingles-familia-tuusuario.turso.io`)
   - **`TURSO_AUTH_TOKEN`** (pulsa *Create Token* → sin expiración o largo plazo).

### Paso B — Subir el proyecto a tu GitHub
```powershell
git init
git add .
git commit -m "Ingles en Familia v1"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/proyecto-ingles-familia.git
git push -u origin main
```

### Paso C — Desplegar en Render (capa gratuita)
1. Entra a [render.com](https://render.com) con tu cuenta de GitHub.
2. Pulsa **New → Blueprint** y elige tu repositorio `proyecto-ingles-familia` (Render detectará automáticamente `render.yaml`).
3. Introduce las 3 variables que te pedirá:
   - `FAMILY_PASSWORD` (la contraseña para tu familia)
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
4. Pulsa **Apply** y en ~2 minutos tendrás tu URL fija `https://ingles-en-familia.onrender.com` funcionando 24/7.
