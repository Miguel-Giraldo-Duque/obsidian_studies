---
tags:
  - sesion-estudio
estudio_estado: cards
prioridad: critica
fecha_raw: 2026-11-19
fecha_cornell: 2026-11-20
fuente: ""
skill_id: agentes/harness
---
# Sesión estudio — Sin título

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

Van a hablar seguramente de parte de como un agente tiene diferentes Estados de razonamiento, accionar y desde cómo planea, entonces cómo cambia su propio lenguaje para planear y tener una referencia más clara para la predicción sobre lo que tiene que hacer y sobre qué acciones tiene que tomar. Por ejemplo, toolkits y es, pero no se queda solo en eso, sino que también observa lo que acaba de resultar. Entonces, a partir de lo que le resulta visualmente, toma eso y busca una manera de iterar, entonces piensa, actúa, se observa y entonces vuelve a actuar. Básicamente, un agente, lo que trata es que tiene cuatro procedimientos, precisamente el procedimiento es que ante un query va a pensar OA filosofar, reflexionar sobre qué es lo que el usuario le está pidiendo y lo va a dividir en pasos accionales. Eso es lo que normalmente nosotros le pasaríamos en el Prom, el system prom, que pues cuando da una poder y que te den divide en pasos necesarios hasta llegar al resultado deciado por la solicitud, luego a partir de ese reflexión de cuáles pasos tiene que llamar, por ejemplo, primero tengo que. Para la herramienta get presupuesto y luego necesito compararlo con una API, por ejemplo de de la Purrency actual y voy a comparar cuánto es el presupuesto que tenemos disponible en pesos argentinos y él va a vivir primero esos pasos, luego va a tomar una acción, cierto, entonces va a ir por cada 1 de los pasos, va a tomar la acción de obtener el peso por eso luego. Luego va a reflexionar si ese presupuesto es lo. Es lo que el usuario quería cierto o si de alguna manera responde a la pregunta, y si no, pues él volvería a empezar, él volvería a reflexionar porque tiene la respuesta utaqueada de lo que entregó la API. La reejecutaría o ejecutaría otras APIS como Ah, OK, no, pues ahora necesito pasarlo con la tool de obtener la currencia actual, el valor de la del dinero actual listo y cuando ya reflexiona, entonces ahí sí entrega la respuesta, entonces lo que eso permite es que la gente tenga una. Respuesta informada, pues tiene información de última, o sea, información fresca que puede utilizar y puede utilizar eso para solventar problemas complejos, el dividirlo en pasos, ejecutar cada 1, revisar cómo fue y reflexionar los siguientes pasos y si puede entregar el agente tiene una forma clara de entregar estructuras organizadas hacia el usuario Common wildloup, quiero busca responder el mensaje del usuario iterando varias veces sobre lo que se le está mandando constantemente.  React busca analziar y dalr eal egente desde su promt que divida las tareas en partes "think step by step" volviendo pasos manejables util para multipels decciónes complejas. Su dferencia del Cot es que busca justamente que en medio de esos pensamientos hayan accionables, y que agente razone sobre ello es decir tools etc.

Un agente tiene diferentes acciones, bloques de código, búsquedas externas, tools, cuado son la tools los modelos toman ese código y lo dejan en un formato JSON string que un parser del agente toma para identificar que función usar y con que parámetros.

En casos complejos usamos code block que nos permiten ejecutar variables complejas y funciones con mucho mayor valor que directamente se eecuta  el codigo puede reutilizar. 

Un agente tiene diferetnes tipos de JSON, de llamda de fucnione sy otras llamadas a otros agentes.

Van a hablar de como se utiliza la observación en términos prácticos para los agentes, para tomar ese ese resultado, recolectar ese feedback y todas esas cosas para volver esa reflexión como input para el siguiente prompt. Entonces la gente pueda predecir con mayor certeza o con mayor precisión, justamente qué es lo que necesita Lo da lo que el feedback del mundo le dio, o sea, logs sea APIS. Sean bases de datos o cualquier otra forma de de reflejo del mundo, no eventos del mundo. Resultados y ya entonces lo que pasa es que entonces se parce a la acción, se pasa del texto string que entrega a la el LLMA la gente, el LM lo ejecuta, le pasa eso al final del resultado como una observación, que es lo que va a hacer el LM ahora es evaluar si con eso es suficiente para responder lo que se solicita o en su lugar necesita seguir iterando para ir hacia el objetivo que se le propone. Entonces es como. Planeo pruebo. Evalúo el resultado. Y vuelvo a iniciar planeo evalúo el resultado y a partir de ahí hasta que llegue hasta el objetivo que yo planteo, no paro, es como un white loop.



---

## Cornell (día +1)

#### **Cues**
- ¿Para que y cuando se usa esta estrategia?
- ¿Cual es la diferencia con ReAct?
#### **Notas**
- Usamos el prompt engineer para guiar el modelo para que antes de iniciar un problema, construya pasos manejables, ejecute entre pasos y observe los resultados y reflexione los siguiente pasos, un proceso continuo  hasta que eventual los [[Agentes]] lleguen al EOS para responder el query

- Se diferencia por su enfoque esta en que el agente piense por paso a paso, pero que en medio tome acción en el mundo real para afinar su respuesta con el feedback reflexione y siga adelante, esto permite varios ciclos de revision antes de que el modelo entregue respuestas
  
  - Es util cuando tenemos tareas complejas que piden recolectar multiple información de diferentes puntos del mundo
 
#### **Summary**
- Usamos ReAct cuando queremos estar revisando de forma proactiva las respuestas y análisis del sistema guiarlo a explorar opciones y ser estratégico en su accionar
