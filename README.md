# Inglés en Familia — Puente Español → Inglés

Aplicación web personal dockerizada con **SQL Server 2022**, diseñada para estudiar inglés en familia (4 perfiles) usando el español como puente mental, con audio de pronunciación integrado y retos interactivos en los **18 módulos (Fases 0 a 4)**.

## Características
- **Contraseña familiar única** (`FAMILY_PASSWORD` en `.env`, por defecto `familia2026`).
- **4 perfiles personalizables** (nombre, avatar y color) guardados en SQL Server.
- **Temario completo (Fases 0 a 4 — 18 módulos):** El Puente desde el Español, La Diferencia Clave, Frases de Alta Frecuencia con audio (`1.0x` y `lento`), Práctica en Familia y Retos interactivos (opción múltiple, constructor de frases y listening).
- **Progreso, XP, rachas y tablero familiar** persistidos en SQL Server (`mcr.microsoft.com/mssql/server:2022-latest`, reutilizando tu imagen local) con volumen Docker (`sqldata`).
- **Un solo puerto (`3000`)** para publicar fácilmente a toda la familia con `ngrok`.

## Puesta en marcha con Docker

1. (Opcional) Edita el archivo `.env` para cambiar `FAMILY_PASSWORD` si quieres otra contraseña familiar.
2. Levanta SQL Server y la aplicación:
   ```powershell
   docker compose up -d --build
   ```
3. Abre en tu navegador:
   ```text
   http://localhost:3000
   ```

## Publicar para los 4 con ngrok

Con la aplicación corriendo en Docker en el puerto `3000`, ejecuta en una terminal:

```powershell
ngrok http 3000
```

Comparte la URL `https://xxxx.ngrok-free.app` que te muestre `ngrok` junto con la contraseña familiar (`FAMILY_PASSWORD`) y cada miembro elige su perfil desde su móvil, tablet u ordenador.

## Comandos útiles

```powershell
# Ver logs de la app y SQL Server
docker compose logs -f

# Detener (mantiene los datos guardados en SQL Server)
docker compose down

# Reiniciar tras editar algún módulo
docker compose up -d --build
```
