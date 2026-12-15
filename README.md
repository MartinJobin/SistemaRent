# RentCar Fleet

Aplicación de gestión de flota con frontend y backend separados. En desarrollo, React nunca se conecta directamente a MySQL, Flespi ni Traccar: todas las solicitudes pasan por la API autenticada de Node.js.

## Arquitectura

```text
Navegador
  └─ frontend React + Vite (puerto 5173)
       └─ HTTP /api mediante proxy local
            └─ backend Node.js + Express (puerto 3001)
                 ├─ autenticación y autorización
                 ├─ validación y lógica de negocio
                 ├─ MySQL
                 ├─ Traccar
                 ├─ Flespi
                 └─ almacenamiento persistente
```

```text
src/
  main.tsx              Punto de entrada de React
  app/                  Composición, navegación y layout principal
  pages/                Pantallas organizadas por módulo funcional
  components/           Componentes visuales reutilizables
  features/auth/        Interfaz y flujo de autenticación
  hooks/                Estado y efectos reutilizables
  services/             Único acceso HTTP desde el navegador
  types/                Contratos compartidos del frontend
  utils/                Formateadores y funciones puras
server/
  index.ts              Entrada del backend local
  app.ts                Composición y seguridad de Express
  auth-api.ts           Autenticación y usuarios
  fleet-api.ts          Inventario, telemetría y reportes
  maintenance-api.ts    Mantenimiento
  blob-store.ts         Persistencia
api/                    Adaptadores serverless para Vercel
public/                 Recursos públicos
```

## Ejecutar en local

1. Ejecutar `npm install`.
2. Copiar `.env.example` como `.env.local` y completar las variables necesarias.
3. Ejecutar `npm run dev`.
4. Abrir `http://localhost:5173`.

Frontend y backend también se pueden iniciar por separado con `npm run dev:web` y `npm run dev:api`.

## Seguridad de configuración

- `DB_*`, `FLESPI_TOKEN`, `TRACCAR_*` y tokens de almacenamiento solo se leen en `server/` o `api/`.
- Ningún secreto debe llevar el prefijo `VITE_`: Vite incorpora esas variables al JavaScript público.
- Las variables `VITE_FIREBASE_*` identifican la aplicación web y son públicas por diseño. La seguridad depende de las reglas de Firebase y de verificar el token en el backend.
- `.env`, `.env.local` y variantes están excluidos de Git; solo `.env.example` se versiona.
- Las rutas de flota y mantenimiento requieren una sesión válida.

## Verificación

```bash
npm run typecheck
npm test
npm run build
```

El despliegue en Vercel conserva los adaptadores de `api/`; localmente se usa el servidor Express independiente.

## Prueba manual de seguridad

Con `npm run dev` activo:

1. Abrir `http://localhost:5173` e iniciar sesión.
2. Confirmar que un administrador puede consultar flota, analítica y modificar mantenimientos.
3. Cambiar un usuario a `viewer` y confirmar que recibe `403` al modificar mantenimiento o abrir analítica.
4. En DevTools > Network, comprobar que `/api/fleet` para un viewer no devuelve `imei`, `sim`, `idFlespi`, `idTraccar` ni `traccarDeviceId`.
5. Cerrar sesión y confirmar que `/api/fleet` responde `401`.

## Despliegue en Vercel

Configurar estas variables para Production y Preview antes de desplegar:

- `AUTH_SECRET`: valor aleatorio de 32 caracteres o más. No reutilizar contraseñas.
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_VIEW`.
- `DB_SSL=true` y `DB_SSL_REJECT_UNAUTHORIZED=true`.
- `DB_SSL_CA` si el proveedor de MySQL entrega una CA privada. Guardar los saltos de línea como `\n`.
- `FLESPI_TOKEN`, `TRACCAR_URL`, `TRACCAR_USER`, `TRACCAR_PASSWORD`.
- `BLOB_READ_WRITE_TOKEN` para usuarios y mantenimiento persistentes.
- `ALLOW_SELF_REGISTRATION=false` recomendado. Si se activa, configurar `MASTER_EMAILS`.
- Las variables públicas `VITE_FIREBASE_*` correspondientes al proyecto Firebase.

Luego ejecutar localmente `npm run verify` y desplegar. Tras el despliegue, probar `/api/auth/me`, autenticación, flota y mantenimiento desde el dominio final.
