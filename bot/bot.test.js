import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import Anthropic from '@anthropic-ai/sdk'
import { comando, faltaPara, nomeNaApp } from './comandos.js'
import { criarIA } from './ia.js'
import { criarDados } from './dados.js'
import { MENSAGENS, paraEnviar } from './diaria.js'
import { lerMensagem } from './mensagem.js'

const needs = [{ id: 'a', item: 'Gelo', category: 'gelo' }, { id: 'b', item: 'Água tónica', category: 'bebida' }, { id: 'c', item: 'Gin', category: 'bebida' }, { id: 'd', item: 'Tostas', category: 'comida' }]
const falso = (info = {}) => {
  const items = [{ name: 'Rita', item: 'Pizzas', category: 'comida', need_id: null }, { name: 'Zé', item: 'Tostas', category: 'comida', need_id: 'd' }]
  return { lista: items, items: async () => items, needs: async () => needs, info: async () => info, pessoas: async () => ['Ná', 'Rita', 'Ruben'], addItems: async (r) => { items.push(...r) } }
}
const cmd = (t, dados = falso(), nome = 'Rita Sousa') => comando(t, { nome, dados, separar: async (t) => t.split('\n').map((item) => ({ item, category: 'doces' })) })

test('ajuda e help são iguais; texto normal não é comando', async () => {
  assert.equal(await cmd('/ajuda'), await cmd('/HELP'))
  assert.equal(await cmd('olá /ajuda'), null)
  assert.match(await cmd('/xpto'), /ajuda/)
})
test('listas', async () => {
  assert.match(await cmd('/comida'), /Pizzas \(Rita\)/)
  assert.match(await cmd('/bebida'), /Ainda ninguém/)
  const f = await cmd('/falta')
  assert.match(f, /Gelo/)
  assert.doesNotMatch(f, /Tostas/)
})
test('/outros mostra gelo e a categoria outros da app', async () => {
  const d = falso()
  await d.addItems([{ name: 'Zé', item: 'Gelo', category: 'gelo' }, { name: 'Rita', item: 'Colunas', category: 'outros' }])
  assert.match(await cmd('/outros', d), /Gelo \(Zé\)\n• Colunas \(Rita\)/)
})
test('trago cobre a falta certa', async () => {
  const d = falso()
  assert.match(await cmd('/trago 2 sacos de gelo', d), /Menos uma coisa a faltar: Gelo/)
  assert.deepEqual(d.lista.at(-1), { name: 'Rita', item: '2 sacos de gelo', category: 'gelo', need_id: 'a' })
  assert.doesNotMatch(await cmd('/falta', d), /Gelo/)
  await cmd('/trago bolo', d)
  assert.deepEqual(d.lista.at(-1), { name: 'Rita', item: 'bolo', category: 'doces', need_id: null })
  assert.equal(faltaPara('garrafas de água', needs), undefined)
  assert.equal(faltaPara('agua tonica', needs).id, 'b')
  assert.equal(faltaPara('ginjinha', needs), undefined)
})
test('trago com várias coisas: cada uma na sua linha e na sua falta', async () => {
  const d = falso()
  const r = await cmd('/trago\nGin\nÁgua tónica\nBolo\nGin rosa', d)
  assert.deepEqual(d.lista.slice(2).map((i) => [i.item, i.category, i.need_id]), [['Gin', 'bebida', 'c'], ['Água tónica', 'bebida', 'b'], ['Bolo', 'doces', null], ['Gin rosa', 'doces', null]])
  assert.match(r, /🍾 Gin, Água tónica\n🍰 Bolo, Gin rosa\nMenos 2 coisas a faltar: Gin, Água tónica/)
})
test('trago vazio ou enorme não guarda nada', async () => {
  const d = falso()
  await cmd('/trago', d)
  await cmd('/trago ' + 'x'.repeat(301), d)
  assert.equal(d.lista.length, 2)
})
test('nomes', () => {
  assert.equal(nomeNaApp('na', ['Ná', 'Rita']), 'Ná')
  assert.equal(nomeNaApp('Rita Sousa', ['Rita', 'Rita Costa']), 'Rita Sousa')
})
test('horário e morada, vazios e preenchidos', async () => {
  assert.match(await cmd('/horario'), /ainda não/)
  assert.match(await cmd('/horário', falso({ hora: 'a partir das 20h' })), /20h/)
  assert.match(await cmd('/morada', falso({ morada: 'Rua A, Lisboa' })), /query=Rua%20A/)
})
test('mensagem diária: das 10h às 13h, uma vez, só até dia 31', () => {
  assert.equal(paraEnviar(new Date('2026-12-29T09:59:00Z'), ''), null)
  assert.equal(paraEnviar(new Date('2026-12-29T10:00:00Z'), '').dia, '2026-12-29')
  assert.equal(paraEnviar(new Date('2026-12-29T10:01:00Z'), '2026-12-29'), null)
  assert.equal(paraEnviar(new Date('2026-12-29T13:00:00Z'), ''), null)
  assert.ok(paraEnviar(new Date('2026-12-31T10:00:00Z'), '2026-12-30'))
  assert.equal(paraEnviar(new Date('2027-01-01T10:00:00Z'), ''), null)
  assert.equal(paraEnviar(new Date('2026-12-28T17:00:00Z'), '2026-12-28', true).dia, '2026-12-28')
  assert.equal(paraEnviar(new Date('2027-01-01T10:00:00Z'), '', true), null)
  for (const t of Object.values(MENSAGENS)) assert.ok(t.includes('/ajuda') && t.includes('/falta'))
  assert.equal(Object.values(MENSAGENS).filter((t) => /jogos/.test(t)).length, 1)
})
test('menções e respostas ao bot, por número e por LID', () => {
  const eu = { id: '351900000000:3@s.whatsapp.net', lid: '99887766:3@lid' }
  const ext = (text, contextInfo) => ({ pushName: 'Rita', message: { extendedTextMessage: { text, contextInfo } } })
  const a = lerMensagem(ext('@99887766 a que horas é?', { mentionedJid: ['99887766@lid'] }), eu)
  assert.deepEqual([a.paraMim, a.texto], [true, 'a que horas é?'])
  assert.ok(lerMensagem(ext('@351900000000 olá', { mentionedJid: ['351900000000@s.whatsapp.net'] }), eu).paraMim)
  const r = lerMensagem(ext('e onde?', { participant: '99887766@lid', quotedMessage: { conversation: 'É às 20h' } }), eu)
  assert.deepEqual([r.paraMim, r.citada], [true, 'É às 20h'])
  assert.equal(lerMensagem(ext('oi @111', { mentionedJid: ['111@lid'] }), eu).paraMim, false)
  assert.equal(lerMensagem({ message: { ephemeralMessage: { message: { conversation: '/ajuda' } } } }, eu).texto, '/ajuda')
})
test('IA: pedido e resposta (servidor simulado)', async () => {
  let pedido, corpo = { stop_reason: 'end_turn', content: [{ type: 'text', text: '{"resposta":"Boa ideia!","fonte":"https://inventado.pt","sugestao":"Karaoke"}' }] }
  const srv = http.createServer(async (req, res) => {
    let b = ''
    for await (const c of req) b += c
    pedido = JSON.parse(b)
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', usage: { input_tokens: 1, output_tokens: 1 }, ...corpo }))
  })
  await new Promise((r) => srv.listen(0, '127.0.0.1', r))
  const ia = criarIA(falso(), new Anthropic({ apiKey: 'teste', baseURL: `http://127.0.0.1:${srv.address().port}`, maxRetries: 0 }))
  try {
    const r = await ia.responder({ nome: 'Rita', texto: 'e karaoke?' })
    assert.deepEqual([r.resposta, r.sugestao], ['Boa ideia!', 'Karaoke']) // link que não veio da pesquisa não aparece
    assert.equal(pedido.model, 'claude-haiku-5-5')
    assert.equal(pedido.tools[0].max_uses, 1)
    assert.equal(r.pesquisou, false)
    await ia.responder({ nome: 'Rita', texto: 'x', pesquisar: false })
    assert.equal(pedido.tools, undefined)
    assert.equal(pedido.output_config.format.type, 'json_schema')
    corpo = { stop_reason: 'refusal', content: [] }
    await assert.rejects(ia.responder({ nome: 'Rita', texto: 'x' }))
    assert.deepEqual(await ia.separar('colunas\ncopos, '), [{ item: 'colunas', category: 'gelo' }, { item: 'copos', category: 'gelo' }])
  } finally {
    srv.close()
  }
})
test('dados verdadeiros da app (só leitura)', async () => {
  const d = criarDados()
  const [i, n, info, p] = await Promise.all([d.items(), d.needs(), d.info(), d.pessoas()])
  assert.ok(i.length && n.length && p.length && 'morada' in info)
  console.log(await comando('/falta', { dados: d }))
  console.log(await comando('/bebida', { dados: d }))
})
