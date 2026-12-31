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

> [!note]- Raw (día 0 — voz)
> Transcript / voz en tus palabras. No pegues el libro.
>
> - Creo que lo que me van a enseñar es sobre cómo puedes hacer un seguimiento de los agentes, me imagino que va a haber algo así como cómo puedes ver a través del procesamiento de pensamiento de los agentes y el razonamiento que generan, como eso genera justamente los resultados de los accionables o las cosas que obtienes. Aparte de eso voy a aprender cómo funciona la gente específicamente, quizás es este modelo, ese modelo de Lars Mod que básicamente tiene herramientas que son estas herramientas para ver el tool, para ver el browser, para interactuar con otras cosas y tiene su propia memoria, que tiene, pues como estas esos espacios delimitados de acciones, esos warrales YY ese procesamiento. Bueno, básicamente una gente es un lenguaje, un lech movie language mellem, que básicamente fue entrenado con grandes cantidades de texto. Pueden ser ejemplos como chipiti cuatro lama y todos esos modelos básicamente tienen un procedimiento cuando se les da una tarea diferente. Y es que ellos son en esencia capaces de razonar, planear y ejecutar cosas en su entorno. Se le dice agentes porque tienen agencia o diferentes niveles de agencia frente a lo que pueden actuar. Entre ellos tienen un nivel básico que es como simplemente generan texto en el siguiente pueden llegar a manejar condiciones lógicas como que si pasa tal decisión de la gente se toma tal acción en otras, en la gente puede decir qué herramientas puede tomar y finalmente tiene usuamente. Este tipo de Como de múltiples llamadas a diferentes herramientas, es decir, ponele que hoy llama a la herramienta obtener azúcar Luego llama a la herramienta hacer café y luego llama la herramienta decorar con leche, por ejemplo, cada una de esas requiere que la gente evalúe lo que acaba de resultar sigue con la siguiente tarea, se la pase la anterior contexto y siga, y finalmente también están los agentes que llaman a otros agentes, o sea multi agentes que pueden ejecutar también sus propios ciclos de llamadas de herramientas y todas. Y todas pueden trabajar en solo un fin en general es como tener un un chef, pues tenéis una gente que es un chef, quien tiene un conjunto de herramientas, tiene un ambiente que su cocina y si un cliente le pide al chef que quiere una sopaterella aquí, pues el el chef piensa en cuáles son los pasos que necesita tomar organizas esas acciones y empieza a ejecutar. Mira primero en ese mismo razonamiento que las herramientas que tiene puede tomar. ¿Qué otros agentes luego? Luego define qué es exactamente las llamadas que tiene que realizar y pues se lanza al respecto. Ejecuta las acciones y te entrega el resultado que vos crees.
Bueno, entonces una gente, pues básicamente tiene un rato. Razonamiento que le permite planear y basado en una solicitud de terminar qué herramientas va a usar, luego va a ejecutar una acción que puede representar un conjunto de llamadas herramientas, puede llamar a otros agentes solo para poder lograr ese objetivo que le estamos planteando como usuarios.
---





Las acciones básicamente son los pasos que una gente toma, es decir, son cada una de esas acciones, justamente que involucran diferentes estrategias desde búsquedas en Internet, desde generaciones de imágenes, desde comparaciones, desde creación de contenido, es todo eso


Los los muelos, los selen. llm En el objetivo en esencia de ser el pensamiento, siendo las herramientas, o sea, el el esos modelos de de grandes cantidades de texto. Básicamente funcionan como el cerebro, pero el cuerpo es el todas las herramientas y todas las otras extensiones y agencias que le damos a ese esa mente de ejecutar para llegar a cierto objetivo

Existen diferentes modelos o diferentes, o sea, todos los modelos fueron entrenados con una cosa que se llama. Se llama. The codes. Más bien los los transformadores, la arquitectura de transformadores y tenéis encoders en ese coder y tenéis de secuencia de secuencia. Básicamente son diferentes estrategias que se implementan para entrenar esos les y básicamente. Lo que te permiten es entender de que cada 1 de ellos tiene un objetivo muy concreto y es predecir cuál es el siguiente token de una palabra, cierto o la siguiente información, dado la anterior cantidad de tokens, entonces en esencia no es como que el el LM simplemente te sé respondiendo un una palabra, sino que realmente está tomando conocimiento previo. Cierto lo divide. Los tokens para el modelo son básicamente, pues como secciones de texto no que digamos Miguel puede tener cuatro tokens M es un token y que él es otra touken YL es otro, dependiendo de cómo son esos tokens, básicamente es lo que el modelo va a tratar de predecir dependiendo del lenguaje y como el modelo fue entrenado, va a generar diferentes cantidades de tokens, un mismo texto y lo. Es lo que este modelo va a tratar de si yo le digo Miguel, quizás va a tratar de predecir según lo siguiente que le di.

The colding básicamente parce, es esto que es como como explicarlo, básicamente de coding es que yo me entregas una información, cierto, yo primero toquen hizo ese ese texto que me entregas y yo voy a buscar predecir la siguiente palabra más probable hasta eventualmente llegar a. A un punto final llamado EOS. Que es básicamente cuando los modelos identifican que liso no necesitan seguir prediciendo. Dependiendo del modelo cada 1 tiene su propia sintaxis de o es, pero cada 1, pues tiene como su propia manera de llegar hasta ahí. En una penalidad de longitud, un nivel que se puede alcanzar claramente, OK. Por ejemplo, vimserch Ok, entonces. La están los encoders encargados de recibir esa información y ver qué tan alineada está me gustan los ecoders, básicamente es que tanto están pensados esos códigos para. Ecoders son básicamente los que reciben la información, entienden los tokens, lo parten y básicamente les asignan un peso, eso es lo que es


Es decir, un modelo de inteligencia artificial, básicamente lo que tiene son 3 estrategias, tiene los encooders, que son los encargados de tomar un texto, una representación y transformar es una representación más compleja, que son los embes que son como este espacioectorial donde básicamente yo pongo mis datos para que tengan un peso o un significado cada palabra. ¿Cierto? Por lo otro, tenemos los de Covers, que son los encargados de tomar justamente como ese contenido y dicen Voy a predecir cuál es la siguiente palabra otouquen que le sigue a esto en la secuencia hasta llegar al final, no, entonces capaz voy a ir como primero me entregan la información, no me entregan el token y yo lo acabo de tratar de hacer, es ir pensando poco a poco cuál es la siguiente palabra, la voy a apreciar con la que tiene más probabilidad y luego tenemos las secuencias, secuencia que se refiere como AA lo que se llama un modelo de lenguaje tradicional que conocemos como títidzic, que básicamente lo que funciona es que toma en un. Un encoude y este en coder, básicamente lo que le permite, es decir, recibo la en la información y luego tengo un decodificador que lo que va a tratar es de predecir constantemente a partir de la información que él en codificador me río de las palabras y el peso. ¿Cuál es la más siguiente más probable? Luego yo voy a tener un inicio y un final de lo que yo estoy esperando predecir y cada modelo tiene su propia estrategia para definirlo, que es lo que le llaman un EOS, que es cuando llegan al punto final. ¿Dónde va siguamente donde el modelo deja de precio? Porque si llega a cierta respuesta satisfactoria Lo que pasa es que entonces, cuando partimos primero de toke, no diferentes partes, luego definimos justamente cuál es ese Como esas partes que lo que lo hace no entenderá 1. Básicamente, lo que hacemos es que primero lo partimos y el de coder, lo que se encarga es de si terminar cuál es más probable la siguiente palabra, dado las anteriores, por ejemplo, si París es la ciudad de la palabra t es la más probable, luego tenés la de que de dónde, con quién, en fin, tienes muchas, muchas herramientas. Básicamente, lo que pasa es que los elements tienen una alta sensibilidad al promt, porque básicamente es como vos le estás entregando que las siguientes acciones que tienen que hacer, es decir, que tienen que predecir entonces. Entonces la forma en que organiza sus palabras puede cambiar porque en el modelo de la atención de los Transformers, básicamente vos tenés que no todas las palabras sin en el mismo peso en significado. Entonces lo que hace el modelo es que traduce esas palabras en diferentes niveles, significado y cuando yo le planteo, por ejemplo. Un un prompt necesito saber qué palabra es utilizar para que el el siguiente token que prediga está en más alineado con lo que yo quiero. Claro, y lo que pasa es que los modelos pueden ser fighttionados para ciertas tareas específicas como aprender a identificar moléculas de fármacos para arquitectura, para solucionar problemas de código, matemática, etcétera. Eso es lo que hacen los modelos en realidad.

Los modelos clásicos básicamente funcionan con una estrategia decodificadores. ¿Cual seria la siguiente palabra a partir de esa tension o ese peso que se le da a cada palabra en ese texto? ¿Qué es lo más probable que siga? Entonces son entrenados con millones y billones de parámetros y de texto, solamente para que la gente por sí mismo y a través de un autoevaluación, vaya acercándose como unos objetivos del lenguaje, como predecir ciertas cosas, como alcanzar ciertos lugares, entonces él va aprendiendo a partir de esa predicción. Y algunos modelos, pues puede pasarles un fin tuning para que ese decoder sea como más específico a ciertos contextos concre

## Cornell (día +1)

#### **Cues**
- ¿Que es un agente?
- ¿Como se diferencia de un chat bot y cuando usar cada cual?
- ¿Para que sirve cada componentes de los agentes?
- ¿Que tipos de LLM existen y cuando usarlos?
- ¿Que son los chat tempate para existen y cuando se usan? 
#### **Notas**
- Un agente es una entidad automática que tiene agencia e influencia sobre su entorno tomando acciones autónomas, esto logra usando un LLM como cerebro,  un cuerpo que representa las tools y acciones de las que el agente puede usar. 

- Un chat bot tiene una limitación importante y es que acceso a información reciente con la que no fue entrenado, solo se enfoca en predecir el siguiente token no necesariamente en implementar un  [[Think Act Observe ReAct]]

- LLM: Sirve para manejar la interpretación, planeación y respuestas a tareas complejas   
  
- Cuerpo: Las herramientas tools, mcps, otros agentes, funcionan como ejecutables que el permiten al agente tomar feedback de mundo real APIS, DBS, research para pulir y mejorar sus respuestas

- Un LLM es un modelo integleincia artificial entrenado con la arquitectura de transformadores,  los mas comunes como los decodificadores funcionan con una predicción por token al partir las palabras  para predecir la siguiente hasta que se llega a un EOS que es cuando el modleo detecta que ya llego a responder el query


 Existen los decodificadores encargados de predecir según la opción mas probable el siguiente token (parte de una palabra) ejemplo "Mi nombre en el" 

| Opciones | Probabildiad |
| -------- | ------------ |
| Juego    | 20%          |
| Lugar    | 80%          |
| Espacio  | 10%          |

Luego están los codificadores quienes toman las palabras y les asignan pesos para convertirlos en embeddings piezas de información relacionada por similitud son usados para guardar información empresarial o research

Secuence2Secuence: Son modelos especializados en utilizar los encoders y decoders en un mismo flujo, donde se crean embeddings de el input entregado y se predice con esa información las próximas palabras. 


Modelos: 
- Base: Modelos para predecir texto crudo
- Instruidos: Modelos pensando para manajear conversaciones, tener contextos y razonar aqui nace la importancia de los chat models que es el idioma con el que el modelo aprendió a recibir su prompt interno que le define el "quien","que" , "cuando", "final", "inicio", "tools", "agentes", cuando se usa un chat model incorrecto para el modelo causa errores, y confucciones al modelo. 




  
#### **Summary**
- Un agente es una entitdad con capacidad de planeación y ejecución de tareas haciendo uso de herramientas y estrategias de pensamiento   
