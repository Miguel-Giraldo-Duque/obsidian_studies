---
tags:
  - sesion-estudio
estudio_estado: cards
prioridad: normal
fecha_raw: 2026-12-31
fecha_cornell: ""
fuente: ""
---
# Sesión estudio — Untitled

**Estado**
```meta-bind
INPUT[inlineSelect(option(raw), option(cornell), option(cards)):estudio_estado]
```

**Prioridad**
```meta-bind
INPUT[inlineSelect(option(critica), option(normal), option(standby)):prioridad]
```

**Fecha Cornell** (al pasar a `cornell`)
```meta-bind
INPUT[date:fecha_cornell]
```

> [!note]- Raw (día 0 — voz)
> Transcript / voz en tus palabras. No pegues el libro.
>
> -Todo lo que he aprendido entonces aquí la GPU básicamente funciona como un sistema de miles de de cálculos por a al paralelo, quien me permiten a mí decir como OK, necesito hacer muchos cálculos al mismo tiempo, pero no soy tan bueno nivel secuencial. la CPU es una persona, un individuo en el sistema que es capaz de ejecutar muy bien tarea secuenciales complejas, como abrir pantallas, generar código, no ejecutar código, hacer validaciones. Eso la birram es básicamente el blog de notas donde la la GPU lleva como el la las cosas como la memoria lo que tiene no es como el va haciendo un cálculo y los van a anotando, pues como ahí. ¿Por qué? Porque eso le permite con el tiempo no tener que bueno, creo que confundí un poco, creo que era no era así, o sea, la vi RAM básicamente es la memoria o lo que puede llegar a manejar en límite. La RAM O ese porcentaje de la memoria es qué tanto trabajo puede llegar a manejar de alguna manera con una analogía. ¿Entonces, qué tanto trabajo le puedo poner a ese hoy RAM y cómo las tareas están influyendo a eso? De depende, si ya paso unos floading y yo tengo que utilizar de mi RAM normal para ayudar a la GPUA terminar una tarea, que es donde no se usa el 100% de la capacidad de la GPU. Por eso es modelo, tiene que lograr dejar una reserva inteligente, la birram de al menos 2 o más para que Windows siga funcionando. Pero a cambio tienen que lograr un sí, como esa ventaja para que yo pueda trabajar. Y ya está. Por otro lado, yo tengo el que el caché, básicamente como funciona, es que yo uso la bi RAM para dejarle parte del contexto que yo estoy tomando, como en. O eso que genere en la GPU y lo dejo en ese blog de Noutas como cálculos ya hechos. ¿Qué pasa? Yo ese mismo cálculo los puedo cuantizar, es decir, los puedo hacer incluso un más pequeños, porque supongo que es como algo que yo puedo ir aumentando, es decir, es como un parecido como la la ventana de contexto, entonces la ventana de contexto es diferente porque es la estimación máxima en donde se dice que el modelo puede llegar a manejar esa cantidad de tokens sin empezar a alucinar y pues como en realidad gran parte del tiempo lo que hacemos al modelo es simplemente reinsertarle la conversación, es decir, reinsertarle el contexto y el modelo pueda manejar eso. Bueno, esa es la clave, lo otro es esto que me estás contando y que. Entonces yo tengo la cantidad de parámetros, yo lo multiplico por los bytes por parámetro, le sumo un 20% del margen, que sería para el caché y el sistema, y eso tiene que ser mayor o igual a mi RAM. Demi RAM de las GP 1. No entiendo muy bien esa fórmula, pero bueno. Moriban, me morí Comput bound key. Claro, y los tokens por segundo entiendo. 1. La corrección clave de la fórmula (Menor o igual, no mayor)
> Para que el modelo corra rápido al 100% dentro de tu tarjeta gráfica, **el peso total del modelo debe ser MENOR o igual (≤) a tu VRAM**, no mayor. [[1](https://vibeengines.com/tools/gpu-vram-calculator)]
> Piénsalo como una maleta:
>
> - **Tu VRAM** es el tamaño de tu maleta (por ejemplo, **8 GB**).
> - **La fórmula** es todo lo que quieres meter dentro:
>     
>     1. **Los pesos del modelo:** \(\text{Parámetros (B)} \times \text{Bytes por parámetro}\).
>     2. **El margen (~20% extra):** Espacio para el **KV Cache** (la memoria de la charla) y para que **Windows** siga dibujando tu pantalla. [[1](https://outcomeschool.com/blog/llm-gpu-memory), [2](https://www.oflight.co.jp/en/columns/kv-cache-context-length-vram-guide-2026), [3](https://vibeengines.com/tools/gpu-vram-calculator)]
>     
>
> **Ejemplo real con una GPU de 8 GB de VRAM:**  
> Quieres correr un modelo de **8B** cuantizado a **4 bits** (~0.55 bytes por parámetro): [[1](https://contabo.com/blog/how-much-vram-for-llm/)]
>
> - **Peso del modelo:** \(8 \times 0.55 = \mathbf{4.4\text{ GB}}\).
> - **Más 20% de margen (KV cache + sistema):** \(4.4 + ~1.5\text{ GB} = \mathbf{5.9\text{ GB}}\).
> - **Resultado:** 5.9 GB ≤ 8 GB. **Cabe perfecto.** No hay _offloading_ a la RAM y va rapidísimo. [[1](https://contabo.com/blog/how-much-vram-for-llm/), [2](https://cloudgpu.app/blog/kv-cache-vram-context-length-calculator-2026)]
>
> Si intentaras meter un modelo que sume **10 GB** en esa misma tarjeta de **8 GB**, te pasas del límite y ocurre el desborde lento hacia la RAM normal.
>
> 2. VRAM vs. KV Cache (El escritorio vs. el bloc de notas)
> Al principio mezclaste un poco los dos conceptos, así que sepáralos así:
>
> - **VRAM:** Es el **escritorio completo** de la GPU (los 8 GB físicos).
> - **KV Cache:** Es un **bloc de notas** que pones _encima_ de ese escritorio. Ahí la GPU va anotando los cálculos de los tokens anteriores para no recalcular toda la conversación cada vez que genera una palabra nueva. [[1](https://outcomeschool.com/blog/llm-gpu-memory)]
> - **Ventana de contexto:** Es el **límite máximo de hojas** que el modelo sabe leer antes de perder el hilo. Como los chatbots siempre reenvían todo el historial de la charla en cada mensaje, el KV Cache va creciendo hasta topar con tu VRAM o con esa ventana máxima. [[1](https://www.oflight.co.jp/en/columns/kv-cache-context-length-vram-guide-2026), [2](https://artificialintelligencetoolset.com/tools/ai/kv-cache-vram-calculator/)]
>
> 3. Qué significan Memory-Bound y Compute-Bound
> Como dijiste que eso quedó en el aire, aquí tienes la traducción a español simple de por qué importan:
>
> - **Compute-Bound (Limitado por cálculo - Fase _Prefill_):** Ocurre cuando le pegas un texto gigante (por ejemplo, un PDF de 5.000 palabras) y le pides un resumen. La GPU tiene que leer todo de golpe; aquí lo que manda es **qué tan potente es el motor de cálculo** de tu GPU para procesar todo en paralelo. [[1](https://towardsdatascience.com/prefill-is-compute-bound-decode-is-memory-bound-why-your-gpu-shouldnt-do-both/), [2](https://www.linkedin.com/posts/hoang-van-hao_ai-machinelearning-llms-activity-7394136977584869376-VTm5)]
> - **Memory-Bound (Limitado por velocidad de memoria - Fase _Decode_):** Ocurre mientras el modelo te va escribiendo la respuesta palabra por palabra. Para escribir **una sola palabra**, la GPU tiene que leer todo el modelo y todo el KV Cache desde la VRAM. Aquí el motor de cálculo se aburre esperando datos; lo que manda es **qué tan rápido viajan los datos desde la VRAM hacia los núcleos**
>     
>     (el ancho de banda). [[1](https://medium.com/@arjunravi726/why-llm-inference-is-memory-bound-not-compute-bound-ba59c48739e0), [2](https://towardsdatascience.com/prefill-is-compute-bound-decode-is-memory-bound-why-your-gpu-shouldnt-do-both/), [3](https://www.reddit.com/r/learnmachinelearning/comments/1uftrtt/the_real_llm_inference_bottleneck_isnt_compute/)]
>
> Por eso en producción la cuantización ayuda tanto: al hacer los números más pequeños (de 16 bits a 8 o 4 bits), viajan menos bytes por el cable en cada palabra y el modelo escribe más **tokens por segundo**. [[1](https://inferencex.semianalysis.com/glossary/memory-bound-vs-compute-bound), [2](https://medium.com/@arjunravi726/why-llm-inference-is-memory-bound-not-compute-bound-ba59c48739e0)]
> Puedes probar estos números directamente en una [calculadora interactiva de VRAM y KV Cache](https://artificialintelligencetoolset.com/tools/ai/kv-cache-vram-calculator/) para ver cómo sube el consumo al aumentar los tokens de contexto. [[1](https://artificialintelligencetoolset.com/tools/ai/kv-cache-vram-calculator/)]
>
> Si quieres, dime **qué GPU tiene tu computadora o qué proyecto estás armando** y hacemos juntos una prueba real de tamaño de modelo, cuantización y límite de contexto.

---

## Cornell (día +1)

#### **Cues**
-

#### **Notas**
-

#### **Summary**
-
