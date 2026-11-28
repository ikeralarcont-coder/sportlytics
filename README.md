# Sportlytics

App móvil (Expo + React Native + TS) + servidor proxy (Node 18+, sin dependencias).

## Fuentes de datos
| Qué | Fuente | Clave |
|---|---|---|
| Fútbol (Europa + Latam) y lesiones oficiales | API-Sports (`/fixtures`, `/injuries`) | `API_SPORTS_KEY` |
| Básquet (NBA, EuroLeague, ACB) | API-Sports Basketball | misma clave |
| Tenis ATP | JSON público de ESPN (no oficial) | no |
| Noticias de lesiones/dudas | Google News RSS (titulares + enlace) | no |

Ligas configurables en `server/leagues.mjs`. Verifica los IDs con `/leagues?search=` en API-Sports.

## Ejecutar
```bash
# 1) servidor
API_SPORTS_KEY=tu_clave node server/index.mjs     # http://localhost:8787/health

# 2) app
npm install
EXPO_PUBLIC_API_URL=http://TU_IP_LAN:8787 npx expo start
```

## Notas
- El plan gratuito de API-Sports es limitado (~100 req/día por API): el servidor cachea 5–20 min y pide un solo `/fixtures?date=` por día.
- Equipos/Comparar siguen con datos de ejemplo.
- Para producción, despliega `server/` (Fly.io, Railway, Render) y apunta `EXPO_PUBLIC_API_URL`.
