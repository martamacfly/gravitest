# Gravitest

Se juega en https://gravitest.piconeratech.com/

Juego de lógica para el móvil. Colocas y giras torres de colores de distintas alturas en un tablero de 5×5 y sueltas la canica, que tiene que bajar desde la torre de salida (morada) hasta la meta (azul). La canica solo baja o rueda en llano: nunca sube a una torre más alta.

- 40 niveles en 5 mundos (Pradera, Bosque, Montaña, Cueva y Volcán). Cada nivel se abre al superar el anterior
- Piezas que se van complicando: rectas y curvas, tobogán (Mundo 2), cruce (Mundo 3) y embudo (Mundo 4)
- 21 premios para personalizar la canica, uno cada 2 niveles: colores (fresa, menta, oro, galaxia, arcoíris), cosas en la cabeza (gorra, gorro de fiesta, lazo, orejas de gato, casco vikingo, corona), gafas (redondas, de sol, antifaz), cara (bigote, pecas), estelas (corazones, estrellas, burbujas, arcoíris) y el poder de los prismáticos (ves por dónde irá). Se combinan en «Mi canica»
- Tutorial jugando: una mano guía los dos primeros niveles y cada pieza nueva se presenta con una demostración animada
- Pistas y tablero sorpresa (modo aleatorio)
- Hasta 3 estrellas por nivel; se guarda el mejor resultado (120 en total)
- Reto del día: el mismo tablero para todo el mundo, más difícil según avanza la semana, con racha de días seguidos
- Compartir el resultado; los enlaces del reto (`?reto`) abren directamente el del día
- Se puede instalar en el móvil como app y jugar sin conexión
- Sonidos sintetizados (botón de silencio) y efectos

El tablero es 3D: se gira deslizando el dedo de lado, se acerca pellizcando y la cámara sigue a la canica (se puede desactivar). Si el navegador no admite WebGL, se usa un dibujo 2D.

- `index.html`: el juego (reglas, niveles, sonidos, menús y dibujo 2D)
- `board3d.js`: el tablero 3D
- `vendor/`: Three.js 0.180.0 (licencia MIT), incluido para poder jugar sin conexión

No hay paso de compilación. Para ver el 3D en local hace falta un servidor, por ejemplo `python -m http.server 8765`; si abres `index.html` directamente, sale en 2D. Al cambiar `board3d.js`, sube su `?v=` en `index.html` y `sw.js`, y la `VERSION` de `sw.js`.
