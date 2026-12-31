---
tags:
  - sesion-estudio
estudio_estado: cards
prioridad: normal
fecha_raw: 2026-12-08
fecha_cornell: 2026-12-09
fuente: ""
skill_id: infra/quantization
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
> - La cuantización básicamente es una estrategia que utilizamos para reducir la cantidad de espacio que ocupa un modelo bueno, los parámetros de un modelo en en memoria. Entonces, si normalmente son 16 bits, un Okey, o sea, son 16 bits, ocupa dos espacios en memoria. Esto para qué me pudiera servir, porque me podría servir para decir si ocupa dos espacios en memoria, o sea, dos bytes y yo tengo 16 billones de parámetros por cada 1 está ocupando espacios, dos gigas, algo así y se vaya dando. Y se va llenando aquímico de Pero serían dos bits por cada Cada 1000000 de parados sapo cada parámetro. Claro, entonces lo que pasa es que si yo tengo un modelo, no, yo tengo digamos como. Como lo expreso. Archo, tengo mi modelo, no Si yo entreno un modelo mas pequeño, que es más rápido y trato de hacerlo recortarlo para que sea más eficiente. Va a pasar que no va a ser tan efectivo ni tan inteligente como si entreno modelo muy grande Con muchos parámetros que luego redujo y entonces gano mucha más velocidad, pierdo, muy poca inteligencia. Y en general lo hago más eficiente. La razón de por qué sucede eso realmente es empírica, nadie sabe aún porque esto sucede como sucede Entonces, básicamente yo tengo que hay diferentes formas en las que yo puedo publicar tipo los formatos de los pesos, cierto está el de 6 tensos o tensores seguros hay 1 que publicó meta, otro que publicó otros cierto, pero básicamente como funcionan es que empaquetan de cierta manera ese. Lo que sí es importante es llevarse es que cuando se experimenta con un modelo de los diferentes es poder reconocer cuáles son cuantizados, cuáles están empacatados de cierta manera para poder determinar cuáles más relevante para nos Lo realmente interesante aquí sería practicar cómo leer esa sintaxis de modelos para realmente evaluación justamente decir, OK, ese fue cuantizado, tiene canto, fue reducido a esta cantidad de bits. Er quiso ir como formatos de aplicado, cuántos de esos parámetros realmente tiene activo de armó de usarse, si es un michor, si es si es como. Sí, eso muero mezclado 1 de eso, et 

---

## Cornell (día +1)

#### **Cues**
-

#### **Notas**
-

#### **Summary**
-
