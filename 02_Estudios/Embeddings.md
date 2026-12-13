---
tags:
  - estudio
prioridad: critica
tema_iniciado: 2026-11-22
etapa_repaso: 3
ultimo_repaso: 2026-12-12
proximo_repaso: 2026-12-20
fuente: "[[Escuelas/Escuela de AI/Embeddings]]"
---
Práctica de [[Escuelas/Escuela de AI/Embeddings|Embeddings]] (Escuela de AI, prioridad critica). Generada el 2026-11-22 tras el cambio a práctica/evaluación sin Cornell. Contraste con [Gemini API · Embeddings](https://ai.google.dev/gemini-api/docs/embeddings) (consultada 2026-11-22).

## Preguntas

- **1. ¿Qué es un embedding, en una frase?**
    - **Respuesta:** Tu nota dice: un conjunto de vectores que representan una posición en un espacio de múltiples dimensiones. La fuente dice: una representación numérica que captura significado semántico (búsqueda, clasificación, clustering, RAG). Corrección: suele ser UN vector por texto/ítem, no un "conjunto" suelto.
    - **Puntos clave:** vector numérico · significado · un vector por ítem

- **2. ¿Para qué se usan los embeddings en sistemas de AI?**
    - **Respuesta:** Tu nota dice: predicciones, recomendar y responder con conocimiento. La fuente dice: búsqueda semántica, clasificación, clustering y pieza clave de RAG.
    - **Puntos clave:** búsqueda semántica · clasificación/clustering · RAG

- **3. Si dos textos quedan cerca en el espacio de embeddings, ¿qué implica?**
    - **Respuesta:** Tu nota dice: más cerca = más relacionados. La fuente dice: la similitud (p. ej. coseno) mide cercanía de significado; valor alto = más parecido.
    - **Puntos clave:** cercanía = significado parecido · similitud coseno

- **4. Con el ejemplo rey/hombre/mujer: ¿qué operación ilustra y qué busca mostrar?**
    - **Respuesta:** Rey − Hombre + Mujer ≈ cerca de "reina". Muestra suma/resta de contextos en el espacio vectorial (analogía clásica de word2vec; no hace falta memorizar los números de la nota).
    - **Puntos clave:** resta/suma de contextos · rey−hombre+mujer≈reina · operaciones vectoriales

- **5. Tu nota compara embeddings con un render 3D tipo Three.js. ¿Qué hay que corregir?**
    - **Respuesta:** Tu nota dice: normalmente en 3D. La fuente dice: vectores de alta dimensión (cientos/miles). Corrección: el 3D es solo visualización didáctica.
    - **Puntos clave:** alta dimensión · 3D = visualización

- **6. En un flujo RAG básico, ¿dónde entran los embeddings?**
    - **Respuesta:** Los documentos se trocean (chunking), se embeddean y se indexan; el query también se embeddea; se recuperan los chunks más similares y van como contexto al LLM ([Gemini File Search](https://ai.google.dev/gemini-api/docs/file-search)).
    - **Puntos clave:** chunk + embed docs · embed query · retrieve por similitud · contexto al LLM

## Repaso

- **Fecha:** 2026-11-22 (America/Buenos_Aires), sesión oral de práctica con Aprendiz, 16:40–16:54.
- **Día de curva:** etapa 0 (primera práctica). Sin respuesta correcta en el primer intento, así que repite etapa: `etapa_repaso: 0`, próximo 2026-11-23.
- **Orden 1, pregunta 4 (rey/hombre/mujer, como ejercicio de buscador):** resultado parcial · ayuda respuesta · autocorreccion true. Nombró los encoders y los embeddings, pero en el primer intento no dijo que cercanía = significado parecido ni la operación vectorial, y lo mezcló con la predicción del siguiente token. Al reexplicar: el vector más cercano en la base = similitud semántica.
- **Orden 2, ejercicio extra de chunking (PDF de 300 páginas):** resultado parcial · ayuda respuesta · autocorreccion true. El porqué lo dijo bien: no entra en la ventana de contexto y solo hacen falta las partes relevantes. No supo cómo trocear ni el overlap. Al reexplicar: el overlap repite el final de un chunk al principio del siguiente.
- **Orden 3, pregunta 6 (flujo RAG):** resultado parcial · ayuda respuesta · autocorreccion false. Dijo chunks, embeddings y búsqueda por similitud. Le faltó embeddear el query y pasar los chunks como contexto al LLM. Al reexplicar: el query se convierte en vector; el paso de contexto al LLM siguió vago.
- **Sin evaluar hoy:** preguntas 1, 2, 3 y 5.
- **Pendiente:** qué recibe exactamente el LLM en un RAG y de dónde sale cada parte del prompt.

### Dudas emergentes

- 2026-11-22 · pregunta_origen: ejercicio de chunking · duda_literal: «no entendería cómo eso tendría que ver con los [embeddings], porque tenía la idea de que eran justamente como esas relaciones entre palabras» · contexto_situacion: tras entender el overlap, no conectaba los chunks con los embeddings · clasificacion: ampliacion_no_cubierta

## Repaso

- **Fecha:** 2026-11-25 (America/Buenos_Aires), día de curva: etapa 0 repetida (prevista 23/11, 2 días de atraso). Formato opción múltiple (A/B/C + D respuesta libre): las opciones miden reconocimiento, no recuerdo libre.
- **Día de curva:** etapa 0 repetida. Mayoría correcta por reconocimiento; P1 y P4 no salieron en libre. Avanza a etapa 1, próximo 2026-11-26.
- **Orden 1, pregunta 3 (cercanía en el espacio de embeddings):** resultado correcto (opción B) · ayuda ninguna · autocorreccion false.
- **Orden 2, pregunta 1 (qué es un embedding):** resultado parcial (respuesta libre) · ayuda respuesta · autocorreccion false. Dijo que es un vector numérico por palabra o chunk; le faltó «captura significado» y mezcló la definición con el uso en RAG (buscar el input y devolver el chunk).
- **Orden 3, pregunta 4 (rey − hombre + mujer):** resultado incorrecto · ayuda respuesta (explicación con números de juguete) · autocorreccion false. No entendió la pregunta. Al reexplicar, retomó la suma/resta de vectores pero no llegó a explicarlo con claridad.
- **Orden 4, pregunta 5 (3D / Three.js):** resultado correcto (opción B) · ayuda ninguna · autocorreccion false.
- **Orden 5, pregunta 6a (RAG, fase de indexar):** resultado correcto (opción C) · ayuda ninguna · autocorreccion false.
- **Orden 6, pregunta 6b (RAG, fase de consulta + qué recibe el LLM):** resultado correcto (opción A) · ayuda ninguna · autocorreccion false. El pendiente del 22/11 quedó cubierto por reconocimiento.
- **Pendiente:** pregunta 2 (usos) no evaluada; preguntas 1 y 4 a reevaluar con respuesta libre.

### Dudas emergentes

- 2026-11-25 · pregunta_origen: P4 rey−hombre+mujer · duda_literal: «Pero eso tiene realmente sentido en el comportamiento real de los embeddings o qué?» · contexto_situacion: tras la explicación con números de juguete · clasificacion: ampliacion_no_cubierta

## Repaso

- **Fecha:** 2026-12-07 (America/Buenos_Aires), ~21:26, repaso con Aprendiz. Formato opción múltiple (A/B/C + D respuesta libre): las opciones miden reconocimiento, no recuerdo libre. Primer intento de todas las preguntas sin ayuda.
- **Día de curva:** etapa 1 (prevista 2026-11-26, 11 días de atraso). Tres de cuatro correctas por reconocimiento; P4a incorrecta en el primer intento. Avanza a etapa 2, próximo 2026-12-12.
- **Orden 1, pregunta 1 (qué es un embedding):** resultado correcto (opción B) · ayuda ninguna · autocorreccion false.
- **Orden 2, pregunta 4a (rey − hombre, qué queda):** resultado incorrecto (opción C) · ayuda ninguna en el primer intento; después se le dio la respuesta como corrección · autocorreccion true. Eligió «queda la idea de persona, porque se quita el poder». Al reexplicar sin leer: «quedaría la realeza, porque le quitamos el factor de hombre». La re-explicación posterior no convierte el primer intento en acierto.
- **Orden 3, pregunta 4b (+ mujer ≈ reina):** resultado correcto (opción C) · ayuda ninguna · autocorreccion false.
- **Orden 4, pregunta 2 (usos de los embeddings):** resultado correcto (opción B) · ayuda ninguna · autocorreccion false. El pendiente del 25/11 (pregunta 2 sin evaluar) quedó cubierto por reconocimiento.
- **Nota de curva:** P4a falló el 22/11, el 25/11 y el 07/12: conviene partirla más (avisar al Maestro).
- **Transferencia:** no hubo.
- **Pendiente:** preguntas 1 y 4 siguen sin evaluarse en respuesta libre (hoy salieron por reconocimiento).
- **Pregunta para mañana:** sin releer, explicá qué hace cada paso de rey − hombre + mujer y por qué terminás cerca de reina.

## Repaso

- **Fecha:** 2026-12-12 (America/Buenos_Aires), ~22:12, repaso con Aprendiz. Formato opción múltiple (A/B/C + D respuesta libre): las opciones miden reconocimiento, no recuerdo libre.
- **Día de curva:** etapa 2 (prevista 2026-12-12, al día). 2/3 correctas por reconocimiento en el primer intento. Avanza a etapa 3, próximo 2026-12-20.
- **Orden 1, pregunta 4a (rey − hombre, qué componente se resta y qué queda):** resultado incorrecto (eligió opción A, «persona») · ayuda respuesta · autocorreccion true. Tras la corrección reexplicó sin mirar: al restar «hombre» a «rey» queda realeza, y al sumar «mujer» queda cerca de «reina». Nota: 4º fallo consecutivo en P4a (22/11, 25/11, 07/12 y 12/12); avisado al Maestro para replantearla.
- **Orden 2, pregunta 4b (+ mujer, qué agrega y por qué cae cerca de reina):** resultado correcto (opción A) · ayuda ninguna · autocorreccion false.
- **Orden 3, pregunta 1 (qué es un embedding en una frase):** resultado correcto (opción B) · ayuda ninguna · autocorreccion false.
- **Transferencia:** no hubo.
- **Pendiente:** evaluar P1 y P4 en respuesta libre (sin opciones).
