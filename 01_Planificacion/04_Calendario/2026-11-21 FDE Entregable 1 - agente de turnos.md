---
title: "POC: backend chat LangChain (route.ts + 2 tools)"
startTime: "15:15"
endTime: "16:30"
date: "2026-11-21"
endDate:
completed:
timezone: "America/Buenos_Aires"
category: Estudio
proyecto: "Estudio"
---

Entregable de hoy (parte backend): app/api/chat/route.ts con un agente LangChain del lado del servidor y 2 tools:
- buscar_info_miguel (RAG simple sobre CV/bio)
- ver_disponibilidad / agendar (Google Calendar)

Las claves no se exponen al cliente. Fallback: si el RAG no esta listo a las 16:30, el bio va en el system prompt y se sigue.

Criterio del dia: chat desplegado en el portfolio, responde al menos una pregunta de background, en al menos un turno revisa el calendar y crea o propone un evento, 4 de 5 mensajes de prueba bien.

Curso: https://www.udemy.com/course/ai-fde-forward-deployed-engineer-agentic-ai-architect/
