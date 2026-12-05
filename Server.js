import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { GoogleGenAI } from '@google/genai'

const app = express()
const port = Number(process.env.PORT) || 5000
const apiKey = process.env.GEMINI_API_KEY?.trim()

if (!apiKey) {
  console.error('Missing GEMINI_API_KEY in .env file.')
}

app.use(cors())
app.use(express.json({ limit: '1mb' }))

const ai = new GoogleGenAI({ apiKey })

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasApiKey: Boolean(apiKey) })
})

app.post('/api/agent', async (req, res) => {
  try {
    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is missing in .env.' })
    }

    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : ''
    const preset = typeof req.body?.preset === 'string' && req.body.preset.trim()
      ? req.body.preset.trim()
      : 'general'

    if (!prompt) {
      return res.status(400).json({ error: 'Please enter a prompt before running the agent.' })
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        systemInstruction: `You are Quick AI, a helpful and structured assistant. Current mode: ${preset}.`,
      },
    })

    const replyText = response?.text?.trim() || 'No text returned by the model.'

    return res.json({
      reply: replyText,
      steps: [
        'Validated prompt and mode at Express backend',
        `Generated response with gemini-3.5-flash-lite (${preset} mode)`,
        'Sent final reply to frontend',
      ],
    })
  } catch (error) {
    console.error('Backend error:', error)
    const status = typeof error?.status === 'number' && error.status >= 400 && error.status < 600
      ? error.status
      : 500
    return res.status(status).json({
      error: error?.message || 'Failed to get AI response.',
    })
  }
})

app.listen(port, () => {
  console.log(`Quick AI backend running on http://localhost:${port}`)
})