import jwt from "jsonwebtoken"
import { PrismaClient } from "@prisma/client"
import { Router } from "express"
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()
const router = Router()

router.post("/", async (req, res) => {
  const { email, senha } = req.body

  // em termos de segurança, o recomendado é exibir uma mensagem padrão
  // a fim de evitar de dar "dicas" sobre o processo de login para hackers
  const mensaPadrao = "Login ou senha incorretos"

  console.log('=== TENTATIVA DE LOGIN ===')
  console.log('Email recebido:', email)
  console.log('Senha recebida (length):', senha?.length)

  if (!email || !senha) {
    console.log('❌ Email ou senha não fornecidos')
    res.status(400).json({ erro: mensaPadrao })
    return
  }

  try {
    const cliente = await prisma.cliente.findFirst({
      where: { email }
    })

    if (cliente == null) {
      console.log('❌ Cliente não encontrado com email:', email)
      res.status(400).json({ erro: mensaPadrao })
      return
    }

    console.log('✅ Cliente encontrado:', cliente.nome)
    console.log('Hash armazenado (primeiros 20 chars):', cliente.senha.substring(0, 20))

    // se o e-mail existe, faz-se a comparação dos hashs
    const senhaCorreta = bcrypt.compareSync(senha, cliente.senha)
    console.log('Comparação de senha:', senhaCorreta ? '✅ CORRETA' : '❌ INCORRETA')

    if (senhaCorreta) {
      // se confere, gera e retorna o token
      const token = jwt.sign({
        clienteLogadoId: cliente.id,
        clienteLogadoNome: cliente.nome
      },
        process.env.JWT_KEY as string,
        { expiresIn: "1h" }
      )

      console.log('✅ Login bem-sucedido!')
      res.status(200).json({
        id: cliente.id,
        nome: cliente.nome,
        email: cliente.email,
        token
      })
    } else {
      console.log('❌ Senha incorreta')
      res.status(400).json({ erro: mensaPadrao })
    }
  } catch (error) {
    console.error('❌ Erro no login:', error)
    res.status(400).json(error)
  }
})

export default router