// Experimentar a AI sem WhatsApp: node --env-file=../.env --env-file=.env experimentar.js "pergunta"
import { criarDados } from './dados.js'
import { criarIA } from './ia.js'

const ia = criarIA(criarDados())
await Promise.all(process.argv.slice(2).map(async (arg) => {
  const pesquisar = !arg.startsWith('!') // com ! à frente, como se já tivesse gasto as 10 pesquisas
  const texto = arg.replace(/^!/, '')
  try {
    const { resposta, sugestao, uso } = await ia.responder({ nome: 'Rita', texto, pesquisar })
    console.log(`\n> ${texto}\n${resposta}\n[sugestão: ${sugestao} | entrada ${uso.input_tokens} saída ${uso.output_tokens} pesquisas ${uso.server_tool_use?.web_search_requests ?? 0}]`)
  } catch (e) {
    console.log(`\n> ${texto}\nERRO ${e.message}`)
  }
}))
