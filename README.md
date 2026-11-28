# Ponle by Carlitti

Aplicación estática de selección musical con búsqueda en Spotify, autorización PKCE y creación de playlists privadas. Sin dependencias de compilación.

## Ejecutar

Desde `dist`, ejecutar `python3 -m http.server 4322 --bind 127.0.0.1`. Para probar OAuth local, registrar exactamente `http://127.0.0.1:4322/` como Redirect URI en la app de Spotify. Para la publicación pública, usar `https://carlitti-ponle.pages.dev/`. La vista anterior permanece en `https://carlitti-mixtape.sororidad-tesis.chatgpt.site/`.

El Client ID es público. No añadir un Client Secret. Puede cambiarse en «Configurar conexión». El propietario necesita Premium; las cuentas de prueba deben estar autorizadas en Spotify Developers. Spotify puede limitar o rechazar acceso en modo desarrollo.

## Comportamiento

- Demo: catálogo local limitado, disponible solo para algunos estilos, identificados como tales; no se pueden guardar como si fueran resultados de Spotify.
- Conexión: solo permiso `playlist-modify-private`. Tokens en sessionStorage; PKCE con state aleatorio, comprobación de state y vencimiento de diez minutos.
- Selección: búsquedas por estilo específico, combinadas con artistas opcionales; filtro de época, límite adaptable de canciones por artista y eliminación de duplicados. Sin análisis de audio ni llamadas al endpoint de recomendaciones.
- Spotify: `/search`, `POST /me/playlists` y `POST /playlists/{id}/items`, con máximo 50 canciones. Sin reproducción de audio.
- Guardado: requiere pulsar Guardar. Evita envíos concurrentes y reintentos automáticos de escrituras. Si falla una escritura, se pide revisar Spotify antes de volver a crear; si se obtuvo la URL de la playlist, se ofrece el enlace aunque falle añadir canciones.
- Cerrar conexión borra los tokens de la pestaña. Revocar permisos requiere eliminar la app desde Spotify.

## Verificación

`node --test tests/*.test.mjs` comprueba selección, filtros, integridad al reordenar, protección state y enlaces externos. La conexión y escritura reales requieren autorización del usuario en Spotify y deben verificarse con una playlist de prueba.

Las fuentes usan Google Fonts; hay fuentes de sistema de respaldo. Las portadas reales de canciones se sirven desde Spotify. El diseño de la carátula de Ponle es ilustrativo y no se sube a Spotify.

## Estilos para fiestas

Veinte estilos agrupados en Para bailar, Pop y guitarras, y Electrónica y más. Incluye salsa, bachata, merengue, reguetón, cumbia, cumbia chilena, vallenato y urbano latino. Las búsquedas combinan el estilo y los artistas cuando se especifican ambos; no se eliminan filtros automáticamente si hay pocos resultados. La clasificación depende del catálogo de Spotify y no constituye un análisis musical de cada pista.

### Búsqueda por artistas guía
La prueba real mostró que el filtro genre de Spotify devolvía resultados escasos o inadecuados para salsa. Cada estilo ahora utiliza seis artistas representativos como guía. Los artistas del usuario tienen prioridad, pueden cruzar estilos y se combinan con la guía, hasta seis artistas guía por estilo. Se omiten pistas de menos de un minuto. La búsqueda comienza con hasta doce peticiones; si faltan canciones únicas o no se alcanza el reparto solicitado, amplía los artistas guía y consulta páginas adicionales, con un máximo de 36 peticiones y seis páginas por artista. No se garantiza la pertenencia estricta de cada pista al género.

## Mezclas y reemplazos

Hasta tres estilos y un principal configurable entre 40 % y 80 %. El resto se reparte por igual. La interfaz muestra el reparto real; si faltan candidatos en un estilo, completa con los otros seleccionados. La primera pasada reparte seis búsquedas de artista entre los estilos y consulta hasta dos páginas. Si no alcanza la cantidad o el reparto solicitado, busca entre los demás artistas guía del mismo estilo y pagina más resultados. Respeta los filtros de época y contenido explícito, elimina duplicados y se detiene en 36 peticiones como máximo. Un resultado incompleto describe el alcance de esta búsqueda, sin afirmar que Spotify no tenga más canciones.

«Otra» usa candidatos ya cargados del mismo estilo, conserva la posición y evita canciones descartadas. No modifica playlists que ya se guardaron. La selección evita IDs e ISRC duplicados y detecta títulos con sufijos de remasterización o edición; las versiones en vivo y remixes siguen siendo diferentes. La deduplicación por título es una heurística, no un reconocimiento de audio.

## Repositorio y actualizaciones

Repositorio privado: https://github.com/carlitti/ponle

Editar los archivos de `dist`, ejecutar las pruebas y comprobar el flujo de la app antes de subir cambios. Cloudflare Pages está conectado a este repositorio: cada cambio en `main` inicia una nueva publicación de la web pública.

No se incluye la configuración privada del alojamiento ni datos de sesiones. El Client ID de Spotify es público y no equivale al Client Secret.

## Requisitos de acceso

El aviso anterior a la conexión distingue la demo sin cuenta del uso real: la cuenta propietaria de la app de Spotify Developers necesita Spotify Premium activo y cada cuenta de prueba debe estar autorizada. Tener Premium por sí solo no habilita a una cuenta no autorizada. Fuente: https://developer.spotify.com/documentation/web-api/concepts/quota-modes

## Publicación en Cloudflare Pages

Seleccionar el repositorio privado `carlitti/ponle`, rama `main`, sin framework, sin comando de compilación y con `dist` como directorio de salida. La URL final se debe registrar exactamente, incluida la barra final, en Redirect URIs de la app de Spotify Developers. Repetir ese registro al añadir un dominio como `ponle.carlitti.cl`. Publicar la web no amplía el acceso permitido por Spotify. No añadir Client Secret.

## Despliegue activo

- URL pública: https://carlitti-ponle.pages.dev/
- Cloudflare Pages: proyecto `carlitti-ponle`.
- Rama de producción: `main`.
- Framework: ninguno; sin compilación; carpeta de salida: `dist`.
- La dirección de retorno de Spotify para este despliegue es exactamente `https://carlitti-ponle.pages.dev/`.
- Al configurar un dominio propio hay que registrar también su dirección de retorno en Spotify.

## Dominio propio

Ponle está disponible en https://ponle.carlitti.cl/. Su dirección de retorno `https://ponle.carlitti.cl/` está registrada en Spotify, conservando las anteriores. DNS de Cloudflare: CNAME `ponle` a `carlitti-ponle.pages.dev`. El enlace a Carlitti lleva a https://carlitti.cl/.
