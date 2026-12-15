// Desafios surpresa: durante a festa, de 30 em 30 min aparece um desafio igual para todos
export const DESAFIOS = [
  'Tira uma foto com alguém que conheceste hoje.',
  'Selfie de grupo com pelo menos 5 pessoas.',
  'Foto a imitar a capa de um álbum famoso.',
  'Foto com a cara mais dramática possível.',
  'Foto com o anfitrião a fazer o sinal do Six Seven.',
  'Recria uma foto de família com quem estiver ao teu lado.',
  'Foto a brindar com 3 bebidas diferentes.',
  'Foto em que ninguém está a olhar para a câmara.',
  'Foto a fingir que estás numa revista de moda.',
  'Foto com o objeto mais estranho da casa.',
  'Foto a dançar (tem de se notar que é dança!).',
  'Foto com alguém que tenha a mesma cor de roupa que tu.',
  'Foto a fazer uma pirâmide humana (ou quase).',
  'Foto de casamento falso com alguém.',
  'Foto a imitar um meme famoso.',
  'Foto em que toda a gente está a saltar.',
  'Foto com as 12 passas na mão.',
  'Foto a fazer coração com as mãos com alguém.',
  'Foto com o DJ (quem estiver a escolher a música).',
  'Foto de toda a gente a apontar para a mesma pessoa.',
]
const INICIO = new Date(2026, 11, 31, 21)
const FIM = new Date(2027, 0, 1, 4)
const MEIA_HORA = 30 * 60 * 1000

// Devolve o desafio da meia hora atual (o mesmo para todos), ou null fora da festa
export function desafioAgora(agora = new Date()) {
  if (agora < INICIO || agora >= FIM) return null
  const n = Math.floor((agora - INICIO) / MEIA_HORA)
  return { id: n, txt: DESAFIOS[(n * 7) % DESAFIOS.length] }
}
