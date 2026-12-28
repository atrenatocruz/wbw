// No Windows, o antivírus pode prender um ficheiro da sessão por um instante (EBUSY).
// Em vez de o bot ir abaixo, tenta outra vez durante uns 5 segundos. Tem de ser importado antes do baileys.
import fsp from 'node:fs/promises'
import { syncBuiltinESMExports } from 'node:module'
import { setTimeout as esperar } from 'node:timers/promises'

for (const nome of ['rename', 'unlink', 'writeFile']) {
  const original = fsp[nome]
  fsp[nome] = async (...args) => {
    for (let i = 1; ; i++) {
      try {
        return await original(...args)
      } catch (e) {
        if (i === 25 || !['EBUSY', 'EPERM', 'EACCES'].includes(e.code)) throw e
        await esperar(200)
      }
    }
  }
}
syncBuiltinESMExports()
