import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function atualizarSenha() {
  try {
    // COLOQUE O EMAIL DO SEU USUÁRIO AQUI
    const email = "seu_email@exemplo.com"  // ← MUDE ISSO
    
    // Nova senha que atende todos os requisitos
    const novaSenha = "Senha@123"

    // Gera o hash da nova senha
    const salt = bcrypt.genSaltSync(12)
    const hash = bcrypt.hashSync(novaSenha, salt)

    // Atualiza a senha do usuário
    const cliente = await prisma.cliente.update({
      where: { email },
      data: { senha: hash }
    })

    console.log('✅ Senha atualizada com sucesso!')
    console.log('📧 Email:', email)
    console.log('🔑 Nova Senha:', novaSenha)
    console.log('👤 Nome:', cliente.nome)
    console.log('')
    console.log('Agora você pode fazer login com:')
    console.log('Email:', email)
    console.log('Senha:', novaSenha)
    
  } catch (error: any) {
    if (error.code === 'P2025') {
      console.log('❌ Usuário não encontrado com esse email!')
      console.log('Verifique se o email está correto no script.')
    } else {
      console.error('❌ Erro ao atualizar senha:', error)
    }
  } finally {
    await prisma.$disconnect()
  }
}

atualizarSenha()
