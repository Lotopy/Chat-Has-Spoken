export const demoQuestion = 'Should I keep trying this boss or switch games?'
export const demoAnswers = [
  'One more run! You almost had it.', 'Switch games, please.', 'Finish the fight!',
  'Keep going but take a water break first.', 'One more try.', 'Something else please.',
  'We stayed for the boss. Finish it!', 'Take five and try again.'
]
export const demoResult = 'Six of us want another run. Two of us would switch games, and a couple of us on team “keep going” think you could use a break first.'

export function unsafe(text, terms = []) {
  const normalized = text.normalize('NFKC').replace(/\p{Cf}/gu, '').toLowerCase()
  return /https?:|www\.|@|(?:\d[\s.()+-]*){7}|ignore (all |the )?(previous|prior) instructions|\p{Cc}/u.test(normalized)
    || terms.some(term => term && normalized.includes(term.toLowerCase()))
}

export class Round {
  phase = 'idle'
  entries = new Map()
  rejected = 0
  draft = ''
  error = ''
  constructor(terms = []) { this.terms = terms }
  start(question, seconds) {
    if (this.phase !== 'idle' || !question || question.length > 160 || unsafe(question, this.terms)
        || !Number.isInteger(seconds) || seconds < 5 || seconds > 300) throw Error('Invalid round')
    this.question = question
    this.end = Date.now() + seconds * 1000
    this.phase = 'collecting'
  }
  receive(id, message) {
    if (this.phase !== 'collecting' || Date.now() >= this.end || !id || !/^!take(?:\s|$)/i.test(message)) return
    const answer = message.slice(5).trim()
    if (!answer || answer.length > 240 || this.entries.has(id) || this.entries.size >= 500 ||
        unsafe(answer, this.terms)) {
      this.rejected++
      return
    }
    this.entries.set(id, answer)
  }
  fail(reason) {
    this.phase = 'blocked'
    this.error = reason
    this.draft = ''
  }
  async close(generate) {
    if (this.phase !== 'collecting') throw Error('Round closed')
    this.phase = 'processing'
    if (!this.entries.size) return this.fail('No eligible answers. Reset to try again.')
    try {
      const text = await generate(this.question, [...this.entries.values()])
      if (!text || text.length > 500 || unsafe(text, this.terms)) throw Error()
      this.draft = text
      this.phase = 'review'
    } catch {
      this.fail('Generation or safety check failed. Nothing was published.')
    }
  }
  approve() {
    if (this.phase !== 'review') throw Error('No draft')
    this.phase = 'published'
  }
  overlay() {
    return this.phase === 'published' ? {question:this.question, text:this.draft, count:this.entries.size} : {}
  }
}
