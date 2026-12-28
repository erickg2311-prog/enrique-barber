# Enrique Barber

Aplicación web móvil de reservas para Enrique Barber.

## Configuración local

1. Instala Node.js 20 o superior.
2. Copia `.env.example` a `.env.local`.
3. Completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Ejecuta `npm install` y `npm run dev`.

## Despliegue en Vercel

Importa este repositorio y configura las variables de entorno indicadas arriba. Framework: Vite. Build command: `npm run build`. Output directory: `dist`.

## Requisito de base de datos

La app utiliza las funciones RPC `get_available_slots` y `create_booking`. La función `get_available_slots` debe instalarse desde el archivo `supabase-availability.sql` antes de habilitar reservas.

Nunca agregues claves `service_role` o `secret` al frontend.
