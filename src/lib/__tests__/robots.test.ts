import { test } from 'node:test'
import assert from 'node:assert/strict'
import robots from '../../app/robots.ts'

type Rule = { userAgent?: string | string[]; allow?: string | string[]; disallow?: string | string[] }

test('robots blocks AI training crawlers and keeps search engines and AI assistants allowed', () => {
  const result = robots()
  const rules = result.rules as Rule[]
  const training = rules.find((rule) => Array.isArray(rule.userAgent))
  assert.ok(training, 'a rule lists the AI training crawlers')
  for (const bot of ['GPTBot', 'CCBot', 'Google-Extended', 'ClaudeBot', 'Amazonbot', 'AI2Bot', 'MistralAI-Training', 'Webzio-Extended', 'KimiBot']) {
    assert.ok((training.userAgent as string[]).includes(bot), `${bot} is listed`)
  }
  for (const bot of ['ChatGPT-User', 'OAI-SearchBot', 'Claude-User', 'PerplexityBot', 'Googlebot', 'Applebot', 'Amzn-SearchBot', 'Amzn-User', 'Diffbot']) {
    assert.ok(!(training.userAgent as string[]).includes(bot), `${bot} is not blocked`)
  }
  assert.equal(training.disallow, '/')
  assert.deepEqual(rules.find((rule) => rule.userAgent === '*'), { userAgent: '*', allow: '/', disallow: '/api/' })
  assert.match(String(result.sitemap), /\/sitemap\.xml$/)
})
