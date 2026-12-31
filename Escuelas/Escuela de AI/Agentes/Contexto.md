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
> -
Cuando trabajamos con modelos, básicamente lo que estamos buscando hacer parce es realmente tomar el contexto de toda la conversación, realmente no es ese json que system prom chat user YY ahí asisten realmente lo que hay detrás es que lo que toma el modelo dependiendo del formato es que lo va a traducir al formato de De tokens, que entiende uve prompt, que entiende cada modelo y básicamente, dependiendo de ese formato, pues se va a estructurar diferentes los mensajes, entonces, dependiendo de la de la técnica, ellos tienen unos transformadores que toman ese texto, ese ese historial de conversaciones y lo vuelven un prom que el la memoria o la límite de contextos, dependiendo del modelo, vuelve a ingresar como en su prompt, entonces esa conversación se ingresa como contexto o como parte del prom constantemente. Entonces por eso existen los transformadores que toman ese conversación y la convierten en ese formato que requiere el modelo para poder traingestar esa conversación. O reencenderla
---
Existen los proms que son básicamente los system messagers y los mensajes, pues como normales que los mismos básicamente el prom del sistema, eso es como queremos que la gente se comporte un nivel más macro, más general, si. De acciones esperamos que siga que procedimientos que herramientas tiene acceso, cuál es su contexto y eso existen dos tipos de modelo, específicamente conectado con esto. Y es que existen modelos más generales, que son los que ya están entrenados como GPT, etcétera. O existen modelos más orientados ya específicamente a procesos concretos, como realizar reservas, como una. Más de soporte técnico, en fin, eso son llamados de instrucción versus los de modelos base. Entonces eso ¿Es decir, tú quieres usar un instruct model cuando crees que el agente siga un conjunto específico de instrucciones que sean, pues como ya tú niñas, que ya tenga específicas, pero si Dios crees que el modelo básico clásico pueda poder hacer lo mismo, necesitas pasarle con una estructura de template para su modelo, con el que fue entrenado correcta, rondas como chat ML permiten justamente generar esos templates? Justamente por eso, una de las intenciones de cómo funciona esto es que existen los tipos de modelo, existen los modelos y de tipo base y los tipos de modelo de instructor. Los modelos base básicamente tienen las capacidades de predecir tokens y de realizar ese tipo de de interacciones. Su principal diferencia es que no están muy pensados para conversaciones largas, pero en realidad es simplemente generar. ciones, es decir, son los que ellos pueden recibir justamente esta este contexto completo de de la conversación se la entregamos y el tema con ellos es porque es importante saberlo. Un modelo de otra cosa, por ejemplo. Vamos a darle tienes que pasar con el transformador de los proms que necesita para entender la conversación de ese modo, no degradamos sus capacidades


En esencia, un modelo. Modelos instruidos y modelos de inteligencia base los de mi inteligencia base son entrenados con texto plano raw y que básicamente, pues predicen el siguiente texto, los instruidos básicamente están pensados para que vos puedas conversar con ellos y tener un intercambio de información más eficiente en ese punto tienen en común. Usamos los instruidos porque específicamente nos permiten manejar ese contexto, la conversación que se. Y le pasamos ese Json que justamente vamos a transformar con el transformer a un lenguaje que se es ingeniero puede entender entonces partamos desde ese punto y desde que pues actualmente no hay hay mucho que temer. La realidad es que el objetivo de El modelo instruido básicamente estamos pasándole constantemente esos tokens transformados para que él pueda entender bien de qué va la conversación, de qué es lo que está haciendo y a partir de eso lanzar Una validación.





















## Cornell (día +1)

#### **Cues**
-

#### **Notas**
-

#### **Summary**
-
