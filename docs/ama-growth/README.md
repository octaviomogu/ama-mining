# AMA Corporate & Growth v0.9.8

## Qué cambia
- Portada pública en español y portada en inglés en /en; las páginas técnicas detalladas siguen en español.
- Servicios: constitución, remates, estudios, protección, peritajes, planos, SHP, due diligence e intermediación.
- Páginas de descubrimiento para herramientas, módulos tecnológicos y tres guías originales.
- Páginas públicas explícitamente indexables, canonical propio, sitemap con 27 direcciones.
- El resto del sitio hereda noindex por defecto. Las protecciones de sesión y RLS existentes no se cambian. Noindex no es una medida de seguridad.
- Contacto: correo y WhatsApp institucionales ya publicados, más acceso al flujo de solicitudes autenticado de AMA. No hay formulario que simule un envío.
- No se instala ningún paquete, no se añade rastreador, no se aplica ninguna migración.

## QA en localhost
1. Detener el servidor antes del instalador. Ejecutarlo desde la raíz en la rama de AMA Experience (no main).
2. Después de pasar las pruebas, npm run dev. Revisar escritorio y móvil en http://localhost:3000/.
3. Probar /en, /servicios/constitucion-minera, /servicios/remates-mineros, /servicios/estudios-mineros, /servicios/proteccion-activo-minero, /herramientas, /tecnologia, /insights.
4. Probar los enlaces de las herramientas, ingresar a /ama y confirmar AMA Dark/Light; verificar autenticación y envío/recepción de una solicitud de prueba. Comprobar que correo abre un borrador y que WhatsApp apunta al número institucional.
5. /servicios/no-existe debe retornar 404. Confirmar que los robots meta de las páginas privadas son noindex y las páginas públicas index.
6. Verificar /sitemap.xml y /robots.txt. Canonical debe usar el dominio de producción, no localhost.
7. Antes de publicar ejecutar npm run build (usa la preparación de Cesium existente). Validar la aplicación compilada, no solo dev.
8. Revisar que los textos y las fotografías sean correctos, los canales correspondan a los vigentes y todos los servicios se puedan atender. Los módulos experimentales/feature flags permanecen sujetos a QA de lanzamiento.

## Search Console (después de aprobar y desplegar)
- https://search.google.com/search-console
- Crear o seleccionar propiedad de dominio amamining.com y verificar mediante el método DNS que indique Google. No enviar credenciales en el chat.
- Confirmar cuál hostname tiene redirección permanente (www o sin www). Se conserva el www configurado en el repositorio. Si el canónico real es sin www, actualizar SITE y metadataBase antes de publicar.
- En Sitemaps enviar la URL https://www.amamining.com/sitemap.xml si el hostname www es el definitivo.
- Inspeccionar portada, /servicios/constitucion-minera, /servicios/remates-mineros, /ama y comprobar indexabilidad. Solicitar indexación de páginas prioritarias.
- Revisar impresiones, clics, CTR y posición por consulta y página. Medir semanalmente. No hay garantía de indexación ni de primera posición. No se ha verificado volumen de búsqueda.

## Growth: medición de embudo sin recopilar datos adicionales
- Descubrimiento: impresiones y clics orgánicos mediante Search Console.
- Conversión: registros y solicitudes existentes mediante AMA_Growth_ReadOnly.sql (ejecución manual en SQL Editor; nunca PowerShell).
- Resultados: revisar solicitudes atendidas y ventas reales en la gestión comercial. Los registros incluyen cuentas de prueba y no prueban atribución a una búsqueda concreta.
- Visitas totales por canal y atribución automática siguen pendientes: decidir proveedor/configuración y avisos de privacidad antes de añadir rastreadores. No se implantó seguimiento oculto.
- No colocar UUID, datos del proyecto, coordenadas ni identificación de clientes en URLs de marketing.

## Seguridad
No se cambian AMA Core, geodesia, planos, catastro, Terrain Ultra, proxy, reglas RLS ni permisos de Supabase. Este instalador no crea commits, tags o despliegues. El archivo SQL es solo consulta opcional.
Verificar la seguridad de Servicios y las regresiones pendientes, además de los hallazgos anteriores del audit de dependencias, antes de declarar versión comercial.
