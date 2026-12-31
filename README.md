# Maule Agrícola 🌱

Plataforma web de inteligencia de precios agrícolas que consume datos oficiales de ODEPA (Macroferia de Talca) y los expone con un modelo freemium: acceso público a los últimos 7 días de precios, y suscripción premium para historial completo y alertas.

> **Demo en vivo:** `<!-- PENDIENTE: URL de Vercel -->`  
> **Documentación API (Swagger):** `<!-- PENDIENTE: URL de Render + /docs -->`

## Capturas

<!-- PENDIENTE: 3 capturas después del despliegue -->
| Vista principal | Gráfico histórico | Swagger / ETL |
| :---: | :---: | :---: |
| `<!-- captura-app.png -->` | `<!-- captura-grafico.png -->` | `<!-- captura-swagger.png -->` |

## ✨ Características

- **Búsqueda predictiva** con autocompletado (debounce 300ms) sobre más de 11.000 registros.
- **Modelo Freemium**: anónimo ve 7 días; usuario premium ve el historial completo con gráficos interactivos.
- **Autenticación JWT** con control de acceso por roles (free, premium, admin).
- **ETL automatizado** con GitHub Actions: extrae la API de ODEPA, limpia datos y hace upsert masivo en PostgreSQL.
- **Seguridad aplicada**: rate limiting, validación de contraseñas, headers de seguridad, CORS restrictivo, manejo global de excepciones.
- **Diseño responsive** con Tailwind CSS (Mobile-First) y notificaciones con `react-hot-toast`.

## 🛠️ Stack

| Capa | Tecnología |
| :--- | :--- |
| Backend | Python 3.12+, FastAPI, SQLAlchemy (async), Alembic, Pydantic v2 |
| Base de datos | PostgreSQL (Neon serverless) |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Zustand, Axios |
| Seguridad | JWT (`python-jose`), bcrypt (`passlib`), `slowapi` (rate limiting) |
| Datos | ODEPA DataStore API (CKAN), `httpx`, upsert masivo con `ON CONFLICT` |
| DevOps | GitHub Actions (cron diario), Render, Vercel, Neon |
| Testing | `pytest`, `pytest-asyncio`, `vitest` |

## 🏗️ Arquitectura

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────┐
│   Cliente   │────▶│   FastAPI API    │────▶│  PostgreSQL │
│  (React)    │     │   (FastAPI)      │     │   (Neon)    │
└─────────────┘     └────────┬─────────┘     └─────────────┘
                             │
                    ┌────────▼────────┐
                    │   ETL Cron      │
                    │ (GitHub Actions)│
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │   ODEPA API     │
                    │  (DataStore)    │
                    └─────────────────┘
```

**Flujo de datos:**
1. **ETL diario** (GitHub Actions, 06:00 UTC): consulta la API de ODEPA filtrando Región del Maule + Macroferia Talca, limpia/normaliza y hace *bulk upsert* en `precios_mercado`.
2. **Frontend** consulta `/precios/buscar?q=` (autocompletado 300ms) y `/precios/hoy` (última fecha disponible).
3. **Usuarios Free** ven resultados limitados a 7 días desde la fecha máxima.
4. **Usuarios Premium** acceden a `/precios/historico/{producto}` para gráfico completo (Recharts).
5. **Autenticación**: JWT en cookies HttpOnly (access token 30 min, refresh 7 días), roles en payload.

## 🔐 Seguridad implementada

| Medida | Implementación |
| :--- | :--- |
| **Rate limiting** | `slowapi`: 5 req/min login, 3 req/min register |
| **Validación contraseñas** | Pydantic validator: 10+ chars, mayúscula, minúscula, número, especial |
| **Hashing** | bcrypt via `passlib` (cost factor default) |
| **JWT** | HS256, access 30 min, refresh 7 días, payload: `sub` (email), `rol` |
| **Headers** | CSP, HSTS (prod), X-Frame-Options, X-Content-Type-Options, Referrer-Policy |
| **CORS** | Orígenes explícitos vía `CORS_ORIGINS`, credentials=True |
| **Excepciones** | Handler global: 500 genérico en cliente, log completo en servidor |
| **Swagger** | Deshabilitado en producción (`ENVIRONMENT=production`) |

## 🚀 Despliegue

### Variables de entorno requeridas

| Variable | Descripción | Ejemplo |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL async (Neon) | `postgresql+asyncpg://user:pass@host/db` |
| `SECRET_KEY` | Firma JWT | `openssl rand -hex 32` |
| `ENVIRONMENT` | `development` \| `production` | `production` |
| `CORS_ORIGINS` | Orígenes permitidos (coma) | `https://mauleagricola.cl,https://www.mauleagricola.cl` |

### Backend (Render)
```bash
# Build
pip install -r backend/requirements.txt
alembic upgrade head

# Run
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Frontend (Vercel)
```bash
cd frontend
npm install
npm run build
# Vercel detecta Vite automáticamente
```

### ETL (GitHub Actions)
```yaml
# .github/workflows/etl-daily.yml
on:
  schedule:
    - cron: '0 6 * * *'  # 06:00 UTC diario
jobs:
  etl:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: '3.12' }
      - run: pip install -r backend/requirements.txt
      - run: python -m backend.scripts.ingest_odepa
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
          SECRET_KEY: ${{ secrets.SECRET_KEY }}
```

## 🧪 Testing

```bash
# Backend
cd backend
pytest -v

# Frontend
cd frontend
npm run test
```

## 📂 Estructura del proyecto

```
Maule-Agricola/
├── backend/
│   ├── app/
│   │   ├── api/           # Routers (auth, precios)
│   │   ├── core/          # Config, security, DB, limiter, headers
│   │   ├── models/        # SQLAlchemy models
│   │   ├── schemas/       # Pydantic v2
│   │   └── main.py        # FastAPI app
│   ├── alembic/           # Migraciones
│   ├── scripts/           # ETL (ingest_odepa.py)
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/    # Header, Buscador, TarjetaPrecio, HistorialPremium, AuthModal, TarjetaSkeleton
│   │   ├── services/      # Axios instance + interceptores
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── .gitignore
├── .gitignore
└── README.md
```

## 📋 Roadmap

- [ ] Tests E2E con Playwright
- [ ] Panel de admin (gestión usuarios, métricas ETL)
- [ ] Alertas de precio por email/Telegram
- [ ] API pública con claves y cuotas
- [ ] Integración con más mercados ODEPA
- [ ] Dashboard analytics (precios medios, volatilidad)

## 🤝 Contribuir

1. Fork → feature branch → PR
2. `pre-commit` hooks (ruff, mypy, eslint)
3. Tests pasando + cobertura > 80%

## 📄 Licencia

MIT License - ver `LICENSE` para detalles.

---

*Desarrollado con ❤️ para el sector agrícola del Maule*